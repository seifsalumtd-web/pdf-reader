# PDF Reader — Complete Rebuild Blueprint

This document captures every decision, file, configuration, and code pattern needed to rebuild this application from scratch.  
Branch `additional-features`, commit `7b84b7c`.

---

## 1. Tech Stack

| Layer | Package | Version |
|-------|---------|---------|
| Runtime | Electron | ^31.7.7 |
| Build tool | electron-vite | ^3.1.0 |
| Bundler | Vite | ^6.3.5 |
| Language | TypeScript | ^5.7.3 |
| PDF engine | pdfjs-dist | ^3.11.174 |

---

## 2. Project Structure

```
PlayGround/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── scripts/
│   └── dev.mjs                  ← launcher that strips ELECTRON_RUN_AS_NODE
├── src/
│   ├── main/
│   │   ├── index.ts             ← Electron main process, IPC hub
│   │   ├── storage.ts           ← JSON read/write to userData
│   │   └── scanner.ts           ← recursive PDF folder scanner
│   ├── preload/
│   │   └── index.ts             ← contextBridge API exposed to renderer
│   └── renderer/
│       ├── index.html           ← app shell (sidebar + toolbar + viewer)
│       └── src/
│           ├── main.ts          ← all renderer logic (single file)
│           └── styles/
│               └── main.css     ← all styles, CSS custom properties theming
└── out/                         ← compiled output (git-ignored)
    ├── main/index.js
    ├── preload/index.mjs
    └── renderer/
        ├── index.html
        └── assets/
```

---

## 3. Configuration Files

### package.json
```json
{
  "name": "bookshelf",
  "version": "2.0.0",
  "type": "module",
  "main": "out/main/index.js",
  "scripts": {
    "dev":        "node scripts/dev.mjs",
    "start":      "node scripts/dev.mjs",
    "build":      "electron-vite build",
    "dist":       "npm run build && electron-builder",
    "typecheck":  "tsc --noEmit",
    "postinstall": "electron-rebuild -f -w better-sqlite3"
  },
  "dependencies": {
    "better-sqlite3": "^12.11.1",
    "chokidar":       "^3.6.0",
    "epub2":          "^3.0.2",
    "pdf-parse":      "^1.1.1"
  },
  "devDependencies": {
    "@electron/rebuild":       "^3.7.1",
    "@types/better-sqlite3":   "^7.6.12",
    "@types/node":             "^22.13.0",
    "electron":                "^31.0.0",
    "electron-builder":        "^25.1.8",
    "electron-vite":           "^3.1.0",
    "epubjs":                  "^0.3.93",
    "pdfjs-dist":              "^3.11.174",
    "typescript":              "^5.7.3",
    "vite":                    "^6.3.5"
  },
  "build": {
    "appId": "com.bookshelf.desktop",
    "productName": "Bookshelf",
    "asar": true,
    "asarUnpack": ["**/*.node"],
    "directories": { "output": "dist" },
    "files": ["out/**/*", "package.json"],
    "npmRebuild": true,
    "extraMetadata": { "main": "out/main/index.js" },
    "win":   { "target": "nsis" },
    "mac":   { "target": "dmg" },
    "linux": { "target": "AppImage" }
  }
}
```

### tsconfig.json
```json
{
  "compilerOptions": {
    "target":            "ES2022",
    "module":            "ESNext",
    "moduleResolution":  "bundler",
    "lib":               ["ES2022", "DOM", "DOM.Iterable"],
    "strict":            true,
    "skipLibCheck":      true,
    "esModuleInterop":   true,
    "resolveJsonModule": true,
    "sourceMap":         true,
    "types":             ["node"]
  },
  "include":  ["src/**/*"],
  "exclude":  ["node_modules", "out", "dist"]
}
```

### vite.config.ts
```typescript
import { defineConfig } from 'electron-vite'

export default defineConfig({
  renderer: {},
})
```
> Only `renderer: {}` is needed. electron-vite handles main/preload defaults.  
> Do NOT add preload rollup output overrides — they are ignored in v3.

### .gitignore
```
node_modules/
out/
dist/
*.node
.vite/
database/
.claude/
```

---

## 4. Critical Environment Gotchas

### A. ELECTRON_RUN_AS_NODE=1 (Windows / VSCode)

VSCode is an Electron app that sets `ELECTRON_RUN_AS_NODE=1` in its process environment. Every terminal inside VSCode inherits this. When Electron spawns with this variable set, it runs as plain Node.js — all Electron APIs (`app`, `BrowserWindow`, etc.) become undefined.

**Fix:** `scripts/dev.mjs` deletes the variable before spawning electron-vite:

```javascript
// scripts/dev.mjs
import { spawn } from 'node:child_process'

delete process.env.ELECTRON_RUN_AS_NODE

const proc = spawn('electron-vite', ['dev'], { stdio: 'inherit', shell: true })
proc.on('exit', (code) => process.exit(code ?? 0))
```

The `dev` and `start` npm scripts both call `node scripts/dev.mjs`.

### B. Preload must have `sandbox: false`

electron-vite 3 outputs the preload as `index.mjs` (ESM) when `"type":"module"` is set in package.json. Electron's sandboxed preload context cannot execute ESM imports — it throws:

```
SyntaxError: Cannot use import statement outside a module
```

**Fix:** Add `sandbox: false` to `BrowserWindow.webPreferences`. Electron 28+ supports ESM preloads when sandbox is disabled.

### C. CSP must allow `worker-src 'self'`

pdfjs-dist spawns a Web Worker. In dev mode Vite serves the worker from `http://localhost:PORT/@fs/...` (same origin, not a blob URL). The CSP must include `'self'` in `worker-src`:

```
worker-src 'self' blob:;
```

### D. Preload path uses `.mjs` extension

The built preload is at `out/preload/index.mjs` (ESM). The path in `BrowserWindow`:

```typescript
preload: join(__dirname, '../preload/index.mjs'),
```

---

## 5. Main Process (`src/main/index.ts`)

**Role:** Electron entry point. Creates BrowserWindow, registers all IPC handlers, builds the native menu.

**Key patterns:**
- Store `mainWin` reference globally so dialog always has a parent window.
- `import.meta.dirname` gives `__dirname` equivalent in ESM.
- Import `storage.ts` and `scanner.ts` as sibling modules (compiled together by electron-vite).

**Window config:**
```typescript
new BrowserWindow({
  width: 1400, height: 900, minWidth: 800, minHeight: 600,
  backgroundColor: '#0f0f0f',
  show: false,                          // show after ready-to-show
  webPreferences: {
    preload: join(__dirname, '../preload/index.mjs'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: false,                     // REQUIRED for ESM preload
  },
})
```

**IPC channels registered:**

| Channel | Direction | Purpose |
|---------|-----------|---------|
| `pdf:open` | handle | Open file dialog → return `{name, path, data}` |
| `pdf:open-path` | handle | Read PDF by absolute path → return `{name, path, data}` |
| `library:add-folder` | handle | Folder picker dialog → return path string |
| `library:scan` | handle | Scan directory recursively → return ScannedPDF[] |
| `storage:load` | handle | Read `userData/<key>.json` → return parsed object |
| `storage:save` | handle | Write `userData/<key>.json` |
| `shell:open-external` | handle | Open URL in browser |
| `pdf:load` | send → renderer | Menu "Open PDF" pushes file to renderer |
| `menu:add-folder` | send → renderer | Menu "Add Folder" triggers renderer handler |
| `menu:toggle-sidebar` | send → renderer | Menu shortcut |
| `menu:search` | send → renderer | Menu Ctrl+F |
| `menu:print` | send → renderer | Menu Ctrl+P |

---

## 6. Storage Module (`src/main/storage.ts`)

Reads/writes JSON files to Electron's userData directory (`app.getPath('userData')`).

```typescript
import { app } from 'electron'
import { join } from 'node:path'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const dataDir = app.getPath('userData')

export function load(key: string): any {
  try {
    const file = join(dataDir, `${key}.json`)
    if (!existsSync(file)) return null
    return JSON.parse(readFileSync(file, 'utf-8'))
  } catch { return null }
}

export function save(key: string, data: any): void {
  try {
    writeFileSync(join(dataDir, `${key}.json`), JSON.stringify(data), 'utf-8')
  } catch (e) { console.error('[storage]', e) }
}
```

**Storage keys used by the renderer:**

| Key | Type | Contents |
|-----|------|---------|
| `library` | `LibraryData` | Folders list + indexed PDF entries |
| `progress` | `Record<string, Progress>` | Per-file reading position |
| `bookmarks` | `Bookmark[]` | All bookmarks across all files |
| `recent` | `RecentFile[]` | Last 20 opened files |
| `settings` | `Settings` | Dark mode, sidebar state |
| `thumbnails` | `Record<string, string>` | path → base64 JPEG data URL |

**userData location on Windows:** `C:\Users\<name>\AppData\Roaming\bookshelf\`

---

## 7. Scanner Module (`src/main/scanner.ts`)

Recursively walks a directory and returns all `.pdf` files.

```typescript
export interface ScannedPDF {
  path: string; filename: string; size: number
  folderPath: string; modifiedAt: number
}

export function scanFolder(folderPath: string, depth = 0): ScannedPDF[]
```

- Max recursion depth: 8 levels
- Silently skips unreadable directories
- Returns `[]` if folder does not exist

---

## 8. Preload (`src/preload/index.ts`)

Exposes a typed `window.api` object via `contextBridge.exposeInMainWorld`.

```typescript
window.api = {
  openPdf():                    Promise<{name,path,data}|null>
  openPdfFromPath(path):        Promise<{name,path,data}>
  onPdfLoad(cb):                void   // receives push from main
  addFolder():                  Promise<string|null>
  scanFolder(path):             Promise<ScannedPDF[]>
  loadData(key):                Promise<any>
  saveData(key, data):          Promise<void>
  onMenuAction(cb):             void   // receives 'menu:*' actions
  openExternal(url):            Promise<void>
}
```

---

## 9. Data Structures (TypeScript)

```typescript
interface PDFEntry {
  id: string           // base64(path) truncated to 16 chars
  path: string         // absolute file path
  filename: string     // basename with extension
  title: string        // filename without .pdf
  size: number         // bytes
  pages: number        // 0 until opened
  folderPath: string   // parent library folder
  addedAt: number      // Date.now() timestamp
  lastOpened: number | null
  thumbnail: string | null  // base64 JPEG data URL
}

interface LibraryData {
  folders: string[]
  entries: PDFEntry[]
}

interface Progress {
  page: number
  scale: number
  scrollTop: number
  lastRead: number
}

interface Bookmark {
  id: string        // String(Date.now())
  pdfPath: string
  page: number
  label: string     // "Page N"
  createdAt: number
}

interface RecentFile {
  path: string
  title: string
  lastOpened: number
  page: number
}

interface Settings {
  darkMode: boolean
  sidebarOpen: boolean
  sidebarPanel: string   // 'library' | 'toc' | 'bookmarks' | 'recent'
  sidebarWidth: number   // unused currently, kept for future resize handle
}

interface Tab {
  id: number
  path: string
  name: string        // title without extension
  pdfDoc: any         // pdfjs PDFDocumentProxy
  currentPage: number
  scale: number
  rotation: number    // 0 | 90 | 180 | 270
}
```

---

## 10. HTML Layout

```
<body>
  <div id="app">                       ← flex row, 100vh

    <aside id="sidebar">               ← flex row, collapsible
      <div id="sidebar-rail">          ← 46px wide icon column
        .rail-btn[data-panel="library"]
        .rail-btn[data-panel="toc"]
        .rail-btn[data-panel="bookmarks"]
        .rail-btn[data-panel="recent"]
        #btn-collapse-sidebar
      </div>
      <div id="sidebar-content">       ← 260px wide panel column
        #panel-library.sidebar-panel.active
        #panel-toc.sidebar-panel
        #panel-bookmarks.sidebar-panel
        #panel-recent.sidebar-panel
      </div>
    </aside>

    <div id="main">                    ← flex column, flex:1
      <div id="toolbar">              ← 46px, Open + nav + zoom + tools
      <div id="tab-bar">              ← 34px, hidden when empty
      <div id="search-bar">           ← 38px, hidden by default
      <div id="content">              ← flex:1, remaining height
        <div id="welcome">            ← shown when no PDF open
        <div id="viewer">             ← shown when PDF open
          <canvas id="pdf-canvas">
        </div>
      </div>
    </div>

  </div>
</body>
```

**Sidebar collapse:**
- `#sidebar` has CSS `width: calc(46px + 260px)` normally
- Add class `.collapsed` → `width: 46px`, content fades out

---

## 11. CSS Theme System

All colors and sizes are CSS custom properties on `:root` (dark mode defaults).  
Light mode overrides are on `[data-theme='light']` applied to `<html>`.

```css
:root {
  --bg:        #0f0f0f;   /* page background */
  --bg2:       #161616;   /* sidebar background */
  --surface:   #1c1c1c;   /* toolbar, active tab, panels */
  --surface2:  #242424;   /* hover states */
  --border:    #2c2c2c;
  --text:      #e0e0e0;
  --dim:       #666;       /* secondary text, icons */
  --dim2:      #444;       /* disabled / placeholder */
  --accent:    #6c63ff;   /* purple, buttons, active indicators */
  --accent-h:  #8881ff;
  --danger:    #e55;
  --success:   #4caf50;
  --rail-w:    46px;
  --sidebar-w: 260px;
  --toolbar-h: 46px;
  --tabbar-h:  34px;
  --search-h:  38px;
}
```

Toggle theme by setting `document.documentElement.setAttribute('data-theme', 'dark'|'light')`.

---

## 12. Renderer Logic (`src/renderer/src/main.ts`)

Single file, organized into these sections:

1. **Imports & Types** — pdfjs setup, TypeScript interfaces
2. **State** — all mutable state at module level (library, tabs, etc.)
3. **DOM refs** — `const $ = (id) => document.getElementById(id)!`
4. **Persistence** — `loadAll()` / `saveLib()` / `saveProg()` etc.
5. **Theme** — `applyTheme()` / `toggleTheme()`
6. **Sidebar** — `applySidebar()` / `toggleSidebar()` / `showPanel(panel)`
7. **Tab management** — `renderTabBar()` / `activateTab()` / `closeTab()` / `showWelcome()`
8. **PDF loading** — `loadPdf(name, path, data)` — deduplicates by path, restores progress
9. **Page rendering** — `renderPage(num)` — uses pdfjs canvas rendering
10. **Zoom helpers** — `fitWidth()` / `fitPage()` / `setControls(on)`
11. **Table of Contents** — `loadTOC(pdfDoc)` / `buildTOCList()` — resolves PDF outline destinations
12. **In-document search** — `runSearch()` — scans `page.getTextContent()` across all pages
13. **Bookmarks** — `addBookmark()` / `renderBookmarks()`
14. **Recent files** — `addToRecent()` / `renderRecent()` / `renderWelcomeRecent()`
15. **Library** — `addFolder()` / `rescan()` / `renderLibrary()` / `sortedEntries()`
16. **Thumbnails** — lazy queue: `enqueueThumbnail()` → `processThumbQueue()` → `generateThumb()`
17. **Event handlers** — all `addEventListener` calls
18. **Init** — `async function init()` called at module end

**Thumbnail generation pattern:**
```
1. On library render: for each card with no thumbnail → enqueueThumbnail(path)
2. processThumbQueue(): pop one path, open PDF via IPC, render page 1 at scale=180/pageWidth
3. Export canvas as JPEG data URL, store in thumbnails[path]
4. Update card img in-place, call saveThumbs()
5. setTimeout(processThumbQueue, 100) — throttled to avoid blocking UI
```

**Tab deduplication:** `loadPdf` checks `tabs.find(t => t.path === path)` before creating a new tab. If the PDF is already open, it just activates that tab.

**Reading progress save:** Called from `renderPage()` (every navigation) and `closeTab()`. Saves `{page, scale, scrollTop, lastRead}` keyed by file path.

---

## 13. PDF.js Setup

```typescript
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
```

The `?url` Vite suffix resolves the worker file path at build time without bundling it inline. The worker is copied to `out/renderer/assets/` and referenced by URL.

**TOC destination resolution:**
```typescript
// item.dest can be a string (named dest) or an array
let dest = item.dest
if (typeof dest === 'string') dest = await pdfDoc.getDestination(dest)
// dest[0] is the page reference object
const pageIndex = await pdfDoc.getPageIndex(dest[0])  // 0-based
await renderPage(pageIndex + 1)
```

---

## 14. Keyboard Shortcuts

| Keys | Action |
|------|--------|
| Ctrl+O | Open PDF dialog |
| Ctrl+Shift+O | Add folder to library |
| Ctrl+F | Toggle in-document search |
| Ctrl+D | Bookmark current page |
| Ctrl+B | Toggle sidebar |
| Ctrl+= / Ctrl+- | Zoom in / out |
| F11 | Toggle fullscreen |
| ← / ↑ / PageUp | Previous page |
| → / ↓ / PageDown | Next page |
| Home / End | First / Last page |
| + / - | Zoom in / out |
| W | Fit to width |
| F | Fit to page |
| R | Rotate 90° clockwise |

---

## 15. Build & Run

```bash
# Install dependencies
npm install

# Development (hot reload)
npm run dev

# Production compile (output to out/)
npm run build

# Package installer (output to dist/)
npm run dist
```

### Why `npm run dev` needs `scripts/dev.mjs`
Direct `electron-vite dev` inherits `ELECTRON_RUN_AS_NODE=1` from VSCode's environment.  
The launcher script removes it before spawning, so Electron loads as a real app.

---

## 16. Rebuild Checklist

If starting from an empty `src/` folder, recreate in this order:

1. `package.json` — exact content from §3, includes `"type":"module"`
2. `tsconfig.json` — exact content from §3
3. `vite.config.ts` — single `renderer: {}` entry only
4. `.gitignore` — include `node_modules/`, `out/`, `dist/`, `.vite/`
5. `scripts/dev.mjs` — delete `ELECTRON_RUN_AS_NODE`, spawn `electron-vite dev`
6. `src/main/storage.ts` — userData JSON read/write
7. `src/main/scanner.ts` — recursive PDF folder walker
8. `src/main/index.ts` — BrowserWindow with `sandbox:false`, all IPC handlers
9. `src/preload/index.ts` — contextBridge with `window.api`
10. `src/renderer/index.html` — layout shell with all element IDs the renderer expects
11. `src/renderer/src/styles/main.css` — CSS variables, theme, all component styles
12. `src/renderer/src/main.ts` — complete renderer logic

Run `npm install` then `npm run dev`.

### Most common rebuild failures

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Cannot read properties of undefined (reading 'exports')` | `ELECTRON_RUN_AS_NODE=1` active | Use `scripts/dev.mjs` launcher |
| `SyntaxError: Cannot use import statement outside a module` in preload | `sandbox: true` default | Add `sandbox: false` to webPreferences |
| `Refused to create a worker` CSP error | `worker-src blob:` only | Change to `worker-src 'self' blob:` |
| `window.api is undefined` | Preload failed to load | Check preload path ends in `.mjs`, check sandbox setting |
| Dialog appears behind window or not at all | `dialog.showOpenDialog()` missing parent | Always pass `mainWin` as first argument |
| White screen / blank app | Renderer JS error | Add `webContents.on('console-message', ...)` to main to see renderer errors |
