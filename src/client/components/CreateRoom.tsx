import React, { useState } from 'react'
import { useGame } from '../context/GameContext'

export function CreateRoom() {
  const { state, actions } = useGame()
  const [maxPlayers, setMaxPlayers] = useState(4)

  const handleCreate = () => {
    actions.createRoom(maxPlayers)
  }

  return (
    <div className="screen flex flex-col items-center justify-center p-6">
      <button
        onClick={() => actions.goToScreen('landing')}
        className="self-start mb-6 text-royal-400 hover:text-royal-200 transition-colors flex items-center gap-2 text-sm"
      >
        ← Back
      </button>

      <div className="w-full max-w-sm mx-auto animate-slide-up">
        <h2 className="heading-royal text-2xl text-gold text-center mb-2">
          Create a Room
        </h2>
        <p className="text-royal-300 text-sm text-center mb-8">
          Set up your private court and invite friends
        </p>

        {/* Host info */}
        {state.playerProfile && (
          <div className="card p-4 flex items-center gap-3 mb-6">
            <span className="text-3xl">{state.playerProfile.avatar}</span>
            <div>
              <p className="text-royal-200 font-medium">{state.playerProfile.name}</p>
              <p className="text-royal-400 text-xs">Host</p>
            </div>
            <span className="ml-auto badge bg-gold/20 text-gold ring-1 ring-gold/30">
              👑 Host
            </span>
          </div>
        )}

        {/* Max players */}
        <div className="mb-6">
          <label className="block text-xs text-royal-400 uppercase tracking-widest mb-3">
            Max Players
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[4, 5, 6].map(n => (
              <button
                key={n}
                onClick={() => setMaxPlayers(n)}
                className={`
                  py-4 rounded-xl font-semibold text-sm transition-all duration-200
                  border-2 hover:scale-105
                  ${maxPlayers === n
                    ? 'bg-gold/20 border-gold text-gold shadow-[0_0_15px_rgba(255,215,0,0.3)]'
                    : 'bg-royal-800/40 border-royal-600/30 text-royal-300 hover:border-royal-500/50'
                  }
                `}
              >
                <div className="text-2xl mb-1">
                  {n === 4 ? '4️⃣' : n === 5 ? '5️⃣' : '6️⃣'}
                </div>
                <div>{n} Players</div>
              </button>
            ))}
          </div>
        </div>

        {/* Designations preview */}
        <div className="card p-4 mb-6">
          <p className="text-xs text-royal-400 uppercase tracking-widest mb-3">
            Roles in this game
          </p>
          <div className="flex flex-wrap gap-2">
            {(maxPlayers === 4
              ? ['👑 Raja', '🧙 Mantri', '🦹 Chor', '💂 Sipahi']
              : maxPlayers === 5
              ? ['👑 Raja', '🧙 Mantri', '🦹 Chor', '💂 Sipahi', '⚔️ Senapati']
              : ['👑 Raja', '🧙 Mantri', '🦹 Chor', '💂 Sipahi', '⚔️ Senapati', '🛡️ Durbaan']
            ).map(role => (
              <span key={role} className="badge bg-royal-800/60 text-royal-200 ring-1 ring-royal-600/30">
                {role}
              </span>
            ))}
          </div>
        </div>

        {state.error && (
          <p className="text-red-400 text-sm text-center mb-4">{state.error}</p>
        )}

        <button
          onClick={handleCreate}
          disabled={state.isLoading}
          className="btn-primary w-full text-base py-4"
        >
          {state.isLoading ? 'Creating...' : '✨ Create Room'}
        </button>
      </div>
    </div>
  )
}
