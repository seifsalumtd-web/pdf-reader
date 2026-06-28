import fs from 'fs'
import type { Book } from '../types/index.js'

interface PDFMetadata {
  title:    string | null
  author:   string | null
  pageCount: number | null
}

export async function extractPDFMetadata(filePath: string): Promise<PDFMetadata> {
  try {
    // Dynamic require at runtime — pdf-parse is CJS-only
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse') as (buf: Buffer, opts?: object) => Promise<{ numpages: number; info: Record<string, string> }>
    const buffer = fs.readFileSync(filePath)
    const data = await pdfParse(buffer, { max: 0 })

    const title  = (data.info?.Title  as string | undefined)?.trim() || null
    const author = (data.info?.Author as string | undefined)?.trim() || null

    return { title, author, pageCount: data.numpages }
  } catch {
    return { title: null, author: null, pageCount: null }
  }
}

export async function getPDFPageCount(filePath: string): Promise<number | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse') as (buf: Buffer, opts?: object) => Promise<{ numpages: number }>
    const buffer = fs.readFileSync(filePath)
    const data = await pdfParse(buffer, { max: 0 })
    return data.numpages
  } catch {
    return null
  }
}

export function guessBookTitleFromPath(filePath: string): string {
  return require('path').basename(filePath, '.pdf')
    .replace(/[_\-\.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
