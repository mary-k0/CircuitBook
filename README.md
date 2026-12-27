# CircuitBook

A tablet notebook for handwriting, study notes and circuits you can simulate on the page. Made for Samsung tablets with an S Pen. It works offline; only AI, Drive backup and the museum gallery need a connection.

## Install on the tablet

1. On the tablet, open this repository's **Releases** page and download `CircuitBook.apk`.
2. Open the file. Android asks once to allow installs from your browser.

New versions install over the old one and keep your notebooks, as long as the signing key below is set up first.

## Signing key (once, before the first install)

In Git Bash, from this folder:

    bash tools/make-signing-key.sh

It creates `CircuitBook-key` in your user folder. In the GitHub repository, open **Settings > Secrets and variables > Actions** and add two secrets:

| Secret | Contents of |
| --- | --- |
| `SIGNING_KEY` | `signing-key.txt` |
| `SIGNING_PASSWORD` | `password.txt` |

Back the folder up. Without the same key, a new version can only be installed after removing the app, which deletes its notebooks.

## Google Drive

Drive backup needs a free Google Cloud project, because Google only allows sign-in for apps it knows.

1. In [Google Cloud](https://console.cloud.google.com/), create a project and enable the **Google Drive API**.
2. Set up the OAuth consent screen (**Google Auth Platform**), choose **External**, and add your own Google address as a test user.
3. Under **Clients**, create an **Android** client with package name `app.circuitbook` and the fingerprint in `sha1.txt`.

Nothing has to be pasted into the app. It asks only for `drive.file`, so it can see just the files it created. If the app isn't registered yet, **Settings > Backup** can still save a backup file, including to Drive through Android's own save screen.

## AI

Choose one in **Settings > AI**:

- **On this tablet:** free and offline, in the Android app only. Download a Gemma 4 model (2.6 or 3.7 GB) once over Wi-Fi. It needs a 64-bit tablet with about 8 GB of memory. It runs with Google's [LiteRT-LM](https://github.com/google-ai-edge/LiteRT-LM), and both are under the Apache 2.0 licence.
- **Gemini or Claude:** paste your own API key. Keys stay on the device and are left out of backups. The provider bills usage to you.

## Develop

    npm install
    npx vite          # http://localhost:5199
    npx vitest run    # circuit solver tests
    npx vite build

The web app is in `src/`; `android/` is a small wrapper around it. Pushing to `main` builds the APK and publishes it as a release (`.github/workflows/build-apk.yml`).
