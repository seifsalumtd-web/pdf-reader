import path from 'path'
import fs from 'fs'
import { extractPDFMetadata, guessBookTitleFromPath as pdfGuess } from '../readers/pdfReader.js'
import { extractEPUBMetadata, extractEPUBCover, guessBookTitleFromPath as epubGuess } from '../readers/epubReader.js'
import * as db from '../database/index.js'
import type { Book } from '../types/index.js'

const COLORS = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#ef4444','#14b8a6']

export async function extractMetadata(filePath: string): Promise<Partial<Book>> {
  const stat = fs.statSync(filePath)
  const ext  = path.extname(filePath).toLowerCase()
  const format = ext === '.pdf' ? 'pdf' : 'epub'

  let meta: Partial<Book> = {
    format,
    file_path: filePath,
    file_size: stat.size,
  }

  if (format === 'pdf') {
    const m = await extractPDFMetadata(filePath)
    meta.title      = m.title  || pdfGuess(filePath)
    meta.author     = m.author || 'Unknown Author'
    meta.page_count = m.pageCount ?? undefined
  } else {
    const m = await extractEPUBMetadata(filePath)
    meta.title       = m.title       || epubGuess(filePath)
    meta.author      = m.author      || 'Unknown Author'
    meta.description = m.description ?? undefined
    meta.language    = m.language    ?? undefined
    meta.publisher   = m.publisher   ?? undefined
    meta.published_at = m.published_at ?? undefined
    meta.isbn        = m.isbn        ?? undefined
    // Store coverId temporarily so extractCover can retrieve it
    ;(meta as Record<string, unknown>)._coverId = m.coverId
  }

  return meta
}

export async function extractCover(
  filePath: string,
  bookId:   number,
  meta:     Partial<Book> & Record<string, unknown>,
): Promise<string | null> {
  const thumbsDir = db.getThumbnailsDir()
  const format = path.extname(filePath).toLowerCase() === '.pdf' ? 'pdf' : 'epub'

  if (format === 'epub' && meta._coverId) {
    const coverPath = await extractEPUBCover(filePath, String(meta._coverId), thumbsDir, bookId)
    if (coverPath) return coverPath
  }

  // Fall back to SVG placeholder
  return generateSVGPlaceholder(bookId, thumbsDir, meta.title ?? 'Book', meta.author ?? '')
}

function generateSVGPlaceholder(
  bookId:  number,
  dir:     string,
  title:   string,
  author:  string,
): string {
  const color = COLORS[bookId % COLORS.length]
  const t = xe(title.substring(0, 24))
  const a = xe(author.substring(0, 24))

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="200" height="280">
  <rect width="200" height="280" fill="${color}"/>
  <rect x="10" y="10" width="180" height="260" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" rx="2"/>
  <text x="100" y="136" font-family="Georgia,serif" font-size="13" font-weight="bold"
        fill="white" text-anchor="middle" dominant-baseline="middle">${t}</text>
  <text x="100" y="160" font-family="Georgia,serif" font-size="11"
        fill="rgba(255,255,255,0.75)" text-anchor="middle">${a}</text>
</svg>`

  const outPath = path.join(dir, `${bookId}.svg`)
  fs.writeFileSync(outPath, svg, 'utf8')
  return outPath
}

function xe(s: string): string {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
}
