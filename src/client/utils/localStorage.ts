import type { LocalPlayerProfile, SavedGame } from '@shared/types'

const PLAYER_KEY = 'chorKiKhoj:player'
const SAVED_GAMES_KEY = 'chorKiKhoj:savedGames'

// ─── Player Profile ───────────────────────────────────────────────────────────

export function getPlayerProfile(): LocalPlayerProfile | null {
  try {
    const raw = localStorage.getItem(PLAYER_KEY)
    if (!raw) return null
    return JSON.parse(raw) as LocalPlayerProfile
  } catch {
    return null
  }
}

export function savePlayerProfile(profile: LocalPlayerProfile): void {
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify({ ...profile, updatedAt: Date.now() }))
  } catch {
    // ignore quota errors
  }
}

export function clearPlayerProfile(): void {
  localStorage.removeItem(PLAYER_KEY)
}

// ─── Saved Games ──────────────────────────────────────────────────────────────

export function getSavedGames(): SavedGame[] {
  try {
    const raw = localStorage.getItem(SAVED_GAMES_KEY)
    if (!raw) return []
    const games = JSON.parse(raw) as SavedGame[]
    // Clean up old saves (> 24 hours)
    const now = Date.now()
    return games.filter(g => now - g.savedAt < 24 * 60 * 60 * 1000)
  } catch {
    return []
  }
}

export function saveGame(game: Omit<SavedGame, 'savedAt'>): void {
  try {
    const games = getSavedGames()
    const updated = [
      { ...game, savedAt: Date.now() },
      ...games.filter(g => g.roomCode !== game.roomCode),
    ].slice(0, 5) // keep latest 5
    localStorage.setItem(SAVED_GAMES_KEY, JSON.stringify(updated))
  } catch {
    // ignore
  }
}

export function removeSavedGame(roomCode: string): void {
  try {
    const games = getSavedGames().filter(g => g.roomCode !== roomCode)
    localStorage.setItem(SAVED_GAMES_KEY, JSON.stringify(games))
  } catch {
    // ignore
  }
}

export function clearSavedGames(): void {
  localStorage.removeItem(SAVED_GAMES_KEY)
}

// ─── URL room code ────────────────────────────────────────────────────────────

export function getRoomCodeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search)
  return params.get('room')?.toUpperCase() ?? null
}

export function setRoomCodeInUrl(code: string): void {
  const url = new URL(window.location.href)
  url.searchParams.set('room', code)
  window.history.replaceState({}, '', url.toString())
}

export function clearRoomCodeFromUrl(): void {
  const url = new URL(window.location.href)
  url.searchParams.delete('room')
  window.history.replaceState({}, '', url.toString())
}
