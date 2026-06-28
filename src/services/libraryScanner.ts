import path from 'path'
import fs from 'fs'
import * as db from '../database/index.js'
import { extractMetadata, extractCover } from './metadataExtractor.js'
import type { ScanProgress } from '../types/index.js'

const SUPPORTED = new Set(['.pdf', '.epub'])
const BATCH_SIZE = 20

export function getOrAddFile(filePath: string): number {
  const existing = db.getBookIdByPath(filePath)
  if (existing != null) return existing
  const ext = path.extname(filePath).toLowerCase()
  const stat = fs.statSync(filePath)
  return db.insertBook({
    title:     path.basename(filePath, ext).replace(/[_.\-]+/g, ' ').trim() || 'Untitled',
    format:    ext === '.epub' ? 'epub' : 'pdf',
    file_path: filePath,
    file_size: stat.size,
  })
}

let watcher: import('chokidar').FSWatcher | null = null

export async function scanFiles(
  filePaths: string[],
  onProgress?: (p: ScanProgress) => void,
): Promise<void> {
  const files = filePaths.filter(f => SUPPORTED.has(path.extname(f).toLowerCase()))
  const total = files.length
  let current = 0

  for (let i = 0; i < files.length; i += BATCH_SIZE) {
    const batch = files.slice(i, i + BATCH_SIZE)
    for (const file of batch) {
      current++
      onProgress?.({ current, total, file: path.basename(file) })
      if (!db.bookExistsByPath(file)) {
        await processFile(file)
      }
    }
    await sleep(0)
  }

  onProgress?.({ current: total, total, done: true })
}

export async function scanFolder(
  folderPath: string,
  onProgress?: (p: ScanProgress) => void,
): Promise<void> {
  const files = collectFiles(folderPath)
  const total = files.length
  let current = 0

  for (let i = 0; i < files.length; i += BATCH_SIZE) {
    const batch = files.slice(i, i + BATCH_SIZE)
    for (const file of batch) {
      current++
      onProgress?.({ current, total, file: path.basename(file) })
      if (!db.bookExistsByPath(file)) {
        await processFile(file)
      }
    }
    // Yield between batches to keep the event loop responsive
    await sleep(0)
  }

  onProgress?.({ current: total, total, done: true })
  db.touchFolderScan(folderPath)
}

async function processFile(filePath: string): Promise<void> {
  try {
    const meta = await extractMetadata(filePath)
    const bookId = db.insertBook(meta)
    const coverPath = await extractCover(filePath, bookId, meta as Record<string, unknown>)
    if (coverPath) db.updateCoverPath(bookId, coverPath)
  } catch (e) {
    console.error('[processFile] skipping', filePath, e)
  }
}

function collectFiles(dir: string): string[] {
  const results: string[] = []
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        results.push(...collectFiles(full))
      } else if (entry.isFile() && SUPPORTED.has(path.extname(entry.name).toLowerCase())) {
        results.push(full)
      }
    }
  } catch {
    // Skip inaccessible directories
  }
  return results
}

export function startWatching(
  onAdded:   (book: { id: number; title: string; file_path: string }) => void,
  onRemoved: (filePath: string) => void,
): void {
  const folders = db.getLibraryFolders().map(f => f.path)

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const chokidar = require('chokidar') as typeof import('chokidar')

  // Always create the watcher even with an empty folder list so that
  // addWatchPath() works correctly when the user adds the very first folder.
  watcher = chokidar.watch(folders, {
    ignoreInitial:  true,
    awaitWriteFinish: { stabilityThreshold: 2000, pollInterval: 200 },
    ignored: /(^|[/\\])\../,
  })

  watcher.on('add', async (filePath) => {
    if (!SUPPORTED.has(path.extname(filePath).toLowerCase())) return
    if (db.bookExistsByPath(filePath)) return
    try {
      const meta = await extractMetadata(filePath)
      const bookId = db.insertBook(meta)
      const coverPath = await extractCover(filePath, bookId, meta as Record<string, unknown>)
      if (coverPath) db.updateCoverPath(bookId, coverPath)
      const book = db.getBook(bookId)
      if (book) onAdded({ id: book.id, title: book.title, file_path: book.file_path })
    } catch { /* ignore */ }
  })

  watcher.on('unlink', (filePath) => {
    // Remove from DB so the record doesn't linger after the file is deleted
    const id = db.getBookIdByPath(filePath)
    if (id != null) db.deleteBook(id)
    onRemoved(filePath)
  })
}

export function addWatchPath(folderPath: string): void {
  watcher?.add(folderPath)
}

export function removeWatchPath(folderPath: string): void {
  watcher?.unwatch(folderPath)
}

export function stopWatching(): void {
  watcher?.close()
  watcher = null
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
