import React, { useEffect } from 'react'
import { useGame } from './context/GameContext'
import { LandingPage } from './components/LandingPage'
import { CreateRoom } from './components/CreateRoom'
import { Lobby } from './components/Lobby'
import { GameRoom } from './components/GameRoom'
import { AvatarPicker } from './components/AvatarPicker'

export function App() {
  const { state, actions } = useGame()
  const { screen, countdown } = state

  // Countdown overlay during game start
  const showCountdown = countdown != null && countdown > 0 && screen === 'lobby'

  return (
    <div className="h-full w-full relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-30%] left-[-20%] w-[60%] h-[60%] rounded-full
                        bg-purple-900/20 blur-3xl" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full
                        bg-indigo-900/20 blur-3xl" />
        <div className="absolute top-[40%] right-[20%] w-[30%] h-[30%] rounded-full
                        bg-violet-800/10 blur-3xl" />
      </div>

      {/* Screen router */}
      <div className="relative z-10 h-full w-full">
        {(screen === 'landing' || screen === 'join-room') && <LandingPage />}
        {screen === 'create-room' && <CreateRoom />}
        {screen === 'avatar-setup' && <AvatarPicker nextScreen="landing" />}
        {screen === 'lobby' && <Lobby />}
        {screen === 'game' && <GameRoom />}
      </div>

      {/* Game start countdown overlay */}
      {showCountdown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center
                        bg-royal-950/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 animate-bounce-in">
            <p className="text-royal-300 text-sm tracking-widest uppercase">Game starts in</p>
            <div className="text-9xl font-royal font-black text-gold
                           shadow-[0_0_60px_rgba(255,215,0,0.5)] animate-pulse-gold rounded-full
                           w-40 h-40 flex items-center justify-center border-4 border-gold/50">
              {countdown}
            </div>
          </div>
        </div>
      )}

      {/* Global error toast */}
      {state.error && screen !== 'lobby' && screen !== 'game' && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-sm w-full px-4 animate-slide-up">
          <div className="bg-red-900/90 backdrop-blur-sm border border-red-500/50 rounded-xl
                          px-4 py-3 flex items-center gap-3 shadow-xl">
            <span className="text-red-400 text-xl flex-shrink-0">⚠️</span>
            <p className="text-red-200 text-sm flex-1">{state.error}</p>
            <button
              onClick={actions.dismissError}
              className="text-red-400 hover:text-red-200 transition-colors flex-shrink-0"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Loading overlay */}
      {state.isLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center
                        bg-royal-950/60 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 border-4 border-gold/30 border-t-gold
                           rounded-full animate-spin" />
            <p className="text-royal-300 text-sm">Loading...</p>
          </div>
        </div>
      )}
    </div>
  )
}
