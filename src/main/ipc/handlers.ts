import { ipcMain, dialog, shell, BrowserWindow } from 'electron'
import * as db from '../../database/index.js'
import * as libraryScanner from '../../services/libraryScanner.js'
import * as progressTracker from '../../services/progressTracker.js'
import * as readerService from '../../services/readerService.js'

function win(): BrowserWindow | null {
  return BrowserWindow.getAllWindows()[0] ?? null
}

export function registerHandlers(): void {

  // ── Library Folders ────────────────────────────────────────────────────────

  ipcMain.handle('library:get-folders', () => db.getLibraryFolders())

  ipcMain.handle('library:add-folder', async (_, folderPath?: string) => {
    if (!folderPath) {
      const w = win()
      const result = await dialog.showOpenDialog(w!, { properties: ['openDirectory'] })
      if (result.canceled) return null
      folderPath = result.filePaths[0]
    }
    db.addLibraryFolder(folderPath)
    libraryScanner.addWatchPath(folderPath)
    // Fire-and-forget scan; push progress to renderer
    libraryScanner.scanFolder(folderPath, (progress) => {
      win()?.webContents.send('library:scan-progress', progress)
    }).then(() => {
      win()?.webContents.send('library:scan-done')
    }).catch((err) => {
      console.error('[scan] folder scan failed:', err)
      win()?.webContents.send('library:scan-done')
    })
    return { path: folderPath }
  })

  ipcMain.handle('library:quick-open', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Books', extensions: ['pdf', 'epub'] }],
      title: 'Open PDF or EPUB',
    })
    if (result.canceled || !result.filePaths.length) return null

    const [first, ...rest] = result.filePaths
    const bookId = libraryScanner.getOrAddFile(first)

    // Enrich metadata for all selected files in background
    libraryScanner.scanFiles(result.filePaths).catch(console.error)

    // Add any extra selected files to library in background too
    if (rest.length > 0) {
      libraryScanner.scanFiles(rest, (p) => win()?.webContents.send('library:scan-progress', p))
        .then(() => win()?.webContents.send('library:scan-done'))
        .catch(console.error)
    }

    return { bookId }
  })

  ipcMain.handle('library:remove-folder', (_, id: number) => {
    const folder = db.getLibraryFolder(id)
    if (folder) {
      db.deleteBooksInFolder(folder.path)
      libraryScanner.removeWatchPath(folder.path)
    }
    db.removeLibraryFolder(id)
    return true
  })

  ipcMain.handle('library:rescan', async (_, folderId?: number) => {
    const folders = folderId
      ? [db.getLibraryFolder(folderId)].filter(Boolean)
      : db.getLibraryFolders()

    for (const folder of folders) {
      if (!folder) continue
      await libraryScanner.scanFolder(folder.path, (p) => {
        win()?.webContents.send('library:scan-progress', p)
      })
    }
    win()?.webContents.send('library:scan-done')
    return true
  })

  // ── Books ──────────────────────────────────────────────────────────────────

  ipcMain.handle('books:get-all',       (_, opts)        => db.getBooks(opts))
  ipcMain.handle('books:get-one',       (_, id: number)  => db.getBook(id) ?? null)
  ipcMain.handle('books:search',        (_, q: string)   => db.searchBooks(q))
  ipcMain.handle('books:toggle-favorite',(_, id: number) => { db.toggleFavorite(id) })
  ipcMain.handle('books:get-favorites', ()               => db.getBooks({ favorite: true }))
  ipcMain.handle('books:delete',        (_, id: number)  => { db.deleteBook(id); return true })
  ipcMain.handle('books:update',        (_, id, data)    => { db.updateBook(id, data); return true })
  ipcMain.handle('books:get-authors',   ()               => db.getAuthors())
  ipcMain.handle('books:get-formats',   ()               => db.getFormats())

  // ── Reader ─────────────────────────────────────────────────────────────────

  ipcMain.handle('reader:open',              (_, id: number)         => readerService.openBook(id))
  ipcMain.handle('reader:report-page-count', (_, id: number, n: number) => readerService.reportPageCount(id, n))
  ipcMain.handle('reader:save-cover',        (_, id: number, url: string) => readerService.saveCoverFromDataURL(id, url))

  // ── Progress ───────────────────────────────────────────────────────────────

  ipcMain.handle('progress:get',           (_, id: number)        => db.getProgress(id) ?? null)
  ipcMain.handle('progress:update',        (_, id: number, data)  => progressTracker.updateProgress(id, data))
  ipcMain.handle('progress:get-recent',    (_, limit?: number)    => db.getRecentlyRead(limit ?? 10))
  ipcMain.handle('progress:start-session', (_, id: number)        => progressTracker.startSession(id))
  ipcMain.handle('progress:end-session',   (_, id: number, data)  => progressTracker.endSession(id, data))

  // ── Bookmarks ──────────────────────────────────────────────────────────────

  ipcMain.handle('bookmarks:get',    (_, bookId: number)  => db.getBookmarks(bookId))
  ipcMain.handle('bookmarks:add',    (_, data)            => db.addBookmark(data))
  ipcMain.handle('bookmarks:remove', (_, id: number)      => { db.removeBookmark(id); return true })

  // ── Notes ──────────────────────────────────────────────────────────────────

  ipcMain.handle('notes:get',    (_, bookId: number)          => db.getNotes(bookId))
  ipcMain.handle('notes:add',    (_, data)                    => db.addNote(data))
  ipcMain.handle('notes:update', (_, id: number, d: { text: string }) => { db.updateNote(id, d.text); return true })
  ipcMain.handle('notes:remove', (_, id: number)              => { db.removeNote(id); return true })

  // ── Dashboard & Settings ───────────────────────────────────────────────────

  ipcMain.handle('dashboard:get-stats', ()                 => db.getStats())
  ipcMain.handle('settings:get-all',    ()                 => db.getAllSettings())
  ipcMain.handle('settings:get',        (_, key: string)   => db.getSetting(key))
  ipcMain.handle('settings:set',        (_, key, value)    => { db.setSetting(key, value); return true })

  // ── System ─────────────────────────────────────────────────────────────────

  ipcMain.handle('dialog:open-folder', async () => {
    const w = win()
    const result = await dialog.showOpenDialog(w!, { properties: ['openDirectory'] })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('shell:open-path', (_, filePath: string) => shell.openPath(filePath))
}
