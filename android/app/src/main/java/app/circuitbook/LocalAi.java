package app.circuitbook;

import android.app.ActivityManager;
import android.app.DownloadManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.util.Base64;

import com.google.ai.edge.litertlm.Backend;
import com.google.ai.edge.litertlm.Content;
import com.google.ai.edge.litertlm.Contents;
import com.google.ai.edge.litertlm.Conversation;
import com.google.ai.edge.litertlm.ConversationConfig;
import com.google.ai.edge.litertlm.Engine;
import com.google.ai.edge.litertlm.EngineConfig;
import com.google.ai.edge.litertlm.Message;
import com.google.ai.edge.litertlm.MessageCallback;
import com.google.ai.edge.litertlm.ResponseFormat;
import com.google.ai.edge.litertlm.SamplerConfig;
import com.google.ai.edge.litertlm.ThinkingConfig;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/** Runs a language model on the tablet itself. Models are downloaded once; after that nothing leaves the device. */
final class LocalAi {
    interface Reply { void text(String soFar); void done(String text); void failed(String message); }

    /** Room for the question, the picture and the answer together, in tokens. */
    private static final int CONTEXT = 4096, ANSWER = 1500;
    private static final long KEEP_LOADED_S = 90, SPARE = 500L << 20;
    private static final String FROM = "https://huggingface.co/litert-community/";

    private final Context app;
    private final SharedPreferences prefs;
    private final DownloadManager downloads;
    /** One thread, so only one model is ever loaded and only one question is answered at a time. */
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
    private final Set<String> checking = ConcurrentHashMap.newKeySet();
    private Engine engine;
    private String loaded;
    private boolean onGpu;
    private Future<?> unloading;
    private volatile Conversation talking;
    private volatile boolean stopped;

    LocalAi(Context c) {
        app = c.getApplicationContext();
        prefs = app.getSharedPreferences("local-ai", Context.MODE_PRIVATE);
        downloads = app.getSystemService(DownloadManager.class);
        // Set just before the graphics chip is used. If it's still there, the app closed while using it. After two times, use the processor.
        if (prefs.getBoolean("tryingGpu", false)) {
            int times = prefs.getInt("gpuCrashes", 0) + 1;
            prefs.edit().remove("tryingGpu").putInt("gpuCrashes", times).putBoolean("noGpu", times > 1).apply();
        }
    }

    private static boolean possible() { return Build.SUPPORTED_ABIS.length > 0 && "arm64-v8a".equals(Build.SUPPORTED_ABIS[0]); }

    private File folder() throws IOException {
        File d = app.getExternalFilesDir("models");
        if (d == null) throw new IOException("The tablet's storage isn't available right now");
        return d;
    }

    private File file(String id) throws IOException {
        if (!id.matches("[a-z0-9-]{1,40}")) throw new IOException("Unknown model");
        return new File(folder(), id + ".litertlm");
    }

    private File part(String id) throws IOException { return new File(folder(), id + ".part"); }

    /* ---- models ---- */

    /** What the tablet has, and how far the model is: none, waiting, downloading, checking, ready or failed. */
    JSONObject status(String id) throws IOException, JSONException {
        ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
        app.getSystemService(ActivityManager.class).getMemoryInfo(m);
        JSONObject o = new JSONObject().put("possible", possible()).put("ram", m.totalMem).put("free", folder().getUsableSpace());
        if (checking.contains(id)) return o.put("state", "checking");
        if (file(id).exists()) return o.put("state", "ready");
        long dl = prefs.getLong("dl-" + id, -1);
        if (dl < 0) return o.put("state", prefs.contains("why-" + id) ? "failed" : "none").put("why", prefs.getString("why-" + id, ""));
        try (Cursor c = downloads.query(new DownloadManager.Query().setFilterById(dl))) {
            if (c == null || !c.moveToFirst()) {
                prefs.edit().remove("dl-" + id).apply();
                return o.put("state", "none");
            }
            int st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)), why = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
            o.put("done", c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)));
            if (st == DownloadManager.STATUS_FAILED) {
                giveUp(id, dl, why == DownloadManager.ERROR_INSUFFICIENT_SPACE ? "There isn't enough free storage." : "The download stopped. Check your connection and try again.");
                return status(id);
            }
            if (st == DownloadManager.STATUS_SUCCESSFUL) {
                if (checking.add(id)) new Thread(() -> check(id, dl), "check-model").start();
                return o.put("state", "checking");
            }
            boolean wifi = st == DownloadManager.STATUS_PAUSED && why == DownloadManager.PAUSED_QUEUED_FOR_WIFI;
            return o.put("state", st == DownloadManager.STATUS_RUNNING ? "downloading" : "waiting").put("why", wifi ? "wifi" : "");
        }
    }

    void download(String id, String url, long size, String sha) throws IOException {
        if (!possible()) throw new IOException("This tablet can't run AI models itself");
        if (!url.startsWith(FROM) || !sha.matches("[0-9a-f]{64}") || size <= 0) throw new IOException("Unknown model");
        if (file(id).exists() || checking.contains(id)) return;
        if (folder().getUsableSpace() < size + SPARE) throw new IOException(String.format(Locale.ROOT, "This needs %.1f GB of free storage.", (size + SPARE) / 1e9));
        long old = prefs.getLong("dl-" + id, -1);
        if (old >= 0) downloads.remove(old);
        part(id).delete();
        long dl = downloads.enqueue(new DownloadManager.Request(Uri.parse(url))
                .setTitle("CircuitBook AI model")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
                .setAllowedOverMetered(false).setAllowedOverRoaming(false)
                .setDestinationUri(Uri.fromFile(part(id))));
        prefs.edit().putLong("dl-" + id, dl).putString("sha-" + id, sha).remove("why-" + id).apply();
    }

    /** The file is only used if it is exactly the one that was published. */
    private void check(String id, long dl) {
        try {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            try (InputStream in = new FileInputStream(part(id))) {
                byte[] b = new byte[1 << 20];
                for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n);
            }
            StringBuilder hex = new StringBuilder();
            for (byte x : d.digest()) hex.append(String.format(Locale.ROOT, "%02x", x));
            if (!hex.toString().equals(prefs.getString("sha-" + id, ""))) giveUp(id, dl, "The downloaded file was damaged. Try again.");
            else if (!part(id).renameTo(file(id))) giveUp(id, dl, "The model could not be saved.");
            else {
                prefs.edit().remove("dl-" + id).apply();
                downloads.remove(dl);
            }
        } catch (Exception e) {
            giveUp(id, dl, "The model could not be checked. Try again.");
        } finally {
            checking.remove(id);
        }
    }

    private void giveUp(String id, long dl, String why) {
        prefs.edit().remove("dl-" + id).putString("why-" + id, why).apply();
        downloads.remove(dl);
        try { part(id).delete(); } catch (IOException ignored) { }
    }

    /** Stops a download, or deletes a model that is already here. */
    void remove(String id) throws Exception {
        File f = file(id), p = part(id);
        stop();
        worker.submit(() -> {
            if (id.equals(loaded)) unload();
            long dl = prefs.getLong("dl-" + id, -1);
            prefs.edit().remove("dl-" + id).remove("why-" + id).apply();
            if (dl >= 0) downloads.remove(dl);
            p.delete();
            if (f.exists() && !f.delete()) throw new IOException("The model could not be deleted");
            return null;
        }).get();
    }

    /* ---- questions ---- */

    void ask(String id, String prompt, String picture, String schema, Reply r) {
        worker.execute(() -> {
            if (unloading != null) unloading.cancel(false);
            stopped = false;
            try {
                if (!file(id).exists()) throw new IOException("Download an AI model in Settings first.");
                byte[] image = picture.isEmpty() ? null : Base64.decode(picture, Base64.DEFAULT);
                r.done(answer(id, prompt, image, schema, r));
            } catch (Throwable e) {
                // Also catches a missing native library, which is an Error.
                r.failed(stopped ? "Stopped" : e instanceof IOException ? e.getMessage() : "The AI on this tablet couldn't answer. Close other apps and try again, or use a smaller model.");
                unload();
            }
            unloading = worker.schedule(this::unload, KEEP_LOADED_S, TimeUnit.SECONDS);
        });
    }

    private String answer(String id, String prompt, byte[] image, String schema, Reply r) throws Exception {
        boolean strict = !schema.isEmpty();
        while (true) {
            load(id);
            try {
                String t = talk(prompt, image, strict ? ResponseFormat.json(schema) : null, r);
                prefs.edit().remove("tryingGpu").remove("gpuCrashes").apply();
                return t;
            } catch (IOException e) {
                throw e;
            } catch (Exception e) {
                if (stopped) throw e;
                // First without the strict answer format, then without the graphics chip.
                if (strict) strict = false;
                else if (onGpu) prefs.edit().putBoolean("noGpu", true).remove("tryingGpu").commit();
                else throw e;
                unload();
            }
        }
    }

    private void load(String id) throws Exception {
        if (engine != null && id.equals(loaded)) return;
        unload();
        for (boolean gpu : prefs.getBoolean("noGpu", false) ? new boolean[]{false} : new boolean[]{true, false}) {
            if (gpu) prefs.edit().putBoolean("tryingGpu", true).commit();
            Engine e = new Engine(new EngineConfig(file(id).getPath(), gpu ? new Backend.GPU() : new Backend.CPU(),
                    gpu ? new Backend.GPU() : new Backend.CPU(), null, CONTEXT, 1, app.getCacheDir().getPath()));
            try {
                e.initialize();
                engine = e;
                loaded = id;
                onGpu = gpu;
                return;
            } catch (Exception x) {
                prefs.edit().remove("tryingGpu").apply();
                if (!gpu) throw x;
                prefs.edit().putBoolean("noGpu", true).apply();
            }
        }
    }

    private String talk(String prompt, byte[] image, ResponseFormat format, Reply r) throws Exception {
        ConversationConfig how = new ConversationConfig(null, Collections.emptyList(), Collections.emptyList(),
                new SamplerConfig(40, 0.95, format == null ? 0.7 : 0.2, 0), false, null, Collections.emptyMap(), null, false,
                ANSWER, new ThinkingConfig(false), format != null);
        List<Content> parts = new ArrayList<>();
        if (image != null) parts.add(new Content.ImageBytes(image));
        parts.add(new Content.Text(prompt));
        StringBuilder all = new StringBuilder();
        Throwable[] wrong = {null};
        CountDownLatch end = new CountDownLatch(1);
        Conversation c = engine.createConversation(how);
        try {
            talking = c;
            if (stopped) throw new IOException("Stopped");
            c.sendMessageStream(Contents.Companion.of(parts), new MessageCallback() {
                private long shown;

                @Override
                public void onMessage(Message m) {
                    all.append(m);
                    long now = SystemClock.uptimeMillis();
                    if (format != null || now - shown < 150) return;
                    shown = now;
                    r.text(all.toString());
                }

                @Override
                public void onDone() { end.countDown(); }

                @Override
                public void onError(Throwable t) {
                    wrong[0] = t;
                    end.countDown();
                }
            }, Collections.emptyMap(), null, null, null, ANSWER, new ThinkingConfig(false), format);
            if (!end.await(6, TimeUnit.MINUTES)) {
                c.cancelProcess();
                end.await(20, TimeUnit.SECONDS);
                throw new IOException("This took too long on this tablet. Try a smaller model.");
            }
        } finally {
            talking = null;
            c.close();
        }
        if (stopped) throw new IOException("Stopped");
        if (wrong[0] != null) throw new Exception(wrong[0]);
        String t = all.toString().trim();
        if (t.isEmpty()) throw new IOException("The AI on this tablet gave an empty answer. Try again.");
        return t;
    }

    void stop() {
        stopped = true;
        Conversation c = talking;
        try { if (c != null) c.cancelProcess(); } catch (IllegalStateException ignored) { }
    }

    /** Gives the memory back. Runs after any answer that is still being written. */
    void rest() { if (!worker.isShutdown()) worker.execute(this::unload); }

    void close() {
        stop();
        rest();
        worker.shutdown();
    }

    private void unload() {
        Engine e = engine;
        engine = null;
        loaded = null;
        prefs.edit().remove("tryingGpu").apply();
        try { if (e != null) e.close(); } catch (RuntimeException ignored) { }
    }
}
