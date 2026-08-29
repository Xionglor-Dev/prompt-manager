# PromptVault

A local-first prompt manager for saving, organizing, searching and reusing AI prompts.
Built with plain **HTML + CSS + vanilla JavaScript**; all data lives in your browser's `localStorage`.

## Run it

Open `index.html` in any modern browser. No build step, server, or dependencies.

## Desktop app (macOS / Windows / Linux)

The same web app is also packaged as a standalone desktop app with Electron.
Data is stored in the app's own profile (macOS: `~/Library/Application Support/PromptVault`),
separate from any browser.

### Install on macOS

1. Download `PromptVault-<version>-mac-arm64.dmg` (Apple Silicon) or `...-mac-x64.dmg` (Intel)
   from the [Releases](https://github.com/Xionglor-Dev/prompt-manager/releases) page.
2. Open the DMG and drag **PromptVault** into **Applications**.
3. The app is not notarized with Apple, so the first launch is blocked with
   *"Apple could not verify PromptVault is free of malware"*. Click **Done**, then go to
   **System Settings → Privacy & Security**, scroll down and click **Open Anyway**.
   This is only needed once.

   Alternatively, from Terminal: `xattr -dr com.apple.quarantine /Applications/PromptVault.app`

### Build it yourself

```sh
npm install
npm start          # run from source
npm run dist:mac   # build DMG + zip into dist/ (also dist:win, dist:linux)
```

Pushing a tag such as `v1.0.0` builds all three platforms in GitHub Actions and attaches
the installers to a GitHub Release (see `.github/workflows/release.yml`).

## Features

- Create / edit / delete prompts with title, description, category, platform, tags, notes and favorite flag
- Real-time search across title, description, content, tags, category and platform
- Filter by category or favorites; sort by newest, oldest, recently updated, A–Z, Z–A
- Grid and list views, light and dark themes (remembered between visits)
- Favorites and Recent (tracks when a prompt was last opened)
- Custom categories: create, rename, delete (prompts are moved to **Other**, never deleted)
- One-click copy with toast confirmation
- `{{variable}}` placeholders: fill them in from the detail view and copy the generated prompt without touching the saved one
- JSON backup export / import (`promptvault-backup-YYYY-MM-DD.json`)
- Keyboard shortcuts: `Ctrl/Cmd + K` focus search, `Ctrl/Cmd + N` new prompt, `Esc` close
- Responsive: desktop sidebar → tablet sidebar → mobile slide-out drawer

## Project structure

```
prompt-manager/
├── index.html
├── css/
│   ├── style.css        design tokens, reset, app shell layout
│   ├── components.css   buttons, inputs, cards, dialogs, menus, toasts…
│   └── responsive.css   tablet + mobile rules
├── js/
│   ├── storage.js       the only module that touches localStorage
│   ├── theme.js         light/dark theme (loaded early to avoid a flash)
│   ├── search.js        text matching
│   ├── filters.js       UI filter/sort state and the display pipeline
│   ├── prompts.js       DOM rendering for cards, detail view and variables
│   └── app.js           event wiring, dialogs, menus, toasts, import/export
└── assets/icons/        SVG icon sources (inlined as a sprite in index.html)
```

## Data

Stored under three `localStorage` keys: `promptVault_prompts`, `promptVault_categories`, `promptVault_settings`.
Because everything is local to this browser profile, clearing site data removes it — export a backup regularly
from **Settings → Export Backup**.
