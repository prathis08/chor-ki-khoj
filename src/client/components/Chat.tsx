import React, { useState, useRef, useEffect } from 'react'
import type { ChatMessage } from '@shared/types'

interface ChatProps {
  messages: ChatMessage[]
  onSend: (text: string) => void
  currentPlayerId: string | null
  isCompact?: boolean
}

export function Chat({ messages, onSend, currentPlayerId, isCompact = false }: ChatProps) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = () => {
    const text = input.trim()
    if (!text) return
    onSend(text)
    setInput('')
    inputRef.current?.focus()
  }

  return (
    <div className="flex flex-col h-full">
      {!isCompact && (
        <div className="flex items-center gap-2 mb-3 flex-shrink-0">
          <span className="text-lg">💬</span>
          <h3 className="heading-royal text-base text-royal-200">Chat</h3>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 scroll-y space-y-1.5 min-h-0 pr-1">
        {messages.length === 0 && (
          <p className="text-royal-500 text-xs text-center py-4">
            No messages yet. Say something! 👋
          </p>
        )}
        {messages.map(msg => {
          const isMe = msg.playerId === currentPlayerId
          const isSystem = msg.isSystem

          if (isSystem) {
            return (
              <div key={msg.id} className="text-center">
                <span className="text-[10px] text-royal-500 italic">{msg.text}</span>
              </div>
            )
          }

          return (
            <div
              key={msg.id}
              className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end`}
            >
              <span className="text-base flex-shrink-0 mb-0.5">{msg.playerAvatar}</span>
              <div
                className={`
                  max-w-[75%] rounded-2xl px-3 py-2 text-xs
                  ${isMe
                    ? 'bg-gold/20 text-gold-light rounded-br-sm'
                    : 'bg-royal-800/60 text-royal-200 rounded-bl-sm'
                  }
                `}
              >
                {!isMe && (
                  <p className="text-[10px] text-royal-400 mb-0.5 font-medium">{msg.playerName}</p>
                )}
                <p className="break-words leading-relaxed">{msg.text}</p>
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 mt-2 flex-shrink-0">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
          maxLength={200}
          placeholder="Type a message..."
          className="input-field flex-1 py-2 text-xs"
        />
        <button
          onClick={handleSend}
          disabled={!input.trim()}
          className="w-10 h-10 rounded-xl bg-gold/20 hover:bg-gold/30
                     border border-gold/30 text-gold
                     disabled:opacity-40 disabled:cursor-not-allowed
                     transition-all duration-150 active:scale-95 flex items-center justify-center
                     text-base flex-shrink-0"
        >
          ➤
        </button>
      </div>
    </div>
  )
}
