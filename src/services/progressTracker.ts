import * as db from '../database/index.js'
import type { UpdateProgressData } from '../types/index.js'

interface ActiveSession {
  sessionId:   number
  startedAt:   number
  lastPage:    number | null
}

const activeSessions = new Map<number, ActiveSession>()

export function startSession(bookId: number): void {
  if (activeSessions.has(bookId)) return
  const progress = db.getProgress(bookId)
  const sessionId = db.startSession(bookId)
  activeSessions.set(bookId, {
    sessionId,
    startedAt: Date.now(),
    lastPage: progress?.current_page ?? null,
  })
}

export function endSession(bookId: number, data: UpdateProgressData): void {
  const session = activeSessions.get(bookId)
  if (!session) return

  const durationSecs = Math.round((Date.now() - session.startedAt) / 1000)
  const currentPage  = data.current_page ?? null
  const pagesRead    = (currentPage != null && session.lastPage != null)
    ? Math.max(0, currentPage - session.lastPage)
    : 0

  db.endSession(session.sessionId, durationSecs, pagesRead)
  activeSessions.delete(bookId)

  if (data.current_page != null || data.cfi_position != null || data.percent != null) {
    db.upsertProgress(bookId, data)
  }
}

export function updateProgress(bookId: number, data: UpdateProgressData): void {
  db.upsertProgress(bookId, data)
}

export function endAllSessions(): void {
  for (const [bookId, session] of activeSessions) {
    const durationSecs = Math.round((Date.now() - session.startedAt) / 1000)
    db.endSession(session.sessionId, durationSecs, 0)
  }
  activeSessions.clear()
}
