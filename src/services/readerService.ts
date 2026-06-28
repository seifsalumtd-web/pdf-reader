import path from 'path'
import fs from 'fs'
import * as db from '../database/index.js'
import type { BookInfo } from '../types/index.js'

export async function openBook(bookId: number): Promise<BookInfo> {
  const book = db.getBook(bookId)
  if (!book) throw new Error(`Book ${bookId} not found`)
  if (!fs.existsSync(book.file_path)) throw new Error(`File missing: ${book.file_path}`)

  const progress = db.getProgress(bookId) ?? null
  return { book, progress }
}

export function reportPageCount(bookId: number, count: number): void {
  const book = db.getBook(bookId)
  if (book && !book.page_count) {
    db.updatePageCount(bookId, count)
  }
}

export function saveCoverFromDataURL(bookId: number, dataURL: string): void {
  try {
    const match = dataURL.match(/^data:image\/(\w+);base64,(.+)$/)
    if (!match) return
    const [, ext, b64] = match
    const buffer  = Buffer.from(b64, 'base64')
    const outPath = path.join(db.getThumbnailsDir(), `${bookId}.${ext}`)
    fs.writeFileSync(outPath, buffer)
    db.updateCoverPath(bookId, outPath)
  } catch { /* ignore */ }
}
