import React, { useEffect, useState } from 'react'
import type { RoundResult as RoundResultType, Player } from '@shared/types'
import {
  DESIGNATION_EMOJIS, DESIGNATION_LABELS, DESIGNATION_COLORS,
} from '@shared/types'

interface RoundResultProps {
  result: RoundResultType
  players: Player[]
  myId: string | null
}

export function RoundResult({ result, players, myId }: RoundResultProps) {
  const [showPoints, setShowPoints] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setShowPoints(true), 800)
    return () => clearTimeout(t)
  }, [result.roundNumber])

  const mantri = players.find(p => p.id === result.mantriId)
  const raja = players.find(p => p.id === result.rajaId)
  const chor = players.find(p => p.id === result.chorId)
  const guessed = result.mantriGuessedPlayerId
    ? players.find(p => p.id === result.mantriGuessedPlayerId)
    : null

  return (
    <div className="flex flex-col gap-4 p-4 h-full overflow-y-auto">
      {/* Result banner */}
      <div
        className={`
          rounded-2xl p-4 text-center border-2 animate-bounce-in
          ${result.correctGuess
            ? 'bg-emerald-900/30 border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.3)]'
            : result.timedOut
            ? 'bg-orange-900/30 border-orange-500/50 shadow-[0_0_30px_rgba(249,115,22,0.3)]'
            : 'bg-red-900/30 border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.3)]'
          }
        `}
      >
        <div className="text-5xl mb-2">
          {result.correctGuess ? '🎯' : result.timedOut ? '⏰' : '💨'}
        </div>
        <h2 className="heading-royal text-2xl font-bold mb-1">
          {result.correctGuess
            ? 'Chor Caught!'
            : result.timedOut
            ? 'Time\'s Up!'
            : 'Chor Escaped!'}
        </h2>
        <p className={`text-sm ${
          result.correctGuess ? 'text-emerald-300' : result.timedOut ? 'text-orange-300' : 'text-red-300'
        }`}>
          {result.correctGuess
            ? `${mantri?.name ?? 'MANTRI'} found the CHOR!`
            : result.timedOut
            ? `${mantri?.name ?? 'MANTRI'} ran out of time`
            : `${mantri?.name ?? 'MANTRI'} guessed wrong — CHOR escapes!`
          }
        </p>
      </div>

      {/* All designations revealed */}
      <div>
        <p className="text-xs text-royal-400 uppercase tracking-widest mb-3">Designations Revealed</p>
        <div className="grid grid-cols-2 gap-2">
          {players.map(player => {
            const designation = result.designations[player.id]
            if (!designation) return null
            const emoji = DESIGNATION_EMOJIS[designation]
            const label = DESIGNATION_LABELS[designation]
            const color = DESIGNATION_COLORS[designation]
            const isMe = player.id === myId
            const pointsGained = result.pointsAwarded[player.id] ?? 0

            return (
              <div
                key={player.id}
                className={`
                  rounded-xl border p-3 flex items-center gap-3
                  bg-royal-800/40 animate-card-flip
                  ${isMe ? 'ring-2 ring-gold/50' : ''}
                `}
                style={{ borderColor: `${color}40` }}
              >
                <div className="relative flex-shrink-0">
                  <span className="text-3xl">{player.avatar}</span>
                  <span
                    className="absolute -bottom-1 -right-1 text-base"
                    title={label}
                  >
                    {emoji}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-royal-200 text-sm font-medium truncate">
                    {player.name}{isMe ? ' (You)' : ''}
                  </p>
                  <p className="text-xs font-semibold" style={{ color }}>
                    {label}
                  </p>
                </div>
                {showPoints && pointsGained > 0 && (
                  <div className="flex-shrink-0 animate-bounce-in">
                    <span className="text-gold font-royal font-bold text-sm">
                      +{pointsGained}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Who was guessed */}
      {guessed && !result.timedOut && (
        <div className="card p-3 text-sm flex items-center gap-3">
          <span className="text-2xl">{mantri?.avatar}</span>
          <div className="flex-1">
            <span className="text-royal-300">{mantri?.name ?? 'MANTRI'}</span>
            <span className="text-royal-500"> guessed </span>
            <span className="text-royal-200 font-medium">{guessed.avatar} {guessed.name}</span>
          </div>
          {result.correctGuess
            ? <span className="text-emerald-400 font-bold">✅ Correct!</span>
            : <span className="text-red-400 font-bold">❌ Wrong!</span>
          }
        </div>
      )}

      {/* Points summary */}
      {showPoints && (
        <div className="card p-3 animate-slide-up">
          <p className="text-xs text-royal-400 uppercase tracking-widest mb-2">Points This Round</p>
          <div className="space-y-1">
            {result.correctGuess ? (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-royal-300">
                    {raja?.avatar} {raja?.name} (Raja)
                  </span>
                  <span className="text-gold font-bold">+1000</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-royal-300">
                    {mantri?.avatar} {mantri?.name} (Mantri)
                  </span>
                  <span className="text-gold font-bold">+500</span>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between text-sm">
                <span className="text-royal-300">
                  {chor?.avatar} {chor?.name} (Chor)
                </span>
                <span className="text-gold font-bold">+100</span>
              </div>
            )}
          </div>
        </div>
      )}

      <p className="text-center text-royal-500 text-xs animate-pulse">
        Next round starting soon...
      </p>
    </div>
  )
}
