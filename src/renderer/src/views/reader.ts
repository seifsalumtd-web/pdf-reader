import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'
// @ts-expect-error epubjs ships as CJS/UMD with no bundled type declarations
import _ePub from 'epubjs'

import { bookFileUrl, formatProgress, escapeHtml } from '../utils.js'
import type { Book, ReadingProgress, Bookmark } from '../../../types/index.js'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

// ── Local type shims ───────────────────────────────────────────────────────
// We only type the subset of pdfjs-dist and epubjs that we actually use.

interface PDFDocumentProxy {
  numPages: number
  getPage(n: number): Promise<PDFPageProxy>
}

interface PDFPageProxy {
  getViewport(opts: { scale: number }): { width: number; height: number }
  render(opts: {
    canvasContext: CanvasRenderingContext2D
    viewport: { width: number; height: number }
  }): { promise: Promise<void> }
}

interface EpubBook {
  renderTo(el: HTMLElement, opts: object): EpubRendition
  loaded: { navigation: Promise<{ toc: TocItem[] }> }
  destroy(): void
}
interface EpubRendition {
  display(cfi?: string): Promise<void>
  next(): Promise<void>
  prev(): Promise<void>
  themes: {
    default(styles: Record<string, Record<string, string>>): void
    fontSize(size: string): void
  }
  on(
    event: string,
    cb: (location: { start: { cfi: string; displayed: { page: number; total: number } } }) => void,
  ): void
}
interface TocItem { label: string; href: string; subitems?: TocItem[] }

const ePub = _ePub as unknown as (url: string) => EpubBook
const pdfjs = pdfjsLib as unknown as {
  GlobalWorkerOptions: { workerSrc: string }
  getDocument(opts: { url: string }): { promise: Promise<PDFDocumentProxy> }
}

// ── State ──────────────────────────────────────────────────────────────────

interface ReaderState {
  bookId:    number | null
  book:      Book | null
  progress:  ReadingProgress | null
  format:    'pdf' | 'epub' | null
  pdfDoc:    PDFDocumentProxy | null
  pdfPage:   number
  pdfTotal:  number
  pdfScale:  number
  epubBook:  EpubBook | null
  epubRendition: EpubRendition | null
  epubCfi:   string | null
  epubFont:  number
  epubTheme: string
  sidebarTab:  string
  sidebarOpen: boolean
}

const S: ReaderState = {
  bookId: null, book: null, progress: null, format: null,
  pdfDoc: null, pdfPage: 1, pdfTotal: 0, pdfScale: 1.2,
  epubBook: null, epubRendition: null, epubCfi: null, epubFont: 16, epubTheme: 'dark',
  sidebarTab: 'toc', sidebarOpen: false,
}

let saveTimer: ReturnType<typeof setInterval> | null = null

// ── Public API ─────────────────────────────────────────────────────────────

export const Reader = {
  async open(bookId: number): Promise<void> {
    const { book, progress } = await window.api.reader.open(bookId)
    S.bookId   = bookId
    S.book     = book
    S.progress = progress

    await window.api.progress.startSession(bookId)
    showOverlay()
    setTitle(book.title)

    if (book.format === 'pdf') {
      await openPDF(book, progress)
    } else {
      await openEPUB(book, progress)
    }

    saveTimer = setInterval(() => saveProgress(), 30_000)
  },

  close(): void {
    if (!S.bookId) return
    clearInterval(saveTimer ?? undefined)
    saveProgress()
    window.api.progress.endSession(S.bookId, buildProgressData())
    S.epubBook?.destroy()
    S.epubBook = null
    S.epubRendition = null
    S.pdfDoc = null
    S.bookId = null
    hideOverlay()
  },

  nextPage(): void {
    if (S.format === 'pdf') pdfNextPage()
    else                    S.epubRendition?.next()
  },

  prevPage(): void {
    if (S.format === 'pdf') pdfPrevPage()
    else                    S.epubRendition?.prev()
  },

  zoomIn():  void { pdfZoom(0.15) },
  zoomOut(): void { pdfZoom(-0.15) },

  toggleSidebar(): void {
    S.sidebarOpen = !S.sidebarOpen
    document.getElementById('reader-sidebar')!.classList.toggle('open', S.sidebarOpen)
    document.getElementById('reader-sidebar-btn')?.classList.toggle('active', S.sidebarOpen)
  },

  switchSidebarTab(tab: string): void {
    S.sidebarTab = tab
    document.querySelectorAll('.reader-sidebar-tab').forEach(el => {
      el.classList.toggle('active', el.getAttribute('data-tab') === tab)
    })
    document.querySelectorAll('.reader-sidebar-content').forEach(el => {
      el.classList.toggle('tab-visible', el.getAttribute('data-tab') === tab)
    })
  },

  async addBookmark(): Promise<void> {
    if (!S.bookId) return
    const label = (document.getElementById('bookmark-label') as HTMLInputElement)?.value || 'Bookmark'
    await window.api.bookmarks.add({
      book_id: S.bookId,
      page:    S.format === 'pdf' ? S.pdfPage : null,
      cfi:     S.epubCfi,
      label,
    })
    document.getElementById('bookmark-form')!.classList.remove('visible')
    ;(document.getElementById('bookmark-label') as HTMLInputElement).value = ''
    await refreshSidebarBookmarks()
  },

  setEpubTheme(theme: string): void {
    S.epubTheme = theme
    applyEpubTheme()
  },

  setEpubFontSize(delta: number): void {
    S.epubFont = Math.min(28, Math.max(10, S.epubFont + delta))
    S.epubRendition?.themes.fontSize(`${S.epubFont}px`)
    const el = document.getElementById('epub-font-size-label')
    if (el) el.textContent = `${S.epubFont}px`
  },

  jumpToPage(n: number): void {
    if (S.format === 'pdf') renderPDFPage(n)
  },
}

// ── PDF ───────────────────────────────────────────────────────────────────

async function openPDF(book: Book, progress: ReadingProgress | null): Promise<void> {
  S.format  = 'pdf'
  S.pdfPage = progress?.current_page ?? 1

  showContent('pdf')

  const url = bookFileUrl(book.file_path)
  S.pdfDoc   = await pdfjs.getDocument({ url }).promise
  S.pdfTotal = S.pdfDoc.numPages

  await window.api.reader.reportPageCount(book.id, S.pdfTotal)
  updatePageUI()
  await renderPDFPage(S.pdfPage)
  await loadSidebarData()
}

async function renderPDFPage(pageNum: number): Promise<void> {
  if (!S.pdfDoc) return
  S.pdfPage = Math.min(Math.max(1, pageNum), S.pdfTotal)

  const page     = await S.pdfDoc.getPage(S.pdfPage)
  const viewport = page.getViewport({ scale: S.pdfScale })
  const canvas   = document.getElementById('pdf-canvas') as HTMLCanvasElement
  const ctx      = canvas.getContext('2d')!

  canvas.width  = viewport.width
  canvas.height = viewport.height
  canvas.style.width  = viewport.width  + 'px'
  canvas.style.height = viewport.height + 'px'

  await page.render({ canvasContext: ctx, viewport }).promise

  updatePageUI()
  updateProgressBar()
  saveProgress()

  // Capture first page as cover for PDF books
  if (S.pdfPage === 1 && S.book && !S.book.cover_path?.endsWith('.jpg')) {
    window.api.reader.saveCover(S.book.id, canvas.toDataURL('image/jpeg', 0.8))
  }
}

function pdfNextPage(): void { renderPDFPage(S.pdfPage + 1) }
function pdfPrevPage(): void { renderPDFPage(S.pdfPage - 1) }

function pdfZoom(delta: number): void {
  S.pdfScale = Math.min(4, Math.max(0.5, S.pdfScale + delta))
  const el = document.getElementById('reader-zoom-level')
  if (el) el.textContent = Math.round(S.pdfScale * 100) + '%'
  renderPDFPage(S.pdfPage)
}

// ── EPUB ──────────────────────────────────────────────────────────────────

async function openEPUB(book: Book, progress: ReadingProgress | null): Promise<void> {
  S.format   = 'epub'
  S.epubCfi  = progress?.cfi_position ?? null
  S.epubFont = 16

  showContent('epub')

  const container = document.getElementById('epub-container')!
  container.innerHTML = ''

  S.epubBook     = ePub(bookFileUrl(book.file_path))
  S.epubRendition = S.epubBook.renderTo(container, {
    width:  '100%',
    height: '100%',
    spread: 'none',
  })

  applyEpubTheme()
  await S.epubRendition.display(S.epubCfi ?? undefined)

  S.epubRendition.on('relocated', (location) => {
    S.epubCfi  = location.start.cfi
    S.pdfPage  = location.start.displayed.page
    S.pdfTotal = location.start.displayed.total
    updatePageUI()
    updateProgressBar()
    saveProgress()
  })

  await loadSidebarData()
}

function applyEpubTheme(): void {
  if (!S.epubRendition) return
  const themes: Record<string, Record<string, Record<string, string>>> = {
    dark:  { body: { background: '#0d1117', color: '#c9d1d9' } },
    sepia: { body: { background: '#f8f0e3', color: '#3d2b1f' } },
    light: { body: { background: '#ffffff', color: '#1a1a1a' } },
  }
  S.epubRendition.themes.default(themes[S.epubTheme] ?? themes.dark)
  S.epubRendition.themes.fontSize(`${S.epubFont}px`)
}

// ── Sidebar ───────────────────────────────────────────────────────────────

async function loadSidebarData(): Promise<void> {
  if (!S.bookId) return

  const tocEl = document.querySelector('[data-tab="toc"].reader-sidebar-content') as HTMLElement | null
  if (tocEl) {
    if (S.format === 'epub' && S.epubBook) {
      const nav = await S.epubBook.loaded.navigation
      tocEl.innerHTML = renderToc(nav.toc)
    } else {
      tocEl.innerHTML = '<p style="font-size:12px;color:#8b949e;padding:8px;">No table of contents.</p>'
    }
  }

  await refreshSidebarBookmarks()
}

async function refreshSidebarBookmarks(): Promise<void> {
  if (!S.bookId) return
  const bookmarks = await window.api.bookmarks.get(S.bookId)
  const el = document.querySelector('[data-tab="bookmarks"].reader-sidebar-content') as HTMLElement | null
  if (el) el.innerHTML = renderBookmarks(bookmarks)
}

function renderToc(items: TocItem[], depth = 0): string {
  return items.map(item => `
    <button type="button" class="toc-item depth-${depth}"
            onclick="Reader._tocGo('${escapeHtml(item.href)}')">${escapeHtml(item.label.trim())}</button>
    ${item.subitems?.length ? renderToc(item.subitems, depth + 1) : ''}
  `).join('')
}

function renderBookmarks(bookmarks: Bookmark[]): string {
  if (!bookmarks.length) {
    return '<p style="font-size:12px;color:#8b949e;padding:8px;">No bookmarks.</p>'
  }
  return bookmarks.map(b => `
    <div class="reader-bookmark-item">
      <div class="reader-item-row">
        <div>
          <div class="reader-bookmark-label">${escapeHtml(b.label || 'Bookmark')}</div>
          <div class="reader-bookmark-page">Page ${b.page ?? '?'}</div>
        </div>
        <button type="button" class="reader-delete-btn"
                onclick="Reader._removeBookmark(${b.id})"
                aria-label="Remove bookmark">✕</button>
      </div>
    </div>
  `).join('')
}

// ── Helpers ───────────────────────────────────────────────────────────────

function showContent(type: 'pdf' | 'epub'): void {
  const pdf  = document.getElementById('pdf-canvas-wrap')!
  const epub = document.getElementById('epub-container')!

  // Use classList instead of inline style so CSS controls default visibility
  pdf.classList.toggle('content-hidden', type !== 'pdf')
  epub.classList.toggle('epub-visible',  type === 'epub')

  document.querySelectorAll('.reader-arrow').forEach(el => {
    el.classList.toggle('content-hidden', type !== 'pdf')
  })
}

function showOverlay(): void {
  document.getElementById('reader-overlay')!.classList.add('open')
}

function hideOverlay(): void {
  document.getElementById('reader-overlay')!.classList.remove('open')
  const canvas = document.getElementById('pdf-canvas') as HTMLCanvasElement
  canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
  document.getElementById('epub-container')!.innerHTML = ''
}

function setTitle(title: string): void {
  const el = document.getElementById('reader-book-title')
  if (el) el.textContent = title
}

function updatePageUI(): void {
  const inp = document.getElementById('reader-page-input') as HTMLInputElement
  const tot = document.getElementById('reader-page-total')
  const zom = document.getElementById('reader-zoom-level')
  if (inp) inp.value = String(S.pdfPage)
  if (tot) tot.textContent = `/ ${S.pdfTotal}`
  if (zom && S.format === 'pdf') zom.textContent = Math.round(S.pdfScale * 100) + '%'
}

function updateProgressBar(): void {
  if (!S.pdfTotal) return
  const pct  = (S.pdfPage / S.pdfTotal) * 100
  const fill = document.getElementById('reader-progress-fill')
  if (fill) fill.style.width = pct + '%'
}

function buildProgressData() {
  return {
    current_page: S.pdfPage,
    cfi_position: S.epubCfi ?? undefined,
    percent:      S.pdfTotal ? (S.pdfPage / S.pdfTotal) * 100 : undefined,
  }
}

function saveProgress(): void {
  if (!S.bookId) return
  window.api.progress.update(S.bookId, buildProgressData())
}

// ── Private onclick helpers ────────────────────────────────────────────────

type ReaderWithHelpers = typeof Reader & {
  _tocGo(href: string): void
  _removeBookmark(id: number): Promise<void>
}

;(Reader as ReaderWithHelpers)._tocGo = (href) => {
  S.epubRendition?.display(href)
}

;(Reader as ReaderWithHelpers)._removeBookmark = async (id) => {
  await window.api.bookmarks.remove(id)
  await refreshSidebarBookmarks()
}

// Expose globally for onclick handlers in template literals
;(window as Window & { Reader: ReaderWithHelpers }).Reader = Reader as ReaderWithHelpers
