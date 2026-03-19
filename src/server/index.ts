import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import type { ServerToClientEvents, ClientToServerEvents } from '../shared/types.js'
import * as gm from './gameManager.js'

// Path to the built client assets (relative to project root)
const clientDist = path.join(process.cwd(), 'dist', 'client')

const app = express()
const httpServer = createServer(app)

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:3001'],
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3001'] }))
app.use(express.json())

// Serve static files in production
app.use(express.static(clientDist))

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', rooms: gm.getAllRooms().length })
})

// ─── Socket.io ────────────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log(`[+] Connected: ${socket.id}`)

  // ── Create room ────────────────────────────────────────────────────────────
  socket.on('room:create', ({ playerName, avatar, maxPlayers }, callback) => {
    try {
      const { room, roomCode } = gm.createRoom(socket.id, playerName, avatar, maxPlayers)
      socket.join(roomCode)
      io.to(roomCode).emit('room:updated', room)
      callback({ success: true, roomCode })
      console.log(`[Room] Created ${roomCode} by ${playerName}`)
    } catch (err) {
      callback({ success: false, error: 'Failed to create room.' })
    }
  })

  // ── Join room ──────────────────────────────────────────────────────────────
  socket.on('room:join', ({ roomCode, playerName, avatar }, callback) => {
    const result = gm.joinRoom(socket.id, roomCode, playerName, avatar)
    if (!result.success || !result.room) {
      callback({ success: false, error: result.error })
      return
    }
    socket.join(roomCode)
    io.to(roomCode).emit('room:updated', result.room)

    const systemMsg = {
      id: uuidv4(),
      playerId: 'system',
      playerName: 'System',
      playerAvatar: '🎮',
      text: `${playerName} ${avatar} joined the court!`,
      timestamp: Date.now(),
      isSystem: true,
    }
    io.to(roomCode).emit('chat:message', systemMsg)

    callback({ success: true, roomCode })
    console.log(`[Room] ${playerName} joined ${roomCode}`)
  })

  // ── Leave room ─────────────────────────────────────────────────────────────
  socket.on('room:leave', () => {
    handleLeave(socket.id)
  })

  // ── Game settings ──────────────────────────────────────────────────────────
  socket.on('game:settings', (settings) => {
    const room = gm.updateSettings(socket.id, settings)
    if (room) {
      io.to(room.code).emit('room:updated', room)
    }
  })

  // ── Start game ────────────────────────────────────────────────────────────
  socket.on('game:start', () => {
    const result = gm.startGame(socket.id)
    if (result.error || !result.room) {
      socket.emit('error', result.error ?? 'Cannot start game.')
      return
    }

    const roomCode = result.room.code
    io.to(roomCode).emit('room:updated', result.room)

    // 3-second countdown
    let count = 3
    io.to(roomCode).emit('game:countdown', count)

    const countdownInterval = setInterval(() => {
      count--
      if (count > 0) {
        io.to(roomCode).emit('game:countdown', count)
      } else {
        clearInterval(countdownInterval)
        beginNextRound(roomCode)
      }
    }, 1000)
  })

  // ── Mantri guess ──────────────────────────────────────────────────────────
  socket.on('mantri:guess', (targetPlayerId) => {
    const roomCode = gm.getRoomCode(socket.id)
    if (!roomCode) return

    const result = gm.processMantriGuess(socket.id, targetPlayerId)
    if (result.error || !result.room || !result.result) {
      if (result.error) socket.emit('error', result.error)
      return
    }

    io.to(roomCode).emit('room:updated', result.room)
    io.to(roomCode).emit('round:ended', result.result)

    // Schedule next round or end game
    scheduleNextRoundOrEnd(roomCode, result.room)
  })

  // ── Chat ──────────────────────────────────────────────────────────────────
  socket.on('chat:send', (text) => {
    const room = gm.getPublicRoom(socket.id)
    if (!room) return

    const player = room.players.find(p => p.id === socket.id)
    if (!player) return

    const message = {
      id: uuidv4(),
      playerId: socket.id,
      playerName: player.name,
      playerAvatar: player.avatar,
      text: text.slice(0, 500),
      timestamp: Date.now(),
    }
    io.to(room.code).emit('chat:message', message)
  })

  // ── Voice signaling ────────────────────────────────────────────────────────
  socket.on('voice:signal', ({ toId, signal }) => {
    io.to(toId).emit('voice:signal', { fromId: socket.id, signal })
  })

  socket.on('voice:enable', () => {
    const room = gm.setVoiceEnabled(socket.id, true)
    if (!room) return
    io.to(room.code).emit('room:updated', room)
    // Notify others to create peer connections with this player
    socket.to(room.code).emit('voice:user-joined', socket.id)
  })

  socket.on('voice:disable', () => {
    const room = gm.setVoiceEnabled(socket.id, false)
    if (!room) return
    io.to(room.code).emit('room:updated', room)
    socket.to(room.code).emit('voice:user-left', socket.id)
  })

  // ── Disconnect ────────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[-] Disconnected: ${socket.id}`)
    handleLeave(socket.id, true)
  })

  // ─── Internal helpers ──────────────────────────────────────────────────────

  function handleLeave(socketId: string, isDisconnect = false) {
    const result = isDisconnect
      ? gm.handleDisconnect(socketId)
      : gm.leaveRoom(socketId)

    if (result.dissolved) {
      console.log(`[Room] Dissolved ${result.roomCode}`)
      return
    }

    if (result.room && result.roomCode) {
      io.to(result.roomCode).emit('room:updated', result.room)
      const leavingPlayer = result.room.players.find(p => p.id === socketId)
      const name = leavingPlayer?.name ?? 'A player'

      const systemMsg = {
        id: uuidv4(),
        playerId: 'system',
        playerName: 'System',
        playerAvatar: '🎮',
        text: `${name} left the court.`,
        timestamp: Date.now(),
        isSystem: true,
      }
      io.to(result.roomCode).emit('chat:message', systemMsg)
    }
  }
})

// ─── Round lifecycle helpers ──────────────────────────────────────────────────

function beginNextRound(roomCode: string) {
  const result = gm.startNextRound(roomCode)
  if (!result.room) return

  if (result.room.phase === 'game-over') {
    io.to(roomCode).emit('game:ended', result.room)
    io.to(roomCode).emit('room:updated', result.room)
    return
  }

  if (!result.roundData) return

  const room = result.room
  io.to(roomCode).emit('room:updated', room)

  // Send each player their private designation
  for (const [playerId, designation] of Object.entries(result.roundData.designations)) {
    io.to(playerId).emit('round:started', {
      roundNumber: room.currentRound,
      totalRounds: room.settings.totalRounds,
      yourDesignation: designation,
      designationViewSeconds: room.settings.designationViewSeconds,
    })
  }

  // After designation view time, start MANTRI guessing phase
  const designationMs = room.settings.designationViewSeconds * 1000
  gm.setRoundTimer(roomCode, () => {
    beginMantriPhase(roomCode)
  }, designationMs)
}

function beginMantriPhase(roomCode: string) {
  const room = gm.startMantriPhase(roomCode)
  if (!room) return

  io.to(roomCode).emit('room:updated', room)
  io.to(roomCode).emit('round:mantri-phase', {
    timeLimitSeconds: room.settings.roundTimerSeconds,
    serverTimestamp: Date.now(),
  })

  // Timer for MANTRI to guess
  const timerMs = room.settings.roundTimerSeconds * 1000
  gm.setRoundTimer(roomCode, () => {
    const result = gm.processTimedOutRound(roomCode)
    if (result.room && result.result) {
      io.to(roomCode).emit('room:updated', result.room)
      io.to(roomCode).emit('round:ended', result.result)
      scheduleNextRoundOrEnd(roomCode, result.room)
    }
  }, timerMs)
}

function scheduleNextRoundOrEnd(
  roomCode: string,
  room: { currentRound: number; settings: { totalRounds: number }; phase: string },
) {
  const RESULT_VIEW_MS = 5000

  if (room.currentRound >= room.settings.totalRounds) {
    setTimeout(() => {
      const finalRoom = gm.getRoomByCode(roomCode)
      if (finalRoom) {
        io.to(roomCode).emit('game:ended', finalRoom)
        io.to(roomCode).emit('room:updated', finalRoom)
      }
    }, RESULT_VIEW_MS)
  } else {
    setTimeout(() => {
      beginNextRound(roomCode)
    }, RESULT_VIEW_MS)
  }
}

// ─── SPA fallback ─────────────────────────────────────────────────────────────

app.get('*', (_req, res) => {
  const indexPath = path.join(clientDist, 'index.html')
  res.sendFile(indexPath, (err) => {
    if (err) res.status(200).send('<h1>ChorKiKhoj — run vite build first</h1>')
  })
})

// ─── Start ────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001
httpServer.listen(PORT, () => {
  console.log(`\n🎮 ChorKiKhoj server running on http://localhost:${PORT}`)
  console.log(`   Open http://localhost:5173 in development mode\n`)
})
