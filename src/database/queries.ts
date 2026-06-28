export const SCHEMA = /* sql */ `
CREATE TABLE IF NOT EXISTS books (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT    NOT NULL DEFAULT 'Unknown Title',
  author       TEXT    NOT NULL DEFAULT 'Unknown Author',
  description  TEXT,
  format       TEXT    NOT NULL CHECK(format IN ('pdf','epub')),
  file_path    TEXT    NOT NULL UNIQUE,
  file_size    INTEGER NOT NULL DEFAULT 0,
  cover_path   TEXT,
  page_count   INTEGER,
  language     TEXT,
  publisher    TEXT,
  published_at TEXT,
  isbn         TEXT,
  tags         TEXT,
  rating       INTEGER CHECK(rating BETWEEN 1 AND 5),
  status       TEXT    NOT NULL DEFAULT 'unread' CHECK(status IN ('unread','reading','finished')),
  is_favorite  INTEGER NOT NULL DEFAULT 0,
  added_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS library_locations (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  path      TEXT    NOT NULL UNIQUE,
  added_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_scan TEXT
);

CREATE TABLE IF NOT EXISTS reading_progress (
  book_id      INTEGER PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
  current_page INTEGER,
  cfi_position TEXT,
  percent      REAL,
  last_read_at TEXT,
  total_time   INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reading_sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  started_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at   TEXT,
  duration   INTEGER,
  pages_read INTEGER
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  page       INTEGER,
  cfi        TEXT,
  label      TEXT    NOT NULL DEFAULT '',
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  page       INTEGER,
  cfi        TEXT,
  highlight  TEXT,
  text       TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_books_status    ON books(status);
CREATE INDEX IF NOT EXISTS idx_books_format    ON books(format);
CREATE INDEX IF NOT EXISTS idx_books_favorite  ON books(is_favorite);
CREATE INDEX IF NOT EXISTS idx_books_author    ON books(author COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_progress_last   ON reading_progress(last_read_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_book   ON reading_sessions(book_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_book  ON bookmarks(book_id);
CREATE INDEX IF NOT EXISTS idx_notes_book      ON notes(book_id);

-- FTS5 full-text search
CREATE VIRTUAL TABLE IF NOT EXISTS books_fts USING fts5(
  title, author, description,
  content='books',
  content_rowid='id'
);

-- Keep FTS in sync
CREATE TRIGGER IF NOT EXISTS books_ai AFTER INSERT ON books BEGIN
  INSERT INTO books_fts(rowid, title, author, description)
  VALUES (new.id, new.title, new.author, new.description);
END;

CREATE TRIGGER IF NOT EXISTS books_au AFTER UPDATE ON books BEGIN
  INSERT INTO books_fts(books_fts, rowid, title, author, description)
  VALUES ('delete', old.id, old.title, old.author, old.description);
  INSERT INTO books_fts(rowid, title, author, description)
  VALUES (new.id, new.title, new.author, new.description);
END;

CREATE TRIGGER IF NOT EXISTS books_ad AFTER DELETE ON books BEGIN
  INSERT INTO books_fts(books_fts, rowid, title, author, description)
  VALUES ('delete', old.id, old.title, old.author, old.description);
END;
`
