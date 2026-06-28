import { formatDuration, formatDate, coverUrl, escapeHtml } from '../utils.js'
import type { DashboardStats, Book } from '../../../types/index.js'

export const Dashboard = {
  async render(): Promise<void> {
    const view = document.getElementById('view-dashboard')!
    view.innerHTML = '<div class="empty-state"><div class="spinner spinner-md"></div></div>'

    let stats: DashboardStats
    try {
      stats = await window.api.dashboard.getStats()
    } catch {
      view.innerHTML = '<div class="empty-state"><p class="empty-desc">Failed to load stats.</p></div>'
      return
    }

    const readPct  = stats.total ? Math.round((stats.finished / stats.total) * 100) : 0
    const recentHtml = stats.recently_read.map(book => recentCard(book)).join('')

    view.innerHTML = `
      <div style="flex:1;overflow-y:auto;padding:16px;">
        <div class="stats-grid">
          ${statCard(String(stats.total),    'Total Books')}
          ${statCard(String(stats.reading),  'Reading')}
          ${statCard(String(stats.finished), 'Finished')}
          ${statCard(String(stats.unread),   'Unread')}
          ${statCard(formatDuration(stats.total_time), 'Reading Time')}
          ${statCard(String(stats.pages_read ?? 0),    'Pages Read')}
        </div>

        ${stats.formats.length ? `
          <div style="margin:0 0 20px;padding:0 0 0 2px;">
            <h3 style="font-size:13px;font-weight:600;color:var(--color-text);margin-bottom:10px;">By Format</h3>
            ${stats.formats.map(f => `
              <div style="margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                  <span style="color:var(--color-text-2);text-transform:uppercase;font-weight:600;">${escapeHtml(f.format)}</span>
                  <span style="color:var(--color-text-3);">${f.count} books</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill" style="width:${stats.total ? Math.round((f.count/stats.total)*100) : 0}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${stats.total ? `
          <div style="margin-bottom:20px;">
            <h3 style="font-size:13px;font-weight:600;color:var(--color-text);margin-bottom:4px;">Overall Progress</h3>
            <p style="font-size:12px;color:var(--color-text-3);margin-bottom:8px;">${readPct}% of library finished</p>
            <div class="progress-bar" style="height:8px;">
              <div class="progress-fill" style="width:${readPct}%;background:var(--color-success);"></div>
            </div>
          </div>
        ` : ''}

        ${stats.recently_read.length ? `
          <h3 style="font-size:13px;font-weight:600;color:var(--color-text);margin-bottom:10px;">Recently Read</h3>
          <div class="book-grid">${recentHtml}</div>
        ` : ''}
      </div>
    `
  },
}

function statCard(value: string, label: string): string {
  return `
    <div class="stat-card">
      <div class="stat-value">${escapeHtml(value)}</div>
      <div class="stat-label">${escapeHtml(label)}</div>
    </div>
  `
}

function recentCard(book: Book): string {
  const pct = (book as Book & { percent?: number }).percent ?? 0
  return `
    <div class="book-card" onclick="openBook(${book.id})" role="button" tabindex="0"
         aria-label="Open ${escapeHtml(book.title)}">
      <img class="book-cover" src="${coverUrl(book.id)}" alt="" loading="lazy">
      <div class="book-card-body">
        <div class="book-card-title">${escapeHtml(book.title)}</div>
        <div class="book-card-progress">
          <div class="book-card-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    </div>
  `
}
