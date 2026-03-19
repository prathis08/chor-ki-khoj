import { useState, useEffect, useRef, useCallback } from 'react'

interface TimerOptions {
  totalSeconds: number
  serverTimestamp?: number   // server time when timer started (for sync)
  onExpire?: () => void
  autoStart?: boolean
}

interface TimerState {
  secondsLeft: number
  percent: number           // 0–100 (100 = full, 0 = expired)
  isRunning: boolean
  isExpired: boolean
}

export function useTimer(options: TimerOptions): TimerState & { start: () => void; stop: () => void } {
  const { totalSeconds, serverTimestamp, onExpire, autoStart = false } = options

  const computeInitialSeconds = useCallback(() => {
    if (serverTimestamp) {
      const elapsed = Math.floor((Date.now() - serverTimestamp) / 1000)
      return Math.max(0, totalSeconds - elapsed)
    }
    return totalSeconds
  }, [serverTimestamp, totalSeconds])

  const [secondsLeft, setSecondsLeft] = useState(computeInitialSeconds)
  const [isRunning, setIsRunning] = useState(autoStart)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const onExpireRef = useRef(onExpire)
  onExpireRef.current = onExpire

  const stop = useCallback(() => {
    setIsRunning(false)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const start = useCallback(() => {
    stop()
    setSecondsLeft(computeInitialSeconds())
    setIsRunning(true)
  }, [computeInitialSeconds, stop])

  useEffect(() => {
    if (!isRunning) return

    intervalRef.current = setInterval(() => {
      setSecondsLeft(s => {
        if (s <= 1) {
          clearInterval(intervalRef.current!)
          setIsRunning(false)
          onExpireRef.current?.()
          return 0
        }
        return s - 1
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isRunning])

  // Sync with server timestamp changes
  useEffect(() => {
    if (serverTimestamp && autoStart) {
      start()
    }
  }, [serverTimestamp]) // eslint-disable-line react-hooks/exhaustive-deps

  const isExpired = secondsLeft === 0
  const percent = totalSeconds > 0 ? (secondsLeft / totalSeconds) * 100 : 0

  return { secondsLeft, percent, isRunning, isExpired, start, stop }
}
