import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  // Toolbar button: open file dialog, main process reads file and returns data
  openPdf: (): Promise<{ name: string; data: Uint8Array } | null> =>
    ipcRenderer.invoke('pdf:open'),

  // File menu / keyboard shortcut: main pushes loaded data to renderer
  onPdfLoad: (cb: (payload: { name: string; data: Uint8Array }) => void) => {
    ipcRenderer.on('pdf:load', (_event, payload) => cb(payload))
  },
})
