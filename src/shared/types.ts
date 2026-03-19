// ─── Designations ────────────────────────────────────────────────────────────

export type Designation =
  | 'RAJA'
  | 'MANTRI'
  | 'CHOR'
  | 'SIPAHI'
  | 'SENAPATI'
  | 'DURBAAN'

export const DESIGNATION_LABELS: Record<Designation, string> = {
  RAJA:     'Raja',
  MANTRI:   'Mantri',
  CHOR:     'Chor',
  SIPAHI:   'Sipahi',
  SENAPATI: 'Senapati',
  DURBAAN:  'Durbaan',
}

export const DESIGNATION_EMOJIS: Record<Designation, string> = {
  RAJA:     '👑',
  MANTRI:   '🧙',
  CHOR:     '🦹',
  SIPAHI:   '💂',
  SENAPATI: '⚔️',
  DURBAAN:  '🛡️',
}

export const DESIGNATION_COLORS: Record<Designation, string> = {
  RAJA:     '#FFD700',
  MANTRI:   '#A855F7',
  CHOR:     '#EF4444',
  SIPAHI:   '#3B82F6',
  SENAPATI: '#F97316',
  DURBAAN:  '#10B981',
}

export const DESIGNATION_DESCRIPTIONS: Record<Designation, string> = {
  RAJA:     'The King — commands the round',
  MANTRI:   'The Minister — must find the Chor',
  CHOR:     'The Thief — hide in plain sight!',
  SIPAHI:   'The Guard — watches silently',
  SENAPATI: 'The Commander — a warrior of the court',
  DURBAAN:  'The Doorman — keeper of the gates',
}

// 4-player designations: RAJA, MANTRI, CHOR, SIPAHI
// 5-player: add SENAPATI
// 6-player: add DURBAAN
export const DESIGNATIONS_BY_COUNT: Record<number, Designation[]> = {
  4: ['RAJA', 'MANTRI', 'CHOR', 'SIPAHI'],
  5: ['RAJA', 'MANTRI', 'CHOR', 'SIPAHI', 'SENAPATI'],
  6: ['RAJA', 'MANTRI', 'CHOR', 'SIPAHI', 'SENAPATI', 'DURBAAN'],
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export const SCORING = {
  RAJA_CORRECT_GUESS:   1000,
  MANTRI_CORRECT_GUESS: 500,
  CHOR_WRONG_GUESS:     100,
} as const

// ─── Game Phases ──────────────────────────────────────────────────────────────

export type GamePhase =
  | 'waiting'           // In lobby, waiting for players
  | 'starting'          // Short countdown before round
  | 'designation'       // Players viewing their designation
  | 'mantri-guessing'   // MANTRI is actively guessing
  | 'round-result'      // Showing round result
  | 'game-over'         // Game ended, showing final scores

// ─── Player ───────────────────────────────────────────────────────────────────

export interface Player {
  id: string
  name: string
  avatar: string       // emoji
  points: number
  isHost: boolean
  isConnected: boolean
  voiceEnabled: boolean
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string
  playerId: string
  playerName: string
  playerAvatar: string
  text: string
  timestamp: number
  isSystem?: boolean
}

// ─── Round ────────────────────────────────────────────────────────────────────

export interface RoundResult {
  roundNumber: number
  designations: Record<string, Designation>   // playerId -> Designation (revealed after round)
  mantriGuessedPlayerId: string | null
  correctGuess: boolean
  pointsAwarded: Record<string, number>       // playerId -> points gained this round
  rajaId: string
  mantriId: string
  chorId: string
  timedOut: boolean
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface GameSettings {
  totalRounds: number
  roundTimerSeconds: number    // How long MANTRI has to guess
  designationViewSeconds: number  // How long to show designation before guessing phase
}

export const DEFAULT_SETTINGS: GameSettings = {
  totalRounds: 10,
  roundTimerSeconds: 60,
  designationViewSeconds: 5,
}

// ─── Room (public state, safe to send to all clients) ─────────────────────────

export interface Room {
  id: string
  code: string
  players: Player[]
  maxPlayers: number
  phase: GamePhase
  currentRound: number
  settings: GameSettings
  roundResults: RoundResult[]
  roundStartTime: number | null
  mantriPhaseStartTime: number | null
}

// ─── Socket Payloads ──────────────────────────────────────────────────────────

export interface RoundStartPayload {
  roundNumber: number
  totalRounds: number
  yourDesignation: Designation
  designationViewSeconds: number
}

export interface MantriPhasePayload {
  timeLimitSeconds: number
  serverTimestamp: number
}

export interface VoiceSignalPayload {
  fromId: string
  signal: unknown
}

export interface CreateRoomPayload {
  playerName: string
  avatar: string
  maxPlayers: number
}

export interface JoinRoomPayload {
  roomCode: string
  playerName: string
  avatar: string
}

export interface ActionResult {
  success: boolean
  error?: string
  roomCode?: string
}

// ─── Socket Event Maps ────────────────────────────────────────────────────────

export interface ServerToClientEvents {
  'room:updated':          (room: Room) => void
  'round:started':         (payload: RoundStartPayload) => void
  'round:mantri-phase':    (payload: MantriPhasePayload) => void
  'round:ended':           (result: RoundResult) => void
  'game:ended':            (room: Room) => void
  'game:countdown':        (seconds: number) => void
  'chat:message':          (message: ChatMessage) => void
  'voice:signal':          (payload: VoiceSignalPayload) => void
  'voice:user-joined':     (playerId: string) => void
  'voice:user-left':       (playerId: string) => void
  'error':                 (message: string) => void
}

export interface ClientToServerEvents {
  'room:create': (
    payload: CreateRoomPayload,
    callback: (result: ActionResult) => void
  ) => void
  'room:join': (
    payload: JoinRoomPayload,
    callback: (result: ActionResult) => void
  ) => void
  'room:leave':    () => void
  'game:start':    () => void
  'game:settings': (settings: GameSettings) => void
  'mantri:guess':  (targetPlayerId: string) => void
  'chat:send':     (text: string) => void
  'voice:signal':  (payload: { toId: string; signal: unknown }) => void
  'voice:enable':  () => void
  'voice:disable': () => void
}

// ─── LocalStorage ─────────────────────────────────────────────────────────────

export interface LocalPlayerProfile {
  name: string
  avatar: string
  updatedAt: number
}

export interface SavedGame {
  roomCode: string
  playerName: string
  playerAvatar: string
  savedAt: number
  roundNumber: number
  totalRounds: number
}

// ─── UI State ─────────────────────────────────────────────────────────────────

export type AppScreen =
  | 'landing'
  | 'avatar-setup'
  | 'create-room'
  | 'join-room'
  | 'lobby'
  | 'game'
