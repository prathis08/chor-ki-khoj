import { v4 as uuidv4 } from 'uuid'
import type {
  Room, Player, GameSettings, RoundResult, Designation,
  GamePhase, DESIGNATIONS_BY_COUNT as _DC,
} from '../shared/types.js'
import {
  DESIGNATIONS_BY_COUNT, SCORING, DEFAULT_SETTINGS,
} from '../shared/types.js'

// ─── Internal room state (server-side, includes secret designations) ──────────

interface InternalRound {
  roundNumber: number
  designations: Record<string, Designation>  // playerId -> Designation
  result?: RoundResult
  phaseTimer?: ReturnType<typeof setTimeout>
}

interface InternalRoom extends Room {
  currentRoundData: InternalRound | null
}

// ─── In-memory store ──────────────────────────────────────────────────────────

const rooms = new Map<string, InternalRoom>()
const roomsByCode = new Map<string, string>()  // code -> roomId
const playerRooms = new Map<string, string>()  // socketId -> roomId

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  do {
    code = Array.from({ length: 6 }, () =>
      chars[Math.floor(Math.random() * chars.length)]
    ).join('')
  } while (roomsByCode.has(code))
  return code
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function toPublicRoom(room: InternalRoom): Room {
  // Strip internal fields before sending to clients
  const { currentRoundData: _crd, ...publicRoom } = room
  return publicRoom
}

// ─── Room Management ──────────────────────────────────────────────────────────

export function createRoom(
  hostSocketId: string,
  playerName: string,
  avatar: string,
  maxPlayers: number,
): { room: Room; roomCode: string } {
  const code = generateRoomCode()
  const host: Player = {
    id: hostSocketId,
    name: playerName,
    avatar,
    points: 0,
    isHost: true,
    isConnected: true,
    voiceEnabled: false,
  }

  const clampedMax = Math.min(6, Math.max(4, maxPlayers))

  const internalRoom: InternalRoom = {
    id: uuidv4(),
    code,
    players: [host],
    maxPlayers: clampedMax,
    phase: 'waiting',
    currentRound: 0,
    settings: { ...DEFAULT_SETTINGS },
    roundResults: [],
    roundStartTime: null,
    mantriPhaseStartTime: null,
    currentRoundData: null,
  }

  rooms.set(internalRoom.id, internalRoom)
  roomsByCode.set(code, internalRoom.id)
  playerRooms.set(hostSocketId, internalRoom.id)

  return { room: toPublicRoom(internalRoom), roomCode: code }
}

export function joinRoom(
  socketId: string,
  roomCode: string,
  playerName: string,
  avatar: string,
): { success: boolean; room?: Room; error?: string } {
  const roomId = roomsByCode.get(roomCode.toUpperCase())
  if (!roomId) return { success: false, error: 'Room not found. Check the code and try again.' }

  const room = rooms.get(roomId)
  if (!room) return { success: false, error: 'Room not found.' }

  if (room.phase !== 'waiting') {
    // Allow rejoin if player was previously in the room
    const existing = room.players.find(p => p.name === playerName)
    if (existing) {
      existing.id = socketId
      existing.isConnected = true
      playerRooms.set(socketId, roomId)
      return { success: true, room: toPublicRoom(room) }
    }
    return { success: false, error: 'Game already in progress.' }
  }

  if (room.players.length >= room.maxPlayers) {
    return { success: false, error: 'Room is full.' }
  }

  const newPlayer: Player = {
    id: socketId,
    name: playerName,
    avatar,
    points: 0,
    isHost: false,
    isConnected: true,
    voiceEnabled: false,
  }

  room.players.push(newPlayer)
  playerRooms.set(socketId, roomId)

  return { success: true, room: toPublicRoom(room) }
}

export function leaveRoom(socketId: string): { room?: Room; roomCode?: string; dissolved: boolean } {
  const roomId = playerRooms.get(socketId)
  if (!roomId) return { dissolved: false }

  const room = rooms.get(roomId)
  if (!room) return { dissolved: false }

  playerRooms.delete(socketId)

  const idx = room.players.findIndex(p => p.id === socketId)
  if (idx !== -1) room.players.splice(idx, 1)

  if (room.players.length === 0) {
    // Clean up empty room
    clearRoundTimer(room)
    rooms.delete(roomId)
    roomsByCode.delete(room.code)
    return { dissolved: true, roomCode: room.code }
  }

  // Transfer host if needed
  if (!room.players.some(p => p.isHost)) {
    room.players[0].isHost = true
  }

  return { room: toPublicRoom(room), roomCode: room.code, dissolved: false }
}

export function handleDisconnect(socketId: string): {
  room?: Room
  roomCode?: string
  dissolved: boolean
} {
  const roomId = playerRooms.get(socketId)
  if (!roomId) return { dissolved: false }

  const room = rooms.get(roomId)
  if (!room) return { dissolved: false }

  const player = room.players.find(p => p.id === socketId)
  if (player) {
    if (room.phase === 'waiting') {
      // In lobby — remove the player entirely
      return leaveRoom(socketId)
    } else {
      // In game — mark as disconnected
      player.isConnected = false
      playerRooms.delete(socketId)
    }
  }

  return { room: toPublicRoom(room), roomCode: room.code, dissolved: false }
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export function updateSettings(
  socketId: string,
  settings: GameSettings,
): Room | null {
  const room = getRoomForPlayer(socketId)
  if (!room) return null

  const player = room.players.find(p => p.id === socketId)
  if (!player?.isHost) return null

  room.settings = {
    totalRounds: Math.min(20, Math.max(3, settings.totalRounds)),
    roundTimerSeconds: Math.min(180, Math.max(10, settings.roundTimerSeconds)),
    designationViewSeconds: Math.min(15, Math.max(3, settings.designationViewSeconds)),
  }

  return toPublicRoom(room)
}

// ─── Game Logic ───────────────────────────────────────────────────────────────

export function canStartGame(socketId: string): {
  canStart: boolean
  error?: string
} {
  const room = getRoomForPlayer(socketId)
  if (!room) return { canStart: false, error: 'Not in a room.' }

  const player = room.players.find(p => p.id === socketId)
  if (!player?.isHost) return { canStart: false, error: 'Only the host can start the game.' }

  const connected = room.players.filter(p => p.isConnected)
  if (connected.length < 4) {
    return { canStart: false, error: 'Need at least 4 players to start.' }
  }

  return { canStart: true }
}

export function startGame(socketId: string): {
  room?: Room
  error?: string
} {
  const { canStart, error } = canStartGame(socketId)
  if (!canStart) return { error }

  const room = getRoomForPlayer(socketId)!
  room.phase = 'starting'
  room.currentRound = 0
  room.roundResults = []

  // Reset points
  room.players.forEach(p => { p.points = 0 })

  return { room: toPublicRoom(room) }
}

export function startNextRound(roomCode: string): {
  room?: Room
  roundData?: InternalRound
  error?: string
} {
  const roomId = roomsByCode.get(roomCode)
  if (!roomId) return { error: 'Room not found' }

  const room = rooms.get(roomId)
  if (!room) return { error: 'Room not found' }

  if (room.currentRound >= room.settings.totalRounds) {
    room.phase = 'game-over'
    return { room: toPublicRoom(room) }
  }

  const connectedPlayers = room.players.filter(p => p.isConnected)
  const playerCount = connectedPlayers.length

  if (playerCount < 4) {
    room.phase = 'waiting'
    return { room: toPublicRoom(room) }
  }

  const designationsList = DESIGNATIONS_BY_COUNT[Math.min(6, Math.max(4, playerCount))]
    ?? DESIGNATIONS_BY_COUNT[4]

  // Shuffle and assign
  const shuffled = shuffleArray(designationsList)
  const designations: Record<string, Designation> = {}
  connectedPlayers.forEach((player, i) => {
    designations[player.id] = shuffled[i] ?? 'SIPAHI'
  })

  room.currentRound += 1
  room.phase = 'designation'
  room.roundStartTime = Date.now()
  room.mantriPhaseStartTime = null

  const roundData: InternalRound = {
    roundNumber: room.currentRound,
    designations,
  }
  room.currentRoundData = roundData

  return { room: toPublicRoom(room), roundData }
}

export function getPlayerDesignation(
  socketId: string,
  roomCode: string,
): Designation | null {
  const roomId = roomsByCode.get(roomCode)
  if (!roomId) return null

  const room = rooms.get(roomId)
  if (!room?.currentRoundData) return null

  return room.currentRoundData.designations[socketId] ?? null
}

export function startMantriPhase(roomCode: string): Room | null {
  const roomId = roomsByCode.get(roomCode)
  if (!roomId) return null

  const room = rooms.get(roomId)
  if (!room) return null

  room.phase = 'mantri-guessing'
  room.mantriPhaseStartTime = Date.now()

  return toPublicRoom(room)
}

export function processMantriGuess(
  socketId: string,
  targetPlayerId: string,
): { room?: Room; result?: RoundResult; error?: string } {
  const roomId = playerRooms.get(socketId)
  if (!roomId) return { error: 'Not in a room.' }

  const room = rooms.get(roomId)
  if (!room?.currentRoundData) return { error: 'No active round.' }

  if (room.phase !== 'mantri-guessing') {
    return { error: 'Not in guessing phase.' }
  }

  const roundData = room.currentRoundData

  // Verify socketId is MANTRI
  if (roundData.designations[socketId] !== 'MANTRI') {
    return { error: 'Only MANTRI can guess.' }
  }

  return resolveRound(room, targetPlayerId, false)
}

export function processTimedOutRound(roomCode: string): {
  room?: Room
  result?: RoundResult
} {
  const roomId = roomsByCode.get(roomCode)
  if (!roomId) return {}

  const room = rooms.get(roomId)
  if (!room?.currentRoundData || room.phase !== 'mantri-guessing') return {}

  return resolveRound(room, null, true)
}

function resolveRound(
  room: InternalRoom,
  mantriGuessedPlayerId: string | null,
  timedOut: boolean,
): { room: Room; result: RoundResult } {
  const roundData = room.currentRoundData!
  const designations = roundData.designations

  // Find key players
  const rajaId = Object.entries(designations).find(([, d]) => d === 'RAJA')?.[0] ?? ''
  const mantriId = Object.entries(designations).find(([, d]) => d === 'MANTRI')?.[0] ?? ''
  const chorId = Object.entries(designations).find(([, d]) => d === 'CHOR')?.[0] ?? ''

  const correctGuess = !timedOut && mantriGuessedPlayerId === chorId

  const pointsAwarded: Record<string, number> = {}
  room.players.forEach(p => { pointsAwarded[p.id] = 0 })

  if (correctGuess) {
    pointsAwarded[rajaId] = (pointsAwarded[rajaId] ?? 0) + SCORING.RAJA_CORRECT_GUESS
    pointsAwarded[mantriId] = (pointsAwarded[mantriId] ?? 0) + SCORING.MANTRI_CORRECT_GUESS
  } else {
    // Wrong guess or timed out — CHOR wins
    pointsAwarded[chorId] = (pointsAwarded[chorId] ?? 0) + SCORING.CHOR_WRONG_GUESS
  }

  // Apply points
  room.players.forEach(p => {
    p.points += (pointsAwarded[p.id] ?? 0)
  })

  const result: RoundResult = {
    roundNumber: roundData.roundNumber,
    designations,
    mantriGuessedPlayerId,
    correctGuess,
    pointsAwarded,
    rajaId,
    mantriId,
    chorId,
    timedOut,
  }

  roundData.result = result
  room.roundResults.push(result)
  room.phase = 'round-result'

  return { room: toPublicRoom(room), result }
}

// ─── Phase timers ─────────────────────────────────────────────────────────────

export function setRoundTimer(
  roomCode: string,
  callback: () => void,
  delayMs: number,
): void {
  const roomId = roomsByCode.get(roomCode)
  if (!roomId) return

  const room = rooms.get(roomId)
  if (!room) return

  clearRoundTimer(room)
  room.currentRoundData = room.currentRoundData ?? {
    roundNumber: room.currentRound,
    designations: {},
  }
  if (room.currentRoundData) {
    room.currentRoundData.phaseTimer = setTimeout(callback, delayMs)
  }
}

function clearRoundTimer(room: InternalRoom): void {
  if (room.currentRoundData?.phaseTimer) {
    clearTimeout(room.currentRoundData.phaseTimer)
    room.currentRoundData.phaseTimer = undefined
  }
}

// ─── Utility lookups ──────────────────────────────────────────────────────────

export function getRoomForPlayer(socketId: string): InternalRoom | null {
  const roomId = playerRooms.get(socketId)
  if (!roomId) return null
  return rooms.get(roomId) ?? null
}

export function getRoomByCode(code: string): Room | null {
  const roomId = roomsByCode.get(code.toUpperCase())
  if (!roomId) return null
  const room = rooms.get(roomId)
  return room ? toPublicRoom(room) : null
}

export function getPublicRoom(socketId: string): Room | null {
  const room = getRoomForPlayer(socketId)
  return room ? toPublicRoom(room) : null
}

export function getRoomCode(socketId: string): string | null {
  return getRoomForPlayer(socketId)?.code ?? null
}

export function getMantriSocketId(roomCode: string): string | null {
  const roomId = roomsByCode.get(roomCode)
  if (!roomId) return null

  const room = rooms.get(roomId)
  if (!room?.currentRoundData) return null

  const entry = Object.entries(room.currentRoundData.designations).find(
    ([, d]) => d === 'MANTRI',
  )
  return entry?.[0] ?? null
}

export function getVoiceEnabledPlayers(roomCode: string): string[] {
  const roomId = roomsByCode.get(roomCode)
  if (!roomId) return []

  const room = rooms.get(roomId)
  if (!room) return []

  return room.players.filter(p => p.voiceEnabled && p.isConnected).map(p => p.id)
}

export function setVoiceEnabled(socketId: string, enabled: boolean): Room | null {
  const room = getRoomForPlayer(socketId)
  if (!room) return null

  const player = room.players.find(p => p.id === socketId)
  if (player) player.voiceEnabled = enabled

  return toPublicRoom(room)
}

export function getAllRooms(): Room[] {
  return Array.from(rooms.values()).map(toPublicRoom)
}
