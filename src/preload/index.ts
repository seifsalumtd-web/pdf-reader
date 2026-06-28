import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  // ── PDF ──
  openPdf: (): Promise<{ name: string; path: string; data: Uint8Array } | null> =>
    ipcRenderer.invoke('pdf:open'),

  openPdfFromPath: (filePath: string): Promise<{ name: string; path: string; data: Uint8Array }> =>
    ipcRenderer.invoke('pdf:open-path', filePath),

  onPdfLoad: (cb: (payload: { name: string; path: string; data: Uint8Array }) => void) => {
    ipcRenderer.on('pdf:load', (_e, payload) => cb(payload))
  },

  // ── Library ──
  addFolder: (): Promise<string | null> =>
    ipcRenderer.invoke('library:add-folder'),

  scanFolder: (folderPath: string): Promise<Array<{ path: string; filename: string; size: number; folderPath: string; modifiedAt: number }>> =>
    ipcRenderer.invoke('library:scan', folderPath),

  // ── Storage ──
  loadData: (key: string): Promise<any> =>
    ipcRenderer.invoke('storage:load', key),

  saveData: (key: string, data: any): Promise<void> =>
    ipcRenderer.invoke('storage:save', key, data),

  // ── Menu events ──
  onMenuAction: (cb: (action: string) => void) => {
    const actions = ['menu:add-folder', 'menu:print', 'menu:toggle-sidebar', 'menu:search']
    for (const action of actions) {
      ipcRenderer.on(action, () => cb(action))
    }
  },

  // ── Shell ──
  openExternal: (url: string): Promise<void> =>
    ipcRenderer.invoke('shell:open-external', url),
})
