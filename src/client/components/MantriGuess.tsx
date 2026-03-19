import React, { useState } from 'react'
import type { Player, Designation } from '@shared/types'
import { Timer } from './Timer'
import { useTimer } from '../hooks/useTimer'

interface MantriGuessProps {
  players: Player[]
  myId: string | null
  myDesignation: Designation | null
  timeLimitSeconds: number
  serverTimestamp: number
  onGuess: (playerId: string) => void
}

export function MantriGuess({
  players, myId, myDesignation, timeLimitSeconds, serverTimestamp, onGuess,
}: MantriGuessProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)

  const isMantri = myDesignation === 'MANTRI'
  const isRaja = myDesignation === 'RAJA'

  const { secondsLeft, percent } = useTimer({
    totalSeconds: timeLimitSeconds,
    serverTimestamp,
    autoStart: true,
  })

  const handleConfirm = () => {
    if (!selected || !isMantri || confirmed) return
    setConfirmed(true)
    onGuess(selected)
  }

  // Exclude MANTRI from guessing options (can't guess yourself)
  const guessablePlayers = players.filter(p => p.id !== myId && p.isConnected)

  const urgentSeconds = secondsLeft <= 10

  return (
    <div className="flex flex-col gap-4 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="heading-royal text-xl text-gold">
            {isMantri ? '🧙 Find the Chor!' : isRaja ? '👑 Awaiting MANTRI...' : '👀 Watch carefully...'}
          </h2>
          <p className="text-royal-400 text-xs mt-0.5">
            {isMantri
              ? 'Select the player you think is the CHOR 🦹'
              : isRaja
              ? 'MANTRI is deciding who the CHOR is'
              : 'The MANTRI is making their guess'
            }
          </p>
        </div>
        <Timer secondsLeft={secondsLeft} totalSeconds={timeLimitSeconds} size={60} />
      </div>

      {/* Timer bar */}
      <div className="w-full h-1.5 bg-royal-800 rounded-full overflow-hidden flex-shrink-0">
        <div
          className={`h-full rounded-full transition-all duration-1000 linear ${
            urgentSeconds ? 'bg-red-500' : percent > 50 ? 'bg-emerald-500' : 'bg-amber-500'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Urgent warning */}
      {urgentSeconds && isMantri && !confirmed && (
        <div className="card border-red-500/40 bg-red-900/20 p-3 text-center animate-shake flex-shrink-0">
          <p className="text-red-300 text-sm font-medium">⚠️ Hurry! Time is running out!</p>
        </div>
      )}

      {/* Player grid */}
      {isMantri && !confirmed && (
        <div className="flex-1 overflow-y-auto">
          <p className="text-xs text-royal-400 uppercase tracking-widest mb-3 flex-shrink-0">
            Tap a player to select:
          </p>
          <div className="grid grid-cols-2 gap-3">
            {guessablePlayers.map(player => (
              <button
                key={player.id}
                onClick={() => setSelected(player.id)}
                className={`
                  relative p-4 rounded-2xl border-2 flex flex-col items-center gap-2
                  transition-all duration-200 hover:scale-105 active:scale-95
                  ${selected === player.id
                    ? 'bg-red-900/40 border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)]'
                    : 'bg-royal-800/40 border-royal-600/30 hover:border-royal-500/60'
                  }
                `}
              >
                {selected === player.id && (
                  <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500
                                  flex items-center justify-center text-xs text-white font-bold shadow">
                    ✓
                  </div>
                )}
                <span className="text-4xl">{player.avatar}</span>
                <span className={`font-medium text-sm ${
                  selected === player.id ? 'text-red-300' : 'text-royal-200'
                }`}>
                  {player.name}
                </span>
                {selected === player.id && (
                  <span className="text-red-400 text-xs font-medium">🦹 Is this the Chor?</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Waiting state (non-MANTRI) */}
      {!isMantri && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="text-6xl animate-float">
            {isRaja ? '👑' : myDesignation === 'CHOR' ? '🦹' : '👀'}
          </div>
          <div className="text-center space-y-1">
            {myDesignation === 'CHOR' ? (
              <>
                <p className="text-red-400 font-semibold">You are the CHOR!</p>
                <p className="text-royal-400 text-sm">
                  Pray MANTRI doesn't find you... 🙏
                </p>
              </>
            ) : isRaja ? (
              <>
                <p className="text-gold font-semibold">MANTRI is guessing...</p>
                <p className="text-royal-400 text-sm">
                  Your points depend on this!
                </p>
              </>
            ) : (
              <>
                <p className="text-royal-300 font-semibold">MANTRI is on the hunt</p>
                <p className="text-royal-400 text-sm">
                  Watch everyone's reactions 👀
                </p>
              </>
            )}
          </div>

          {/* Show who MANTRI is */}
          {(() => {
            const mantri = players.find(p => p.id !== myId)
            return null // Only MANTRI knows who they are until revealed
          })()}
        </div>
      )}

      {/* Confirm button */}
      {isMantri && !confirmed && (
        <button
          onClick={handleConfirm}
          disabled={!selected}
          className="btn-primary w-full py-4 text-base flex-shrink-0"
        >
          {selected ? '🎯 Confirm — This is the CHOR!' : 'Select a player first'}
        </button>
      )}

      {/* Confirmed state */}
      {isMantri && confirmed && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="text-6xl animate-bounce-in">✅</div>
          <p className="text-emerald-300 font-semibold text-lg">Guess submitted!</p>
          <p className="text-royal-400 text-sm">Waiting for result...</p>
        </div>
      )}
    </div>
  )
}
