import fs from 'fs'
import { protocol, net } from 'electron'
import * as db from '../database/index.js'

const COLORS = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#ef4444','#14b8a6']

export function registerSchemes(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: 'cover',      privileges: { standard: false, secure: true, supportFetchAPI: true, corsEnabled: true } },
    { scheme: 'local-book', privileges: { standard: false, secure: true, supportFetchAPI: true, corsEnabled: true } },
  ])
}

export function registerHandlers(): void {
  // Serve cover images or generate SVG placeholders
  protocol.handle('cover', (request) => {
    try {
      const bookId = parseInt(request.url.replace('cover://', ''), 10)
      const book   = db.getBook(bookId)

      if (book?.cover_path && fs.existsSync(book.cover_path)) {
        const data = fs.readFileSync(book.cover_path)
        const mime = book.cover_path.endsWith('.png') ? 'image/png'
          : book.cover_path.endsWith('.svg')          ? 'image/svg+xml'
          : 'image/jpeg'
        return new Response(data, { headers: { 'Content-Type': mime } })
      }

      const svg = buildSVG(book?.title ?? 'Book', book?.author ?? '', bookId ?? 0)
      return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } })
    } catch {
      return new Response('', { status: 404 })
    }
  })

  // Proxy local book files to pdf.js / epub.js in the renderer
  protocol.handle('local-book', async (request) => {
    try {
      const filePath = decodeURIComponent(request.url.replace('local-book://', ''))
      return await net.fetch('file://' + filePath)
    } catch {
      return new Response('', { status: 404 })
    }
  })
}

function buildSVG(title: string, author: string, id: number): string {
  const color = COLORS[id % COLORS.length]
  const t = xe(title.substring(0, 22))
  const a = xe(author.substring(0, 22))
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="200" height="280">
  <rect width="200" height="280" fill="${color}"/>
  <rect x="10" y="10" width="180" height="260" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" rx="2"/>
  <text x="100" y="136" font-family="Georgia,serif" font-size="13" font-weight="bold" fill="white" text-anchor="middle">${t}</text>
  <text x="100" y="158" font-family="Georgia,serif" font-size="11" fill="rgba(255,255,255,0.75)" text-anchor="middle">${a}</text>
</svg>`
}

function xe(s: string): string {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
}
