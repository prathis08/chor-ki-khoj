import React, { useState } from 'react'
import { useGame } from '../context/GameContext'
import type { AppScreen } from '@shared/types'

const AVATARS = [
  '🦁', '🐯', '🐻', '🦊', '🐺', '🦅', '🐉', '🦄',
  '🐸', '🦋', '🦚', '🦜', '🐙', '🦈', '🦁', '🐬',
  '🧙', '🧝', '🧚', '🧛', '🧜', '🧞', '🤴', '👸',
  '🕵️', '🥷', '🦸', '🦹', '🎭', '🎪', '⚔️', '🗡️',
]

interface AvatarPickerProps {
  nextScreen: AppScreen
}

export function AvatarPicker({ nextScreen }: AvatarPickerProps) {
  const { state, actions } = useGame()
  const [name, setName] = useState(state.playerProfile?.name ?? '')
  const [avatar, setAvatar] = useState(state.playerProfile?.avatar ?? '🦁')
  const [error, setError] = useState('')

  const handleContinue = () => {
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      setError('Name must be at least 2 characters.')
      return
    }
    if (trimmed.length > 16) {
      setError('Name must be 16 characters or less.')
      return
    }
    actions.setProfile({ name: trimmed, avatar, updatedAt: Date.now() })
    actions.goToScreen(nextScreen)
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto animate-slide-up">
      <div className="text-center">
        <h2 className="heading-royal text-2xl text-gold mb-1">Choose Your Identity</h2>
        <p className="text-royal-300 text-sm">Pick an avatar and enter your court name</p>
      </div>

      {/* Avatar display */}
      <div className="relative">
        <div className="w-24 h-24 rounded-full bg-royal-800/60 border-2 border-gold/50
                        flex items-center justify-center text-5xl shadow-[0_0_30px_rgba(255,215,0,0.2)]
                        animate-pulse-gold">
          {avatar}
        </div>
        <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gold
                        flex items-center justify-center text-xs text-royal-950 font-bold shadow">
          ✦
        </div>
      </div>

      {/* Avatar grid */}
      <div className="card w-full p-4">
        <p className="text-xs text-royal-400 uppercase tracking-widest mb-3 text-center">Select Avatar</p>
        <div className="grid grid-cols-8 gap-2">
          {AVATARS.map((em) => (
            <button
              key={em}
              onClick={() => setAvatar(em)}
              className={`
                w-9 h-9 rounded-lg text-xl flex items-center justify-center
                transition-all duration-150 hover:scale-110
                ${avatar === em
                  ? 'bg-gold/20 ring-2 ring-gold shadow-[0_0_10px_rgba(255,215,0,0.4)] scale-110'
                  : 'bg-royal-800/40 hover:bg-royal-700/60'
                }
              `}
            >
              {em}
            </button>
          ))}
        </div>
      </div>

      {/* Name input */}
      <div className="w-full">
        <label className="block text-xs text-royal-400 uppercase tracking-widest mb-2">
          Court Name
        </label>
        <input
          type="text"
          value={name}
          onChange={e => { setName(e.target.value); setError('') }}
          onKeyDown={e => e.key === 'Enter' && handleContinue()}
          maxLength={16}
          placeholder="Enter your name..."
          className="input-field"
          autoFocus
        />
        {error && (
          <p className="mt-1 text-xs text-red-400">{error}</p>
        )}
        <p className="mt-1 text-xs text-royal-500">{name.length}/16 characters</p>
      </div>

      <button
        onClick={handleContinue}
        disabled={name.trim().length < 2}
        className="btn-primary w-full text-base py-3.5"
      >
        Continue to the Court →
      </button>
    </div>
  )
}
