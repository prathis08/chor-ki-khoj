import React, {
  createContext, useContext, useReducer, useEffect,
  useCallback, useRef, type ReactNode,
} from 'react'
import type {
  Room, ChatMessage, RoundResult, RoundStartPayload,
  MantriPhasePayload, GameSettings, Designation,
  LocalPlayerProfile, AppScreen,
} from '@shared/types'
import { getSocket } from '../socket'
import {
  getPlayerProfile, savePlayerProfile, saveGame,
  removeSavedGame, getRoomCodeFromUrl, setRoomCodeInUrl,
  clearRoomCodeFromUrl,
} from '../utils/localStorage'

// ─── State ────────────────────────────────────────────────────────────────────

interface GameState {
  screen: AppScreen
  socketId: string | null
  isConnected: boolean
  playerProfile: LocalPlayerProfile | null

  room: Room | null
  roomCode: string | null

  myDesignation: Designation | null
  mantriPhase: MantriPhasePayload | null
  currentRoundResult: RoundResult | null
  designationViewSeconds: number

  messages: ChatMessage[]
  countdown: number | null

  error: string | null
  isLoading: boolean
}

const initialState: GameState = {
  screen: 'landing',
  socketId: null,
  isConnected: false,
  playerProfile: getPlayerProfile(),
  room: null,
  roomCode: null,
  myDesignation: null,
  mantriPhase: null,
  currentRoundResult: null,
  designationViewSeconds: 5,
  messages: [],
  countdown: null,
  error: null,
  isLoading: false,
}

// ─── Actions ──────────────────────────────────────────────────────────────────

type Action =
  | { type: 'SET_SCREEN'; screen: AppScreen }
  | { type: 'SET_CONNECTED'; socketId: string }
  | { type: 'SET_DISCONNECTED' }
  | { type: 'SET_PROFILE'; profile: LocalPlayerProfile }
  | { type: 'SET_ROOM'; room: Room; roomCode: string }
  | { type: 'UPDATE_ROOM'; room: Room }
  | { type: 'CLEAR_ROOM' }
  | { type: 'ROUND_STARTED'; payload: RoundStartPayload }
  | { type: 'MANTRI_PHASE'; payload: MantriPhasePayload }
  | { type: 'ROUND_ENDED'; result: RoundResult }
  | { type: 'GAME_ENDED'; room: Room }
  | { type: 'ADD_MESSAGE'; message: ChatMessage }
  | { type: 'SET_COUNTDOWN'; seconds: number | null }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'SET_LOADING'; loading: boolean }

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_SCREEN':
      return { ...state, screen: action.screen, error: null }

    case 'SET_CONNECTED':
      return { ...state, isConnected: true, socketId: action.socketId }

    case 'SET_DISCONNECTED':
      return { ...state, isConnected: false, socketId: null }

    case 'SET_PROFILE':
      return { ...state, playerProfile: action.profile }

    case 'SET_ROOM':
      return {
        ...state,
        room: action.room,
        roomCode: action.roomCode,
        screen: action.room.phase === 'waiting' ? 'lobby' : 'game',
        isLoading: false,
        error: null,
      }

    case 'UPDATE_ROOM':
      return {
        ...state,
        room: action.room,
        screen: determineScreen(state, action.room),
      }

    case 'CLEAR_ROOM':
      return {
        ...state,
        room: null,
        roomCode: null,
        myDesignation: null,
        mantriPhase: null,
        currentRoundResult: null,
        messages: [],
        countdown: null,
        screen: 'landing',
      }

    case 'ROUND_STARTED':
      return {
        ...state,
        myDesignation: action.payload.yourDesignation,
        designationViewSeconds: action.payload.designationViewSeconds,
        mantriPhase: null,
        currentRoundResult: null,
        screen: 'game',
      }

    case 'MANTRI_PHASE':
      return { ...state, mantriPhase: action.payload }

    case 'ROUND_ENDED':
      return {
        ...state,
        currentRoundResult: action.result,
        mantriPhase: null,
      }

    case 'GAME_ENDED':
      return { ...state, room: action.room, screen: 'game' }

    case 'ADD_MESSAGE':
      return {
        ...state,
        messages: [...state.messages.slice(-200), action.message],
      }

    case 'SET_COUNTDOWN':
      return { ...state, countdown: action.seconds }

    case 'SET_ERROR':
      return { ...state, error: action.error, isLoading: false }

    case 'SET_LOADING':
      return { ...state, isLoading: action.loading }

    default:
      return state
  }
}

function determineScreen(state: GameState, room: Room): AppScreen {
  if (room.phase === 'waiting') return 'lobby'
  if (room.phase === 'game-over') return 'game'
  return 'game'
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface GameContextValue {
  state: GameState
  actions: {
    setProfile: (profile: LocalPlayerProfile) => void
    createRoom: (maxPlayers: number) => Promise<void>
    joinRoom: (roomCode: string) => Promise<void>
    leaveRoom: () => void
    startGame: () => void
    updateSettings: (settings: GameSettings) => void
    makeGuess: (targetPlayerId: string) => void
    sendMessage: (text: string) => void
    goToScreen: (screen: AppScreen) => void
    dismissError: () => void
  }
}

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const stateRef = useRef(state)
  stateRef.current = state

  const socket = getSocket()

  // ── Socket event listeners ─────────────────────────────────────────────────
  useEffect(() => {
    socket.on('connect', () => {
      dispatch({ type: 'SET_CONNECTED', socketId: socket.id! })

      // Try to rejoin from URL param or saved games
      const urlCode = getRoomCodeFromUrl()
      if (urlCode && stateRef.current.playerProfile) {
        const { name, avatar } = stateRef.current.playerProfile
        socket.emit('room:join', { roomCode: urlCode, playerName: name, avatar }, (result) => {
          if (result.success && result.roomCode) {
            // handled by room:updated
          }
        })
      }
    })

    socket.on('disconnect', () => {
      dispatch({ type: 'SET_DISCONNECTED' })
    })

    socket.on('room:updated', (room) => {
      const currentRoom = stateRef.current.room
      if (!currentRoom && stateRef.current.screen !== 'lobby' && stateRef.current.screen !== 'game') {
        dispatch({ type: 'SET_ROOM', room, roomCode: room.code })
        setRoomCodeInUrl(room.code)
      } else {
        dispatch({ type: 'UPDATE_ROOM', room })
      }

      // Auto-save game progress
      const myProfile = stateRef.current.playerProfile
      if (myProfile && room.phase !== 'waiting' && room.phase !== 'game-over') {
        saveGame({
          roomCode: room.code,
          playerName: myProfile.name,
          playerAvatar: myProfile.avatar,
          roundNumber: room.currentRound,
          totalRounds: room.settings.totalRounds,
        })
      }
    })

    socket.on('round:started', (payload) => {
      dispatch({ type: 'ROUND_STARTED', payload })
    })

    socket.on('round:mantri-phase', (payload) => {
      dispatch({ type: 'MANTRI_PHASE', payload })
    })

    socket.on('round:ended', (result) => {
      dispatch({ type: 'ROUND_ENDED', result })
      // Remove saved game when round ends (we're still in game but round is over)
      const code = stateRef.current.roomCode
      if (code) removeSavedGame(code)
    })

    socket.on('game:ended', (room) => {
      dispatch({ type: 'GAME_ENDED', room })
      const code = stateRef.current.roomCode
      if (code) {
        removeSavedGame(code)
        clearRoomCodeFromUrl()
      }
    })

    socket.on('game:countdown', (seconds) => {
      dispatch({ type: 'SET_COUNTDOWN', seconds })
      if (seconds <= 0) {
        setTimeout(() => dispatch({ type: 'SET_COUNTDOWN', seconds: null }), 500)
      }
    })

    socket.on('chat:message', (message) => {
      dispatch({ type: 'ADD_MESSAGE', message })
    })

    socket.on('error', (message) => {
      dispatch({ type: 'SET_ERROR', error: message })
    })

    return () => {
      socket.off('connect')
      socket.off('disconnect')
      socket.off('room:updated')
      socket.off('round:started')
      socket.off('round:mantri-phase')
      socket.off('round:ended')
      socket.off('game:ended')
      socket.off('game:countdown')
      socket.off('chat:message')
      socket.off('error')
    }
  }, [socket])

  // ── Actions ─────────────────────────────────────────────────────────────────

  const setProfile = useCallback((profile: LocalPlayerProfile) => {
    savePlayerProfile(profile)
    dispatch({ type: 'SET_PROFILE', profile })
  }, [])

  const createRoom = useCallback(async (maxPlayers: number) => {
    const profile = stateRef.current.playerProfile
    if (!profile) return

    dispatch({ type: 'SET_LOADING', loading: true })
    socket.emit(
      'room:create',
      { playerName: profile.name, avatar: profile.avatar, maxPlayers },
      (result) => {
        if (!result.success) {
          dispatch({ type: 'SET_ERROR', error: result.error ?? 'Failed to create room.' })
        }
        // room:updated event will update state
      },
    )
  }, [socket])

  const joinRoom = useCallback(async (roomCode: string) => {
    const profile = stateRef.current.playerProfile
    if (!profile) return

    dispatch({ type: 'SET_LOADING', loading: true })
    socket.emit(
      'room:join',
      { roomCode: roomCode.toUpperCase(), playerName: profile.name, avatar: profile.avatar },
      (result) => {
        if (!result.success) {
          dispatch({ type: 'SET_ERROR', error: result.error ?? 'Failed to join room.' })
          dispatch({ type: 'SET_LOADING', loading: false })
        }
        // room:updated event will update state
      },
    )
  }, [socket])

  const leaveRoom = useCallback(() => {
    const code = stateRef.current.roomCode
    if (code) {
      removeSavedGame(code)
      clearRoomCodeFromUrl()
    }
    socket.emit('room:leave')
    dispatch({ type: 'CLEAR_ROOM' })
  }, [socket])

  const startGame = useCallback(() => {
    socket.emit('game:start')
  }, [socket])

  const updateSettings = useCallback((settings: GameSettings) => {
    socket.emit('game:settings', settings)
  }, [socket])

  const makeGuess = useCallback((targetPlayerId: string) => {
    socket.emit('mantri:guess', targetPlayerId)
  }, [socket])

  const sendMessage = useCallback((text: string) => {
    socket.emit('chat:send', text)
  }, [socket])

  const goToScreen = useCallback((screen: AppScreen) => {
    dispatch({ type: 'SET_SCREEN', screen })
  }, [])

  const dismissError = useCallback(() => {
    dispatch({ type: 'SET_ERROR', error: null })
  }, [])

  const value: GameContextValue = {
    state,
    actions: {
      setProfile, createRoom, joinRoom, leaveRoom,
      startGame, updateSettings, makeGuess, sendMessage,
      goToScreen, dismissError,
    },
  }

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside GameProvider')
  return ctx
}
