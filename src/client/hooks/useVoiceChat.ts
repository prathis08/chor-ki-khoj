import { useEffect, useRef, useState, useCallback } from 'react'
import SimplePeer from 'simple-peer'
import type { Socket } from 'socket.io-client'
import type { ServerToClientEvents, ClientToServerEvents } from '@shared/types'

type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>

interface PeerEntry {
  peer: SimplePeer.Instance
  stream?: MediaStream
}

export interface VoiceChatState {
  isEnabled: boolean
  isMuted: boolean
  localStream: MediaStream | null
  activePeers: string[]   // socket IDs of connected voice peers
  speakingPeers: Set<string>
  error: string | null
}

interface UseVoiceChatOptions {
  socket: AppSocket | null
  voiceEnabledPlayerIds: string[]  // players currently in voice
}

export function useVoiceChat({ socket, voiceEnabledPlayerIds }: UseVoiceChatOptions) {
  const [state, setState] = useState<VoiceChatState>({
    isEnabled: false,
    isMuted: false,
    localStream: null,
    activePeers: [],
    speakingPeers: new Set(),
    error: null,
  })

  const peersRef = useRef<Map<string, PeerEntry>>(new Map())
  const localStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRefs = useRef<Map<string, { analyser: AnalyserNode; interval: ReturnType<typeof setInterval> }>>(new Map())

  const destroyPeer = useCallback((peerId: string) => {
    const entry = peersRef.current.get(peerId)
    if (entry) {
      entry.peer.destroy()
      entry.stream?.getTracks().forEach(t => t.stop())
      peersRef.current.delete(peerId)
    }
    const analyserEntry = analyserRefs.current.get(peerId)
    if (analyserEntry) {
      clearInterval(analyserEntry.interval)
      analyserRefs.current.delete(peerId)
    }
    setState(s => ({
      ...s,
      activePeers: s.activePeers.filter(id => id !== peerId),
      speakingPeers: new Set([...s.speakingPeers].filter(id => id !== peerId)),
    }))
  }, [])

  const createPeer = useCallback((
    peerId: string,
    initiator: boolean,
  ) => {
    if (!socket || !localStreamRef.current) return
    if (peersRef.current.has(peerId)) {
      destroyPeer(peerId)
    }

    const peer = new SimplePeer({
      initiator,
      stream: localStreamRef.current,
      trickle: true,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      },
    })

    peer.on('signal', (signal) => {
      socket.emit('voice:signal', { toId: peerId, signal })
    })

    peer.on('stream', (remoteStream) => {
      const audio = new Audio()
      audio.srcObject = remoteStream
      audio.play().catch(() => {})

      // Voice activity detection
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext()
      }
      const ctx = audioContextRef.current
      const source = ctx.createMediaStreamSource(remoteStream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      const buf = new Uint8Array(analyser.frequencyBinCount)

      const interval = setInterval(() => {
        analyser.getByteFrequencyData(buf)
        const avg = buf.reduce((a, b) => a + b) / buf.length
        setState(s => {
          const next = new Set(s.speakingPeers)
          if (avg > 20) next.add(peerId)
          else next.delete(peerId)
          return { ...s, speakingPeers: next }
        })
      }, 100)

      analyserRefs.current.set(peerId, { analyser, interval })
      peersRef.current.set(peerId, { peer, stream: remoteStream })
      setState(s => ({ ...s, activePeers: [...new Set([...s.activePeers, peerId])] }))
    })

    peer.on('error', () => destroyPeer(peerId))
    peer.on('close', () => destroyPeer(peerId))

    peersRef.current.set(peerId, { peer })
  }, [socket, destroyPeer])

  // Handle incoming voice signals
  useEffect(() => {
    if (!socket) return

    const onSignal = ({ fromId, signal }: { fromId: string; signal: unknown }) => {
      const entry = peersRef.current.get(fromId)
      if (entry) {
        entry.peer.signal(signal as SimplePeer.SignalData)
      } else if (state.isEnabled) {
        // New peer connecting — we are not initiator
        createPeer(fromId, false)
        setTimeout(() => {
          const newEntry = peersRef.current.get(fromId)
          if (newEntry) {
            newEntry.peer.signal(signal as SimplePeer.SignalData)
          }
        }, 100)
      }
    }

    const onUserJoined = (playerId: string) => {
      if (state.isEnabled && localStreamRef.current) {
        createPeer(playerId, true)
      }
    }

    const onUserLeft = (playerId: string) => {
      destroyPeer(playerId)
    }

    socket.on('voice:signal', onSignal)
    socket.on('voice:user-joined', onUserJoined)
    socket.on('voice:user-left', onUserLeft)

    return () => {
      socket.off('voice:signal', onSignal)
      socket.off('voice:user-joined', onUserJoined)
      socket.off('voice:user-left', onUserLeft)
    }
  }, [socket, state.isEnabled, createPeer, destroyPeer])

  const enableVoice = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      localStreamRef.current = stream
      setState(s => ({ ...s, isEnabled: true, localStream: stream, error: null }))
      socket?.emit('voice:enable')

      // Connect to all currently enabled peers
      voiceEnabledPlayerIds.forEach(peerId => {
        if (peerId !== socket?.id) {
          createPeer(peerId, true)
        }
      })
    } catch {
      setState(s => ({ ...s, error: 'Microphone access denied.' }))
    }
  }, [socket, voiceEnabledPlayerIds, createPeer])

  const disableVoice = useCallback(() => {
    localStreamRef.current?.getTracks().forEach(t => t.stop())
    localStreamRef.current = null
    peersRef.current.forEach((_, id) => destroyPeer(id))
    socket?.emit('voice:disable')
    setState(s => ({
      ...s,
      isEnabled: false,
      localStream: null,
      activePeers: [],
      speakingPeers: new Set(),
    }))
  }, [socket, destroyPeer])

  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return
    const track = localStreamRef.current.getAudioTracks()[0]
    if (track) {
      track.enabled = !track.enabled
      setState(s => ({ ...s, isMuted: !s.isMuted }))
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disableVoice()
      audioContextRef.current?.close()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    state,
    enableVoice,
    disableVoice,
    toggleMute,
  }
}
