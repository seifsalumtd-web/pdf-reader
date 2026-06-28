import { createRequire } from 'module'
import path from 'path'
import fs from 'fs'
import { app } from 'electron'
// Type-only imports: erased at compile time, so Vite/Rollup never sees a
// static dependency on better-sqlite3. The runtime value is loaded below
// via createRequire, which the CJS plugin cannot statically trace.
import type { Database as DB } from 'better-sqlite3'
import type {
  Book, LibraryFolder, ReadingProgress, Bookmark, Note,
  GetBooksOptions, PaginatedBooks, DashboardStats, AppSettings,
  UpdateProgressData,
} from '../types/index.js'
import { SCHEMA } from './queries.js'

const _req = createRequire(import.meta.url)
const Database = _req('better-sqlite3') as typeof import('better-sqlite3')

let db: DB

export function initialize(): void {
  const userDataDir = app.getPath('userData')
  const dbPath = path.join(userDataDir, 'bookshelf.db')
  const thumbsDir = path.join(userDataDir, 'thumbnails')
  fs.mkdirSync(thumbsDir, { recursive: true })

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('synchronous = NORMAL')
  db.exec(SCHEMA)
  seedDefaults()
}

export function getThumbnailsDir(): string {
  return path.join(app.getPath('userData'), 'thumbnails')
}

function seedDefaults(): void {
  const upsert = db.prepare(
    `INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`
  )
  const defaults: [string, string][] = [
    ['theme',          'dark'],
    ['view_mode',      'grid'],
    ['sort_by',        'added_at'],
    ['books_per_page', '60'],
    ['auto_scan',      '1'],
  ]
  for (const [k, v] of defaults) upsert.run(k, v)
}

// ─── Library folders ─────────────────────────────────────────────────────────

export function getLibraryFolders(): LibraryFolder[] {
  return db.prepare('SELECT * FROM library_locations ORDER BY added_at DESC').all() as LibraryFolder[]
}

export function getLibraryFolder(id: number): LibraryFolder | undefined {
  return db.prepare('SELECT * FROM library_locations WHERE id = ?').get(id) as LibraryFolder | undefined
}

export function addLibraryFolder(folderPath: string): void {
  db.prepare(
    `INSERT OR IGNORE INTO library_locations (path) VALUES (?)`
  ).run(folderPath)
}

export function removeLibraryFolder(id: number): void {
  db.prepare('DELETE FROM library_locations WHERE id = ?').run(id)
}

export function touchFolderScan(folderPath: string): void {
  db.prepare(
    `UPDATE library_locations SET last_scan = CURRENT_TIMESTAMP WHERE path = ?`
  ).run(folderPath)
}

// ─── Books ───────────────────────────────────────────────────────────────────

export function getBooks(options: GetBooksOptions = {}): PaginatedBooks {
  const {
    search, format, status, favorite,
    sort = 'added_at', dir = 'desc',
    page = 1, limit = 60,
  } = options

  const allowed = new Set(['title','author','added_at','last_read_at','rating','percent'])
  const sortCol = allowed.has(sort) ? sort : 'added_at'
  const sortDir = dir === 'asc' ? 'ASC' : 'DESC'

  const conditions: string[] = []
  const params: unknown[] = []

  if (search) {
    conditions.push(`(b.title LIKE ? OR b.author LIKE ?)`)
    params.push(`%${search}%`, `%${search}%`)
  }
  if (format)   { conditions.push('b.format = ?');      params.push(format) }
  if (status)   { conditions.push('b.status = ?');      params.push(status) }
  if (favorite) { conditions.push('b.is_favorite = 1') }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const offset = (page - 1) * limit

  const baseQuery = `
    FROM books b
    LEFT JOIN reading_progress rp ON rp.book_id = b.id
    ${where}
  `

  const total = (db.prepare(`SELECT COUNT(*) as n ${baseQuery}`).get(...params) as { n: number }).n

  const sortExpr = sortCol === 'last_read_at'
    ? `rp.last_read_at`
    : sortCol === 'percent'
    ? `rp.percent`
    : `b.${sortCol}`

  const books = db.prepare(`
    SELECT b.*, rp.current_page, rp.cfi_position, rp.percent, rp.last_read_at, rp.total_time
    ${baseQuery}
    ORDER BY ${sortExpr} ${sortDir} NULLS LAST
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset) as Book[]

  return { books, total, page, pages: Math.ceil(total / limit) }
}

export function getBook(id: number): Book | undefined {
  return db.prepare(`
    SELECT b.*, rp.current_page, rp.cfi_position, rp.percent, rp.last_read_at, rp.total_time
    FROM books b
    LEFT JOIN reading_progress rp ON rp.book_id = b.id
    WHERE b.id = ?
  `).get(id) as Book | undefined
}

export function searchBooks(query: string): Book[] {
  return db.prepare(`
    SELECT b.*
    FROM books_fts f
    JOIN books b ON b.id = f.rowid
    WHERE books_fts MATCH ?
    ORDER BY rank
    LIMIT 100
  `).all(`${query}*`) as Book[]
}

export function insertBook(data: Partial<Book>): number {
  const info = db.prepare(`
    INSERT INTO books
      (title, author, description, format, file_path, file_size, cover_path, page_count,
       language, publisher, published_at, isbn)
    VALUES
      (@title, @author, @description, @format, @file_path, @file_size, @cover_path, @page_count,
       @language, @publisher, @published_at, @isbn)
    ON CONFLICT(file_path) DO UPDATE SET
      title        = excluded.title,
      author       = excluded.author,
      description  = excluded.description,
      cover_path   = COALESCE(excluded.cover_path, books.cover_path),
      page_count   = COALESCE(excluded.page_count, books.page_count),
      updated_at   = CURRENT_TIMESTAMP
  `).run({
    title: data.title ?? 'Unknown Title',
    author: data.author ?? 'Unknown Author',
    description: data.description ?? null,
    format: data.format ?? 'pdf',
    file_path: data.file_path ?? '',
    file_size: data.file_size ?? 0,
    cover_path: data.cover_path ?? null,
    page_count: data.page_count ?? null,
    language: data.language ?? null,
    publisher: data.publisher ?? null,
    published_at: data.published_at ?? null,
    isbn: data.isbn ?? null,
  })
  return Number(info.lastInsertRowid)
}

export function updateBook(id: number, data: Partial<Book>): void {
  const cols = Object.keys(data).filter(k => k !== 'id')
  if (!cols.length) return
  const set = cols.map(c => `${c} = @${c}`).join(', ')
  db.prepare(`UPDATE books SET ${set}, updated_at = CURRENT_TIMESTAMP WHERE id = @id`)
    .run({ id, ...data })
}

export function updateCoverPath(id: number, coverPath: string): void {
  db.prepare('UPDATE books SET cover_path = ? WHERE id = ?').run(coverPath, id)
}

export function updatePageCount(id: number, count: number): void {
  db.prepare('UPDATE books SET page_count = ? WHERE id = ?').run(count, id)
}

export function deleteBook(id: number): void {
  db.prepare('DELETE FROM books WHERE id = ?').run(id)
}

export function bookExistsByPath(filePath: string): boolean {
  const row = db.prepare('SELECT id FROM books WHERE file_path = ?').get(filePath)
  return !!row
}

export function getBookIdByPath(filePath: string): number | null {
  const row = db.prepare('SELECT id FROM books WHERE file_path = ?').get(filePath) as { id: number } | undefined
  return row?.id ?? null
}

export function deleteBooksInFolder(folderPath: string): void {
  const resolvedFolder = path.resolve(folderPath) + path.sep
  const books = db.prepare('SELECT id, file_path FROM books').all() as { id: number; file_path: string }[]
  const stmt = db.prepare('DELETE FROM books WHERE id = ?')
  for (const { id, file_path } of books) {
    if (path.resolve(file_path).startsWith(resolvedFolder)) {
      stmt.run(id)
    }
  }
}

export function toggleFavorite(id: number): void {
  db.prepare('UPDATE books SET is_favorite = 1 - is_favorite WHERE id = ?').run(id)
}

export function getAuthors(): string[] {
  return (db.prepare('SELECT DISTINCT author FROM books ORDER BY author').all() as { author: string }[])
    .map(r => r.author)
}

export function getFormats(): string[] {
  return (db.prepare('SELECT DISTINCT format FROM books ORDER BY format').all() as { format: string }[])
    .map(r => r.format)
}

// ─── Reading progress ─────────────────────────────────────────────────────────

export function getProgress(bookId: number): ReadingProgress | undefined {
  return db.prepare('SELECT * FROM reading_progress WHERE book_id = ?').get(bookId) as ReadingProgress | undefined
}

export function upsertProgress(bookId: number, data: UpdateProgressData): void {
  db.prepare(`
    INSERT INTO reading_progress (book_id, current_page, cfi_position, percent, last_read_at)
    VALUES (@book_id, @current_page, @cfi_position, @percent, CURRENT_TIMESTAMP)
    ON CONFLICT(book_id) DO UPDATE SET
      current_page  = COALESCE(@current_page, current_page),
      cfi_position  = COALESCE(@cfi_position, cfi_position),
      percent       = COALESCE(@percent, percent),
      last_read_at  = CURRENT_TIMESTAMP
  `).run({
    book_id:      bookId,
    current_page: data.current_page ?? null,
    cfi_position: data.cfi_position ?? null,
    percent:      data.percent ?? null,
  })

  if (data.status) {
    db.prepare('UPDATE books SET status = ? WHERE id = ?').run(data.status, bookId)
  } else if (data.percent != null && data.percent >= 98) {
    db.prepare(`UPDATE books SET status = 'finished' WHERE id = ?`).run(bookId)
  } else if (data.percent != null && data.percent > 0) {
    db.prepare(`UPDATE books SET status = 'reading' WHERE id = ? AND status = 'unread'`).run(bookId)
  }
}

export function getRecentlyRead(limit = 10): Book[] {
  return db.prepare(`
    SELECT b.*, rp.percent, rp.last_read_at
    FROM reading_progress rp
    JOIN books b ON b.id = rp.book_id
    WHERE rp.last_read_at IS NOT NULL
    ORDER BY rp.last_read_at DESC
    LIMIT ?
  `).all(limit) as Book[]
}

// ─── Reading sessions ─────────────────────────────────────────────────────────

export function startSession(bookId: number): number {
  const info = db.prepare(
    `INSERT INTO reading_sessions (book_id) VALUES (?)`
  ).run(bookId)
  return Number(info.lastInsertRowid)
}

export function endSession(sessionId: number, durationSecs: number, pagesRead: number): void {
  db.prepare(`
    UPDATE reading_sessions
    SET ended_at = CURRENT_TIMESTAMP, duration = ?, pages_read = ?
    WHERE id = ?
  `).run(durationSecs, pagesRead, sessionId)

  // Accumulate total reading time
  db.prepare(`
    UPDATE reading_progress
    SET total_time = COALESCE(total_time, 0) + ?
    WHERE book_id = (SELECT book_id FROM reading_sessions WHERE id = ?)
  `).run(durationSecs, sessionId)
}

// ─── Bookmarks ───────────────────────────────────────────────────────────────

export function getBookmarks(bookId: number): Bookmark[] {
  return db.prepare('SELECT * FROM bookmarks WHERE book_id = ? ORDER BY page ASC, created_at ASC').all(bookId) as Bookmark[]
}

export function addBookmark(data: Omit<Bookmark, 'id' | 'created_at'>): Bookmark {
  const info = db.prepare(
    `INSERT INTO bookmarks (book_id, page, cfi, label) VALUES (@book_id, @page, @cfi, @label)`
  ).run(data)
  return db.prepare('SELECT * FROM bookmarks WHERE id = ?').get(Number(info.lastInsertRowid)) as Bookmark
}

export function removeBookmark(id: number): void {
  db.prepare('DELETE FROM bookmarks WHERE id = ?').run(id)
}

// ─── Notes ───────────────────────────────────────────────────────────────────

export function getNotes(bookId: number): Note[] {
  return db.prepare('SELECT * FROM notes WHERE book_id = ? ORDER BY created_at DESC').all(bookId) as Note[]
}

export function addNote(data: Omit<Note, 'id' | 'created_at' | 'updated_at'>): Note {
  const info = db.prepare(`
    INSERT INTO notes (book_id, page, cfi, highlight, text) VALUES (@book_id, @page, @cfi, @highlight, @text)
  `).run(data)
  return db.prepare('SELECT * FROM notes WHERE id = ?').get(Number(info.lastInsertRowid)) as Note
}

export function updateNote(id: number, text: string): void {
  db.prepare('UPDATE notes SET text = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(text, id)
}

export function removeNote(id: number): void {
  db.prepare('DELETE FROM notes WHERE id = ?').run(id)
}

// ─── Settings ────────────────────────────────────────────────────────────────

export function getAllSettings(): AppSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
  return Object.fromEntries(rows.map(r => [r.key, r.value])) as unknown as AppSettings
}

export function getSetting(key: string): string | null {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
  return row?.value ?? null
}

export function setSetting(key: string, value: string): void {
  db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(key, value)
}

// ─── Dashboard stats ──────────────────────────────────────────────────────────

export function getStats(): DashboardStats {
  const counts = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'finished' THEN 1 ELSE 0 END) as finished,
      SUM(CASE WHEN status = 'reading'  THEN 1 ELSE 0 END) as reading,
      SUM(CASE WHEN status = 'unread'   THEN 1 ELSE 0 END) as unread
    FROM books
  `).get() as { total: number; finished: number; reading: number; unread: number }

  const timeRow = db.prepare(
    `SELECT COALESCE(SUM(total_time), 0) as total_time, COALESCE(SUM(pages_read), 0) as pages_read
     FROM reading_sessions`
  ).get() as { total_time: number; pages_read: number }

  const formats = db.prepare(
    `SELECT format, COUNT(*) as count FROM books GROUP BY format ORDER BY count DESC`
  ).all() as { format: string; count: number }[]

  const recently_read = getRecentlyRead(6)

  return { ...counts, ...timeRow, formats, recently_read }
}
