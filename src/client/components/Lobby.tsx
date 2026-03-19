import React, { useState, useCallback } from 'react'
import { useGame } from '../context/GameContext'
import type { GameSettings } from '@shared/types'

export function Lobby() {
  const { state, actions } = useGame()
  const { room, socketId, playerProfile } = state
  const [copied, setCopied] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [settings, setSettings] = useState<GameSettings>(
    room?.settings ?? { totalRounds: 10, roundTimerSeconds: 60, designationViewSeconds: 5 }
  )

  const amHost = room?.players.find(p => p.id === socketId)?.isHost ?? false
  const connectedCount = room?.players.filter(p => p.isConnected).length ?? 0
  const maxPlayers = room?.maxPlayers ?? 6
  const canStart = connectedCount >= 4

  const inviteUrl = `${window.location.origin}?room=${room?.code}`

  const handleCopyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // fallback
      try { await navigator.clipboard.writeText(room?.code ?? '') } catch {}
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }, [inviteUrl, room?.code])

  const handleSaveSettings = () => {
    actions.updateSettings(settings)
    setShowSettings(false)
  }

  if (!room) return null

  return (
    <div className="screen flex flex-col items-center p-4 md:p-6 gap-5 max-w-lg mx-auto">

      {/* Header */}
      <div className="text-center w-full animate-fade-in">
        <p className="text-royal-400 text-xs uppercase tracking-widest">Game Room</p>
        <div className="flex items-center justify-center gap-3 mt-1">
          <span className="heading-royal text-5xl tracking-widest text-gold">
            {room.code}
          </span>
        </div>
        <p className="text-royal-400 text-xs mt-1">Share this code with friends</p>
      </div>

      {/* Invite button */}
      <button
        onClick={handleCopyCode}
        className={`
          w-full py-3 rounded-xl border-2 text-sm font-medium transition-all duration-200
          flex items-center justify-center gap-2
          ${copied
            ? 'bg-emerald-900/30 border-emerald-500/50 text-emerald-300'
            : 'bg-royal-800/40 border-royal-600/30 text-royal-200 hover:border-gold/30 hover:text-gold'
          }
        `}
      >
        {copied ? '✅ Link Copied!' : '🔗 Copy Invite Link'}
      </button>

      {/* Player list */}
      <div className="card w-full p-4 animate-slide-up">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-royal-400 uppercase tracking-widest">
            Players ({connectedCount}/{maxPlayers})
          </p>
          <div className="flex gap-1">
            {Array.from({ length: maxPlayers }).map((_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                  i < connectedCount ? 'bg-emerald-400' : 'bg-royal-700'
                }`}
              />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {room.players.map((player, idx) => (
            <div
              key={player.id}
              className="flex items-center gap-3 p-2 rounded-xl bg-royal-800/30 animate-fade-in"
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              <span className="text-2xl">{player.avatar}</span>
              <div className="flex-1">
                <span className="text-royal-200 font-medium text-sm">{player.name}</span>
                {player.id === socketId && (
                  <span className="text-royal-500 text-xs"> (You)</span>
                )}
              </div>
              {player.isHost && (
                <span className="badge bg-gold/20 text-gold ring-1 ring-gold/30 text-xs">
                  👑 Host
                </span>
              )}
              {!player.isConnected && (
                <span className="badge bg-red-900/50 text-red-300 text-xs">offline</span>
              )}
            </div>
          ))}

          {/* Empty slots */}
          {Array.from({ length: maxPlayers - room.players.length }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="flex items-center gap-3 p-2 rounded-xl border border-dashed
                         border-royal-700/30"
            >
              <div className="w-8 h-8 rounded-full bg-royal-800/40 flex items-center justify-center text-royal-600">
                ?
              </div>
              <span className="text-royal-600 text-sm italic">Waiting for player...</span>
            </div>
          ))}
        </div>
      </div>

      {/* Settings */}
      {amHost && (
        <div className="card w-full p-4 animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-royal-400 uppercase tracking-widest">Game Settings</p>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="text-royal-400 hover:text-royal-200 text-sm transition-colors"
            >
              {showSettings ? 'Cancel' : '⚙️ Edit'}
            </button>
          </div>

          {!showSettings ? (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-gold font-royal font-bold text-xl">{room.settings.totalRounds}</p>
                <p className="text-royal-400 text-xs">Rounds</p>
              </div>
              <div>
                <p className="text-gold font-royal font-bold text-xl">{room.settings.roundTimerSeconds}s</p>
                <p className="text-royal-400 text-xs">Guess Timer</p>
              </div>
              <div>
                <p className="text-gold font-royal font-bold text-xl">{room.settings.designationViewSeconds}s</p>
                <p className="text-royal-400 text-xs">Role View</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-royal-400 block mb-2">
                  Total Rounds: <span className="text-gold font-bold">{settings.totalRounds}</span>
                </label>
                <input
                  type="range" min={3} max={20} value={settings.totalRounds}
                  onChange={e => setSettings(s => ({ ...s, totalRounds: +e.target.value }))}
                  className="w-full accent-yellow-400"
                />
                <div className="flex justify-between text-xs text-royal-600 mt-0.5">
                  <span>3</span><span>20</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-royal-400 block mb-2">
                  Guess Timer: <span className="text-gold font-bold">{settings.roundTimerSeconds}s</span>
                </label>
                <input
                  type="range" min={15} max={180} step={15} value={settings.roundTimerSeconds}
                  onChange={e => setSettings(s => ({ ...s, roundTimerSeconds: +e.target.value }))}
                  className="w-full accent-yellow-400"
                />
                <div className="flex justify-between text-xs text-royal-600 mt-0.5">
                  <span>15s</span><span>180s</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-royal-400 block mb-2">
                  Role View Time: <span className="text-gold font-bold">{settings.designationViewSeconds}s</span>
                </label>
                <input
                  type="range" min={3} max={15} value={settings.designationViewSeconds}
                  onChange={e => setSettings(s => ({ ...s, designationViewSeconds: +e.target.value }))}
                  className="w-full accent-yellow-400"
                />
                <div className="flex justify-between text-xs text-royal-600 mt-0.5">
                  <span>3s</span><span>15s</span>
                </div>
              </div>
              <button onClick={handleSaveSettings} className="btn-primary w-full py-2 text-sm">
                Save Settings
              </button>
            </div>
          )}
        </div>
      )}

      {/* Non-host settings view */}
      {!amHost && (
        <div className="card w-full p-4">
          <p className="text-xs text-royal-400 uppercase tracking-widest mb-3">Game Settings</p>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-gold font-royal font-bold text-xl">{room.settings.totalRounds}</p>
              <p className="text-royal-400 text-xs">Rounds</p>
            </div>
            <div>
              <p className="text-gold font-royal font-bold text-xl">{room.settings.roundTimerSeconds}s</p>
              <p className="text-royal-400 text-xs">Guess Timer</p>
            </div>
            <div>
              <p className="text-gold font-royal font-bold text-xl">{room.settings.designationViewSeconds}s</p>
              <p className="text-royal-400 text-xs">Role View</p>
            </div>
          </div>
        </div>
      )}

      {/* Not enough players */}
      {!canStart && (
        <p className="text-royal-500 text-sm text-center animate-pulse">
          Need at least 4 players to start ({4 - connectedCount} more needed)
        </p>
      )}

      {/* Start / Leave */}
      <div className="w-full flex flex-col gap-3">
        {amHost && (
          <button
            onClick={actions.startGame}
            disabled={!canStart}
            className="btn-primary w-full py-4 text-base"
          >
            {canStart ? '⚔️ Start the Game!' : `⏳ Waiting for players (${connectedCount}/4)...`}
          </button>
        )}
        {!amHost && (
          <p className="text-center text-royal-400 text-sm py-2 animate-pulse">
            ⏳ Waiting for host to start the game...
          </p>
        )}
        <button
          onClick={actions.leaveRoom}
          className="btn-secondary w-full py-3 text-sm text-red-400 hover:text-red-300 border-red-900/30"
        >
          🚪 Leave Room
        </button>
      </div>

      {/* Error */}
      {state.error && (
        <div className="card border-red-500/30 bg-red-900/20 p-3 w-full text-center">
          <p className="text-red-300 text-sm">{state.error}</p>
          <button onClick={actions.dismissError} className="text-red-400 text-xs mt-1 underline">
            Dismiss
          </button>
        </div>
      )}
    </div>
  )
}
