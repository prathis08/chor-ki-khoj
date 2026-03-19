import React, { useState, useEffect } from 'react'
import { useGame } from '../context/GameContext'
import { AvatarPicker } from './AvatarPicker'
import { getSavedGames, getRoomCodeFromUrl } from '../utils/localStorage'
import type { SavedGame } from '@shared/types'

type LandingStep = 'home' | 'avatar-create' | 'avatar-join' | 'join-code'

export function LandingPage() {
  const { state, actions } = useGame()
  const [step, setStep] = useState<LandingStep>('home')
  const [joinCode, setJoinCode] = useState('')
  const [savedGames, setSavedGames] = useState<SavedGame[]>([])
  const [joinError, setJoinError] = useState('')

  useEffect(() => {
    setSavedGames(getSavedGames())

    // If URL has room code, pre-fill it
    const urlCode = getRoomCodeFromUrl()
    if (urlCode) {
      setJoinCode(urlCode)
      if (state.playerProfile) {
        setStep('join-code')
      } else {
        setStep('avatar-join')
      }
    }
  }, [state.playerProfile])

  const handleCreateRoom = () => {
    if (!state.playerProfile) {
      setStep('avatar-create')
    } else {
      actions.goToScreen('create-room')
    }
  }

  const handleJoinRoom = () => {
    if (!state.playerProfile) {
      setStep('avatar-join')
    } else {
      setStep('join-code')
    }
  }

  const handleJoin = () => {
    if (joinCode.trim().length !== 6) {
      setJoinError('Enter a 6-character room code.')
      return
    }
    if (!state.playerProfile) {
      setStep('avatar-join')
      return
    }
    actions.joinRoom(joinCode.trim().toUpperCase())
  }

  const handleResumeGame = (game: SavedGame) => {
    if (!state.playerProfile) {
      setJoinCode(game.roomCode)
      setStep('avatar-join')
    } else {
      actions.joinRoom(game.roomCode)
    }
  }

  if (step === 'avatar-create') {
    return (
      <div className="screen flex flex-col items-center justify-center p-6">
        <button
          onClick={() => setStep('home')}
          className="self-start mb-6 text-royal-400 hover:text-royal-200 transition-colors flex items-center gap-2 text-sm"
        >
          ← Back
        </button>
        <AvatarPicker nextScreen="create-room" />
      </div>
    )
  }

  if (step === 'avatar-join') {
    return (
      <div className="screen flex flex-col items-center justify-center p-6">
        <button
          onClick={() => setStep('home')}
          className="self-start mb-6 text-royal-400 hover:text-royal-200 transition-colors flex items-center gap-2 text-sm"
        >
          ← Back
        </button>
        <AvatarPicker nextScreen="join-room" />
      </div>
    )
  }

  if (step === 'join-code') {
    return (
      <div className="screen flex flex-col items-center justify-center p-6">
        <button
          onClick={() => setStep('home')}
          className="self-start mb-6 text-royal-400 hover:text-royal-200 transition-colors flex items-center gap-2 text-sm"
        >
          ← Back
        </button>
        <div className="w-full max-w-sm mx-auto animate-slide-up">
          <h2 className="heading-royal text-2xl text-gold text-center mb-2">
            Enter Room Code
          </h2>
          <p className="text-royal-300 text-sm text-center mb-6">
            Get the code from your friend who created the room
          </p>
          <input
            type="text"
            value={joinCode}
            onChange={e => { setJoinCode(e.target.value.toUpperCase()); setJoinError('') }}
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            maxLength={6}
            placeholder="e.g. AB12CD"
            className="input-field text-center text-2xl tracking-widest font-royal uppercase mb-3"
            autoFocus
          />
          {joinError && <p className="text-red-400 text-xs text-center mb-3">{joinError}</p>}
          {state.error && <p className="text-red-400 text-xs text-center mb-3">{state.error}</p>}
          <button
            onClick={handleJoin}
            disabled={state.isLoading}
            className="btn-primary w-full"
          >
            {state.isLoading ? 'Joining...' : 'Join Room 🚪'}
          </button>
        </div>
      </div>
    )
  }

  // Home screen
  return (
    <div className="screen flex flex-col items-center justify-center p-6 stars-bg">
      <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-6">

        {/* Logo */}
        <div className="text-center animate-fade-in">
          <div className="text-7xl mb-3 animate-float">👑</div>
          <h1 className="heading-royal text-4xl text-gold leading-tight">
            Chor Ki Khoj
          </h1>
          <p className="text-royal-300 text-sm mt-1 tracking-widest uppercase">
            The Royal Guessing Game
          </p>
        </div>

        {/* Designation preview */}
        <div className="flex gap-3 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          {['👑', '🧙', '🦹', '💂'].map((em, i) => (
            <div
              key={i}
              className="w-12 h-12 rounded-xl bg-royal-800/50 border border-royal-600/30
                         flex items-center justify-center text-2xl
                         hover:scale-110 transition-transform duration-200"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              {em}
            </div>
          ))}
        </div>

        {/* Profile indicator */}
        {state.playerProfile && (
          <div className="glass px-4 py-2 flex items-center gap-2 animate-fade-in">
            <span className="text-2xl">{state.playerProfile.avatar}</span>
            <span className="text-royal-200 text-sm font-medium">{state.playerProfile.name}</span>
            <button
              onClick={() => setStep('avatar-create')}
              className="text-royal-400 hover:text-gold text-xs ml-1 transition-colors"
            >
              ✏️
            </button>
          </div>
        )}

        {/* Action buttons */}
        <div className="w-full flex flex-col gap-3 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <button onClick={handleCreateRoom} className="btn-primary w-full text-base py-4">
            ✨ Create a Room
          </button>
          <button onClick={handleJoinRoom} className="btn-secondary w-full text-base py-4">
            🚪 Join with Code
          </button>
        </div>

        {/* Saved games */}
        {savedGames.length > 0 && (
          <div className="w-full animate-fade-in">
            <p className="text-xs text-royal-400 uppercase tracking-widest mb-2 text-center">
              Resume Game
            </p>
            <div className="flex flex-col gap-2">
              {savedGames.map(game => (
                <button
                  key={game.roomCode}
                  onClick={() => handleResumeGame(game)}
                  className="card px-4 py-3 flex items-center gap-3 hover:border-gold/30
                             transition-colors text-left w-full"
                >
                  <span className="text-2xl">{game.playerAvatar}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-royal-200 text-sm font-medium truncate">
                      Room: {game.roomCode}
                    </p>
                    <p className="text-royal-400 text-xs">
                      Round {game.roundNumber}/{game.totalRounds} •{' '}
                      {new Date(game.savedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-gold text-xs">Resume →</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* How to play */}
        <details className="w-full animate-fade-in">
          <summary className="text-royal-400 text-sm cursor-pointer hover:text-royal-200 transition-colors text-center">
            How to Play ℹ️
          </summary>
          <div className="card mt-3 p-4 text-xs text-royal-300 space-y-2">
            <p>🎮 <strong className="text-royal-100">4–6 players</strong> each get a secret role</p>
            <p>👑 <strong className="text-royal-100">RAJA</strong> leads the round</p>
            <p>🧙 <strong className="text-royal-100">MANTRI</strong> must guess who the CHOR is</p>
            <p>🦹 <strong className="text-royal-100">CHOR</strong> tries to stay hidden</p>
            <p>✅ Correct guess: Raja +1000, Mantri +500</p>
            <p>❌ Wrong guess: Chor +100</p>
          </div>
        </details>
      </div>
    </div>
  )
}
