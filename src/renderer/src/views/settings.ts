import { escapeHtml } from '../utils.js'
import type { LibraryFolder } from '../../../types/index.js'

export const Settings = {
  async render(): Promise<void> {
    const view = document.getElementById('view-settings')!
    const [settings, folders] = await Promise.all([
      window.api.settings.getAll(),
      window.api.library.getFolders(),
    ])

    view.innerHTML = `
      <div class="settings-scroll">
        <div class="settings-section">
          <div class="settings-section-title">Library Folders</div>
          <div class="folder-list" id="folder-list">
            ${renderFolders(folders)}
          </div>
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" onclick="Settings.addFolder()">+ Add Folder</button>
            <button type="button" class="btn" onclick="Settings.rescan()">↺ Rescan All</button>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">Appearance</div>
          <div class="setting-row">
            <div>
              <div class="setting-label">View Mode</div>
              <div class="setting-desc">Default layout for the library</div>
            </div>
            <select class="setting-select" onchange="Settings.set('view_mode', this.value)"
                    aria-label="View mode">
              <option value="grid" ${settings.view_mode === 'grid' ? 'selected' : ''}>Grid</option>
              <option value="list" ${settings.view_mode === 'list' ? 'selected' : ''}>List</option>
            </select>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">Books Per Page</div>
              <div class="setting-desc">Number of books shown per page</div>
            </div>
            <select class="setting-select" onchange="Settings.set('books_per_page', this.value)"
                    aria-label="Books per page">
              ${[30,60,100].map(n => `<option value="${n}" ${settings.books_per_page === String(n) ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">Default Sort</div>
            </div>
            <select class="setting-select" onchange="Settings.set('sort_by', this.value)"
                    aria-label="Default sort">
              <option value="added_at"    ${settings.sort_by === 'added_at'    ? 'selected' : ''}>Date Added</option>
              <option value="last_read_at"${settings.sort_by === 'last_read_at'? 'selected' : ''}>Last Read</option>
              <option value="title"       ${settings.sort_by === 'title'       ? 'selected' : ''}>Title</option>
              <option value="author"      ${settings.sort_by === 'author'      ? 'selected' : ''}>Author</option>
            </select>
          </div>
        </div>
      </div>
    `
  },

  async addFolder(): Promise<void> {
    const result = await window.api.library.addFolder()
    if (!result) return
    const folders = await window.api.library.getFolders()
    const el = document.getElementById('folder-list')
    if (el) el.innerHTML = renderFolders(folders)
  },

  async removeFolder(id: number): Promise<void> {
    await window.api.library.removeFolder(id)
    const folders = await window.api.library.getFolders()
    const el = document.getElementById('folder-list')
    if (el) el.innerHTML = renderFolders(folders)
    // The books from this folder were deleted from the DB; refresh the grid too
    ;(window as Window & { Library?: { render(): Promise<void> } }).Library?.render()
  },

  async rescan(): Promise<void> {
    await window.api.library.rescan()
  },

  async set(key: string, value: string): Promise<void> {
    await window.api.settings.set(key, value)
  },
}

function renderFolders(folders: LibraryFolder[]): string {
  if (!folders.length) {
    return '<p style="font-size:12px;color:var(--color-text-3);">No folders added yet.</p>'
  }
  return folders.map(f => `
    <div class="folder-item">
      <span class="folder-item-path" title="${escapeHtml(f.path)}">${escapeHtml(f.path)}</span>
      <button type="button" class="btn btn-ghost btn-icon" onclick="Settings.removeFolder(${f.id})"
              aria-label="Remove folder ${escapeHtml(f.path)}">✕</button>
    </div>
  `).join('')
}

// Expose globally for onclick handlers in template strings
;(window as Window & { Settings: typeof Settings }).Settings = Settings
