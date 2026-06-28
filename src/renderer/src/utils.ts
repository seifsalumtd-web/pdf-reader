export function formatDate(ts: string | null | undefined): string {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' })
}

export function formatRelativeDate(ts: string | null | undefined): string {
  if (!ts) return '—'
  const diff = Date.now() - new Date(ts).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1)   return 'just now'
  if (m < 60)  return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24)  return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7)   return `${d}d ago`
  return formatDate(ts)
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1_073_741_824) return (bytes / 1_073_741_824).toFixed(1) + ' GB'
  if (bytes >= 1_048_576)     return (bytes / 1_048_576).toFixed(1) + ' MB'
  if (bytes >= 1_024)         return (bytes / 1_024).toFixed(0) + ' KB'
  return bytes + ' B'
}

export function formatProgress(pct: number | null | undefined): string {
  if (pct == null) return '0%'
  return Math.round(pct) + '%'
}

export function formatDuration(secs: number | null | undefined): string {
  if (!secs) return '0m'
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function truncate(str: string, len: number): string {
  return str.length <= len ? str : str.substring(0, len - 1) + '…'
}

export function formatIcon(format: string): string {
  return format === 'pdf' ? '📄' : '📖'
}

export function statusLabel(status: string): string {
  return { unread: 'Unread', reading: 'Reading', finished: 'Finished' }[status] ?? status
}

export function statusBadgeClass(status: string): string {
  return `badge badge-${status}`
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
}

export function debounce<T extends (...args: unknown[]) => void>(fn: T, delay: number): T {
  let timer: ReturnType<typeof setTimeout>
  return ((...args: unknown[]) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }) as T
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max)
}

export function coverUrl(bookId: number): string {
  return `cover://${bookId}`
}

export function bookFileUrl(filePath: string): string {
  return `local-book://${encodeURIComponent(filePath)}`
}
