import './styles/main.css'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'

declare global {
  interface Window {
    api: {
      openPdf(): Promise<{ name: string; data: Uint8Array } | null>
      onPdfLoad(cb: (payload: { name: string; data: Uint8Array }) => void): void
    }
  }
}

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

interface Tab {
  id: number
  name: string
  pdfDoc: any
  currentPage: number
  scale: number
  rotation: number
}

let tabs: Tab[] = []
let activeTabId: number | null = null
let nextTabId = 0
let rendering = false

const canvas     = document.getElementById('pdf-canvas') as HTMLCanvasElement
const ctx        = canvas.getContext('2d')!
const pageInput  = document.getElementById('page-input') as HTMLInputElement
const pageTotal  = document.getElementById('page-total')!
const zoomLabel  = document.getElementById('zoom-level')!
const fileLabel  = document.getElementById('filename')!
const dropHint   = document.getElementById('drop-hint')!
const viewer     = document.getElementById('viewer')!
const tabBar     = document.getElementById('tab-bar')!

const btnPrev     = document.getElementById('btn-prev')      as HTMLButtonElement
const btnNext     = document.getElementById('btn-next')      as HTMLButtonElement
const btnZoomIn   = document.getElementById('btn-zoom-in')   as HTMLButtonElement
const btnZoomOut  = document.getElementById('btn-zoom-out')  as HTMLButtonElement
const btnFitWidth = document.getElementById('btn-fit-width') as HTMLButtonElement
const btnFitPage  = document.getElementById('btn-fit-page')  as HTMLButtonElement
const btnRotate   = document.getElementById('btn-rotate')    as HTMLButtonElement

function getActiveTab(): Tab | null {
  return tabs.find(t => t.id === activeTabId) ?? null
}

function renderTabBar(): void {
  tabBar.innerHTML = ''
  for (const tab of tabs) {
    const el = document.createElement('div')
    el.className = 'tab' + (tab.id === activeTabId ? ' active' : '')
    el.dataset.id = String(tab.id)

    const name = document.createElement('span')
    name.className = 'tab-name'
    name.textContent = tab.name
    name.title = tab.name

    const closeBtn = document.createElement('button')
    closeBtn.className = 'tab-close'
    closeBtn.type = 'button'
    closeBtn.textContent = '×'
    closeBtn.title = 'Close'
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeTab(tab.id) })

    el.appendChild(name)
    el.appendChild(closeBtn)
    el.addEventListener('click', () => activateTab(tab.id))
    tabBar.appendChild(el)
  }

  const activeEl = tabBar.querySelector('.tab.active') as HTMLElement | null
  activeEl?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

async function activateTab(id: number): Promise<void> {
  activeTabId = id
  renderTabBar()
  const tab = getActiveTab()
  if (!tab) return
  fileLabel.textContent = tab.name
  dropHint.style.display = 'none'
  canvas.style.display = 'block'
  viewer.scrollTop = 0
  setControlsEnabled(true)
  await renderPage(tab.currentPage)
}

function closeTab(id: number): void {
  const idx = tabs.findIndex(t => t.id === id)
  if (idx === -1) return
  tabs.splice(idx, 1)

  if (activeTabId === id) {
    const next = tabs[idx] ?? tabs[idx - 1] ?? null
    if (next) {
      activateTab(next.id)
    } else {
      activeTabId = null
      showEmpty()
    }
  }
  renderTabBar()
}

function showEmpty(): void {
  fileLabel.textContent = ''
  dropHint.style.display = 'flex'
  canvas.style.display = 'none'
  pageInput.value = '1'
  pageTotal.textContent = '/ —'
  zoomLabel.textContent = '100%'
  setControlsEnabled(false)
}

async function loadPdf(name: string, data: Uint8Array): Promise<void> {
  try {
    const pdfDoc = await (pdfjsLib as any).getDocument({ data }).promise
    const id = nextTabId++
    tabs.push({ id, name, pdfDoc, currentPage: 1, scale: 1.3, rotation: 0 })
    await activateTab(id)
  } catch (err) {
    console.error('[loadPdf]', err)
  }
}

async function renderPage(num: number): Promise<void> {
  const tab = getActiveTab()
  if (!tab || rendering) return
  rendering = true

  tab.currentPage = Math.max(1, Math.min(num, tab.pdfDoc.numPages))

  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const viewport = page.getViewport({ scale: tab.scale, rotation: tab.rotation })

  canvas.width  = viewport.width
  canvas.height = viewport.height
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport }).promise

  pageInput.value       = String(tab.currentPage)
  pageInput.max         = String(tab.pdfDoc.numPages)
  pageTotal.textContent = `/ ${tab.pdfDoc.numPages}`
  zoomLabel.textContent = `${Math.round(tab.scale * 100)}%`
  btnPrev.disabled = tab.currentPage <= 1
  btnNext.disabled = tab.currentPage >= tab.pdfDoc.numPages
  rendering = false
}

async function fitWidth(): Promise<void> {
  const tab = getActiveTab()
  if (!tab) return
  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const base = page.getViewport({ scale: 1, rotation: tab.rotation })
  tab.scale = (viewer.clientWidth - 48) / base.width
  await renderPage(tab.currentPage)
}

async function fitPage(): Promise<void> {
  const tab = getActiveTab()
  if (!tab) return
  const page = await tab.pdfDoc.getPage(tab.currentPage)
  const base = page.getViewport({ scale: 1, rotation: tab.rotation })
  tab.scale = Math.min(
    (viewer.clientWidth - 48)  / base.width,
    (viewer.clientHeight - 48) / base.height,
  )
  await renderPage(tab.currentPage)
}

function setControlsEnabled(on: boolean): void {
  const tab = getActiveTab()
  btnPrev.disabled     = !on || (tab ? tab.currentPage <= 1 : true)
  btnNext.disabled     = !on || (tab ? tab.currentPage >= (tab.pdfDoc?.numPages ?? 1) : true)
  btnZoomIn.disabled   = !on
  btnZoomOut.disabled  = !on
  btnFitWidth.disabled = !on
  btnFitPage.disabled  = !on
  btnRotate.disabled   = !on
  pageInput.disabled   = !on
}

// Toolbar: Open PDF
document.getElementById('btn-open')!.addEventListener('click', async () => {
  try {
    const result = await window.api.openPdf()
    if (!result) return
    await loadPdf(result.name, result.data)
  } catch (err) {
    console.error('[btn-open]', err)
  }
})

// File menu push
window.api.onPdfLoad((payload) => loadPdf(payload.name, payload.data))

// Page nav
btnPrev.addEventListener('click', () => { const t = getActiveTab(); if (t) renderPage(t.currentPage - 1) })
btnNext.addEventListener('click', () => { const t = getActiveTab(); if (t) renderPage(t.currentPage + 1) })

// Page jump form
document.getElementById('page-form')!.addEventListener('submit', (e) => {
  e.preventDefault()
  const tab = getActiveTab()
  if (!tab) return
  const num = parseInt(pageInput.value, 10)
  if (!isNaN(num)) renderPage(num)
  pageInput.blur()
})

// Zoom
btnZoomIn.addEventListener('click', () => {
  const t = getActiveTab(); if (!t) return
  t.scale = Math.min(t.scale + 0.25, 5); renderPage(t.currentPage)
})
btnZoomOut.addEventListener('click', () => {
  const t = getActiveTab(); if (!t) return
  t.scale = Math.max(t.scale - 0.25, 0.25); renderPage(t.currentPage)
})

// Fit
btnFitWidth.addEventListener('click', () => fitWidth())
btnFitPage.addEventListener('click',  () => fitPage())

// Rotate CW
btnRotate.addEventListener('click', () => {
  const t = getActiveTab(); if (!t) return
  t.rotation = (t.rotation + 90) % 360
  renderPage(t.currentPage)
})

// Keyboard
document.addEventListener('keydown', (e) => {
  if (document.activeElement === pageInput) return
  if (e.ctrlKey && e.key === 'o') { e.preventDefault(); document.getElementById('btn-open')!.click(); return }
  const t = getActiveTab(); if (!t) return
  if      (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); renderPage(t.currentPage + 1) }
  else if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp'   || e.key === 'PageUp')   { e.preventDefault(); renderPage(t.currentPage - 1) }
  else if (e.key === 'Home') { e.preventDefault(); renderPage(1) }
  else if (e.key === 'End')  { e.preventDefault(); renderPage(t.pdfDoc.numPages) }
  else if (e.key === '+' || e.key === '=') { t.scale = Math.min(t.scale + 0.25, 5);   renderPage(t.currentPage) }
  else if (e.key === '-')                  { t.scale = Math.max(t.scale - 0.25, 0.25); renderPage(t.currentPage) }
  else if (e.key === 'w' || e.key === 'W') fitWidth()
  else if (e.key === 'f' || e.key === 'F') fitPage()
  else if (e.key === 'r' || e.key === 'R') { t.rotation = (t.rotation + 90) % 360; renderPage(t.currentPage) }
})

// Drag and drop
viewer.addEventListener('dragover',  (e) => { e.preventDefault(); viewer.classList.add('drag-over') })
viewer.addEventListener('dragleave', ()  => viewer.classList.remove('drag-over'))
viewer.addEventListener('drop', async (e) => {
  e.preventDefault()
  viewer.classList.remove('drag-over')
  const file = e.dataTransfer?.files[0]
  if (!file || !file.name.toLowerCase().endsWith('.pdf')) return
  await loadPdf(file.name, new Uint8Array(await file.arrayBuffer()))
})
