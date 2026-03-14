import { useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'fjadr-focus-timer'

export default function useFocusTimer() {
  const [isRunning, setIsRunning] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      if (typeof stored.elapsedSeconds === 'number') {
        setElapsedSeconds(Math.max(0, stored.elapsedSeconds))
      }
      if (typeof stored.isRunning === 'boolean') {
        setIsRunning(stored.isRunning)
      }
    } catch {
      setElapsedSeconds(0)
      setIsRunning(false)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ isRunning, elapsedSeconds }))
  }, [isRunning, elapsedSeconds])

  useEffect(() => {
    if (!isRunning) return undefined

    const interval = setInterval(() => {
      setElapsedSeconds(previous => previous + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [isRunning])

  const start = () => setIsRunning(true)
  const pause = () => setIsRunning(false)
  const reset = () => {
    setIsRunning(false)
    setElapsedSeconds(0)
  }

  const formatted = useMemo(() => {
    const hours = Math.floor(elapsedSeconds / 3600)
    const minutes = Math.floor((elapsedSeconds % 3600) / 60)
    const seconds = elapsedSeconds % 60
    return [hours, minutes, seconds].map(part => String(part).padStart(2, '0')).join(':')
  }, [elapsedSeconds])

  const decimalHours = useMemo(() => {
    return Number((elapsedSeconds / 3600).toFixed(2))
  }, [elapsedSeconds])

  return {
    isRunning,
    elapsedSeconds,
    formatted,
    decimalHours,
    start,
    pause,
    reset
  }
}
