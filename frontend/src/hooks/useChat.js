import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import chatService from '../services/chatService'

export default function useChat(initialChannel = 'general') {
  const [channel, setChannel] = useState(initialChannel)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const inFlightRef = useRef(false)
  const socketRef = useRef(null)
  const channelRef = useRef(channel)
  const loadMessagesRef = useRef(() => {})
  const typingTimeoutRef = useRef(null)

  const loadMessages = useCallback(async (options = {}) => {
    const { silent = false } = options
    if (inFlightRef.current) return

    inFlightRef.current = true
    if (!silent) setLoading(true)

    try {
      const data = await chatService.list(channel)
      if (Array.isArray(data)) {
        setMessages(data)
      }
    } catch {
      // Keep last known messages on transient poll failures.
    } finally {
      inFlightRef.current = false
      if (!silent) setLoading(false)
    }
  }, [channel])

  useEffect(() => {
    channelRef.current = channel
  }, [channel])

  useEffect(() => {
    loadMessagesRef.current = loadMessages
  }, [loadMessages])

  useEffect(() => {
    const socket = io('/', {
      withCredentials: true,
      path: '/socket.io',
      transports: ['websocket']
    })

    socketRef.current = socket

    socket.on('connect', () => {
      socket.emit('chat:join', { channel: channelRef.current })
    })

    socket.on('chat:updated', payload => {
      const payloadChannel = String(payload?.channel || '').trim().toLowerCase()
      const activeChannel = String(channelRef.current || '').trim().toLowerCase()
      if (!payloadChannel || payloadChannel !== activeChannel) return
      loadMessagesRef.current({ silent: true })
    })

    socket.on('chat:presence', payload => {
      const room = String(payload?.room || '').trim().toLowerCase()
      const activeRoom = `chat:${String(channelRef.current || '').trim().toLowerCase()}`
      if (!room || room !== activeRoom) return
      setOnlineUsers(Array.isArray(payload?.users) ? payload.users : [])
    })

    socket.on('chat:typing', payload => {
      const room = String(payload?.room || '').trim().toLowerCase()
      const activeRoom = `chat:${String(channelRef.current || '').trim().toLowerCase()}`
      if (!room || room !== activeRoom) return
      setTypingUsers(Array.isArray(payload?.users) ? payload.users : [])
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [])

  useEffect(() => {
    loadMessages({ silent: false })
  }, [loadMessages])

  useEffect(() => {
    const socket = socketRef.current
    if (!socket || !socket.connected) return
    socket.emit('chat:join', { channel })
    socket.emit('chat:typing', { channel, isTyping: false })
    setTypingUsers([])
  }, [channel])

  const startTyping = () => {
    const socket = socketRef.current
    if (!socket || !socket.connected) return

    socket.emit('chat:typing', { channel, isTyping: true })

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      const liveSocket = socketRef.current
      if (!liveSocket || !liveSocket.connected) return
      liveSocket.emit('chat:typing', { channel, isTyping: false })
    }, 1600)
  }

  const stopTyping = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = null
    }

    const socket = socketRef.current
    if (!socket || !socket.connected) return
    socket.emit('chat:typing', { channel, isTyping: false })
  }

  const sendMessage = async payload => {
    await chatService.send({
      channel,
      ...payload
    })

    stopTyping()

    if (!socketRef.current?.connected) {
      await loadMessages({ silent: true })
    }
  }

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, [])

  return {
    channel,
    setChannel,
    messages,
    loading,
    onlineUsers,
    typingUsers,
    loadMessages,
    sendMessage,
    startTyping,
    stopTyping
  }
}
