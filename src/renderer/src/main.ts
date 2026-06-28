import './styles/main.css'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

// ── ICONS ─────────────────────────────────────────────────────────────────────
const I: Record<string, string> = {
  folderOpen:   `<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>`,
  folderPlus:   `<path d="M12 10v6"/><path d="M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>`,
  printer:      `<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>`,
  x:            `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
  chevronsLeft: `<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>`,
  chevronLeft:  `<path d="m15 18-6-6 6-6"/>`,
  chevronRight: `<path d="m9 18 6-6-6-6"/>`,
  chevronsRight:`<path d="m13 17 5-5-5-5"/><path d="m6 17 5-5-5-5"/>`,
  search:       `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
  zoomIn:       `<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>`,
  zoomOut:      `<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="8" x2="14" y1="11" y2="11"/>`,
  maximize2:    `<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>`,
  minimize2:    `<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="10" y1="14" x2="3" y2="21"/><line x1="21" y1="3" x2="14" y2="10"/>`,
  square:       `<rect width="18" height="18" x="3" y="3" rx="2"/>`,
  alignCenter:  `<line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/>`,
  columns:      `<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>`,
  bookOpen:     `<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>`,
  moon:         `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`,
  sun:          `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
  rotateCw:     `<path d="M21 12a9 9 0 1 1-9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>`,
  rotateCcw:    `<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>`,
  maximize:     `<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>`,
  minimize:     `<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>`,
  bookmark:     `<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>`,
  bookmarkPlus: `<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/><line x1="12" x2="12" y1="7" y2="13"/><line x1="9" x2="15" y1="10" y2="10"/>`,
  star:         `<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>`,
  starFilled:   `<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor"/>`,
  highlighter:  `<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>`,
  underline:    `<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>`,
  stickyNote:   `<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/>`,
  mousePointer: `<path d="m4 4 7.07 17 2.51-7.39L21 11.07z"/>`,
  trash2:       `<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>`,
  palette:      `<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>`,
  home:         `<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>`,
  panelLeft:    `<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>`,
  refreshCw:    `<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>`,
  fileText:     `<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>`,
  folder:       `<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>`,
  trendingUp:   `<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>`,
  clock:        `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
}

function ic(name: string, size = 16): string {
  const p = I[name] ?? ''
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`
}

// ── TYPES ─────────────────────────────────────────────────────────────────────
interface PDFEntry {
  id: string; path: string; filename: string; title: string
  size: number; pages: number; folderPath: string
  addedAt: number; lastOpened: number | null; thumbnail: string | null
  favorite: boolean
}
interface LibraryData { folders: string[]; entries: PDFEntry[] }
interface Progress { page: number; scale: number; viewMode: string; lastRead: number }
interface Bookmark { id: string; pdfPath: string; page: number; label: string; createdAt: number }
interface Annotation {
  id: string; type: 'highlight' | 'underline' | 'note'
  page: number; x: number; y: number; w: number; h: number
  color: string; text: string; createdAt: number
}
interface RecentFile { path: string; title: string; lastOpened: number; page: number }
interface Settings {
  darkMode: boolean; sidebarOpen: boolean; sidebarPanel: string; sidebarWidth: number
  viewMode: ViewMode; ribbonTab: string
}
interface Tab {
  id: number; path: string; name: string; pdfDoc: any
  currentPage: number; scale: number; rotation: number
}
interface SearchMatch { page: number; snippets: string[] }
type ViewMode = 'single' | 'continuous' | 'two-page'
type AnnotMode = 'select' | 'highlight' | 'underline' | 'note' | 'erase'
type HomeView = 'all' | 'favorites' | 'recent'

declare global {
  interface Window {
    api: {
      openPdf(): Promise<{ name: string; path: string; data: Uint8Array } | null>
      openPdfFromPath(p: string): Promise<{ name: string; path: string; data: Uint8Array }>
      onPdfLoad(cb: (p: { name: string; path: string; data: Uint8Array }) => void): void
      addFolder(): Promise<string | null>
      scanFolder(p: string): Promise<Array<{ path: string; filename: string; size: number; folderPath: string; modifiedAt: number }>>
      loadData(key: string): Promise<any>
      saveData(key: string, data: any): Promise<void>
      onMenuAction(cb: (action: string) => void): void
      openExternal(url: string): Promise<void>
    }
  }
}

// ── STATE ─────────────────────────────────────────────────────────────────────
let library: LibraryData = { folders: [], entries: [] }
let progress: Record<string, Progress> = {}
let bookmarks: Bookmark[] = []
let annotations: Record<string, Annotation[]> = {}
let recent: RecentFile[] = []
let settings: Settings = {
  darkMode: true, sidebarOpen: true, sidebarPanel: 'pages',
  sidebarWidth: 220, viewMode: 'single', ribbonTab: 'file',
}
let thumbnails: Record<string, string> = {}

let tabs: Tab[] = []
let activeTabId: number | null = null
let nextTabId = 0

let viewMode: ViewMode = 'single'
let annotMode: AnnotMode = 'select'
let annotColor = '#FFD700'
let searchOpen = false
let searchMatches: SearchMatch[] = []
let searchMatchIdx = 0
let homeView: HomeView = 'all'
let homeFilter = ''
let homeSort = 'name'
let thumbQueue: string[] = []
let thumbWorking = false
let rendering = false

// Observers for continuous scroll
let contRenderObserver: IntersectionObserver | null = null
let contScrollObserver: IntersectionObserver | null = null
let thumbObserver: IntersectionObserver | null = null
const contRendered = new Set<number>()

// Pending note placement
let pendingNoteData: { canvas: HTMLCanvasElement; pageNum: number; rx: number; ry: number } | null = null

// ── DOM REFS ──────────────────────────────────────────────────────────────────
const $ = (id: string) => document.getElementById(id)!
const homeScreen   = $('home-screen')
const readerScreen = $('reader-screen')
const ribbonTabRow = $('ribbon-tab-row')
const ribbonContent= $('ribbon-content')
const tabBar       = $('tab-bar')
const searchBar    = $('search-bar')
const searchInput  = $('search-input')  as HTMLInputElement
const searchStatus = $('search-status')
const viewer       = $('viewer')
const readerSidebar= $('reader-sidebar')
const tocTree      = $('toc-tree')
const bkList       = $('bookmarks-list')
const notesList    = $('notes-list')
const favsList     = $('favorites-list')
const thumbList    = $('pages-thumb-list')
const statusPage   = $('sb-page')
const statusZoom   = $('sb-zoom')
const statusProgress= $('sb-progress')
const statusMode   = $('sb-mode')
const statusAnnots = $('sb-annots')
const statusFile   = $('sb-file')
const notePopup    = $('note-popup')
const noteText     = $('note-text') as HTMLTextAreaElement
const homeGrid     = $('home-grid')
const homeSearch   = $('home-search') as HTMLInputElement
const homeSort$    = $('home-sort')   as HTMLSelectElement
const hnFolders    = $('hn-folders')
const homeTitle    = $('home-title')

// ── PERSISTENCE ───────────────────────────────────────────────────────────────
async function loadAll() {
  const [lib, prog, bms, annots, rec, sets, thumbs] = await Promise.all([
    window.api.loadData('library'),
    window.api.loadData('progress'),
    window.api.loadData('bookmarks'),
    window.api.loadData('annotations'),
    window.api.loadData('recent'),
    window.api.loadData('settings'),
    window.api.loadData('thumbnails'),
  ])
  if (lib)    library     = lib
  if (prog)   progress    = prog
  if (bms)    bookmarks   = bms
  if (annots) annotations = annots
  if (rec)    recent      = rec
  if (sets)   settings    = { ...settings, ...sets }
  if (thumbs) thumbnails  = thumbs
  viewMode = (settings.viewMode as ViewMode) || 'single'
}

const saveLib    = () => window.api.saveData('library', library)
const saveProg   = () => window.api.saveData('progress', progress)
const saveBms    = () => window.api.saveData('bookmarks', bookmarks)
const saveAnnots = () => window.api.saveData('annotations', annotations)
const saveRec    = () => window.api.saveData('recent', recent)
const saveSets   = () => window.api.saveData('settings', settings)
const saveThumbs = () => window.api.saveData('thumbnails', thumbnails)

// ── THEME ─────────────────────────────────────────────────────────────────────
function applyTheme() {
  document.documentElement.setAttribute('data-theme', settings.darkMode ? 'dark' : 'light')
  const btheme = $('btn-ribbon-theme') as HTMLButtonElement | null
  if (btheme) btheme.innerHTML = ic(settings.darkMode ? 'moon' : 'sun', 15) + `<span>${settings.darkMode ? 'Dark' : 'Light'}</span>`
  const hnDark = $('hn-icon-dark')
  const hnLight = $('hn-icon-light')
  if (hnDark)  hnDark.classList.toggle('hidden', !settings.darkMode)
  if (hnLight) hnLight.classList.toggle('hidden', settings.darkMode)
}

function toggleTheme() {
  settings.darkMode = !settings.darkMode
  applyTheme()
  saveSets()
}

// ── SCREEN NAVIGATION ─────────────────────────────────────────────────────────
function showHome() {
  homeScreen.classList.remove('hidden')
  readerScreen.classList.add('hidden')
  renderHomeGrid()
  renderHnFolders()
}

function showReader() {
  homeScreen.classList.add('hidden')
  readerScreen.classList.remove('hidden')
}

// ── HOME SCREEN ───────────────────────────────────────────────────────────────
function renderHnFolders() {
  hnFolders.innerHTML = ''
  for (const f of library.folders) {
    const name = f.split(/[\\/]/).pop() ?? f
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'hn-item'
    btn.title = f
    btn.innerHTML = ic('folder', 14) + ` <span>${name}</span>`
    btn.addEventListener('click', () => {
      homeFilter = ''
      homeSearch.value = ''
      homeView = 'all'
      setHomeView('all')
      homeGrid.querySelectorAll = homeGrid.querySelectorAll.bind(homeGrid)
    })
    hnFolders.appendChild(btn)
  }
}

function setHomeView(v: HomeView) {
  homeView = v
  document.querySelectorAll('.hn-item[data-home-view]').forEach(b => {
    b.classList.toggle('active', (b as HTMLElement).dataset.homeView === v)
  })
  const titles: Record<HomeView, string> = { all: 'All PDFs', favorites: 'Favorites', recent: 'Recent' }
  homeTitle.textContent = titles[v]
  renderHomeGrid()
}

function homeEntries(): PDFEntry[] {
  const q = homeFilter.toLowerCase()
  let list: PDFEntry[]
  if (homeView === 'favorites') {
    list = library.entries.filter(e => e.favorite)
  } else if (homeView === 'recent') {
    const recPaths = recent.map(r => r.path)
    list = library.entries.filter(e => recPaths.includes(e.path))
    list.sort((a, b) => {
      const ai = recPaths.indexOf(a.path), bi = recPaths.indexOf(b.path)
      return ai - bi
    })
  } else {
    list = [...library.entries]
  }
  if (q) list = list.filter(e => e.title.toLowerCase().includes(q) || e.filename.toLowerCase().includes(q))
  if (homeView !== 'recent') {
    switch (homeSort) {
      case 'added':    list.sort((a, b) => b.addedAt - a.addedAt); break
      case 'opened':   list.sort((a, b) => (b.lastOpened ?? 0) - (a.lastOpened ?? 0)); break
      case 'size':     list.sort((a, b) => b.size - a.size); break
      case 'progress': list.sort((a, b) => {
        const pa = a.pages ? ((progress[a.path]?.page ?? 0) / a.pages) : 0
        const pb = b.pages ? ((progress[b.path]?.page ?? 0) / b.pages) : 0
        return pb - pa
      }); break
      default: list.sort((a, b) => a.title.localeCompare(b.title))
    }
  }
  return list
}

function renderHomeGrid() {
  const list = homeEntries()
  if (!list.length && !library.folders.length) {
    homeGrid.innerHTML = `<div class="empty-state"><div class="es-icon">${ic('folderPlus', 48)}</div><p>No folders added yet</p><p class="es-sub">Click <strong>Add Folder</strong> to start building your library</p></div>`
    return
  }
  if (!list.length) {
    homeGrid.innerHTML = `<div class="empty-state"><p>No PDFs found${homeFilter ? ' matching your search' : ''}</p></div>`
    return
  }
  homeGrid.innerHTML = ''
  for (const entry of list) {
    const card = document.createElement('div')
    card.className = 'pdf-card'
    const prog = entry.pages ? Math.round(((progress[entry.path]?.page ?? 0) / entry.pages) * 100) : 0
    const thumb = thumbnails[entry.path] ?? entry.thumbnail
    const sizeMB = (entry.size / 1024 / 1024).toFixed(1)
    const date = entry.lastOpened ? new Date(entry.lastOpened).toLocaleDateString() : 'Never'
    card.innerHTML = `
      <div class="card-thumb">${thumb ? `<img src="${thumb}" alt="" loading="lazy">` : ic('fileText', 36)}</div>
      <div class="card-body">
        <div class="card-title" title="${entry.title}">${entry.title}</div>
        <div class="card-meta">${entry.pages ? `${entry.pages} pages · ` : ''}${sizeMB} MB</div>
        <div class="card-meta">${date}</div>
        ${entry.pages && prog > 0 ? `<div class="card-bar"><div class="card-fill" style="width:${prog}%"></div></div>` : ''}
      </div>
      <button type="button" class="card-fav" title="${entry.favorite ? 'Remove from favorites' : 'Add to favorites'}" data-path="${entry.path}">
        ${ic(entry.favorite ? 'starFilled' : 'star', 13)}
      </button>`
    card.querySelector('.card-fav')!.addEventListener('click', e => {
      e.stopPropagation()
      entry.favorite = !entry.favorite
      saveLib()
      renderHomeGrid()
    })
    card.addEventListener('click', async () => {
      try {
        const r = await window.api.openPdfFromPath(entry.path)
        await loadPdf(r.name, r.path, r.data)
      } catch {
        card.classList.add('card-error')
      }
    })
    homeGrid.appendChild(card)
    if (!thumb) enqueueThumbnail(entry.path)
  }
}

// ── RIBBON ────────────────────────────────────────────────────────────────────
interface RBtn { id: string; icon: string; label: string; tip: string; toggle?: boolean }
interface RGroup { label: string; items: (RBtn | { type: 'widget'; html: string; id?: string })[] }
interface RTab { id: string; label: string; groups: RGroup[] }

const ribbonDef: RTab[] = [
  {
    id: 'file', label: 'File',
    groups: [
      { label: 'Open', items: [
        { id: 'btn-r-open',   icon: 'folderOpen', label: 'Open PDF',   tip: 'Open a PDF file (Ctrl+O)' },
        { id: 'btn-r-folder', icon: 'folderPlus', label: 'Add Folder', tip: 'Add a folder to library' },
      ]},
      { label: 'Actions', items: [
        { id: 'btn-r-print',  icon: 'printer',    label: 'Print',      tip: 'Print document (Ctrl+P)' },
        { id: 'btn-r-close',  icon: 'x',          label: 'Close Tab',  tip: 'Close current document' },
      ]},
      { label: 'Home', items: [
        { id: 'btn-r-home',   icon: 'home',       label: 'Library',    tip: 'Go back to library home' },
      ]},
    ],
  },
  {
    id: 'nav', label: 'Navigation',
    groups: [
      { label: 'Navigate', items: [
        { id: 'btn-r-first', icon: 'chevronsLeft',  label: 'First', tip: 'First page (Home)' },
        { id: 'btn-r-prev',  icon: 'chevronLeft',   label: 'Prev',  tip: 'Previous page (←)' },
        { id: 'btn-r-next',  icon: 'chevronRight',  label: 'Next',  tip: 'Next page (→)' },
        { id: 'btn-r-last',  icon: 'chevronsRight', label: 'Last',  tip: 'Last page (End)' },
      ]},
      { label: 'Page', items: [
        { type: 'widget', id: 'page-widget', html:
          `<div class="page-widget">
            <input id="page-input" type="number" min="1" value="1" disabled title="Go to page">
            <span id="page-total" class="page-total">/ —</span>
          </div>` },
      ]},
      { label: 'Search', items: [
        { id: 'btn-r-search', icon: 'search', label: 'Find', tip: 'Search in document (Ctrl+F)' },
      ]},
    ],
  },
  {
    id: 'zoom', label: 'Zoom',
    groups: [
      { label: 'Zoom Level', items: [
        { id: 'btn-r-zout',   icon: 'zoomOut', label: 'Zoom Out', tip: 'Zoom out (−)' },
        { type: 'widget', id: 'zoom-widget', html:
          `<div class="zoom-widget">
            <button type="button" id="btn-r-z100" class="rbtn-sm" title="Actual size (1:1)" disabled>100%</button>
            <span id="zoom-display" class="zoom-display">100%</span>
          </div>` },
        { id: 'btn-r-zin',    icon: 'zoomIn',  label: 'Zoom In',  tip: 'Zoom in (+)' },
      ]},
      { label: 'Fit', items: [
        { id: 'btn-r-fitw',  icon: 'maximize2', label: 'Fit Width',  tip: 'Fit to window width (W)' },
        { id: 'btn-r-fitp',  icon: 'minimize2', label: 'Fit Page',   tip: 'Fit whole page (F)' },
      ]},
    ],
  },
  {
    id: 'view', label: 'View',
    groups: [
      { label: 'Layout', items: [
        { id: 'btn-r-vsingle', icon: 'square',     label: 'Single',     tip: 'Single page view',     toggle: true },
        { id: 'btn-r-vcont',   icon: 'alignCenter', label: 'Continuous', tip: 'Continuous scroll view', toggle: true },
        { id: 'btn-r-vtwo',    icon: 'columns',     label: 'Two Page',   tip: 'Two-page side-by-side view', toggle: true },
      ]},
      { label: 'Rotate', items: [
        { id: 'btn-r-rotcw',  icon: 'rotateCw',  label: 'Rotate CW',  tip: 'Rotate clockwise (R)' },
        { id: 'btn-r-rotccw', icon: 'rotateCcw', label: 'Rotate CCW', tip: 'Rotate counter-clockwise' },
      ]},
      { label: 'Window', items: [
        { id: 'btn-r-full',   icon: 'maximize',  label: 'Fullscreen', tip: 'Toggle fullscreen (F11)' },
        { id: 'btn-ribbon-theme', icon: 'moon',  label: 'Dark',       tip: 'Toggle dark/light mode' },
      ]},
      { label: 'Sidebar', items: [
        { id: 'btn-r-sidebar', icon: 'panelLeft', label: 'Sidebar', tip: 'Toggle sidebar (Ctrl+B)', toggle: true },
      ]},
    ],
  },
  {
    id: 'reading', label: 'Reading',
    groups: [
      { label: 'Bookmark', items: [
        { id: 'btn-r-bkadd', icon: 'bookmarkPlus', label: 'Add Bookmark',   tip: 'Bookmark this page (Ctrl+D)' },
        { id: 'btn-r-bkview', icon: 'bookmark',    label: 'View Bookmarks', tip: 'Show bookmarks panel' },
      ]},
      { label: 'Favorite', items: [
        { id: 'btn-r-fav',  icon: 'star',       label: 'Favorite',    tip: 'Toggle favorite for this document' },
      ]},
      { label: 'Progress', items: [
        { type: 'widget', id: 'reading-widget', html:
          `<div class="reading-widget">
            <div class="rw-label">Progress</div>
            <div class="rw-bar"><div id="rw-fill" class="rw-fill"></div></div>
            <div id="rw-pct" class="rw-pct">0%</div>
          </div>` },
      ]},
    ],
  },
  {
    id: 'annot', label: 'Annotation',
    groups: [
      { label: 'Tools', items: [
        { id: 'btn-a-select',    icon: 'mousePointer', label: 'Select',    tip: 'Select/cursor mode',    toggle: true },
        { id: 'btn-a-highlight', icon: 'highlighter',  label: 'Highlight', tip: 'Draw highlight on page', toggle: true },
        { id: 'btn-a-underline', icon: 'underline',    label: 'Underline', tip: 'Draw underline on page', toggle: true },
        { id: 'btn-a-note',      icon: 'stickyNote',   label: 'Note',      tip: 'Place a text note',      toggle: true },
      ]},
      { label: 'Color', items: [
        { type: 'widget', id: 'color-swatches', html:
          `<div class="color-swatches">
            <button type="button" class="cswatch active" data-color="#FFD700" title="Yellow"  style="background:#FFD700"></button>
            <button type="button" class="cswatch" data-color="#FF6B6B" title="Red"    style="background:#FF6B6B"></button>
            <button type="button" class="cswatch" data-color="#6BCBFF" title="Blue"   style="background:#6BCBFF"></button>
            <button type="button" class="cswatch" data-color="#78E08F" title="Green"  style="background:#78E08F"></button>
            <button type="button" class="cswatch" data-color="#FF9F43" title="Orange" style="background:#FF9F43"></button>
          </div>` },
      ]},
      { label: 'Clear', items: [
        { id: 'btn-a-clear-page', icon: 'trash2', label: 'Clear Page', tip: 'Remove annotations on current page' },
        { id: 'btn-a-clear-all',  icon: 'trash2', label: 'Clear All',  tip: 'Remove all annotations for this document' },
      ]},
    ],
  },
]

function buildRibbon() {
  // Tab row
  ribbonTabRow.innerHTML = ''
  for (const tab of ribbonDef) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'rtab' + (tab.id === settings.ribbonTab ? ' active' : '')
    btn.dataset.rtab = tab.id
    btn.textContent = tab.label
    btn.addEventListener('click', () => switchRibbonTab(tab.id))
    ribbonTabRow.appendChild(btn)
  }

  // Panel content
  ribbonContent.innerHTML = ''
  for (const tab of ribbonDef) {
    const panel = document.createElement('div')
    panel.id = `rpanel-${tab.id}`
    panel.className = 'rpanel' + (tab.id === settings.ribbonTab ? ' active' : '')

    for (const grp of tab.groups) {
      const grpEl = document.createElement('div')
      grpEl.className = 'rgroup'
      const btns = document.createElement('div')
      btns.className = 'rgroup-btns'

      for (const item of grp.items) {
        if ('type' in item && item.type === 'widget') {
          const wrap = document.createElement('div')
          wrap.className = 'rwidget'
          wrap.innerHTML = item.html
          btns.appendChild(wrap)
        } else {
          const b = item as RBtn
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.className = 'rbtn'
          btn.id = b.id
          btn.title = b.tip
          btn.disabled = true
          btn.innerHTML = `${ic(b.icon, 20)}<span>${b.label}</span>`
          btns.appendChild(btn)
        }
      }

      const label = document.createElement('div')
      label.className = 'rgroup-label'
      label.textContent = grp.label

      grpEl.appendChild(btns)
      grpEl.appendChild(label)
      panel.appendChild(grpEl)
    }
    ribbonContent.appendChild(panel)
  }

  // Some ribbon buttons are always enabled (not PDF-dependent)
  const alwaysOn = ['btn-r-open','btn-r-folder','btn-r-home','btn-ribbon-theme','btn-r-full',
                    'btn-r-vsingle','btn-r-vcont','btn-r-vtwo','btn-r-sidebar',
                    'btn-a-select','btn-a-highlight','btn-a-underline','btn-a-note']
  alwaysOn.forEach(id => {
    const el = document.getElementById(id) as HTMLButtonElement | null
    if (el) el.disabled = false
  })

  // Wire ribbon buttons
  wireRibbon()
  updateViewModeButtons()
  updateAnnotModeButtons()
  updateSidebarButton()
  applyTheme()
}

function switchRibbonTab(id: string) {
  settings.ribbonTab = id
  document.querySelectorAll('.rtab').forEach(b => b.classList.toggle('active', (b as HTMLElement).dataset.rtab === id))
  document.querySelectorAll('.rpanel').forEach(p => p.classList.toggle('active', p.id === `rpanel-${id}`))
  saveSets()
}

function enableReaderControls(on: boolean) {
  const ids = ['btn-r-print','btn-r-close','btn-r-first','btn-r-prev','btn-r-next','btn-r-last',
               'btn-r-search','btn-r-zout','btn-r-zin','btn-r-z100','btn-r-fitw','btn-r-fitp',
               'btn-r-rotcw','btn-r-rotccw','btn-r-bkadd','btn-r-bkview','btn-r-fav',
               'btn-a-clear-page','btn-a-clear-all','page-input']
  ids.forEach(id => {
    const el = document.getElementById(id) as HTMLButtonElement | HTMLInputElement | null
    if (el) el.disabled = !on
  })
}

function wireRibbon() {
  // File
  on('btn-r-open',    async () => { const r = await window.api.openPdf(); if (r) await loadPdf(r.name, r.path, r.data) })
  on('btn-r-folder',  () => addFolder())
  on('btn-r-print',   () => window.print())
  on('btn-r-close',   () => { const t = getTab(); if (t) closeTab(t.id) })
  on('btn-r-home',    () => showHome())

  // Navigation
  on('btn-r-first',   () => renderPage(1))
  on('btn-r-prev',    () => { const t = getTab(); if (t) renderPage(viewMode === 'two-page' ? t.currentPage - 2 : t.currentPage - 1) })
  on('btn-r-next',    () => { const t = getTab(); if (t) renderPage(viewMode === 'two-page' ? t.currentPage + 2 : t.currentPage + 1) })
  on('btn-r-last',    () => { const t = getTab(); if (t) renderPage(t.pdfDoc.numPages) })
  on('btn-r-search',  () => toggleSearch())

  // Page input
  const pageInput = $('page-input') as HTMLInputElement
  pageInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const n = parseInt(pageInput.value, 10)
      if (!isNaN(n)) jumpToPage(n)
      pageInput.blur()
    }
  })

  // Zoom
  on('btn-r-zout',  () => { const t = getTab(); if (!t) return; t.scale = Math.max(t.scale - 0.25, 0.25); renderPage(t.currentPage) })
  on('btn-r-zin',   () => { const t = getTab(); if (!t) return; t.scale = Math.min(t.scale + 0.25, 5);   renderPage(t.currentPage) })
  on('btn-r-z100',  () => { const t = getTab(); if (!t) return; t.scale = 1; renderPage(t.currentPage) })
  on('btn-r-fitw',  () => fitWidth())
  on('btn-r-fitp',  () => fitPage())

  // View
  on('btn-r-vsingle', () => setViewMode('single'))
  on('btn-r-vcont',   () => setViewMode('continuous'))
  on('btn-r-vtwo',    () => setViewMode('two-page'))
  on('btn-r-rotcw',   () => { const t = getTab(); if (!t) return; t.rotation = (t.rotation + 90) % 360; rebuildView(t) })
  on('btn-r-rotccw',  () => { const t = getTab(); if (!t) return; t.rotation = (t.rotation + 270) % 360; rebuildView(t) })
  on('btn-r-full',    () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen() })
  on('btn-ribbon-theme', () => toggleTheme())
  on('btn-r-sidebar', () => toggleSidebar())

  // Reading
  on('btn-r-bkadd',  () => addBookmark())
  on('btn-r-bkview', () => showSidebarPanel('bookmarks'))
  on('btn-r-fav',    () => toggleCurrentFavorite())

  // Annotations
  on('btn-a-select',    () => setAnnotMode('select'))
  on('btn-a-highlight', () => setAnnotMode('highlight'))
  on('btn-a-underline', () => setAnnotMode('underline'))
  on('btn-a-note',      () => setAnnotMode('note'))
  on('btn-a-clear-page',() => clearPageAnnotations())
  on('btn-a-clear-all', () => clearAllAnnotations())

  // Color swatches
  document.querySelectorAll<HTMLButtonElement>('.cswatch').forEach(s => {
    s.addEventListener('click', () => {
      annotColor = s.dataset.color!
      document.querySelectorAll('.cswatch').forEach(x => x.classList.remove('active'))
      s.classList.add('active')
    })
  })
}

function on(id: string, handler: () => void) {
  const el = document.getElementById(id)
  if (el) el.addEventListener('click', handler)
}

// ── SIDEBAR ────────────────────────────────────────────────────────────────────
function toggleSidebar() {
  settings.sidebarOpen = !settings.sidebarOpen
  readerSidebar.classList.toggle('collapsed', !settings.sidebarOpen)
  updateSidebarButton()
  saveSets()
}

function updateSidebarButton() {
  const btn = $('btn-r-sidebar') as HTMLButtonElement | null
  if (btn) btn.classList.toggle('active', settings.sidebarOpen)
}

function showSidebarPanel(id: string) {
  settings.sidebarPanel = id
  document.querySelectorAll('.rst').forEach(b => b.classList.toggle('active', (b as HTMLElement).dataset.rst === id))
  document.querySelectorAll('.spanel').forEach(p => p.classList.toggle('active', p.id === `spanel-${id}`))
  if (!settings.sidebarOpen) { settings.sidebarOpen = true; readerSidebar.classList.remove('collapsed'); updateSidebarButton() }
  saveSets()
}

// ── TAB MANAGEMENT ────────────────────────────────────────────────────────────
function getTab(): Tab | null { return tabs.find(t => t.id === activeTabId) ?? null }

function renderTabBar() {
  tabBar.innerHTML = ''
  for (const tab of tabs) {
    const el = document.createElement('div')
    el.className = 'doctab' + (tab.id === activeTabId ? ' active' : '')
    el.innerHTML = `<span class="doctab-name" title="${tab.name}">${tab.name}</span>`
    const cls = document.createElement('button')
    cls.type = 'button'; cls.className = 'doctab-close'; cls.title = 'Close'
    cls.innerHTML = ic('x', 10)
    cls.addEventListener('click', e => { e.stopPropagation(); closeTab(tab.id) })
    el.appendChild(cls)
    el.addEventListener('click', () => activateTab(tab.id))
    tabBar.appendChild(el)
  }
  tabBar.querySelector('.doctab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

async function activateTab(id: number) {
  activeTabId = id
  const tab = getTab()
  if (!tab) return
  renderTabBar()
  enableReaderControls(true)
  await loadTOC(tab.pdfDoc)
  renderBookmarks()
  renderAnnotsList()
  renderFavsList()
  updateReadingWidget(tab)
  await rebuildView(tab)
  restoreScrollPosition(tab)
  showReader()
}

function closeTab(id: number) {
  const idx = tabs.findIndex(t => t.id === id)
  if (idx === -1) return
  saveReadingProgress(tabs[idx])
  tabs.splice(idx, 1)
  if (activeTabId === id) {
    const next = tabs[idx] ?? tabs[idx - 1] ?? null
    if (next) { activateTab(next.id) } else { showWelcomeReader() }
  } else {
    renderTabBar()
  }
}

function showWelcomeReader() {
  activeTabId = null
  viewer.innerHTML = `<div id="welcome-reader"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg><p>Open a PDF to start reading</p><div class="wr-btns"><button type="button" id="btn-wr-open">Open PDF</button><button type="button" id="btn-wr-home">Go to Library</button></div></div>`
  on('btn-wr-open', async () => { const r = await window.api.openPdf(); if (r) await loadPdf(r.name, r.path, r.data) })
  on('btn-wr-home', () => showHome())
  enableReaderControls(false)
  renderTabBar()
  updateStatusBar()
}

// ── PDF LOADING ───────────────────────────────────────────────────────────────
async function loadPdf(name: string, path: string, data: Uint8Array) {
  try {
    const pdfDoc = await (pdfjsLib as any).getDocument({ data }).promise
    const existing = tabs.find(t => t.path === path)
    if (existing) { await activateTab(existing.id); return }
    const saved = progress[path]
    const id = nextTabId++
    tabs.push({
      id, path, name: name.replace(/\.pdf$/i, ''),
      pdfDoc,
      currentPage: saved?.page ?? 1,
      scale: saved?.scale ?? 1.3,
      rotation: 0,
    })
    await activateTab(id)
    addToRecent(path, name.replace(/\.pdf$/i, ''))
    updateLibraryEntry(path, pdfDoc.numPages)
    queueThumbnail(path, pdfDoc)
  } catch (err) {
    console.error('[loadPdf]', err)
  }
}

// ── VIEW MODES ────────────────────────────────────────────────────────────────
async function setViewMode(mode: ViewMode) {
  viewMode = mode
  settings.viewMode = mode
  saveSets()
  updateViewModeButtons()
  const tab = getTab()
  if (tab) await rebuildView(tab)
}

function updateViewModeButtons() {
  const map: Record<ViewMode, string> = {
    single: 'btn-r-vsingle',
    continuous: 'btn-r-vcont',
    'two-page': 'btn-r-vtwo',
  }
  Object.entries(map).forEach(([m, id]) => {
    document.getElementById(id)?.classList.toggle('active', m === viewMode)
  })
}

async function rebuildView(tab: Tab) {
  contRenderObserver?.disconnect()
  contScrollObserver?.disconnect()
  contRendered.clear()

  if (viewMode === 'single')     await buildSingleView(tab)
  else if (viewMode === 'continuous') await buildContinuousView(tab)
  else if (viewMode === 'two-page')   await buildTwoPageView(tab)
  buildPageThumbnails(tab)
}

// ── SINGLE PAGE VIEW ──────────────────────────────────────────────────────────
async function buildSingleView(tab: Tab) {
  viewer.innerHTML = ''
  const wrapper = document.createElement('div')
  wrapper.className = 'single-wrapper'
  const canvas = document.createElement('canvas')
  canvas.className = 'page-canvas'
  const annotC = document.createElement('canvas')
  annotC.className = 'annot-overlay'
  wrapper.appendChild(canvas)
  wrapper.appendChild(annotC)
  viewer.appendChild(wrapper)
  setupAnnotEvents(annotC, tab, () => tab.currentPage)
  await renderSinglePage(tab, canvas, annotC)
}

async function renderPage(num: number) {
  const tab = getTab()
  if (!tab) return
  tab.currentPage = Math.max(1, Math.min(num, tab.pdfDoc.numPages))

  if (viewMode === 'single') {
    const canvas = viewer.querySelector<HTMLCanvasElement>('.page-canvas')
    const annotC = viewer.querySelector<HTMLCanvasElement>('.annot-overlay')
    if (canvas && annotC) await renderSinglePage(tab, canvas, annotC)
  } else if (viewMode === 'continuous') {
    // In continuous mode, jump to the page
    const target = viewer.querySelector<HTMLElement>(`[data-page-num="${tab.currentPage}"]`)
    if (target) {
      target.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' })
      const wrap = viewer.parentElement!
      wrap.scrollTop = Math.max(0, wrap.scrollTop - 16)
    }
  } else if (viewMode === 'two-page') {
    await renderTwoPages(tab)
  }

  syncThumbHighlight(tab.currentPage)
  updatePageInput(tab)
  updateStatusBar()
  saveReadingProgress(tab)
}

async function renderSinglePage(tab: Tab, canvas: HTMLCanvasElement, annotC: HTMLCanvasElement) {
  if (rendering) return
  rendering = true
  try {
    const page = await tab.pdfDoc.getPage(tab.currentPage)
    const vp = page.getViewport({ scale: tab.scale, rotation: tab.rotation })
    canvas.width  = Math.round(vp.width)
    canvas.height = Math.round(vp.height)
    annotC.width  = canvas.width
    annotC.height = canvas.height
    const ctx = canvas.getContext('2d')!
    await page.render({ canvasContext: ctx, viewport: vp }).promise
    drawAnnotations(annotC, tab.currentPage, tab.path)
    updatePageInput(tab)
    updateStatusBar()
    saveReadingProgress(tab)
  } finally {
    rendering = false
  }
}

// ── CONTINUOUS SCROLL VIEW ────────────────────────────────────────────────────
async function buildContinuousView(tab: Tab) {
  viewer.innerHTML = ''
  const wrapper = document.createElement('div')
  wrapper.className = 'cont-wrapper'
  wrapper.id = 'cont-wrapper'

  // Estimate page dimensions from first page
  let estW = Math.round(595 * tab.scale), estH = Math.round(842 * tab.scale)
  try {
    const pg = await tab.pdfDoc.getPage(1)
    const vp = pg.getViewport({ scale: tab.scale })
    estW = Math.round(vp.width); estH = Math.round(vp.height)
  } catch {}

  for (let i = 1; i <= tab.pdfDoc.numPages; i++) {
    const pageDiv = document.createElement('div')
    pageDiv.className = 'cont-page'
    pageDiv.dataset.pageNum = String(i)
    const canvas = document.createElement('canvas')
    canvas.className = 'page-canvas'
    canvas.width = estW; canvas.height = estH
    const annotC = document.createElement('canvas')
    annotC.className = 'annot-overlay'
    annotC.width = estW; annotC.height = estH
    pageDiv.appendChild(canvas)
    pageDiv.appendChild(annotC)
    wrapper.appendChild(pageDiv)
  }
  viewer.appendChild(wrapper)

  // Lazy render observer (render when page enters viewport + margin)
  contRenderObserver = new IntersectionObserver(async entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const div = entry.target as HTMLElement
      const pn = parseInt(div.dataset.pageNum!)
      if (contRendered.has(pn)) continue
      contRendered.add(pn)
      try {
        const page = await tab.pdfDoc.getPage(pn)
        const vp = page.getViewport({ scale: tab.scale, rotation: tab.rotation })
        const canvas = div.querySelector<HTMLCanvasElement>('.page-canvas')!
        const annotC = div.querySelector<HTMLCanvasElement>('.annot-overlay')!
        canvas.width  = Math.round(vp.width)
        canvas.height = Math.round(vp.height)
        annotC.width  = canvas.width
        annotC.height = canvas.height
        div.style.width  = `${canvas.width}px`
        div.style.height = `${canvas.height}px`
        await page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp }).promise
        drawAnnotations(annotC, pn, tab.path)
        setupAnnotEvents(annotC, tab, () => pn)
      } catch (e) { console.error('[cont render]', pn, e) }
    }
  }, { root: viewer.parentElement, rootMargin: '400px 0px' })

  // Page tracking observer
  contScrollObserver = new IntersectionObserver(entries => {
    const visible: number[] = []
    entries.forEach(e => {
      if (e.intersectionRatio > 0.05) visible.push(parseInt((e.target as HTMLElement).dataset.pageNum!))
    })
    if (visible.length) {
      const minPage = Math.min(...visible)
      const t = getTab()
      if (t && t.currentPage !== minPage) {
        t.currentPage = minPage
        updatePageInput(t)
        updateStatusBar()
        syncThumbHighlight(minPage)
        saveReadingProgress(t)
      }
    }
  }, { root: viewer.parentElement, threshold: [0, 0.05, 0.5] })

  wrapper.querySelectorAll('.cont-page').forEach(el => {
    contRenderObserver!.observe(el)
    contScrollObserver!.observe(el)
  })

  // Jump to current page
  requestAnimationFrame(() => {
    const target = wrapper.querySelector<HTMLElement>(`[data-page-num="${tab.currentPage}"]`)
    if (target) {
      target.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' })
      const wrap = viewer.parentElement!
      wrap.scrollTop = Math.max(0, wrap.scrollTop - 16)
    }
  })
}

// ── TWO-PAGE VIEW ─────────────────────────────────────────────────────────────
async function buildTwoPageView(tab: Tab) {
  viewer.innerHTML = ''
  const wrapper = document.createElement('div')
  wrapper.className = 'two-wrapper'
  for (let side = 0; side < 2; side++) {
    const pane = document.createElement('div')
    pane.className = 'two-pane'
    pane.dataset.side = String(side)
    const canvas = document.createElement('canvas')
    canvas.className = 'page-canvas'
    const annotC = document.createElement('canvas')
    annotC.className = 'annot-overlay'
    pane.appendChild(canvas); pane.appendChild(annotC)
    wrapper.appendChild(pane)
  }
  viewer.appendChild(wrapper)
  await renderTwoPages(tab)
}

async function renderTwoPages(tab: Tab) {
  const wrapper = viewer.querySelector('.two-wrapper')
  if (!wrapper) return
  const panes = wrapper.querySelectorAll<HTMLElement>('.two-pane')
  for (let side = 0; side < 2; side++) {
    const pn = tab.currentPage + side
    if (pn > tab.pdfDoc.numPages) { panes[side].style.visibility = 'hidden'; continue }
    panes[side].style.visibility = ''
    const page = await tab.pdfDoc.getPage(pn)
    const vp = page.getViewport({ scale: tab.scale, rotation: tab.rotation })
    const canvas = panes[side].querySelector<HTMLCanvasElement>('.page-canvas')!
    const annotC = panes[side].querySelector<HTMLCanvasElement>('.annot-overlay')!
    canvas.width  = Math.round(vp.width)
    canvas.height = Math.round(vp.height)
    annotC.width  = canvas.width
    annotC.height = canvas.height
    await page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp }).promise
    drawAnnotations(annotC, pn, tab.path)
    setupAnnotEvents(annotC, tab, () => tab.currentPage + parseInt(annotC.closest<HTMLElement>('.two-pane')!.dataset.side!))
  }
}

// ── PAGE JUMP ─────────────────────────────────────────────────────────────────
async function jumpToPage(num: number) {
  const tab = getTab(); if (!tab) return
  tab.currentPage = Math.max(1, Math.min(num, tab.pdfDoc.numPages))
  await renderPage(tab.currentPage)
}

// ── ZOOM ──────────────────────────────────────────────────────────────────────
async function fitWidth() {
  const tab = getTab(); if (!tab) return
  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const base = page.getViewport({ scale: 1, rotation: tab.rotation })
  tab.scale = (viewer.parentElement!.clientWidth - 48) / base.width
  await rebuildView(tab)
}

async function fitPage() {
  const tab = getTab(); if (!tab) return
  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const base = page.getViewport({ scale: 1, rotation: tab.rotation })
  const wrap = viewer.parentElement!
  tab.scale = Math.min((wrap.clientWidth - 48) / base.width, (wrap.clientHeight - 48) / base.height)
  await rebuildView(tab)
}

function restoreScrollPosition(tab: Tab) {
  const p = progress[tab.path]
  if (p && viewMode === 'single') {
    requestAnimationFrame(() => { if (viewer.parentElement) viewer.parentElement.scrollTop = 0 })
  }
}

// ── PAGE INPUT / STATUS BAR ───────────────────────────────────────────────────
function updatePageInput(tab?: Tab | null) {
  const t = tab ?? getTab()
  const pi = $('page-input') as HTMLInputElement | null
  const pt = $('page-total') as HTMLElement | null
  const zd = $('zoom-display') as HTMLElement | null
  if (t && pi) {
    pi.value = String(t.currentPage)
    pi.max = String(t.pdfDoc.numPages)
    if (pt) pt.textContent = `/ ${t.pdfDoc.numPages}`
    if (zd) zd.textContent = `${Math.round(t.scale * 100)}%`
  } else {
    if (pi) { pi.value = '1'; pi.max = '1' }
    if (pt) pt.textContent = '/ —'
    if (zd) zd.textContent = '—'
  }
}

function updateStatusBar() {
  const tab = getTab()
  if (!tab) {
    statusPage.textContent = '—'
    statusZoom.textContent = '—'
    statusProgress.textContent = '—'
    statusMode.textContent = '—'
    statusAnnots.textContent = ''
    statusFile.textContent = ''
    return
  }
  const total = tab.pdfDoc.numPages
  statusPage.textContent = `Page ${tab.currentPage} of ${total}`
  statusZoom.textContent = `${Math.round(tab.scale * 100)}%`
  const pct = total ? Math.round((tab.currentPage / total) * 100) : 0
  statusProgress.textContent = `${pct}% read`
  const modeLabels: Record<ViewMode, string> = { single: 'Single', continuous: 'Scroll', 'two-page': 'Two-Page' }
  statusMode.textContent = modeLabels[viewMode]
  const key = Object.keys(annotations).filter(k => k.startsWith(tab.path + ':'))
  const annotCount = key.reduce((n, k) => n + (annotations[k]?.length ?? 0), 0)
  statusAnnots.textContent = annotCount > 0 ? `${annotCount} annotation${annotCount > 1 ? 's' : ''}` : ''
  const entry = library.entries.find(e => e.path === tab.path)
  if (entry) {
    const mb = (entry.size / 1024 / 1024).toFixed(1)
    statusFile.textContent = `${entry.filename} (${mb} MB)`
  } else {
    statusFile.textContent = tab.name
  }
  updateReadingWidget(tab)
}

function updateReadingWidget(tab: Tab) {
  const fill = $('rw-fill') as HTMLElement | null
  const pct$  = $('rw-pct') as HTMLElement | null
  if (!fill || !pct$) return
  const total = tab?.pdfDoc?.numPages ?? 0
  const pct = total ? Math.round((tab.currentPage / total) * 100) : 0
  fill.style.width = `${pct}%`
  pct$.textContent = `${pct}%`
}

// ── TABLE OF CONTENTS ─────────────────────────────────────────────────────────
async function loadTOC(pdfDoc: any) {
  tocTree.innerHTML = ''
  let outline: any[] = []
  try { outline = await pdfDoc.getOutline() } catch { }
  if (!outline?.length) {
    tocTree.innerHTML = '<p class="empty-msg">No table of contents.</p>'
    return
  }
  const ul = await buildTOCList(pdfDoc, outline, 0)
  tocTree.appendChild(ul)
}

async function buildTOCList(pdfDoc: any, items: any[], depth: number): Promise<HTMLUListElement> {
  const ul = document.createElement('ul')
  ul.className = 'toc-list'
  for (const item of items) {
    const li = document.createElement('li')
    li.style.paddingLeft = `${depth * 12}px`
    const btn = document.createElement('button')
    btn.type = 'button'; btn.className = 'toc-btn'
    btn.textContent = item.title ?? '(untitled)'
    btn.addEventListener('click', async () => {
      const tab = getTab(); if (!tab) return
      try {
        let dest = item.dest
        if (typeof dest === 'string') dest = await pdfDoc.getDestination(dest)
        if (Array.isArray(dest)) {
          const idx = await pdfDoc.getPageIndex(dest[0])
          await jumpToPage(idx + 1)
        }
      } catch { }
    })
    li.appendChild(btn)
    if (item.items?.length) li.appendChild(await buildTOCList(pdfDoc, item.items, depth + 1))
    ul.appendChild(li)
  }
  return ul
}

// ── SEARCH ────────────────────────────────────────────────────────────────────
function toggleSearch() {
  if (!getTab()) return
  searchOpen = !searchOpen
  searchBar.classList.toggle('hidden', !searchOpen)
  if (searchOpen) { searchInput.focus(); searchInput.select() }
  else clearSearch()
}

function clearSearch() {
  searchMatches = []; searchMatchIdx = 0
  searchStatus.textContent = ''
  searchInput.value = ''
}

let searchDebounce = 0
async function runSearch() {
  const tab = getTab(); if (!tab) return
  const q = searchInput.value.trim().toLowerCase()
  if (!q) { clearSearch(); return }
  searchMatches = []
  for (let i = 1; i <= tab.pdfDoc.numPages; i++) {
    try {
      const page = await tab.pdfDoc.getPage(i)
      const content = await page.getTextContent()
      const text = content.items.map((it: any) => it.str).join(' ').toLowerCase()
      if (text.includes(q)) {
        const idx = text.indexOf(q)
        const snippet = text.slice(Math.max(0, idx - 25), idx + q.length + 25)
        searchMatches.push({ page: i, snippets: [snippet] })
      }
    } catch { }
  }
  searchMatchIdx = 0
  updateSearchStatus()
  if (searchMatches.length) goToMatch(0)
}

function updateSearchStatus() {
  searchStatus.textContent = searchMatches.length
    ? `${searchMatchIdx + 1} / ${searchMatches.length}`
    : searchInput.value ? 'No results' : ''
}

async function goToMatch(idx: number) {
  if (!searchMatches.length) return
  searchMatchIdx = ((idx % searchMatches.length) + searchMatches.length) % searchMatches.length
  updateSearchStatus()
  await jumpToPage(searchMatches[searchMatchIdx].page)
}

// ── BOOKMARKS ─────────────────────────────────────────────────────────────────
function addBookmark() {
  const tab = getTab(); if (!tab) return
  if (bookmarks.find(b => b.pdfPath === tab.path && b.page === tab.currentPage)) return
  bookmarks.push({ id: `${Date.now()}`, pdfPath: tab.path, page: tab.currentPage, label: `Page ${tab.currentPage}`, createdAt: Date.now() })
  saveBms()
  renderBookmarks()
  showSidebarPanel('bookmarks')
}

function renderBookmarks() {
  const tab = getTab()
  const bms = tab ? bookmarks.filter(b => b.pdfPath === tab.path) : bookmarks
  if (!bms.length) { bkList.innerHTML = '<p class="empty-msg">No bookmarks for this document.</p>'; return }
  bkList.innerHTML = ''
  for (const bm of bms) {
    const row = document.createElement('div')
    row.className = 'bm-row'
    const lbl = document.createElement('button')
    lbl.type = 'button'; lbl.className = 'bm-btn'
    lbl.innerHTML = `${ic('bookmark', 12)} <span>Page ${bm.page}</span>`
    lbl.addEventListener('click', async () => {
      if (!tab || tab.path !== bm.pdfPath) {
        const r = await window.api.openPdfFromPath(bm.pdfPath)
        await loadPdf(r.name, r.path, r.data)
      }
      await jumpToPage(bm.page)
    })
    const del = document.createElement('button')
    del.type = 'button'; del.className = 'bm-del'; del.title = 'Remove'
    del.innerHTML = ic('x', 10)
    del.addEventListener('click', () => {
      bookmarks = bookmarks.filter(b => b.id !== bm.id); saveBms(); renderBookmarks()
    })
    row.appendChild(lbl); row.appendChild(del)
    bkList.appendChild(row)
  }
}

// ── ANNOTATIONS ───────────────────────────────────────────────────────────────
function setAnnotMode(mode: AnnotMode) {
  annotMode = mode
  readerScreen.className = readerScreen.className.replace(/annot-mode-\w+/g, '') + ` annot-mode-${mode}`
  updateAnnotModeButtons()
}

function updateAnnotModeButtons() {
  const map: Record<AnnotMode, string> = {
    select: 'btn-a-select', highlight: 'btn-a-highlight',
    underline: 'btn-a-underline', note: 'btn-a-note', erase: '',
  }
  Object.entries(map).forEach(([m, id]) => {
    if (id) document.getElementById(id)?.classList.toggle('active', m === annotMode)
  })
}

function setupAnnotEvents(annotC: HTMLCanvasElement, tab: Tab, getPageNum: () => number) {
  let dragStart: { x: number; y: number } | null = null

  annotC.addEventListener('mousedown', e => {
    if (annotMode === 'select') return
    if (annotMode === 'erase') {
      eraseAnnotAtPoint(annotC, e.offsetX, e.offsetY, getPageNum(), tab)
      return
    }
    if (annotMode === 'note') return
    dragStart = { x: e.offsetX, y: e.offsetY }
  })

  annotC.addEventListener('mousemove', e => {
    if (!dragStart || annotMode === 'select') return
    const ctx = annotC.getContext('2d')!
    drawAnnotations(annotC, getPageNum(), tab.path)
    const x = Math.min(dragStart.x, e.offsetX)
    const y = Math.min(dragStart.y, e.offsetY)
    const w = Math.abs(e.offsetX - dragStart.x)
    const h = Math.abs(e.offsetY - dragStart.y)
    ctx.globalAlpha = 0.35
    ctx.fillStyle = annotColor
    if (annotMode === 'underline') {
      ctx.globalAlpha = 0.85
      ctx.fillRect(x, y + h - 2, w, 3)
    } else {
      ctx.fillRect(x, y, w, h)
    }
    ctx.globalAlpha = 1
  })

  annotC.addEventListener('mouseup', e => {
    if (annotMode === 'select') return

    if (annotMode === 'note') {
      const rx = e.offsetX / annotC.width
      const ry = e.offsetY / annotC.height
      pendingNoteData = { canvas: annotC, pageNum: getPageNum(), rx, ry }
      noteText.value = ''
      notePopup.classList.remove('hidden')
      noteText.focus()
      return
    }

    if (!dragStart) return
    const x = Math.min(dragStart.x, e.offsetX)
    const y = Math.min(dragStart.y, e.offsetY)
    const w = Math.abs(e.offsetX - dragStart.x)
    const h = Math.abs(e.offsetY - dragStart.y)
    dragStart = null
    if (w < 5 || h < 5) return

    const pn = getPageNum()
    const key = `${tab.path}:${pn}`
    if (!annotations[key]) annotations[key] = []
    annotations[key].push({
      id: String(Date.now()),
      type: annotMode as 'highlight' | 'underline',
      page: pn,
      x: x / annotC.width, y: y / annotC.height,
      w: w / annotC.width, h: h / annotC.height,
      color: annotColor, text: '', createdAt: Date.now(),
    })
    saveAnnots()
    drawAnnotations(annotC, pn, tab.path)
    renderAnnotsList()
    updateStatusBar()
  })
}

function drawAnnotations(canvas: HTMLCanvasElement, pageNum: number, path: string) {
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const key = `${path}:${pageNum}`
  const annots = annotations[key] ?? []
  for (const a of annots) {
    const x = a.x * canvas.width, y = a.y * canvas.height
    const w = a.w * canvas.width, h = a.h * canvas.height
    ctx.globalAlpha = 0.35
    ctx.fillStyle = a.color
    if (a.type === 'highlight') {
      ctx.fillRect(x, y, w, h)
    } else if (a.type === 'underline') {
      ctx.globalAlpha = 0.85
      ctx.fillRect(x, y + h - 2, w, 3)
    } else if (a.type === 'note') {
      ctx.globalAlpha = 0.9
      ctx.beginPath()
      ctx.roundRect(x, y, 22, 22, 4)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = 'rgba(0,0,0,0.7)'
      ctx.font = '13px sans-serif'
      ctx.fillText('✎', x + 4, y + 16)
    }
    ctx.globalAlpha = 1
  }
}

function eraseAnnotAtPoint(canvas: HTMLCanvasElement, cx: number, cy: number, pageNum: number, tab: Tab) {
  const key = `${tab.path}:${pageNum}`
  const rx = cx / canvas.width, ry = cy / canvas.height
  const prev = annotations[key]?.length ?? 0
  annotations[key] = (annotations[key] ?? []).filter(a => {
    return !(rx >= a.x && rx <= a.x + a.w && ry >= a.y && ry <= a.y + a.h)
  })
  if ((annotations[key]?.length ?? 0) !== prev) {
    saveAnnots()
    drawAnnotations(canvas, pageNum, tab.path)
    renderAnnotsList()
    updateStatusBar()
  }
}

function clearPageAnnotations() {
  const tab = getTab(); if (!tab) return
  const key = `${tab.path}:${tab.currentPage}`
  delete annotations[key]
  saveAnnots()
  // redraw
  const overlays = viewer.querySelectorAll<HTMLCanvasElement>('.annot-overlay')
  overlays.forEach(c => {
    const pn = parseInt(c.closest<HTMLElement>('[data-page-num]')?.dataset.pageNum ?? String(tab.currentPage))
    if (pn === tab.currentPage) drawAnnotations(c, pn, tab.path)
  })
  renderAnnotsList()
  updateStatusBar()
}

function clearAllAnnotations() {
  const tab = getTab(); if (!tab) return
  for (const key of Object.keys(annotations)) {
    if (key.startsWith(tab.path + ':')) delete annotations[key]
  }
  saveAnnots()
  viewer.querySelectorAll<HTMLCanvasElement>('.annot-overlay').forEach(c => {
    const pn = parseInt(c.closest<HTMLElement>('[data-page-num]')?.dataset.pageNum ?? String(tab.currentPage))
    drawAnnotations(c, pn, tab.path)
  })
  renderAnnotsList()
  updateStatusBar()
}

function renderAnnotsList() {
  const tab = getTab()
  if (!tab) { notesList.innerHTML = '<p class="empty-msg">No annotations yet.</p>'; return }
  const keys = Object.keys(annotations).filter(k => k.startsWith(tab.path + ':'))
  const all: (Annotation & { key: string })[] = []
  for (const k of keys) {
    for (const a of (annotations[k] ?? [])) all.push({ ...a, key: k })
  }
  all.sort((a, b) => a.page - b.page || a.createdAt - b.createdAt)
  if (!all.length) { notesList.innerHTML = '<p class="empty-msg">No annotations yet.</p>'; return }
  notesList.innerHTML = ''
  for (const a of all) {
    const row = document.createElement('div')
    row.className = 'annot-row'
    const typeLabel = a.type === 'highlight' ? 'Highlight' : a.type === 'underline' ? 'Underline' : 'Note'
    row.innerHTML = `
      <div class="annot-dot" style="background:${a.color}"></div>
      <div class="annot-info">
        <div class="annot-type">${typeLabel} — p.${a.page}</div>
        ${a.text ? `<div class="annot-text">${a.text}</div>` : ''}
      </div>`
    const btn = document.createElement('button')
    btn.type = 'button'; btn.className = 'annot-goto'; btn.title = 'Go to page'
    btn.innerHTML = ic('chevronRight', 10)
    btn.addEventListener('click', () => jumpToPage(a.page))
    const del = document.createElement('button')
    del.type = 'button'; del.className = 'bm-del'; del.title = 'Delete'
    del.innerHTML = ic('x', 10)
    del.addEventListener('click', () => {
      if (annotations[a.key]) {
        annotations[a.key] = annotations[a.key].filter(x => x.id !== a.id)
        if (!annotations[a.key].length) delete annotations[a.key]
      }
      saveAnnots(); renderAnnotsList(); updateStatusBar()
      // Redraw affected overlays
      if (tab) {
        viewer.querySelectorAll<HTMLCanvasElement>('.annot-overlay').forEach(c => {
          const pn = parseInt(c.closest<HTMLElement>('[data-page-num]')?.dataset.pageNum ?? String(tab.currentPage))
          if (pn === a.page) drawAnnotations(c, pn, tab.path)
        })
      }
    })
    row.appendChild(btn); row.appendChild(del)
    notesList.appendChild(row)
  }
}

// ── FAVORITES ─────────────────────────────────────────────────────────────────
function toggleCurrentFavorite() {
  const tab = getTab(); if (!tab) return
  const entry = library.entries.find(e => e.path === tab.path)
  if (!entry) return
  entry.favorite = !entry.favorite
  saveLib()
  renderFavsList()
}

function renderFavsList() {
  const favs = library.entries.filter(e => e.favorite)
  if (!favs.length) { favsList.innerHTML = '<p class="empty-msg">No favorites yet.</p>'; return }
  favsList.innerHTML = ''
  for (const e of favs) {
    const btn = document.createElement('button')
    btn.type = 'button'; btn.className = 'bm-btn'
    btn.innerHTML = `${ic('starFilled', 12)} <span>${e.title}</span>`
    btn.addEventListener('click', async () => {
      const r = await window.api.openPdfFromPath(e.path)
      await loadPdf(r.name, r.path, r.data)
    })
    favsList.appendChild(btn)
  }
}

// ── PAGE THUMBNAILS ────────────────────────────────────────────────────────────
function buildPageThumbnails(tab: Tab) {
  thumbList.innerHTML = ''
  thumbObserver?.disconnect()

  const total = tab.pdfDoc.numPages
  thumbObserver = new IntersectionObserver(async entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const item = entry.target as HTMLElement
      if (item.dataset.rendered) continue
      item.dataset.rendered = '1'
      const pn = parseInt(item.dataset.pageNum!)
      try {
        const page = await tab.pdfDoc.getPage(pn)
        const vp = page.getViewport({ scale: 1 })
        const thumbScale = 120 / vp.width
        const tvp = page.getViewport({ scale: thumbScale })
        const c = document.createElement('canvas')
        c.width = Math.round(tvp.width)
        c.height = Math.round(tvp.height)
        await page.render({ canvasContext: c.getContext('2d')!, viewport: tvp }).promise
        const img = item.querySelector<HTMLImageElement>('.thumb-img')!
        img.src = c.toDataURL('image/jpeg', 0.75)
      } catch { }
    }
  }, { root: thumbList, rootMargin: '200px 0px' })

  for (let i = 1; i <= total; i++) {
    const item = document.createElement('div')
    item.className = 'thumb-item' + (i === tab.currentPage ? ' active' : '')
    item.dataset.pageNum = String(i)
    item.innerHTML = `<img class="thumb-img" src="" alt="Page ${i}" loading="lazy"><span class="thumb-label">${i}</span>`
    item.addEventListener('click', () => jumpToPage(i))
    thumbList.appendChild(item)
    thumbObserver.observe(item)
  }
}

function syncThumbHighlight(pageNum: number) {
  const active = thumbList.querySelector('.thumb-item.active')
  active?.classList.remove('active')
  const next = thumbList.querySelector<HTMLElement>(`.thumb-item[data-page-num="${pageNum}"]`)
  next?.classList.add('active')
  next?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

// ── LIBRARY MANAGEMENT ────────────────────────────────────────────────────────
function genId(path: string) { return btoa(path).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16) }

function updateLibraryEntry(path: string, pages: number) {
  const entry = library.entries.find(e => e.path === path)
  if (entry) { entry.pages = pages; entry.lastOpened = Date.now() }
  saveLib()
}

async function addFolder() {
  const folder = await window.api.addFolder()
  if (!folder) return
  if (!library.folders.includes(folder)) library.folders.push(folder)
  await scanOneFolder(folder)
  saveLib(); renderHomeGrid(); renderHnFolders()
}

async function rescan() {
  library.entries = []
  for (const f of library.folders) await scanOneFolder(f)
  saveLib(); renderHomeGrid()
}

async function scanOneFolder(folder: string) {
  const scanned = await window.api.scanFolder(folder)
  for (const s of scanned) {
    if (!library.entries.find(e => e.path === s.path)) {
      library.entries.push({
        id: genId(s.path), path: s.path, filename: s.filename,
        title: s.filename.replace(/\.pdf$/i, ''),
        size: s.size, pages: 0, folderPath: s.folderPath,
        addedAt: Date.now(), lastOpened: null, thumbnail: null, favorite: false,
      })
    }
  }
}

// ── RECENT ────────────────────────────────────────────────────────────────────
function addToRecent(path: string, title: string) {
  recent = recent.filter(r => r.path !== path)
  const tab = getTab()
  recent.unshift({ path, title, lastOpened: Date.now(), page: tab?.currentPage ?? 1 })
  if (recent.length > 30) recent.pop()
  saveRec()
}

// ── THUMBNAIL GENERATION (library) ────────────────────────────────────────────
function enqueueThumbnail(path: string) {
  if (!thumbQueue.includes(path) && !thumbnails[path]) thumbQueue.push(path)
  if (!thumbWorking) processThumbQueue()
}

function queueThumbnail(path: string, pdfDoc: any) {
  if (thumbnails[path]) return
  generateThumb(path, pdfDoc).then(() => { saveThumbs() })
}

async function processThumbQueue() {
  if (!thumbQueue.length) { thumbWorking = false; return }
  thumbWorking = true
  const path = thumbQueue.shift()!
  try {
    const result = await window.api.openPdfFromPath(path)
    const doc = await (pdfjsLib as any).getDocument({ data: result.data }).promise
    await generateThumb(path, doc)
    // Update card in home grid
    const cards = homeGrid.querySelectorAll<HTMLElement>('.pdf-card')
    const list = homeEntries()
    const idx = list.findIndex(e => e.path === path)
    if (idx !== -1 && cards[idx]) {
      const thumbEl = cards[idx].querySelector('.card-thumb')!
      if (thumbnails[path]) thumbEl.innerHTML = `<img src="${thumbnails[path]}" alt="" loading="lazy">`
    }
    saveThumbs()
  } catch { }
  setTimeout(processThumbQueue, 80)
}

async function generateThumb(path: string, pdfDoc: any): Promise<void> {
  try {
    const page = await pdfDoc.getPage(1)
    const vp = page.getViewport({ scale: 1 })
    const scale = 180 / vp.width
    const tvp = page.getViewport({ scale })
    const c = document.createElement('canvas')
    c.width = Math.round(tvp.width); c.height = Math.round(tvp.height)
    await page.render({ canvasContext: c.getContext('2d')!, viewport: tvp }).promise
    thumbnails[path] = c.toDataURL('image/jpeg', 0.72)
  } catch { }
}

// ── SAVE PROGRESS ────────────────────────────────────────────────────────────
function saveReadingProgress(tab: Tab) {
  progress[tab.path] = { page: tab.currentPage, scale: tab.scale, viewMode, lastRead: Date.now() }
  saveProg()
}

// ── SIDEBAR RESIZE ────────────────────────────────────────────────────────────
function setupSidebarResize() {
  const resizer = $('sidebar-resizer')
  let dragging = false, startX = 0, startW = 0
  resizer.addEventListener('mousedown', e => {
    dragging = true; startX = e.clientX; startW = readerSidebar.offsetWidth
    document.body.style.cursor = 'ew-resize'
    document.body.style.userSelect = 'none'
  })
  document.addEventListener('mousemove', e => {
    if (!dragging) return
    const w = Math.max(160, Math.min(420, startW + e.clientX - startX))
    readerSidebar.style.width = `${w}px`
    settings.sidebarWidth = w
  })
  document.addEventListener('mouseup', () => {
    if (!dragging) return
    dragging = false
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    saveSets()
  })
}

// ── KEYBOARD SHORTCUTS ────────────────────────────────────────────────────────
function setupKeyboard() {
  document.addEventListener('keydown', e => {
    const inInput = ['INPUT','TEXTAREA','SELECT'].includes((document.activeElement as HTMLElement)?.tagName)
    if (inInput) return

    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'o') { e.preventDefault(); document.getElementById('btn-r-open')?.click() }
      if (e.key === 'f') { e.preventDefault(); toggleSearch() }
      if (e.key === 'd') { e.preventDefault(); addBookmark() }
      if (e.key === 'b') { e.preventDefault(); toggleSidebar() }
      if (e.key === '=') { e.preventDefault(); document.getElementById('btn-r-zin')?.click() }
      if (e.key === '-') { e.preventDefault(); document.getElementById('btn-r-zout')?.click() }
      return
    }

    if (e.key === 'F11') { e.preventDefault(); document.getElementById('btn-r-full')?.click() }
    if (e.key === 'Escape') {
      if (searchOpen) { searchOpen = false; searchBar.classList.add('hidden'); clearSearch() }
    }

    const tab = getTab(); if (!tab) return
    const step = viewMode === 'two-page' ? 2 : 1

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
      if (viewMode !== 'continuous') { e.preventDefault(); renderPage(tab.currentPage + step) }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      if (viewMode !== 'continuous') { e.preventDefault(); renderPage(tab.currentPage - step) }
    } else if (e.key === 'Home') { e.preventDefault(); renderPage(1) }
    else if (e.key === 'End')    { e.preventDefault(); renderPage(tab.pdfDoc.numPages) }
    else if (e.key === '+' || e.key === '=') { tab.scale = Math.min(tab.scale + 0.25, 5);   renderPage(tab.currentPage) }
    else if (e.key === '-')                  { tab.scale = Math.max(tab.scale - 0.25, 0.25); renderPage(tab.currentPage) }
    else if (e.key === 'w' || e.key === 'W') fitWidth()
    else if (e.key === 'f' || e.key === 'F') fitPage()
    else if (e.key === 'r') { tab.rotation = (tab.rotation + 90) % 360; rebuildView(tab) }
    else if (e.key === 'R') { tab.rotation = (tab.rotation + 270) % 360; rebuildView(tab) }
  })
}

// ── EVENT WIRING ──────────────────────────────────────────────────────────────
function wireEvents() {
  // Home screen
  document.querySelectorAll<HTMLButtonElement>('.hn-item[data-home-view]').forEach(btn => {
    btn.addEventListener('click', () => setHomeView(btn.dataset.homeView as HomeView))
  })
  on('btn-hn-add-folder',   () => addFolder())
  on('btn-hn-theme',        () => toggleTheme())
  on('btn-home-open',       async () => { const r = await window.api.openPdf(); if (r) await loadPdf(r.name, r.path, r.data) })
  on('btn-home-add-folder', () => addFolder())
  on('btn-home-rescan',     () => rescan())
  homeSearch.addEventListener('input', () => { homeFilter = homeSearch.value; renderHomeGrid() })
  homeSort$.addEventListener('change', () => { homeSort = homeSort$.value; renderHomeGrid() })

  // Reader sidebar tabs
  document.querySelectorAll<HTMLButtonElement>('.rst').forEach(btn => {
    btn.addEventListener('click', () => showSidebarPanel(btn.dataset.rst!))
  })
  on('btn-rs-add-bookmark', () => addBookmark())

  // Search bar
  on('btn-search-close', () => { searchOpen = false; searchBar.classList.add('hidden'); clearSearch() })
  on('btn-search-prev',  () => goToMatch(searchMatchIdx - 1))
  on('btn-search-next',  () => goToMatch(searchMatchIdx + 1))
  searchInput.addEventListener('input', () => { clearTimeout(searchDebounce); searchDebounce = window.setTimeout(runSearch, 400) })
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') goToMatch(e.shiftKey ? searchMatchIdx - 1 : searchMatchIdx + 1)
    if (e.key === 'Escape') { searchOpen = false; searchBar.classList.add('hidden'); clearSearch() }
  })

  // Note popup
  on('btn-note-save', () => {
    if (!pendingNoteData) return
    const { canvas, pageNum, rx, ry } = pendingNoteData
    const tab = getTab(); if (!tab) return
    const key = `${tab.path}:${pageNum}`
    if (!annotations[key]) annotations[key] = []
    annotations[key].push({
      id: String(Date.now()), type: 'note', page: pageNum,
      x: rx, y: ry, w: 22 / canvas.width, h: 22 / canvas.height,
      color: annotColor, text: noteText.value.trim(), createdAt: Date.now(),
    })
    saveAnnots()
    drawAnnotations(canvas, pageNum, tab.path)
    renderAnnotsList()
    updateStatusBar()
    notePopup.classList.add('hidden')
    pendingNoteData = null
  })
  on('btn-note-cancel', () => { notePopup.classList.add('hidden'); pendingNoteData = null })

  // Drag and drop on viewer
  const wrap = $('viewer-wrap')
  wrap.addEventListener('dragover',  e => { e.preventDefault(); wrap.classList.add('drag-over') })
  wrap.addEventListener('dragleave', () => wrap.classList.remove('drag-over'))
  wrap.addEventListener('drop', async e => {
    e.preventDefault(); wrap.classList.remove('drag-over')
    const file = e.dataTransfer?.files[0]
    if (file?.name.toLowerCase().endsWith('.pdf'))
      await loadPdf(file.name, '', new Uint8Array(await file.arrayBuffer()))
  })

  // Drag and drop on home grid
  homeGrid.addEventListener('dragover',  e => e.preventDefault())
  homeGrid.addEventListener('drop', async e => {
    e.preventDefault()
    const file = e.dataTransfer?.files[0]
    if (file?.name.toLowerCase().endsWith('.pdf'))
      await loadPdf(file.name, '', new Uint8Array(await file.arrayBuffer()))
  })

  // Menu actions from main process
  window.api.onPdfLoad(r => loadPdf(r.name, r.path, r.data))
  window.api.onMenuAction(action => {
    if (action === 'menu:add-folder')     addFolder()
    if (action === 'menu:toggle-sidebar') toggleSidebar()
    if (action === 'menu:search')         toggleSearch()
    if (action === 'menu:print')          window.print()
  })

  // Sidebar resize
  setupSidebarResize()
}

// ── INIT ──────────────────────────────────────────────────────────────────────
async function init() {
  await loadAll()
  applyTheme()

  // Apply saved sidebar width
  if (settings.sidebarWidth) readerSidebar.style.width = `${settings.sidebarWidth}px`
  if (!settings.sidebarOpen) readerSidebar.classList.add('collapsed')

  // Apply saved sidebar panel
  showSidebarPanel(settings.sidebarPanel)

  // Build ribbon
  buildRibbon()

  // Wire all events
  wireEvents()
  setupKeyboard()

  // Show home screen by default (or reader if tabs are open)
  showHome()
}

init()
