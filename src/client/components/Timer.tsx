import React from 'react'

interface TimerProps {
  secondsLeft: number
  totalSeconds: number
  size?: number
  showText?: boolean
  className?: string
}

export function Timer({ secondsLeft, totalSeconds, size = 80, showText = true, className = '' }: TimerProps) {
  const percent = totalSeconds > 0 ? secondsLeft / totalSeconds : 0
  const radius = (size - 8) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - percent)

  const color = percent > 0.5 ? '#10B981' : percent > 0.25 ? '#F59E0B' : '#EF4444'
  const isUrgent = secondsLeft <= 10 && secondsLeft > 0

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        className={isUrgent ? 'animate-wiggle' : ''}
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={6}
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="timer-ring"
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
            transition: 'stroke-dashoffset 1s linear, stroke 0.3s ease',
            filter: isUrgent ? `drop-shadow(0 0 6px ${color})` : undefined,
          }}
        />
      </svg>
      {showText && (
        <span
          className={`absolute font-royal font-bold tabular-nums ${isUrgent ? 'text-red-400' : 'text-white'}`}
          style={{ fontSize: size * 0.28 }}
        >
          {secondsLeft}
        </span>
      )}
    </div>
  )
}

export function TimerBar({ secondsLeft, totalSeconds }: { secondsLeft: number; totalSeconds: number }) {
  const percent = totalSeconds > 0 ? (secondsLeft / totalSeconds) * 100 : 0
  const color = percent > 50 ? 'bg-emerald-500' : percent > 25 ? 'bg-amber-500' : 'bg-red-500'

  return (
    <div className="w-full h-2 bg-royal-800 rounded-full overflow-hidden">
      <div
        className={`h-full ${color} rounded-full transition-all duration-1000 linear`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
