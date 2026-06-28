import { app, BrowserWindow, ipcMain, dialog, Menu, shell } from 'electron'
import { join, basename } from 'node:path'
import { readFileSync } from 'node:fs'
import { load, save } from './storage.js'
import { scanFolder } from './scanner.js'

const __dirname = import.meta.dirname

let mainWin: BrowserWindow | null = null

async function openPdfDialog(): Promise<void> {
  const win = mainWin ?? BrowserWindow.getFocusedWindow()
  if (!win) return
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Open PDF',
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
    properties: ['openFile'],
  })
  if (canceled || !filePaths.length) return
  const filePath = filePaths[0]
  const data = readFileSync(filePath)
  win.webContents.send('pdf:load', { name: basename(filePath), path: filePath, data: new Uint8Array(data) })
}

function buildMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'Open PDF…', accelerator: 'CmdOrCtrl+O', click: () => openPdfDialog() },
        { label: 'Add Folder to Library…', accelerator: 'CmdOrCtrl+Shift+O', click: () => mainWin?.webContents.send('menu:add-folder') },
        { type: 'separator' },
        { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: () => mainWin?.webContents.send('menu:print') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Toggle Sidebar', accelerator: 'CmdOrCtrl+B', click: () => mainWin?.webContents.send('menu:toggle-sidebar') },
        { label: 'Search in Document', accelerator: 'CmdOrCtrl+F', click: () => mainWin?.webContents.send('menu:search') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function createWindow(): void {
  const iconPath = join(__dirname, '../../resources/icon.ico')
  mainWin = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#0f0f0f',
    show: false,
    icon: iconPath,
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWin.once('ready-to-show', () => mainWin!.show())
  mainWin.on('closed', () => { mainWin = null })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    mainWin.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWin.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  buildMenu()

  // ── PDF open dialog (toolbar button) ──
  ipcMain.handle('pdf:open', async () => {
    const win = mainWin ?? BrowserWindow.getFocusedWindow()
    if (!win) return null
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Open PDF',
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
      properties: ['openFile'],
    })
    if (canceled || !filePaths.length) return null
    const filePath = filePaths[0]
    const data = readFileSync(filePath)
    return { name: basename(filePath), path: filePath, data: new Uint8Array(data) }
  })

  // ── Open PDF by known path (from library / recent) ──
  ipcMain.handle('pdf:open-path', (_e, filePath: string) => {
    const data = readFileSync(filePath)
    return { name: basename(filePath), path: filePath, data: new Uint8Array(data) }
  })

  // ── Library: folder picker ──
  ipcMain.handle('library:add-folder', async () => {
    const win = mainWin ?? BrowserWindow.getFocusedWindow()
    if (!win) return null
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Add Folder to Library',
      properties: ['openDirectory'],
    })
    return canceled || !filePaths.length ? null : filePaths[0]
  })

  // ── Library: scan folder for PDFs ──
  ipcMain.handle('library:scan', (_e, folderPath: string) => scanFolder(folderPath))

  // ── Persistent storage ──
  ipcMain.handle('storage:load', (_e, key: string) => load(key))
  ipcMain.handle('storage:save', (_e, key: string, data: any) => save(key, data))

  // ── Shell ──
  ipcMain.handle('shell:open-external', (_e, url: string) => shell.openExternal(url))

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
