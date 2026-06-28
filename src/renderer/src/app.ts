import { Dashboard } from './views/dashboard.js'
import { Library }   from './views/library.js'
import { Settings }  from './views/settings.js'
import { Reader }    from './views/reader.js'

type View = 'dashboard' | 'library' | 'reading' | 'favorites' | 'history' | 'settings'

let currentView: View = 'library'

export const App = {
  async init(): Promise<void> {
    Library.init()
    bindIpcEvents()
    bindKeyboard()
    await App.navigate('library')
  },

  async navigate(view: View): Promise<void> {
    currentView = view

    // All views that use the library view
    const libraryViews = new Set<View>(['library', 'reading', 'favorites', 'history'])

    // Highlight active nav item
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.getAttribute('data-view') === view)
    })

    // Show/hide views
    document.querySelectorAll('.view').forEach(el => {
      const v = el.getAttribute('data-view')
      el.classList.toggle('active',
        v === view || (v === 'library' && libraryViews.has(view))
      )
    })

    // Update toolbar title
    const titles: Record<View, string> = {
      dashboard: 'Dashboard',
      library:   'Library',
      reading:   'Currently Reading',
      favorites: 'Favorites',
      history:   'Reading History',
      settings:  'Settings',
    }
    const titleEl = document.getElementById('toolbar-title')
    if (titleEl) titleEl.textContent = titles[view] ?? 'Bookshelf'

    // Show/hide toolbar search
    const searchWrap = document.getElementById('search-wrap')
    if (searchWrap) searchWrap.style.display = libraryViews.has(view) ? '' : 'none'

    // Show/hide filter bar
    const filterBar = document.getElementById('filter-bar')
    if (filterBar) filterBar.style.display = libraryViews.has(view) ? '' : 'none'

    // Re-render the target view with correct state
    if (libraryViews.has(view)) {
      Library.closeDetail()
      const patch: Parameters<typeof Library.setState>[0] = { search: '', page: 1 }
      if (view === 'reading')   patch.status   = 'reading'
      if (view === 'favorites') patch.favorite = true
      if (view === 'history')   { patch.sort = 'last_read_at' }
      if (view === 'library')   { patch.status = ''; patch.favorite = false; patch.sort = 'added_at' }
      Library.setState(patch)
    } else if (view === 'dashboard') {
      await Dashboard.render()
    } else if (view === 'settings') {
      await Settings.render()
    }
  },
}

function bindIpcEvents(): void {
  let scanEl: HTMLElement | null = null
  let scanFill: HTMLElement | null = null

  window.api.library.onScanProgress((p) => {
    if (!scanEl) {
      scanEl  = document.getElementById('scan-progress')
      scanFill = document.getElementById('scan-fill')
    }
    scanEl?.classList.add('visible')
    const pct = p.total ? Math.round((p.current / p.total) * 100) : 0
    if (scanFill) scanFill.style.width = pct + '%'
    const label = scanEl?.querySelector('.scan-label')
    if (label) label.textContent = `Scanning… ${p.current}/${p.total}`
  })

  window.api.library.onScanDone(() => {
    const el = document.getElementById('scan-progress')
    el?.classList.remove('visible')
    if (currentView === 'library') Library.render()
    toast('Library scan complete', 'success')
  })

  window.api.library.onBookAdded(() => {
    if (currentView === 'library') Library.render()
  })

  window.api.library.onBookRemoved(() => {
    if (['library','reading','favorites','history'].includes(currentView)) Library.render()
  })
}

function bindKeyboard(): void {
  document.addEventListener('keydown', (e) => {
    const overlay = document.getElementById('reader-overlay')
    const isOpen  = overlay?.classList.contains('open')

    if (isOpen) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') Reader.nextPage()
      if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   Reader.prevPage()
      if (e.key === 'Escape') Reader.close()
    } else {
      if (e.ctrlKey && e.key === 'f') {
        const inp = document.getElementById('search-input') as HTMLInputElement | null
        inp?.focus()
      }
    }
  })
}

export function toast(message: string, type: 'info' | 'success' | 'error' = 'info'): void {
  const container = document.getElementById('toast-container')!
  const el = document.createElement('div')
  el.className = `toast ${type}`
  el.textContent = message
  container.appendChild(el)
  setTimeout(() => el.remove(), 3500)
}

// Expose globally so reader/library onclick handlers can call them
;(window as Window & {
  App: typeof App
  openBook: (id: number) => void
  toast: typeof toast
}).App = App

;(window as Window & {
  App: typeof App
  openBook: (id: number) => void
  toast: typeof toast
}).openBook = (id: number) => Reader.open(id)

;(window as Window & {
  App: typeof App
  openBook: (id: number) => void
  toast: typeof toast
}).toast = toast
