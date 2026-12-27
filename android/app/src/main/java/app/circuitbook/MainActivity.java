package app.circuitbook;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Base64;
import android.view.MotionEvent;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import com.google.android.gms.auth.GoogleAuthUtil;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.common.api.Scope;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Shows the web app from the APK's own files, and gives it the few things a web page can't do. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/www/index.html";
    private static final String DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
    private static final int REQ_PICK = 1, REQ_SAVE = 2, REQ_AUTH = 3;
    private static final int MAX_PICTURE = 30 * 1024 * 1024;

    private FrameLayout root;
    private WebView web;
    private final ExecutorService io = Executors.newFixedThreadPool(3);
    private final Map<String, File> saves = new ConcurrentHashMap<>();
    private LocalAi ai;
    private ValueCallback<Uri[]> picking;
    private String saveCall, authCall;
    private File saveFile;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        root = new FrameLayout(this);
        setContentView(root);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, in) -> {
            Insets i = in.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        ai = new LocalAi(this);
        startWeb();
        if (state == null) share(getIntent());
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void startWeb() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.splash));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", this::asset).build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost())) return false;
                openOutside(r.getUrl());
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                root.removeView(v);
                v.destroy();
                startWeb();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                java.util.LinkedHashSet<String> types = new java.util.LinkedHashSet<>();
                for (String list : p.getAcceptTypes()) {
                    for (String t : list.split(",")) if (t.contains("/")) types.add(t.trim());
                }
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(types.size() == 1 ? types.iterator().next() : "*/*");
                if (types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
                try {
                    startActivityForResult(i, REQ_PICK);
                } catch (ActivityNotFoundException e) {
                    picking = null;
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "CB");
        web.loadUrl(HOME);
    }

    /** Files packed in the APK. Types are set here because Android doesn't know some of them, such as .mjs. */
    private WebResourceResponse asset(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT), type;
        switch (ext) {
            case "html": type = "text/html"; break;
            case "js": case "mjs": type = "text/javascript"; break;
            case "css": type = "text/css"; break;
            case "svg": type = "image/svg+xml"; break;
            case "woff2": type = "font/woff2"; break;
            case "wasm": type = "application/wasm"; break;
            case "json": type = "application/json"; break;
            case "png": type = "image/png"; break;
            default: type = "application/octet-stream";
        }
        try {
            return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, getAssets().open(path));
        } catch (IOException e) {
            return new WebResourceResponse(null, null, null);
        }
    }

    /* ---- calls from the web app ---- */

    private class Bridge {
        @JavascriptInterface
        public void call(String id, String method, String json) {
            try {
                JSONObject a = new JSONObject(json);
                switch (method) {
                    case "open": runOnUiThread(() -> openOutside(Uri.parse(a.optString("url")))); ok(id, null); break;
                    case "immersive": runOnUiThread(() -> immersive(a.optBoolean("on"))); ok(id, null); break;
                    case "fetchImage": io.execute(() -> {
                        try { ok(id, picture(a.optString("url"), true)); } catch (Exception e) { fail(id, e.getMessage()); }
                    }); break;
                    case "saveBegin": {
                        String k = UUID.randomUUID().toString();
                        saves.put(k, File.createTempFile("save", null, getCacheDir()));
                        ok(id, k);
                        break;
                    }
                    case "saveChunk": {
                        File f = saves.get(a.getString("id"));
                        if (f == null) throw new IOException("Saving was interrupted");
                        try (OutputStream o = new FileOutputStream(f, true)) { o.write(Base64.decode(a.getString("data"), Base64.DEFAULT)); }
                        ok(id, null);
                        break;
                    }
                    case "saveEnd": {
                        File f = saves.remove(a.getString("id"));
                        if (f == null) throw new IOException("Saving was interrupted");
                        String name = a.getString("name"), mime = a.getString("mime");
                        runOnUiThread(() -> askWhereToSave(id, f, name, mime));
                        break;
                    }
                    case "driveToken": driveToken(id, a.optBoolean("interactive"), a.optString("stale")); break;
                    case "driveSignOut": io.execute(() -> { signOut(a.optString("token")); ok(id, null); }); break;
                    case "aiStatus": io.execute(() -> {
                        try { ok(id, ai.status(a.optString("model"))); } catch (Exception e) { fail(id, e.getMessage()); }
                    }); break;
                    case "aiDownload": io.execute(() -> {
                        try {
                            ai.download(a.optString("model"), a.optString("url"), a.optLong("size"), a.optString("sha"));
                            ok(id, null);
                        } catch (Exception e) { fail(id, e.getMessage()); }
                    }); break;
                    case "aiRemove": io.execute(() -> {
                        try { ai.remove(a.optString("model")); ok(id, null); } catch (Exception e) { fail(id, "The model could not be deleted"); }
                    }); break;
                    case "aiAsk": ai.ask(a.optString("model"), a.optString("prompt"), a.optString("picture"), a.optString("schema"), new LocalAi.Reply() {
                        @Override public void text(String t) { js("window.__aiText&&window.__aiText(" + JSONObject.quote(t) + ")"); }
                        @Override public void done(String t) { ok(id, t); }
                        @Override public void failed(String m) { fail(id, m); }
                    }); break;
                    case "aiStop": ai.stop(); ok(id, null); break;
                    default: fail(id, "Unknown request");
                }
            } catch (Exception e) {
                fail(id, e.getMessage());
            }
        }
    }

    private void ok(String id, Object value) {
        String v = value == null ? "null" : value instanceof String ? JSONObject.quote((String) value) : value.toString();
        js("window.__cb(" + JSONObject.quote(id) + ",true," + v + ")");
    }

    private void fail(String id, String message) {
        js("window.__cb(" + JSONObject.quote(id) + ",false," + JSONObject.quote(message == null ? "Something went wrong" : message) + ")");
    }

    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    private void openOutside(Uri u) {
        if (!"https".equals(u.getScheme())) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    private void immersive(boolean on) {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), root);
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (on) c.hide(WindowInsetsCompat.Type.systemBars());
        else c.show(WindowInsetsCompat.Type.systemBars());
    }

    /* ---- pictures from links ---- */

    private static final Pattern META = Pattern.compile("<meta[^>]+>", Pattern.CASE_INSENSITIVE);
    private static final Pattern CONTENT = Pattern.compile("content=[\"']([^\"']+)[\"']", Pattern.CASE_INSENSITIVE);

    /** Downloads a picture. If the link is a page, such as a Pinterest pin, uses the page's preview picture. */
    private String picture(String link, boolean follow) throws IOException {
        URL url = new URL(link);
        if (!"https".equals(url.getProtocol())) throw new IOException("Only https links work");
        HttpURLConnection c = (HttpURLConnection) url.openConnection();
        try {
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36");
            if (c.getResponseCode() != 200) throw new IOException("The picture could not be downloaded");
            String type = String.valueOf(c.getContentType()).split(";")[0].trim().toLowerCase(Locale.ROOT);
            byte[] data;
            try (InputStream in = c.getInputStream()) { data = read(in); }
            if (type.startsWith("image/")) return "data:" + type + ";base64," + Base64.encodeToString(data, Base64.NO_WRAP);
            if (follow && type.equals("text/html")) {
                Matcher m = META.matcher(new String(data, StandardCharsets.UTF_8));
                while (m.find()) {
                    if (!m.group().contains("og:image\"") && !m.group().contains("og:image'")) continue;
                    Matcher q = CONTENT.matcher(m.group());
                    if (q.find()) return picture(q.group(1).replace("&amp;", "&"), false);
                }
            }
            throw new IOException("No picture was found at that link");
        } finally {
            c.disconnect();
        }
    }

    private static byte[] read(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[65536];
        for (int n; (n = in.read(b)) > 0; ) {
            o.write(b, 0, n);
            if (o.size() > MAX_PICTURE) throw new IOException("That picture is too big");
        }
        return o.toByteArray();
    }

    /* ---- saving files ---- */

    private void askWhereToSave(String call, File f, String name, String mime) {
        if (saveCall != null) { fail(call, "Another file is still being saved"); return; }
        saveCall = call;
        saveFile = f;
        try {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE, name), REQ_SAVE);
        } catch (ActivityNotFoundException e) {
            saveCall = null;
            fail(call, "This device has no app to save files with");
        }
    }

    private void finishSave(Uri to) {
        String call = saveCall;
        File f = saveFile;
        saveCall = null;
        saveFile = null;
        if (call == null || f == null) return;
        if (to == null) { f.delete(); ok(call, false); return; }
        io.execute(() -> {
            try (InputStream in = new FileInputStream(f); OutputStream out = getContentResolver().openOutputStream(to, "w")) {
                if (out == null) throw new IOException("The file could not be saved");
                byte[] b = new byte[65536];
                for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                out.flush();
                ok(call, true);
            } catch (Exception e) {
                fail(call, e.getMessage());
            } finally {
                f.delete();
            }
        });
    }

    /* ---- Google Drive sign-in ---- */

    private void driveToken(String call, boolean interactive, String stale) {
        io.execute(() -> {
            if (!stale.isEmpty()) try { GoogleAuthUtil.clearToken(this, stale); } catch (Exception ignored) { }
            AuthorizationRequest r = AuthorizationRequest.builder()
                    .setRequestedScopes(Collections.singletonList(new Scope(DRIVE_SCOPE))).build();
            Identity.getAuthorizationClient(this).authorize(r)
                    .addOnSuccessListener(this, a -> {
                        if (!a.hasResolution()) { giveToken(call, a); return; }
                        PendingIntent p = a.getPendingIntent();
                        if (!interactive || p == null) { fail(call, "Sign in to Google Drive again in Settings"); return; }
                        if (authCall != null) fail(authCall, "Sign-in was cancelled");
                        authCall = call;
                        try {
                            startIntentSenderForResult(p.getIntentSender(), REQ_AUTH, null, 0, 0, 0);
                        } catch (Exception e) {
                            authCall = null;
                            fail(call, e.getMessage());
                        }
                    })
                    .addOnFailureListener(this, e -> fail(call, explain(e)));
        });
    }

    private void giveToken(String call, AuthorizationResult a) {
        if (a.getAccessToken() == null) { fail(call, "Google did not give access to Drive"); return; }
        ok(call, new JSONObject(Collections.singletonMap("token", a.getAccessToken())));
    }

    private static String explain(Exception e) {
        int code = e instanceof ApiException ? ((ApiException) e).getStatusCode() : 0;
        if (code == CommonStatusCodes.CANCELED) return "Sign-in was cancelled";
        if (code == CommonStatusCodes.NETWORK_ERROR) return "No connection to Google";
        if (code == CommonStatusCodes.DEVELOPER_ERROR) return "This build isn't registered with Google yet. See “Google Drive” in the README.";
        return e.getMessage();
    }

    private void signOut(String token) {
        if (token.isEmpty()) return;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL("https://oauth2.googleapis.com/revoke").openConnection();
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            try (OutputStream o = c.getOutputStream()) {
                o.write(("token=" + URLEncoder.encode(token, "UTF-8")).getBytes(StandardCharsets.UTF_8));
            }
            c.getResponseCode();
            c.disconnect();
            GoogleAuthUtil.clearToken(this, token);
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onActivityResult(int req, int result, Intent data) {
        super.onActivityResult(req, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (req == REQ_PICK && picking != null) {
            picking.onReceiveValue(uri == null ? null : new Uri[]{uri});
            picking = null;
        } else if (req == REQ_SAVE) {
            finishSave(uri);
        } else if (req == REQ_AUTH && authCall != null) {
            String call = authCall;
            authCall = null;
            try {
                giveToken(call, Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(data));
            } catch (ApiException e) {
                fail(call, explain(e));
            }
        }
    }

    /* ---- pictures shared from Pinterest and other apps ---- */

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        share(i);
    }

    @SuppressWarnings("deprecation")
    private void share(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
        String text = i.getStringExtra(Intent.EXTRA_TEXT);
        io.execute(() -> {
            String arg;
            try {
                String type = u == null ? null : getContentResolver().getType(u);
                if (u != null && "content".equals(u.getScheme()) && type != null && type.startsWith("image/")) {
                    try (InputStream in = getContentResolver().openInputStream(u)) {
                        arg = "{data:" + JSONObject.quote("data:" + type + ";base64," + Base64.encodeToString(read(in), Base64.NO_WRAP)) + "}";
                    }
                } else {
                    arg = "{text:" + JSONObject.quote(text == null ? "" : text) + "}";
                }
            } catch (Exception e) {
                arg = "{text:\"\"}";
            }
            // The page may still be starting, so keep trying for ten seconds.
            js("(function f(n,d){window.__shared?window.__shared(d):n&&setTimeout(function(){f(n-1,d)},200)})(50," + arg + ")");
        });
    }

    /* ---- S Pen ---- */

    private boolean penHeld, usedWhileHeld;
    private long heldSince;

    private void setHeld(boolean on, boolean touching) {
        if (on == penHeld) { if (touching) usedWhileHeld = true; return; }
        penHeld = on;
        js("window.__spenHeld=" + on);
        if (on) {
            heldSince = SystemClock.uptimeMillis();
            usedWhileHeld = touching;
        } else if (!usedWhileHeld && SystemClock.uptimeMillis() - heldSince < 600) {
            js("window.__spenClick&&window.__spenClick()");
        }
    }

    private static boolean button(MotionEvent e) {
        return (e.getButtonState() & (MotionEvent.BUTTON_STYLUS_PRIMARY | MotionEvent.BUTTON_SECONDARY)) != 0;
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getToolType(0) != MotionEvent.TOOL_TYPE_STYLUS) return super.dispatchTouchEvent(e);
        // With the button held, some Samsung tablets send their own codes: 211 down, 212 up, 213 move, 214 cancel.
        int a = e.getAction();
        if (a < 211 || a > 214) {
            setHeld(button(e), true);
            return super.dispatchTouchEvent(e);
        }
        setHeld(true, true);
        MotionEvent c = MotionEvent.obtain(e);
        c.setAction(a - 211);
        // 0 down, 1 up, 2 move and 3 cancel are Android's own codes, in the same order.
        boolean r = super.dispatchTouchEvent(c);
        c.recycle();
        return r;
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if (e.getToolType(0) == MotionEvent.TOOL_TYPE_STYLUS && e.getActionMasked() != MotionEvent.ACTION_HOVER_EXIT) setHeld(button(e), false);
        return super.dispatchGenericMotionEvent(e);
    }

    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.__back&&window.__back())", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (level >= TRIM_MEMORY_BACKGROUND) ai.rest();
    }

    @Override
    protected void onDestroy() {
        ai.close();
        io.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
