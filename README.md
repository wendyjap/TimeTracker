# Ticktock — desktop time tracker

A one-page time tracker for freelance billing. Track time with a start/stop timer,
keep exact timestamps, and generate IDR invoices that you save as a PDF straight to
your drive. Everything is stored locally — no account, no server.

Built with **Electron + Vite + React**.

---

## Run it (development)

You need [Node.js](https://nodejs.org) 18+ installed.

```bash
cd app
npm install
npm run dev
```

This opens the app with hot-reload.

## Build installers

```bash
npm run dist:mac    # → release/Ticktock-1.0.0.dmg   (build on a Mac)
npm run dist:win    # → release/Ticktock Setup 1.0.0.exe  (build on Windows)
npm run dist        # installer for the OS you're currently on
```

> Cross-building (making a Windows .exe on a Mac, or vice-versa) is possible but
> fiddly — the simplest path is to run `dist:mac` on a Mac and `dist:win` on Windows,
> or just let GitHub Actions build both for you (see below).

The app icon is `build/icon.png` (1024×1024). electron-builder auto-generates the
platform formats (`.icns` / `.ico`) from it — replace that one file to rebrand.

---

## Build both installers automatically (GitHub Actions)

This repo includes `.github/workflows/build.yml`, which builds the macOS **and**
Windows installers on GitHub's runners — no Mac/PC of your own required.

> **Important:** the workflow expects this `app` folder to be the **root of your Git
> repository** (so `package.json` and `.github/` sit side by side). If you nest it
> deeper, move `.github/` to the repo root and add a `working-directory` to the steps.

Two ways to trigger it:

- **Manual:** push the repo to GitHub → **Actions** tab → *Build installers* → *Run
  workflow*. Download the `.dmg` / `.exe` from the run's **Artifacts**.
- **Tagged release:** create a version tag and push it —

  ```bash
  git tag v1.0.0
  git push origin v1.0.0
  ```

  This builds both installers and attaches them to a new **GitHub Release** automatically.

The apps are not code-signed, so the workflow disables signing
(`CSC_IDENTITY_AUTO_DISCOVERY: false`). Recipients click past the one-time
"unidentified developer" prompt on first launch.

---

## Where your data lives (and why it survives reinstalls)

All data is a single JSON file in the per-user app folder, **outside** the app bundle:

| OS      | Location                                                  |
| ------- | -------------------------------------------------------- |
| macOS   | `~/Library/Application Support/Ticktock/data.json`       |
| Windows | `%APPDATA%\Ticktock\data.json`                           |

Because it lives there and not inside the program, **uninstalling and reinstalling
Ticktock keeps your data** — it reappears automatically. (Windows' uninstaller asks
before deleting app data; if you say no, it stays.)

For extra safety or to move between machines, use **Settings → Backup & data**:

- **Export backup…** writes a portable `.json` copy wherever you choose.
- **Restore backup…** loads one back in (replaces current data).
- **Show data file** opens the folder above in your file manager.

---

## Project structure

```
app/
├─ package.json              # scripts + electron-builder config
├─ electron.vite.config.mjs  # main / preload / renderer build config
├─ build/icon.png            # app icon (auto-converted to .icns / .ico)
├─ .github/workflows/build.yml  # CI: build mac + win installers
└─ src/
   ├─ main/index.js          # main process: window, data.json IO, PDF save dialog
   ├─ preload/index.js       # contextBridge → window.api
   └─ renderer/
      ├─ index.html
      └─ src/
         ├─ main.jsx         # React entry
         ├─ App.jsx          # app shell + state, IPC persistence
         ├─ components.jsx   # TimerBar, entries, Settings
         ├─ Invoice.jsx      # invoice modal + PDF HTML builder
         ├─ icons.jsx        # inline SVG icons
         ├─ lib.js           # pure helpers (time, money, rounding)
         ├─ seed.js          # first-run sample data + migration
         └─ styles.css
```

## How the PDF is made

The renderer builds a self-contained invoice HTML string and hands it to the main
process (`invoice:save`). Main opens a native **Save** dialog, renders the HTML in a
hidden window, calls `webContents.printToPDF()` (A4), and writes the bytes to your
chosen file. No print dialog, no browser.
