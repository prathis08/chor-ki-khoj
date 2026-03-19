import React, { useState, useEffect } from 'react'
import { useGame } from '../context/GameContext'
import { DesignationReveal } from './DesignationReveal'
import { MantriGuess } from './MantriGuess'
import { RoundResult } from './RoundResult'
import { Standings } from './Standings'
import { Chat } from './Chat'
import { VoiceChat } from './VoiceChat'

type Panel = 'game' | 'chat' | 'standings' | 'voice'

export function GameRoom() {
  const { state, actions } = useGame()
  const { room, socketId, myDesignation, mantriPhase, currentRoundResult, countdown, messages } = state
  const [activePanel, setActivePanel] = useState<Panel>('game')
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [lastReadCount, setLastReadCount] = useState(0)

  useEffect(() => {
    if (activePanel === 'chat') {
      setLastReadCount(messages.length)
      setUnreadMessages(0)
    } else {
      setUnreadMessages(Math.max(0, messages.length - lastReadCount))
    }
  }, [messages.length, activePanel]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!room) return null

  const myPlayer = room.players.find(p => p.id === socketId)
  const isFinalScreen = room.phase === 'game-over'

  // Determine main panel content
  const renderMainContent = () => {
    if (isFinalScreen) {
      return (
        <div className="flex flex-col gap-4 p-4 h-full">
          <div className="text-center py-4">
            <div className="text-6xl mb-2 animate-float">🏆</div>
            <h2 className="heading-royal text-3xl text-gold">Game Over!</h2>
            <p className="text-royal-300 text-sm mt-1">
              {room.settings.totalRounds} rounds completed
            </p>
          </div>
          <Standings players={room.players} isFinal title="Final Results" />
          <div className="flex gap-3 mt-2">
            <button
              onClick={actions.leaveRoom}
              className="btn-secondary flex-1"
            >
              🏠 Leave Room
            </button>
            <button
              onClick={actions.startGame}
              className="btn-primary flex-1"
              disabled={!myPlayer?.isHost}
            >
              🔄 Play Again
            </button>
          </div>
        </div>
      )
    }

    if (activePanel === 'standings') {
      return (
        <div className="p-4 h-full">
          <Standings
            players={room.players}
            onClose={() => setActivePanel('game')}
          />
        </div>
      )
    }

    if (activePanel === 'chat') {
      return (
        <div className="p-4 h-full">
          <Chat
            messages={messages}
            onSend={actions.sendMessage}
            currentPlayerId={socketId}
          />
        </div>
      )
    }

    if (activePanel === 'voice') {
      return (
        <div className="p-4 h-full flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="heading-royal text-xl text-royal-100">Voice Chat</h2>
            <button
              onClick={() => setActivePanel('game')}
              className="text-royal-400 hover:text-royal-200 transition-colors text-sm"
            >
              ← Back
            </button>
          </div>
          <VoiceChat players={room.players} />
          <div className="card p-3 text-xs text-royal-400 space-y-1">
            <p>🔒 Voice chat is peer-to-peer and encrypted</p>
            <p>🎙️ Tap "Join Voice" to enable your microphone</p>
            <p>⚠️ Requires microphone permission</p>
          </div>
        </div>
      )
    }

    // Main game view
    return (
      <div className="h-full flex flex-col">
        {/* Current round result */}
        {currentRoundResult && room.phase === 'round-result' && (
          <RoundResult
            result={currentRoundResult}
            players={room.players}
            myId={socketId}
          />
        )}

        {/* Mantri guessing phase */}
        {room.phase === 'mantri-guessing' && mantriPhase && (
          <MantriGuess
            players={room.players}
            myId={socketId}
            myDesignation={myDesignation}
            timeLimitSeconds={mantriPhase.timeLimitSeconds}
            serverTimestamp={mantriPhase.serverTimestamp}
            onGuess={actions.makeGuess}
          />
        )}

        {/* Designation reveal */}
        {room.phase === 'designation' && myDesignation && myPlayer && (
          <DesignationReveal
            designation={myDesignation}
            playerName={myPlayer.name}
            roundNumber={room.currentRound}
            totalRounds={room.settings.totalRounds}
            countdownSeconds={state.designationViewSeconds}
          />
        )}

        {/* Starting phase */}
        {(room.phase === 'starting' || room.phase === 'waiting') && (
          <div className="flex flex-col items-center justify-center h-full gap-4 p-6">
            <div className="text-6xl animate-float">🎮</div>
            <p className="heading-royal text-xl text-gold">
              {room.phase === 'starting' ? 'Game Starting...' : 'Waiting to start...'}
            </p>
            {countdown != null && countdown > 0 && (
              <div className="text-6xl font-royal font-bold text-saffron animate-bounce-in">
                {countdown}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col game-screen">

      {/* Top bar */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-2.5
                      bg-royal-950/80 backdrop-blur-md border-b border-royal-800/50 z-10">
        <div className="flex items-center gap-3">
          {/* Round indicator */}
          {!isFinalScreen && (
            <div className="flex items-center gap-2">
              <span className="text-gold font-royal font-bold tabular-nums">
                {room.currentRound}/{room.settings.totalRounds}
              </span>
              <span className="text-royal-500 text-xs hidden sm:block">rounds</span>
            </div>
          )}

          {/* My designation badge (shown during active phases) */}
          {myDesignation && !isFinalScreen && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-full
                            bg-royal-800/60 border border-royal-600/30">
              <span className="text-sm">
                {myDesignation === 'RAJA' ? '👑'
                  : myDesignation === 'MANTRI' ? '🧙'
                  : myDesignation === 'CHOR' ? '🦹'
                  : myDesignation === 'SIPAHI' ? '💂'
                  : myDesignation === 'SENAPATI' ? '⚔️'
                  : '🛡️'}
              </span>
              <span className="text-xs text-royal-300 font-medium hidden sm:block">{myDesignation}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* My points */}
          {myPlayer && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-full
                            bg-gold/10 border border-gold/20">
              <span className="text-gold font-royal font-bold text-sm tabular-nums">
                {myPlayer.points}
              </span>
              <span className="text-gold-dark text-xs">pts</span>
            </div>
          )}

          {/* Connection status */}
          <div className={`w-2 h-2 rounded-full ${state.isConnected ? 'bg-emerald-400' : 'bg-red-400'}`} />
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {renderMainContent()}
      </div>

      {/* Bottom nav */}
      {!isFinalScreen && (
        <div className="flex-shrink-0 flex items-stretch
                        bg-royal-950/90 backdrop-blur-md border-t border-royal-800/50">
          {(
            [
              { id: 'game' as Panel, icon: '🎮', label: 'Game' },
              { id: 'standings' as Panel, icon: '📊', label: 'Score' },
              { id: 'chat' as Panel, icon: '💬', label: 'Chat', badge: unreadMessages },
              { id: 'voice' as Panel, icon: '🎙️', label: 'Voice' },
            ] as Array<{ id: Panel; icon: string; label: string; badge?: number }>
          ).map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActivePanel(tab.id)
                if (tab.id === 'chat') {
                  setLastReadCount(messages.length)
                  setUnreadMessages(0)
                }
              }}
              className={`
                relative flex-1 flex flex-col items-center justify-center py-3 gap-0.5
                text-xs transition-colors duration-150
                ${activePanel === tab.id
                  ? 'text-gold border-t-2 border-gold -mt-[2px] pt-[14px]'
                  : 'text-royal-500 hover:text-royal-300'
                }
              `}
            >
              <span className="text-lg leading-none">{tab.icon}</span>
              <span className="font-medium leading-none">{tab.label}</span>
              {tab.badge && tab.badge > 0 && (
                <span className="absolute top-2 right-[calc(50%-18px)] w-4 h-4 rounded-full
                                 bg-red-500 text-white text-[10px] flex items-center justify-center
                                 font-bold leading-none">
                  {tab.badge > 9 ? '9+' : tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Disconnect overlay */}
      {!state.isConnected && (
        <div className="absolute inset-0 bg-royal-950/90 backdrop-blur-sm
                        flex flex-col items-center justify-center gap-4 z-50">
          <div className="text-6xl animate-spin-slow">🔄</div>
          <p className="text-royal-300 font-medium">Reconnecting...</p>
          <p className="text-royal-500 text-sm">Please wait</p>
        </div>
      )}
    </div>
  )
}
