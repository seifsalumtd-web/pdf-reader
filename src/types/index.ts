// ─── Database row types ──────────────────────────────────────────────────────

export interface Book {
  id:           number
  title:        string
  author:       string
  description:  string | null
  format:       'pdf' | 'epub'
  file_path:    string
  file_size:    number
  cover_path:   string | null
  page_count:   number | null
  language:     string | null
  publisher:    string | null
  published_at: string | null
  isbn:         string | null
  tags:         string | null
  rating:       number | null
  status:       'unread' | 'reading' | 'finished'
  is_favorite:  number   // SQLite boolean (0|1)
  added_at:     string
  updated_at:   string
}

export interface LibraryFolder {
  id:         number
  path:       string
  added_at:   string
  last_scan:  string | null
}

export interface ReadingProgress {
  book_id:      number
  current_page: number | null
  cfi_position: string | null
  percent:      number | null
  last_read_at: string | null
  total_time:   number | null
}

export interface ReadingSession {
  id:           number
  book_id:      number
  started_at:   string
  ended_at:     string | null
  duration:     number | null
  pages_read:   number | null
}

export interface Bookmark {
  id:         number
  book_id:    number
  page:       number | null
  cfi:        string | null
  label:      string
  created_at: string
}

export interface Note {
  id:           number
  book_id:      number
  page:         number | null
  cfi:          string | null
  highlight:    string | null
  text:         string
  created_at:   string
  updated_at:   string
}

export interface AppSetting {
  key:   string
  value: string
}

// ─── Service / IPC payload types ────────────────────────────────────────────

export interface GetBooksOptions {
  search?:   string
  format?:   string
  status?:   string
  favorite?: boolean
  sort?:     'title' | 'author' | 'added_at' | 'last_read_at' | 'rating' | 'percent'
  dir?:      'asc' | 'desc'
  page?:     number
  limit?:    number
}

export interface PaginatedBooks {
  books: Book[]
  total: number
  page:  number
  pages: number
}

export interface UpdateProgressData {
  current_page?: number
  cfi_position?: string
  percent?:      number
  status?:       'unread' | 'reading' | 'finished'
}

export interface BookInfo {
  book:     Book
  progress: ReadingProgress | null
}

export interface ScanProgress {
  current: number
  total:   number
  file?:   string
  done?:   boolean
}

export interface DashboardStats {
  total:        number
  finished:     number
  reading:      number
  unread:       number
  total_time:   number
  pages_read:   number
  formats:      { format: string; count: number }[]
  recently_read: Book[]
}

export interface AppSettings {
  theme:          string
  view_mode:      string
  sort_by:        string
  books_per_page: string
  auto_scan:      string
}

// ─── Renderer-side window.api type ──────────────────────────────────────────

export interface ElectronAPI {
  library: {
    getFolders():                          Promise<LibraryFolder[]>
    addFolder(path?: string):              Promise<{ path: string } | null>
    quickOpen():                           Promise<{ bookId: number } | null>
    removeFolder(id: number):              Promise<boolean>
    rescan(folderId?: number):             Promise<boolean>
    onScanProgress(cb: (p: ScanProgress) => void): void
    onScanDone(cb: () => void):            void
    onBookAdded(cb: (book: Book) => void): void
    onBookRemoved(cb: (fp: string) => void): void
  }
  books: {
    getAll(options?: GetBooksOptions):     Promise<PaginatedBooks>
    getOne(id: number):                    Promise<Book | null>
    search(query: string):                 Promise<Book[]>
    toggleFavorite(id: number):            Promise<void>
    getFavorites():                        Promise<PaginatedBooks>
    delete(id: number):                    Promise<boolean>
    update(id: number, data: Partial<Book>): Promise<boolean>
    getAuthors():                          Promise<string[]>
    getFormats():                          Promise<string[]>
  }
  reader: {
    open(bookId: number):                  Promise<BookInfo>
    reportPageCount(bookId: number, count: number): Promise<void>
    saveCover(bookId: number, dataURL: string): Promise<void>
  }
  progress: {
    get(bookId: number):                   Promise<ReadingProgress | null>
    update(bookId: number, data: UpdateProgressData): Promise<void>
    getRecent(limit?: number):             Promise<Book[]>
    startSession(bookId: number):          Promise<void>
    endSession(bookId: number, data: UpdateProgressData): Promise<void>
  }
  bookmarks: {
    get(bookId: number):                   Promise<Bookmark[]>
    add(data: Omit<Bookmark, 'id' | 'created_at'>): Promise<Bookmark>
    remove(id: number):                    Promise<boolean>
  }
  notes: {
    get(bookId: number):                   Promise<Note[]>
    add(data: Omit<Note, 'id' | 'created_at' | 'updated_at'>): Promise<Note>
    update(id: number, data: { text: string }): Promise<boolean>
    remove(id: number):                    Promise<boolean>
  }
  dashboard: {
    getStats():                            Promise<DashboardStats>
  }
  settings: {
    getAll():                              Promise<AppSettings>
    get(key: string):                      Promise<string | null>
    set(key: string, value: string):       Promise<boolean>
  }
  system: {
    openFolder():                          Promise<string | null>
    openPath(filePath: string):            Promise<void>
  }
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
