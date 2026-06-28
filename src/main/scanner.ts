import { readdirSync, statSync, existsSync } from 'node:fs'
import { join, extname, basename } from 'node:path'

export interface ScannedPDF {
  path: string
  filename: string
  size: number
  folderPath: string
  modifiedAt: number
}

export function scanFolder(folderPath: string, depth = 0): ScannedPDF[] {
  if (depth > 8 || !existsSync(folderPath)) return []
  const results: ScannedPDF[] = []
  let entries: ReturnType<typeof readdirSync>
  try { entries = readdirSync(folderPath, { withFileTypes: true }) } catch { return [] }

  for (const entry of entries) {
    const full = join(folderPath, entry.name)
    try {
      if (entry.isDirectory()) {
        results.push(...scanFolder(full, depth + 1))
      } else if (entry.isFile() && extname(entry.name).toLowerCase() === '.pdf') {
        const s = statSync(full)
        results.push({ path: full, filename: basename(full), size: s.size, folderPath, modifiedAt: s.mtimeMs })
      }
    } catch {}
  }
  return results
}
