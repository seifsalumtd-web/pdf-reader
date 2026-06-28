import path from 'path'
import fs from 'fs'
import os from 'os'

interface EpubMetadata {
  title:       string | null
  author:      string | null
  description: string | null
  language:    string | null
  publisher:   string | null
  published_at: string | null
  isbn:        string | null
  coverId:     string | null
}

const EPUB_NULL: EpubMetadata = {
  title: null, author: null, description: null, language: null,
  publisher: null, published_at: null, isbn: null, coverId: null,
}

export async function extractEPUBMetadata(filePath: string): Promise<EpubMetadata> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(EPUB_NULL), 15_000)
    const done = (result: EpubMetadata) => { clearTimeout(timer); resolve(result) }
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Epub = require('epub2') as new (p: string, i: string) => {
        on(event: 'end', cb: () => void): void
        on(event: 'error', cb: (e: unknown) => void): void
        parse(): void
        metadata: Record<string, string>
        cover: string | null
      }

      const epub = new Epub(filePath, os.tmpdir())
      epub.on('end', () => {
        const m = epub.metadata
        done({
          title:       m.title?.trim()    || null,
          author:      m.creator?.trim()  || null,
          description: m.description?.trim() || null,
          language:    m.language?.trim() || null,
          publisher:   m.publisher?.trim() || null,
          published_at: m.date?.trim()    || null,
          isbn:        m.identifier?.trim() || null,
          coverId:     epub.cover          || null,
        })
      })
      epub.on('error', () => done(EPUB_NULL))
      epub.parse()
    } catch {
      done(EPUB_NULL)
    }
  })
}

export async function extractEPUBCover(
  filePath: string,
  coverId: string,
  outputDir: string,
  bookId: number,
): Promise<string | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 15_000)
    const done = (v: string | null) => { clearTimeout(timer); resolve(v) }
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Epub = require('epub2') as new (p: string, i: string) => {
        on(event: 'end', cb: () => void): void
        on(event: 'error', cb: (e: unknown) => void): void
        parse(): void
        getImage(id: string, cb: (err: unknown, data: Buffer, mime: string) => void): void
      }

      const epub = new Epub(filePath, os.tmpdir())
      epub.on('end', () => {
        epub.getImage(coverId, (err, data, mime) => {
          if (err || !data) return done(null)
          const ext = mime?.includes('png') ? 'png' : 'jpg'
          const outPath = path.join(outputDir, `${bookId}.${ext}`)
          try {
            fs.writeFileSync(outPath, data)
            done(outPath)
          } catch {
            done(null)
          }
        })
      })
      epub.on('error', () => done(null))
      epub.parse()
    } catch {
      done(null)
    }
  })
}

export function guessBookTitleFromPath(filePath: string): string {
  return path.basename(filePath, '.epub')
    .replace(/[_\-\.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
