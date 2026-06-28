import { app } from 'electron'
import { join } from 'node:path'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const dataDir = app.getPath('userData')

export function load(key: string): any {
  try {
    const file = join(dataDir, `${key}.json`)
    if (!existsSync(file)) return null
    return JSON.parse(readFileSync(file, 'utf-8'))
  } catch {
    return null
  }
}

export function save(key: string, data: any): void {
  try {
    writeFileSync(join(dataDir, `${key}.json`), JSON.stringify(data), 'utf-8')
  } catch (e) {
    console.error('[storage]', e)
  }
}
