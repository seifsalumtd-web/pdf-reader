import './styles/main.css'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface PDFEntry {
  id: string; path: string; filename: string; title: string
  size: number; pages: number; folderPath: string
  addedAt: number; lastOpened: number | null; thumbnail: string | null
}
interface LibraryData { folders: string[]; entries: PDFEntry[] }
interface Progress { page: number; scale: number; scrollTop: number; lastRead: number }
interface Bookmark { id: string; pdfPath: string; page: number; label: string; createdAt: number }
interface RecentFile { path: string; title: string; lastOpened: number; page: number }
interface Settings { darkMode: boolean; sidebarOpen: boolean; sidebarPanel: string; sidebarWidth: number }
interface Tab { id: number; path: string; name: string; pdfDoc: any; currentPage: number; scale: number; rotation: number }
interface SearchMatch { page: number; snippets: string[] }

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

// ─────────────────────────────────────────────
// State
// ─────────────────────────────────────────────
let library: LibraryData = { folders: [], entries: [] }
let progress: Record<string, Progress> = {}
let bookmarks: Bookmark[] = []
let recent: RecentFile[] = []
let settings: Settings = { darkMode: true, sidebarOpen: true, sidebarPanel: 'library', sidebarWidth: 280 }
let thumbnails: Record<string, string> = {}

let tabs: Tab[] = []
let activeTabId: number | null = null
let nextTabId = 0
let rendering = false

let searchOpen = false
let searchMatches: SearchMatch[] = []
let searchMatchIdx = 0
let libFilter = ''
let libSort = 'name'
let thumbQueue: string[] = []
let thumbWorking = false

// ─────────────────────────────────────────────
// DOM refs
// ─────────────────────────────────────────────
const $ = (id: string) => document.getElementById(id)!
const canvas    = $('pdf-canvas')    as HTMLCanvasElement
const ctx       = canvas.getContext('2d')!
const pageInput = $('page-input')   as HTMLInputElement
const pageTotal = $('page-total')
const zoomLabel = $('zoom-level')
const tabBar    = $('tab-bar')
const viewer    = $('viewer')
const welcome   = $('welcome')
const searchBar = $('search-bar')
const searchInput = $('search-input') as HTMLInputElement
const searchStatus = $('search-status')
const libGrid   = $('library-grid')
const libSearch = $('lib-search')   as HTMLInputElement
const libSortEl = $('lib-sort')     as HTMLSelectElement
const tocTree   = $('toc-tree')
const bkList    = $('bookmarks-list')
const recList   = $('recent-list')
const folderChips = $('folder-chips')
const recWelcome  = $('recent-welcome')
const sidebar   = $('sidebar')
const sidebarContent = $('sidebar-content')

const btnPrev       = $('btn-prev')       as HTMLButtonElement
const btnNext       = $('btn-next')       as HTMLButtonElement
const btnFirst      = $('btn-first')      as HTMLButtonElement
const btnLast       = $('btn-last')       as HTMLButtonElement
const btnZoomIn     = $('btn-zoom-in')    as HTMLButtonElement
const btnZoomOut    = $('btn-zoom-out')   as HTMLButtonElement
const btnZoomActual = $('btn-zoom-actual')as HTMLButtonElement
const btnFitWidth   = $('btn-fit-width')  as HTMLButtonElement
const btnFitPage    = $('btn-fit-page')   as HTMLButtonElement
const btnRotate     = $('btn-rotate')     as HTMLButtonElement
const btnSearchToggle = $('btn-search-toggle') as HTMLButtonElement
const btnBookmarkPage = $('btn-bookmark-page') as HTMLButtonElement
const btnFullscreen = $('btn-fullscreen') as HTMLButtonElement
const btnTheme      = $('btn-theme')      as HTMLButtonElement
const iconDark      = $('icon-theme-dark')
const iconLight     = $('icon-theme-light')

// ─────────────────────────────────────────────
// Persistence
// ─────────────────────────────────────────────
async function loadAll() {
  const [lib, prog, bms, rec, sets, thumbs] = await Promise.all([
    window.api.loadData('library'),
    window.api.loadData('progress'),
    window.api.loadData('bookmarks'),
    window.api.loadData('recent'),
    window.api.loadData('settings'),
    window.api.loadData('thumbnails'),
  ])
  if (lib)   library   = lib
  if (prog)  progress  = prog
  if (bms)   bookmarks = bms
  if (rec)   recent    = rec
  if (sets)  settings  = { ...settings, ...sets }
  if (thumbs) thumbnails = thumbs
}

const saveLib  = () => window.api.saveData('library', library)
const saveProg = () => window.api.saveData('progress', progress)
const saveBms  = () => window.api.saveData('bookmarks', bookmarks)
const saveRec  = () => window.api.saveData('recent', recent)
const saveSets = () => window.api.saveData('settings', settings)
const saveThumbs = () => window.api.saveData('thumbnails', thumbnails)

// ─────────────────────────────────────────────
// Theme
// ─────────────────────────────────────────────
function applyTheme() {
  document.documentElement.setAttribute('data-theme', settings.darkMode ? 'dark' : 'light')
  iconDark.style.display  = settings.darkMode ? '' : 'none'
  iconLight.style.display = settings.darkMode ? 'none' : ''
}

function toggleTheme() {
  settings.darkMode = !settings.darkMode
  applyTheme()
  saveSets()
}

// ─────────────────────────────────────────────
// Sidebar
// ─────────────────────────────────────────────
function applySidebar() {
  sidebar.classList.toggle('collapsed', !settings.sidebarOpen)
  $('btn-collapse-sidebar').querySelector('svg')!.style.transform =
    settings.sidebarOpen ? '' : 'rotate(180deg)'
}

function toggleSidebar() {
  settings.sidebarOpen = !settings.sidebarOpen
  applySidebar()
  saveSets()
}

function showPanel(panel: string) {
  settings.sidebarPanel = panel
  document.querySelectorAll('.sidebar-panel').forEach(p => p.classList.remove('active'))
  document.querySelectorAll('.rail-btn').forEach(b => b.classList.remove('active'))
  $(`panel-${panel}`).classList.add('active')
  document.querySelector(`.rail-btn[data-panel="${panel}"]`)?.classList.add('active')
  if (!settings.sidebarOpen) { settings.sidebarOpen = true; applySidebar() }
  saveSets()
}

// ─────────────────────────────────────────────
// Tab helpers
// ─────────────────────────────────────────────
function getTab(): Tab | null { return tabs.find(t => t.id === activeTabId) ?? null }

function renderTabBar() {
  tabBar.innerHTML = ''
  for (const tab of tabs) {
    const el = document.createElement('div')
    el.className = 'tab' + (tab.id === activeTabId ? ' active' : '')
    const name = document.createElement('span')
    name.className = 'tab-name'; name.textContent = tab.name; name.title = tab.name
    const close = document.createElement('button')
    close.type = 'button'; close.className = 'tab-close'; close.textContent = '×'; close.title = 'Close'
    close.addEventListener('click', e => { e.stopPropagation(); closeTab(tab.id) })
    el.appendChild(name); el.appendChild(close)
    el.addEventListener('click', () => activateTab(tab.id))
    tabBar.appendChild(el)
  }
  tabBar.querySelector('.tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

async function activateTab(id: number) {
  activeTabId = id
  renderTabBar()
  const tab = getTab()
  if (!tab) return
  viewer.classList.remove('hidden'); viewer.style.display = ''
  welcome.style.display = 'none'
  setControls(true)
  await loadTOC(tab.pdfDoc)
  renderBookmarks()
  await renderPage(tab.currentPage)
  // restore scroll after render
  const prog = progress[tab.path]
  if (prog && prog.page === tab.currentPage) {
    requestAnimationFrame(() => { viewer.scrollTop = prog.scrollTop })
  }
}

function closeTab(id: number) {
  const idx = tabs.findIndex(t => t.id === id)
  if (idx === -1) return
  // save progress before closing
  const closing = tabs[idx]
  saveReadingProgress(closing)
  tabs.splice(idx, 1)
  if (activeTabId === id) {
    const next = tabs[idx] ?? tabs[idx - 1] ?? null
    if (next) { activateTab(next.id) } else { showWelcome() }
  }
  renderTabBar()
}

function showWelcome() {
  activeTabId = null
  viewer.style.display = 'none'
  viewer.classList.add('hidden')
  welcome.style.display = ''
  tocTree.innerHTML = '<p class="empty-msg">Open a PDF to see its table of contents.</p>'
  pageInput.value = '1'; pageTotal.textContent = '/ —'; zoomLabel.textContent = '100%'
  setControls(false)
  renderWelcomeRecent()
}

// ─────────────────────────────────────────────
// PDF Loading
// ─────────────────────────────────────────────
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

// ─────────────────────────────────────────────
// Page Rendering
// ─────────────────────────────────────────────
async function renderPage(num: number) {
  const tab = getTab()
  if (!tab || rendering) return
  rendering = true
  tab.currentPage = Math.max(1, Math.min(num, tab.pdfDoc.numPages))
  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const vp = page.getViewport({ scale: tab.scale, rotation: tab.rotation })
  canvas.width = vp.width; canvas.height = vp.height
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport: vp }).promise
  pageInput.value = String(tab.currentPage)
  pageInput.max   = String(tab.pdfDoc.numPages)
  pageTotal.textContent   = `/ ${tab.pdfDoc.numPages}`
  zoomLabel.textContent   = `${Math.round(tab.scale * 100)}%`
  btnPrev.disabled  = tab.currentPage <= 1
  btnFirst.disabled = tab.currentPage <= 1
  btnNext.disabled  = tab.currentPage >= tab.pdfDoc.numPages
  btnLast.disabled  = tab.currentPage >= tab.pdfDoc.numPages
  saveReadingProgress(tab)
  rendering = false
}

function saveReadingProgress(tab: Tab) {
  progress[tab.path] = { page: tab.currentPage, scale: tab.scale, scrollTop: viewer.scrollTop, lastRead: Date.now() }
  saveProg()
}

// ─────────────────────────────────────────────
// Zoom helpers
// ─────────────────────────────────────────────
async function fitWidth() {
  const tab = getTab(); if (!tab) return
  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const base = page.getViewport({ scale: 1, rotation: tab.rotation })
  tab.scale = (viewer.clientWidth - 48) / base.width
  await renderPage(tab.currentPage)
}

async function fitPage() {
  const tab = getTab(); if (!tab) return
  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const base = page.getViewport({ scale: 1, rotation: tab.rotation })
  tab.scale = Math.min((viewer.clientWidth - 48) / base.width, (viewer.clientHeight - 48) / base.height)
  await renderPage(tab.currentPage)
}

function setControls(on: boolean) {
  const tab = getTab()
  const atStart = !on || (tab ? tab.currentPage <= 1 : true)
  const atEnd   = !on || (tab ? tab.currentPage >= (tab.pdfDoc?.numPages ?? 1) : true)
  btnPrev.disabled = btnFirst.disabled = atStart
  btnNext.disabled = btnLast.disabled  = atEnd
  btnZoomIn.disabled = btnZoomOut.disabled = btnZoomActual.disabled =
  btnFitWidth.disabled = btnFitPage.disabled = btnRotate.disabled =
  btnSearchToggle.disabled = btnBookmarkPage.disabled = pageInput.disabled = !on
}

// ─────────────────────────────────────────────
// Table of Contents
// ─────────────────────────────────────────────
async function loadTOC(pdfDoc: any) {
  tocTree.innerHTML = ''
  let outline: any[]
  try { outline = await pdfDoc.getOutline() } catch { outline = [] }
  if (!outline || !outline.length) {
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
    btn.type = 'button'
    btn.className = 'toc-item'
    btn.textContent = item.title ?? '(untitled)'
    btn.addEventListener('click', async () => {
      const tab = getTab(); if (!tab) return
      try {
        let dest = item.dest
        if (typeof dest === 'string') dest = await pdfDoc.getDestination(dest)
        if (Array.isArray(dest)) {
          const pageIdx = await pdfDoc.getPageIndex(dest[0])
          await renderPage(pageIdx + 1)
        }
      } catch {}
    })
    li.appendChild(btn)
    if (item.items?.length) {
      li.appendChild(await buildTOCList(pdfDoc, item.items, depth + 1))
    }
    ul.appendChild(li)
  }
  return ul
}

// ─────────────────────────────────────────────
// In-Document Search
// ─────────────────────────────────────────────
function toggleSearch() {
  const tab = getTab(); if (!tab) return
  searchOpen = !searchOpen
  searchBar.classList.toggle('hidden', !searchOpen)
  if (searchOpen) { searchInput.focus(); searchInput.select() }
  else { clearSearch() }
}

function clearSearch() {
  searchMatches = []; searchMatchIdx = 0
  searchStatus.textContent = ''
  searchInput.value = ''
}

async function runSearch() {
  const tab = getTab(); if (!tab) return
  const query = searchInput.value.trim().toLowerCase()
  if (!query) { clearSearch(); return }
  searchMatches = []
  const total = tab.pdfDoc.numPages
  for (let i = 1; i <= total; i++) {
    const page = await tab.pdfDoc.getPage(i)
    const content = await page.getTextContent()
    const text = content.items.map((it: any) => it.str).join(' ').toLowerCase()
    if (text.includes(query)) {
      const idx = text.indexOf(query)
      const snippet = text.slice(Math.max(0, idx - 30), idx + query.length + 30)
      searchMatches.push({ page: i, snippets: [snippet] })
    }
  }
  searchMatchIdx = 0
  updateSearchStatus()
  if (searchMatches.length) goToMatch(0)
}

function updateSearchStatus() {
  if (!searchMatches.length) { searchStatus.textContent = 'No results'; return }
  searchStatus.textContent = `${searchMatchIdx + 1} / ${searchMatches.length}`
}

async function goToMatch(idx: number) {
  if (!searchMatches.length) return
  searchMatchIdx = ((idx % searchMatches.length) + searchMatches.length) % searchMatches.length
  updateSearchStatus()
  await renderPage(searchMatches[searchMatchIdx].page)
}

// ─────────────────────────────────────────────
// Bookmarks
// ─────────────────────────────────────────────
function addBookmark() {
  const tab = getTab(); if (!tab) return
  const existing = bookmarks.find(b => b.pdfPath === tab.path && b.page === tab.currentPage)
  if (existing) return
  const bm: Bookmark = {
    id: `${Date.now()}`,
    pdfPath: tab.path,
    page: tab.currentPage,
    label: `Page ${tab.currentPage}`,
    createdAt: Date.now(),
  }
  bookmarks.push(bm)
  saveBms()
  renderBookmarks()
  showPanel('bookmarks')
}

function renderBookmarks() {
  const tab = getTab()
  const relevant = tab ? bookmarks.filter(b => b.pdfPath === tab.path) : bookmarks
  if (!relevant.length) {
    bkList.innerHTML = '<p class="empty-msg">No bookmarks for this document.</p>'
    return
  }
  bkList.innerHTML = ''
  for (const bm of relevant) {
    const row = document.createElement('div')
    row.className = 'bm-row'
    const lbl = document.createElement('button')
    lbl.type = 'button'; lbl.className = 'bm-btn'
    lbl.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg> ${bm.label}`
    lbl.addEventListener('click', async () => {
      if (!tab || tab.path !== bm.pdfPath) {
        const result = await window.api.openPdfFromPath(bm.pdfPath)
        await loadPdf(result.name, result.path, result.data)
      }
      await renderPage(bm.page)
    })
    const del = document.createElement('button')
    del.type = 'button'; del.className = 'bm-del'; del.textContent = '×'; del.title = 'Remove bookmark'
    del.addEventListener('click', () => {
      bookmarks = bookmarks.filter(b => b.id !== bm.id)
      saveBms(); renderBookmarks()
    })
    row.appendChild(lbl); row.appendChild(del)
    bkList.appendChild(row)
  }
}

// ─────────────────────────────────────────────
// Recent Files
// ─────────────────────────────────────────────
function addToRecent(path: string, title: string) {
  recent = recent.filter(r => r.path !== path)
  const tab = getTab()
  recent.unshift({ path, title, lastOpened: Date.now(), page: tab?.currentPage ?? 1 })
  if (recent.length > 20) recent.pop()
  saveRec()
  renderRecent()
  renderWelcomeRecent()
}

function renderRecent() {
  if (!recent.length) { recList.innerHTML = '<p class="empty-msg">No recent files.</p>'; return }
  recList.innerHTML = ''
  for (const rf of recent.slice(0, 15)) {
    const btn = document.createElement('button')
    btn.type = 'button'; btn.className = 'recent-item'
    const date = new Date(rf.lastOpened).toLocaleDateString()
    btn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
      <div class="recent-info"><span class="recent-title">${rf.title}</span><span class="recent-date">p.${rf.page} · ${date}</span></div>`
    btn.addEventListener('click', async () => {
      try {
        const result = await window.api.openPdfFromPath(rf.path)
        await loadPdf(result.name, result.path, result.data)
      } catch { recList.innerHTML = `<p class="empty-msg error">File not found</p>` }
    })
    recList.appendChild(btn)
  }
}

function renderWelcomeRecent() {
  if (!recent.length) { recWelcome.innerHTML = ''; return }
  recWelcome.innerHTML = '<p class="recent-label">Recent</p>'
  const list = document.createElement('div')
  list.className = 'welcome-recent-list'
  for (const rf of recent.slice(0, 5)) {
    const btn = document.createElement('button')
    btn.type = 'button'; btn.className = 'welcome-recent-item'
    btn.textContent = rf.title
    btn.addEventListener('click', async () => {
      try {
        const result = await window.api.openPdfFromPath(rf.path)
        await loadPdf(result.name, result.path, result.data)
      } catch {}
    })
    list.appendChild(btn)
  }
  recWelcome.appendChild(list)
}

// ─────────────────────────────────────────────
// Library
// ─────────────────────────────────────────────
function genId(path: string) { return btoa(path).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16) }

function updateLibraryEntry(path: string, pages: number) {
  const entry = library.entries.find(e => e.path === path)
  if (entry) { entry.pages = pages; entry.lastOpened = Date.now() }
  saveLib()
  renderLibrary()
}

async function addFolder() {
  const folder = await window.api.addFolder()
  if (!folder) return
  if (!library.folders.includes(folder)) library.folders.push(folder)
  await scanOneFolder(folder)
  saveLib(); renderLibrary(); renderFolderChips()
}

async function rescan() {
  library.entries = []
  for (const f of library.folders) await scanOneFolder(f)
  saveLib(); renderLibrary()
}

async function scanOneFolder(folder: string) {
  const scanned = await window.api.scanFolder(folder)
  for (const s of scanned) {
    const exists = library.entries.find(e => e.path === s.path)
    if (!exists) {
      library.entries.push({
        id: genId(s.path), path: s.path, filename: s.filename,
        title: s.filename.replace(/\.pdf$/i, ''),
        size: s.size, pages: 0, folderPath: s.folderPath,
        addedAt: Date.now(), lastOpened: null, thumbnail: null,
      })
    }
  }
}

function removeFolder(folder: string) {
  library.folders = library.folders.filter(f => f !== folder)
  library.entries = library.entries.filter(e => e.folderPath !== folder)
  saveLib(); renderLibrary(); renderFolderChips()
}

function renderFolderChips() {
  folderChips.innerHTML = ''
  for (const f of library.folders) {
    const chip = document.createElement('div')
    chip.className = 'folder-chip'
    const name = f.split(/[\\/]/).pop() ?? f
    chip.title = f
    chip.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg><span>${name}</span>`
    const del = document.createElement('button')
    del.type = 'button'; del.className = 'chip-del'; del.textContent = '×'; del.title = `Remove ${f}`
    del.addEventListener('click', e => { e.stopPropagation(); removeFolder(f) })
    chip.appendChild(del)
    folderChips.appendChild(chip)
  }
}

function sortedEntries(): PDFEntry[] {
  const query = libFilter.toLowerCase()
  let list = query
    ? library.entries.filter(e => e.title.toLowerCase().includes(query) || e.filename.toLowerCase().includes(query))
    : [...library.entries]
  switch (libSort) {
    case 'added':    list.sort((a, b) => b.addedAt - a.addedAt); break
    case 'opened':   list.sort((a, b) => (b.lastOpened ?? 0) - (a.lastOpened ?? 0)); break
    case 'size':     list.sort((a, b) => b.size - a.size); break
    case 'progress': list.sort((a, b) => {
      const pa = a.pages ? (progress[a.path]?.page ?? 0) / a.pages : 0
      const pb = b.pages ? (progress[b.path]?.page ?? 0) / b.pages : 0
      return pb - pa
    }); break
    default:         list.sort((a, b) => a.title.localeCompare(b.title))
  }
  return list
}

function renderLibrary() {
  const list = sortedEntries()
  if (!list.length && !library.folders.length) {
    libGrid.innerHTML = '<div class="lib-empty"><p>No folders added yet.</p><p>Click <strong>+</strong> to add a folder.</p></div>'
    return
  }
  if (!list.length) {
    libGrid.innerHTML = '<div class="lib-empty"><p>No PDFs found.</p></div>'
    return
  }
  libGrid.innerHTML = ''
  for (const entry of list) {
    const card = document.createElement('div')
    card.className = 'pdf-card'
    const prog = entry.pages ? Math.round(((progress[entry.path]?.page ?? 0) / entry.pages) * 100) : 0
    const thumb = thumbnails[entry.path] ?? entry.thumbnail
    const size  = (entry.size / 1024 / 1024).toFixed(1)
    const date  = entry.lastOpened ? new Date(entry.lastOpened).toLocaleDateString() : 'Never'
    card.innerHTML = `
      <div class="card-thumb">${thumb ? `<img src="${thumb}" alt="">` : `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>`}</div>
      <div class="card-info">
        <div class="card-title" title="${entry.title}">${entry.title}</div>
        <div class="card-meta">${entry.pages ? `${entry.pages} pages` : ''} · ${size} MB</div>
        <div class="card-meta">Opened: ${date}</div>
        ${entry.pages && prog > 0 ? `<div class="card-progress"><div class="card-progress-bar" style="width:${prog}%"></div></div>` : ''}
      </div>`
    card.addEventListener('click', async () => {
      try {
        const result = await window.api.openPdfFromPath(entry.path)
        await loadPdf(result.name, result.path, result.data)
      } catch (e) {
        card.classList.add('card-error')
        console.error('[library open]', e)
      }
    })
    libGrid.appendChild(card)
    if (!thumb) enqueueThumbnail(entry.path)
  }
}

// ─────────────────────────────────────────────
// Thumbnail generation (lazy, one at a time)
// ─────────────────────────────────────────────
function enqueueThumbnail(path: string) {
  if (!thumbQueue.includes(path) && !thumbnails[path]) thumbQueue.push(path)
  if (!thumbWorking) processThumbQueue()
}

function queueThumbnail(path: string, pdfDoc: any) {
  if (thumbnails[path]) return
  generateThumb(path, pdfDoc).then(() => { renderLibrary(); saveThumbs() })
}

async function processThumbQueue() {
  if (!thumbQueue.length) { thumbWorking = false; return }
  thumbWorking = true
  const path = thumbQueue.shift()!
  try {
    const result = await window.api.openPdfFromPath(path)
    const pdfDoc = await (pdfjsLib as any).getDocument({ data: result.data }).promise
    await generateThumb(path, pdfDoc)
    // update the card in place
    const cards = libGrid.querySelectorAll('.pdf-card')
    const list = sortedEntries()
    const idx = list.findIndex(e => e.path === path)
    if (idx !== -1 && cards[idx]) {
      const thumbEl = cards[idx].querySelector('.card-thumb')!
      if (thumbnails[path]) thumbEl.innerHTML = `<img src="${thumbnails[path]}" alt="">`
    }
    saveThumbs()
  } catch {}
  setTimeout(processThumbQueue, 100)
}

async function generateThumb(path: string, pdfDoc: any): Promise<void> {
  try {
    const page = await pdfDoc.getPage(1)
    const vp = page.getViewport({ scale: 1 })
    const scale = 180 / vp.width
    const scaled = page.getViewport({ scale })
    const c = document.createElement('canvas')
    c.width = scaled.width; c.height = scaled.height
    const cx = c.getContext('2d')!
    await page.render({ canvasContext: cx, viewport: scaled }).promise
    thumbnails[path] = c.toDataURL('image/jpeg', 0.7)
  } catch {}
}

// ─────────────────────────────────────────────
// Event Handlers
// ─────────────────────────────────────────────

// Open PDF
$('btn-open').addEventListener('click', async () => {
  const r = await window.api.openPdf()
  if (r) await loadPdf(r.name, r.path, r.data)
})
$('btn-welcome-open').addEventListener('click', () => $('btn-open').click())
$('btn-welcome-folder').addEventListener('click', () => addFolder())

// File menu & keyboard menu events
window.api.onPdfLoad(r => loadPdf(r.name, r.path, r.data))
window.api.onMenuAction(action => {
  if (action === 'menu:add-folder')      addFolder()
  if (action === 'menu:toggle-sidebar')  toggleSidebar()
  if (action === 'menu:search')          toggleSearch()
  if (action === 'menu:print')           window.print()
})

// Navigation
btnFirst.addEventListener('click', () => renderPage(1))
btnPrev.addEventListener('click',  () => { const t = getTab(); if (t) renderPage(t.currentPage - 1) })
btnNext.addEventListener('click',  () => { const t = getTab(); if (t) renderPage(t.currentPage + 1) })
btnLast.addEventListener('click',  () => { const t = getTab(); if (t) renderPage(t.pdfDoc.numPages) })

$('page-form').addEventListener('submit', e => {
  e.preventDefault()
  const n = parseInt(pageInput.value, 10)
  if (!isNaN(n)) renderPage(n)
  pageInput.blur()
})

// Zoom
btnZoomIn.addEventListener('click', () => {
  const t = getTab(); if (!t) return; t.scale = Math.min(t.scale + 0.25, 5); renderPage(t.currentPage)
})
btnZoomOut.addEventListener('click', () => {
  const t = getTab(); if (!t) return; t.scale = Math.max(t.scale - 0.25, 0.25); renderPage(t.currentPage)
})
btnZoomActual.addEventListener('click', () => {
  const t = getTab(); if (!t) return; t.scale = 1; renderPage(t.currentPage)
})
btnFitWidth.addEventListener('click',  () => fitWidth())
btnFitPage.addEventListener('click',   () => fitPage())

// Rotate
btnRotate.addEventListener('click', () => {
  const t = getTab(); if (!t) return
  t.rotation = (t.rotation + 90) % 360; renderPage(t.currentPage)
})

// Search
btnSearchToggle.addEventListener('click', () => toggleSearch())
$('btn-search-close').addEventListener('click', () => { searchOpen = false; searchBar.classList.add('hidden'); clearSearch() })
$('btn-search-prev').addEventListener('click', () => goToMatch(searchMatchIdx - 1))
$('btn-search-next').addEventListener('click', () => goToMatch(searchMatchIdx + 1))
let searchDebounce = 0
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce)
  searchDebounce = window.setTimeout(() => runSearch(), 400)
})
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') goToMatch(e.shiftKey ? searchMatchIdx - 1 : searchMatchIdx + 1)
  if (e.key === 'Escape') { searchOpen = false; searchBar.classList.add('hidden'); clearSearch() }
})

// Bookmarks
btnBookmarkPage.addEventListener('click', () => addBookmark())
$('btn-add-bookmark').addEventListener('click', () => addBookmark())

// Fullscreen
btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen()
  else document.exitFullscreen()
})

// Theme
btnTheme.addEventListener('click', () => toggleTheme())

// Sidebar
$('btn-collapse-sidebar').addEventListener('click', () => toggleSidebar())
document.querySelectorAll('.rail-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const panel = (btn as HTMLElement).dataset.panel!
    if (settings.sidebarPanel === panel && settings.sidebarOpen) toggleSidebar()
    else showPanel(panel)
  })
})

// Library controls
$('btn-add-folder').addEventListener('click', () => addFolder())
$('btn-rescan').addEventListener('click', () => rescan())
libSearch.addEventListener('input', () => { libFilter = libSearch.value; renderLibrary() })
libSortEl.addEventListener('change', () => { libSort = libSortEl.value; renderLibrary() })

// Drag and drop
viewer.addEventListener('dragover',  e => { e.preventDefault(); viewer.classList.add('drag-over') })
viewer.addEventListener('dragleave', () => viewer.classList.remove('drag-over'))
viewer.addEventListener('drop', async e => {
  e.preventDefault(); viewer.classList.remove('drag-over')
  const file = e.dataTransfer?.files[0]
  if (!file || !file.name.toLowerCase().endsWith('.pdf')) return
  await loadPdf(file.name, '', new Uint8Array(await file.arrayBuffer()))
})
welcome.addEventListener('dragover',  e => { e.preventDefault(); welcome.classList.add('drag-over') })
welcome.addEventListener('dragleave', () => welcome.classList.remove('drag-over'))
welcome.addEventListener('drop', async e => {
  e.preventDefault(); welcome.classList.remove('drag-over')
  const file = e.dataTransfer?.files[0]
  if (!file || !file.name.toLowerCase().endsWith('.pdf')) return
  await loadPdf(file.name, '', new Uint8Array(await file.arrayBuffer()))
})

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (document.activeElement === pageInput || document.activeElement === searchInput || document.activeElement === libSearch) return
  if (e.ctrlKey) {
    if (e.key === 'o') { e.preventDefault(); $('btn-open').click() }
    if (e.key === 'O') { e.preventDefault(); addFolder() }
    if (e.key === 'f') { e.preventDefault(); toggleSearch() }
    if (e.key === 'd') { e.preventDefault(); addBookmark() }
    if (e.key === 'b') { e.preventDefault(); toggleSidebar() }
    if (e.key === '=') { e.preventDefault(); btnZoomIn.click() }
    if (e.key === '-') { e.preventDefault(); btnZoomOut.click() }
    return
  }
  if (e.key === 'F11') { e.preventDefault(); btnFullscreen.click() }
  const t = getTab(); if (!t) return
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); renderPage(t.currentPage + 1) }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); renderPage(t.currentPage - 1) }
  else if (e.key === 'Home') { e.preventDefault(); renderPage(1) }
  else if (e.key === 'End')  { e.preventDefault(); renderPage(t.pdfDoc.numPages) }
  else if (e.key === '+' || e.key === '=') { t.scale = Math.min(t.scale + 0.25, 5);   renderPage(t.currentPage) }
  else if (e.key === '-')                  { t.scale = Math.max(t.scale - 0.25, 0.25); renderPage(t.currentPage) }
  else if (e.key === 'w' || e.key === 'W') fitWidth()
  else if (e.key === 'f' || e.key === 'F') fitPage()
  else if (e.key === 'r' || e.key === 'R') { t.rotation = (t.rotation + 90) % 360; renderPage(t.currentPage) }
})

// ─────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────
async function init() {
  await loadAll()
  applyTheme()
  applySidebar()
  showPanel(settings.sidebarPanel)
  renderFolderChips()
  renderLibrary()
  renderBookmarks()
  renderRecent()
  renderWelcomeRecent()
  libSortEl.value = libSort
}

init()
