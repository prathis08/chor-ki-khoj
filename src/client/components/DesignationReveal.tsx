import React, { useEffect, useState } from 'react'
import type { Designation } from '@shared/types'
import {
  DESIGNATION_LABELS, DESIGNATION_EMOJIS,
  DESIGNATION_COLORS, DESIGNATION_DESCRIPTIONS,
} from '@shared/types'

interface DesignationRevealProps {
  designation: Designation
  playerName: string
  roundNumber: number
  totalRounds: number
  countdownSeconds: number
}

export function DesignationReveal({
  designation, playerName, roundNumber, totalRounds, countdownSeconds,
}: DesignationRevealProps) {
  const [revealed, setRevealed] = useState(false)
  const [seconds, setSeconds] = useState(countdownSeconds)

  useEffect(() => {
    // Delay reveal for dramatic effect
    const revealTimer = setTimeout(() => setRevealed(true), 400)
    return () => clearTimeout(revealTimer)
  }, [designation])

  useEffect(() => {
    if (seconds <= 0) return
    const interval = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(interval)
  }, [seconds])

  const color = DESIGNATION_COLORS[designation]
  const emoji = DESIGNATION_EMOJIS[designation]
  const label = DESIGNATION_LABELS[designation]
  const description = DESIGNATION_DESCRIPTIONS[designation]

  const roleAdvice: Record<Designation, string> = {
    RAJA:     "Command the round. Watch MANTRI's reaction carefully...",
    MANTRI:   "Study everyone's face. Who looks guilty?",
    CHOR:     "Act calm. Don't give yourself away!",
    SIPAHI:   "Watch and wait. Your loyalty to the Raja is paramount.",
    SENAPATI: "Stand tall. Your presence commands respect.",
    DURBAAN:  "Guard the secrets well. Watch all who pass.",
  }

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-6 h-full">
      {/* Round info */}
      <div className="text-center animate-fade-in">
        <p className="text-royal-400 text-xs uppercase tracking-widest">Round</p>
        <p className="heading-royal text-3xl text-gold">
          {roundNumber} <span className="text-royal-500 text-xl">/ {totalRounds}</span>
        </p>
      </div>

      {/* Card */}
      <div
        className={`
          relative w-56 h-72 rounded-3xl border-2 flex flex-col items-center justify-center gap-4
          bg-gradient-to-b from-royal-800/80 to-royal-950/80
          designation-card designation-${designation}
          ${revealed ? 'animate-card-flip' : 'opacity-0'}
          transition-all duration-500 shadow-2xl
        `}
        style={{ borderColor: color }}
      >
        {/* Watermark */}
        <div
          className="absolute inset-0 flex items-center justify-center text-[140px] opacity-5 select-none"
          aria-hidden
        >
          {emoji}
        </div>

        {/* Glow ring */}
        <div
          className="absolute inset-0 rounded-3xl"
          style={{ boxShadow: `inset 0 0 40px ${color}20` }}
        />

        {/* Content */}
        <div className="relative flex flex-col items-center gap-3">
          <div
            className="text-7xl animate-float"
            style={{ filter: `drop-shadow(0 0 20px ${color}80)` }}
          >
            {emoji}
          </div>
          <div className="text-center">
            <p className="text-royal-400 text-xs uppercase tracking-widest mb-1">
              You are the
            </p>
            <p
              className="heading-royal text-3xl font-bold"
              style={{ color }}
            >
              {label}
            </p>
          </div>
        </div>
      </div>

      {/* Description */}
      {revealed && (
        <div className="text-center max-w-xs animate-fade-in space-y-1">
          <p className="text-royal-300 text-sm">{description}</p>
          <p
            className="text-xs italic"
            style={{ color: `${color}cc` }}
          >
            "{roleAdvice[designation]}"
          </p>
        </div>
      )}

      {/* Player name */}
      <div className="flex items-center gap-2 animate-fade-in">
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: color }} />
        <span className="text-royal-200 font-medium">{playerName}</span>
      </div>

      {/* Countdown */}
      <div className="flex flex-col items-center gap-2 animate-fade-in">
        <p className="text-royal-400 text-xs">
          Guessing phase starts in
        </p>
        <div
          className="heading-royal text-4xl font-bold tabular-nums"
          style={{ color: seconds <= 3 ? '#EF4444' : color }}
        >
          {seconds}
        </div>
        <div className="w-32 h-1 bg-royal-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000 linear"
            style={{
              width: `${(seconds / countdownSeconds) * 100}%`,
              backgroundColor: color,
            }}
          />
        </div>
      </div>
    </div>
  )
}
