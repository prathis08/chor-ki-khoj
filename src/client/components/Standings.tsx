import React from 'react'
import type { Player } from '@shared/types'

interface StandingsProps {
  players: Player[]
  onClose?: () => void
  title?: string
  isFinal?: boolean
}

export function Standings({ players, onClose, title = 'Standings', isFinal = false }: StandingsProps) {
  const sorted = [...players].sort((a, b) => b.points - a.points)
  const maxPoints = sorted[0]?.points ?? 1

  const medals = ['🥇', '🥈', '🥉']
  const rankColors = [
    'from-gold/20 to-yellow-600/10 border-gold/40',
    'from-slate-400/20 to-slate-600/10 border-slate-400/30',
    'from-orange-700/20 to-orange-900/10 border-orange-600/30',
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <h2 className={`heading-royal text-xl ${isFinal ? 'text-gold' : 'text-royal-100'}`}>
          {isFinal ? '🏆 Final Standings' : `📊 ${title}`}
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-royal-400 hover:text-royal-200 transition-colors text-lg leading-none"
          >
            ✕
          </button>
        )}
      </div>

      {isFinal && sorted[0] && (
        <div className="card-gold p-4 text-center mb-4 animate-bounce-in">
          <div className="text-5xl mb-2">{sorted[0].avatar}</div>
          <div className="text-3xl mb-1">🏆</div>
          <p className="heading-royal text-xl text-gold">{sorted[0].name}</p>
          <p className="text-royal-300 text-sm">wins with {sorted[0].points} points!</p>
        </div>
      )}

      <div className="flex flex-col gap-2 scroll-y flex-1">
        {sorted.map((player, idx) => (
          <div
            key={player.id}
            className={`
              relative rounded-xl border p-3 bg-gradient-to-r
              ${rankColors[idx] ?? 'from-royal-800/40 to-royal-900/20 border-royal-700/30'}
              ${isFinal && idx === 0 ? 'animate-pulse-gold' : ''}
              transition-all duration-300
            `}
            style={{ animationDelay: `${idx * 0.1}s` }}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl w-7 text-center">
                {medals[idx] ?? `#${idx + 1}`}
              </span>
              <span className="text-2xl">{player.avatar}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-royal-100 font-medium text-sm truncate">{player.name}</span>
                  {!player.isConnected && (
                    <span className="badge bg-red-900/50 text-red-300 text-[10px]">offline</span>
                  )}
                  {player.isHost && (
                    <span className="text-gold text-xs">👑</span>
                  )}
                </div>
                {/* Points bar */}
                <div className="mt-1 h-1.5 bg-royal-800/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-gold to-saffron rounded-full"
                    style={{
                      width: `${maxPoints > 0 ? (player.points / maxPoints) * 100 : 0}%`,
                      transition: 'width 0.8s ease-out',
                    }}
                  />
                </div>
              </div>
              <span className="font-royal text-lg font-bold text-gold tabular-nums ml-2">
                {player.points}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
