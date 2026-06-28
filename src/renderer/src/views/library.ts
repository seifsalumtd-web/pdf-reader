import {
  escapeHtml, coverUrl, formatDate, formatRelativeDate,
  formatFileSize, formatProgress, statusBadgeClass, statusLabel,
  formatIcon, debounce,
} from '../utils.js'
import type { Book, PaginatedBooks, GetBooksOptions } from '../../../types/index.js'

interface LibraryState {
  search:    string
  format:    string
  status:    string
  favorite:  boolean
  sort:      string
  dir:       'asc' | 'desc'
  viewMode:  'grid' | 'list'
  page:      number
  limit:     number
  selected:  number | null
}

const state: LibraryState = {
  search:   '',
  format:   '',
  status:   '',
  favorite: false,
  sort:     'added_at',
  dir:      'desc',
  viewMode: 'grid',
  page:     1,
  limit:    60,
  selected: null,
}

export const Library = {
  init(): void {
    window.api.settings.getAll().then(s => {
      state.viewMode = (s.view_mode as 'grid' | 'list') ?? 'grid'
      state.sort     = s.sort_by ?? 'added_at'
      state.limit    = Number(s.books_per_page) || 60
    })
  },

  setState(patch: Partial<LibraryState>, resetPage = true): void {
    Object.assign(state, patch)
    if (resetPage) state.page = 1
    this.render()
  },

  setViewMode(mode: 'grid' | 'list'): void {
    state.viewMode = mode
    window.api.settings.set('view_mode', mode)
    this.render()
  },

  setSort(sort: string): void {
    if (state.sort === sort) {
      state.dir = state.dir === 'asc' ? 'desc' : 'asc'
    } else {
      state.sort = sort
      state.dir  = 'desc'
    }
    this.render()
  },

  async render(): Promise<void> {
    const grid = document.getElementById('library-grid')!
    grid.innerHTML = '<div class="empty-state"><div class="spinner spinner-md"></div></div>'

    const opts: GetBooksOptions = {
      search:   state.search   || undefined,
      format:   state.format   || undefined,
      status:   state.status   || undefined,
      favorite: state.favorite || undefined,
      sort:     state.sort as GetBooksOptions['sort'],
      dir:      state.dir,
      page:     state.page,
      limit:    state.limit,
    }

    let result: PaginatedBooks
    if (state.search) {
      const books = await window.api.books.search(state.search)
      result = { books, total: books.length, page: 1, pages: 1 }
    } else {
      result = await window.api.books.getAll(opts)
    }

    const { books, total, page, pages } = result
    updateCounts(total)

    if (!books.length) {
      grid.innerHTML = emptyState()
      return
    }

    const html = state.viewMode === 'grid'
      ? `<div class="book-grid">${books.map(gridCard).join('')}</div>`
      : `<div class="book-list">${books.map(listItem).join('')}</div>`

    const paginationHtml = pages > 1 ? paginationBar(page, pages) : ''

    grid.innerHTML = html + paginationHtml

    // Restore selected highlight
    if (state.selected) {
      document.querySelector(`[data-book-id="${state.selected}"]`)?.classList.add('selected')
    }
  },

  async showDetail(bookId: number): Promise<void> {
    state.selected = bookId
    document.querySelectorAll('.book-card.selected, .book-list-item.selected')
      .forEach(el => el.classList.remove('selected'))
    document.querySelector(`[data-book-id="${bookId}"]`)?.classList.add('selected')

    const panel = document.getElementById('detail-panel')!
    panel.classList.add('open')
    panel.innerHTML = '<div class="empty-state"><div class="spinner spinner-md"></div></div>'

    const [book, progress, bookmarks, notes] = await Promise.all([
      window.api.books.getOne(bookId),
      window.api.progress.get(bookId),
      window.api.bookmarks.get(bookId),
      window.api.notes.get(bookId),
    ])

    if (!book) { panel.innerHTML = ''; return }

    const pct = progress?.percent ?? 0

    panel.innerHTML = `
      <img class="detail-cover" src="${coverUrl(book.id)}" alt="${escapeHtml(book.title)}">
      <div class="detail-body">
        <div class="detail-title">${escapeHtml(book.title)}</div>
        <div class="detail-author">${escapeHtml(book.author)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="badge badge-${book.format}">${book.format.toUpperCase()}</span>
          <span class="${statusBadgeClass(book.status)}">${statusLabel(book.status)}</span>
          ${book.is_favorite ? '<span class="badge" style="color:#f59e0b;">★ Favorite</span>' : ''}
        </div>

        ${pct > 0 ? `
          <div style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--color-text-3);margin-bottom:4px;">
              <span>Progress</span><span>${formatProgress(pct)}</span>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
        ` : ''}

        <div style="display:flex;gap:6px;margin-bottom:12px;">
          <button type="button" class="btn btn-primary" style="flex:1;" onclick="openBook(${book.id})">Open</button>
          <button type="button" class="btn btn-icon" onclick="Library.toggleFavorite(event,${book.id})"
                  aria-label="${book.is_favorite ? 'Unfavorite' : 'Favorite'}">${book.is_favorite ? '★' : '☆'}</button>
        </div>

        <div class="detail-tabs">
          <button type="button" class="detail-tab active" onclick="Library.switchTab(event,'info')" aria-label="Info tab">Info</button>
          <button type="button" class="detail-tab" onclick="Library.switchTab(event,'bookmarks')" aria-label="Bookmarks tab">Bookmarks</button>
          <button type="button" class="detail-tab" onclick="Library.switchTab(event,'notes')" aria-label="Notes tab">Notes</button>
        </div>

        <div id="detail-tab-info">
          ${infoRows([
            ['Format',   book.format.toUpperCase()],
            ['Size',     formatFileSize(book.file_size)],
            ['Pages',    book.page_count ? String(book.page_count) : '—'],
            ['Language', book.language ?? '—'],
            ['Publisher',book.publisher ?? '—'],
            ['ISBN',     book.isbn ?? '—'],
            ['Added',    formatDate(book.added_at)],
            ['Last read',formatRelativeDate(progress?.last_read_at)],
          ])}
        </div>

        <div id="detail-tab-bookmarks" style="display:none;">
          ${bookmarks.length
            ? bookmarks.map(b => `
                <div style="padding:6px 0;border-bottom:1px solid var(--color-border);font-size:12px;">
                  <div style="color:var(--color-text-2);">${escapeHtml(b.label || 'Bookmark')}</div>
                  <div style="color:var(--color-text-3);">Page ${b.page ?? '?'}</div>
                </div>
              `).join('')
            : '<p style="font-size:12px;color:var(--color-text-3);padding:8px 0;">No bookmarks yet.</p>'
          }
        </div>

        <div id="detail-tab-notes" style="display:none;">
          ${notes.length
            ? notes.map(n => `
                <div style="padding:6px 0;border-bottom:1px solid var(--color-border);font-size:12px;">
                  ${n.highlight ? `<div style="color:#e3b341;font-style:italic;margin-bottom:3px;">"${escapeHtml(n.highlight)}"</div>` : ''}
                  <div style="color:var(--color-text-2);">${escapeHtml(n.text)}</div>
                </div>
              `).join('')
            : '<p style="font-size:12px;color:var(--color-text-3);padding:8px 0;">No notes yet.</p>'
          }
        </div>
      </div>
    `
  },

  switchTab(e: Event, tab: string): void {
    const panel = document.getElementById('detail-panel')!
    panel.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'))
    ;(e.currentTarget as HTMLElement).classList.add('active')
    ;['info','bookmarks','notes'].forEach(t => {
      const el = document.getElementById(`detail-tab-${t}`)
      if (el) el.style.display = t === tab ? '' : 'none'
    })
  },

  async toggleFavorite(e: Event, bookId: number): Promise<void> {
    e.stopPropagation()
    await window.api.books.toggleFavorite(bookId)
    await this.render()
    if (state.selected === bookId) await this.showDetail(bookId)
  },

  closeDetail(): void {
    state.selected = null
    document.getElementById('detail-panel')!.classList.remove('open')
    document.querySelectorAll('.book-card.selected, .book-list-item.selected')
      .forEach(el => el.classList.remove('selected'))
  },

  goPage(p: number): void {
    state.page = p
    this.render()
  },

  async addFolder(): Promise<void> {
    const result = await window.api.library.addFolder()
    if (result) {
      ;(window as Window & { toast?: (m: string, t: string) => void }).toast?.(
        'Folder added — scanning for books…', 'info'
      )
    }
  },

  async openFile(): Promise<void> {
    try {
      const result = await window.api.library.quickOpen()
      if (!result) return
      const reader = (window as Window & { Reader?: { open(id: number): Promise<void> } }).Reader
      await reader?.open(result.bookId)
    } catch (e) {
      console.error('[openFile]', e)
      ;(window as Window & { toast?: (m: string, t: string) => void }).toast?.(
        'Failed to open file', 'error'
      )
    }
  },

  handleSearch: debounce((q: string) => {
    Library.setState({ search: q })
  }, 300),
}

// ── Card renderers ─────────────────────────────────────────────────────────

function gridCard(book: Book & { percent?: number }): string {
  const pct = book.percent ?? 0
  return `
    <div class="book-card" data-book-id="${book.id}"
         onclick="Library.showDetail(${book.id})" role="button" tabindex="0"
         aria-label="${escapeHtml(book.title)}">
      <div class="status-dot ${book.status}" title="${statusLabel(book.status)}"></div>
      <button type="button" class="fav-btn ${book.is_favorite ? 'active' : ''}"
              onclick="Library.toggleFavorite(event,${book.id})"
              aria-label="${book.is_favorite ? 'Unfavorite' : 'Favorite'} ${escapeHtml(book.title)}">
        ${book.is_favorite ? '★' : '☆'}
      </button>
      <img class="book-cover" src="${coverUrl(book.id)}" alt="" loading="lazy">
      <div class="book-card-body">
        <div class="book-card-title">${escapeHtml(book.title)}</div>
        <div class="book-card-author">${escapeHtml(book.author)}</div>
        <div class="book-card-progress">
          <div class="book-card-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    </div>
  `
}

function listItem(book: Book & { percent?: number }): string {
  const pct = book.percent ?? 0
  return `
    <div class="book-list-item" data-book-id="${book.id}"
         onclick="Library.showDetail(${book.id})" role="button" tabindex="0">
      <img class="book-list-cover" src="${coverUrl(book.id)}" alt="" loading="lazy">
      <div class="book-list-info">
        <div class="book-list-title">${escapeHtml(book.title)}</div>
        <div class="book-list-author">${escapeHtml(book.author)}</div>
        <div class="book-list-meta">
          <span class="badge badge-${book.format}" style="font-size:10px;">${book.format.toUpperCase()}</span>
          <span class="${statusBadgeClass(book.status)}" style="font-size:10px;">${statusLabel(book.status)}</span>
          ${pct > 0 ? `<span style="font-size:11px;color:var(--color-text-3);">${formatProgress(pct)}</span>` : ''}
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-icon" onclick="openBook(${book.id});event.stopPropagation();"
              aria-label="Open ${escapeHtml(book.title)}">▶</button>
    </div>
  `
}

function emptyState(): string {
  return `
    <div class="empty-state">
      <div class="empty-icon">📚</div>
      <div class="empty-title">No books found</div>
      <div class="empty-desc">Add a folder containing PDF or EPUB files to get started.</div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" onclick="Library.openFile()">Open PDF / EPUB</button>
        <button type="button" class="btn" onclick="Library.addFolder()">Add Folder</button>
      </div>
    </div>
  `
}

function infoRows(rows: [string, string][]): string {
  return rows.map(([label, value]) => `
    <div class="setting-row" style="padding:6px 0;">
      <span style="font-size:12px;color:var(--color-text-3);">${escapeHtml(label)}</span>
      <span style="font-size:12px;color:var(--color-text-2);text-align:right;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(value)}</span>
    </div>
  `).join('')
}

function paginationBar(page: number, pages: number): string {
  return `
    <div class="pagination">
      <button type="button" class="btn btn-ghost btn-icon" onclick="Library.goPage(${page-1})"
              ${page <= 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>
      <span class="page-info">Page ${page} of ${pages}</span>
      <button type="button" class="btn btn-ghost btn-icon" onclick="Library.goPage(${page+1})"
              ${page >= pages ? 'disabled' : ''} aria-label="Next page">›</button>
    </div>
  `
}

function updateCounts(total: number): void {
  const el = document.getElementById('library-count')
  if (el) el.textContent = `${total} book${total !== 1 ? 's' : ''}`
}

// Expose globally for onclick handlers
;(window as Window & { Library: typeof Library }).Library = Library
