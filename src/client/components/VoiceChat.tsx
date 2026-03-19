import React from 'react'
import type { Player } from '@shared/types'
import { useVoiceChat } from '../hooks/useVoiceChat'
import { getSocket } from '../socket'

interface VoiceChatProps {
  players: Player[]
}

export function VoiceChat({ players }: VoiceChatProps) {
  const socket = getSocket()
  const voiceEnabledIds = players.filter(p => p.voiceEnabled).map(p => p.id)

  const { state, enableVoice, disableVoice, toggleMute } = useVoiceChat({
    socket,
    voiceEnabledPlayerIds: voiceEnabledIds,
  })

  const voicePlayers = players.filter(p => p.voiceEnabled)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-sm">🎙️</span>
        <span className="text-xs text-royal-400 uppercase tracking-widest font-medium">Voice Chat</span>
        {voicePlayers.length > 0 && (
          <span className="badge bg-emerald-900/50 text-emerald-300 text-[10px]">
            {voicePlayers.length} in voice
          </span>
        )}
      </div>

      {/* Voice players list */}
      {voicePlayers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {voicePlayers.map(player => {
            const isSpeaking = state.speakingPeers.has(player.id)
            const isMe = player.id === socket.id
            return (
              <div
                key={player.id}
                className={`
                  flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs
                  transition-all duration-200
                  ${isSpeaking
                    ? 'bg-emerald-600/30 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                    : 'bg-royal-800/40 border border-royal-700/30'
                  }
                `}
              >
                <span className="text-sm">{player.avatar}</span>
                <span className={isSpeaking ? 'text-emerald-300' : 'text-royal-300'}>
                  {isMe ? 'You' : player.name}
                </span>
                {isMe && state.isMuted && <span className="text-red-400">🔇</span>}
                {isSpeaking && <span className="text-emerald-400 animate-pulse">●</span>}
              </div>
            )
          })}
        </div>
      )}

      {state.error && (
        <p className="text-red-400 text-xs">{state.error}</p>
      )}

      {/* Controls */}
      <div className="flex gap-2">
        {!state.isEnabled ? (
          <button
            onClick={enableVoice}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
                       bg-emerald-600/20 border border-emerald-500/30 text-emerald-300
                       hover:bg-emerald-600/30 transition-all duration-150 active:scale-95"
          >
            🎙️ Join Voice
          </button>
        ) : (
          <>
            <button
              onClick={toggleMute}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
                transition-all duration-150 active:scale-95
                ${state.isMuted
                  ? 'bg-red-600/20 border border-red-500/30 text-red-300 hover:bg-red-600/30'
                  : 'bg-royal-700/40 border border-royal-600/30 text-royal-200 hover:bg-royal-600/40'
                }
              `}
            >
              {state.isMuted ? '🔇 Unmute' : '🎙️ Mute'}
            </button>
            <button
              onClick={disableVoice}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
                         bg-red-900/30 border border-red-700/30 text-red-400
                         hover:bg-red-800/40 transition-all duration-150 active:scale-95"
            >
              📵 Leave
            </button>
          </>
        )}
      </div>
    </div>
  )
}
