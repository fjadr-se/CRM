import { useEffect, useMemo, useRef, useState } from 'react'
import useChat from '../hooks/useChat'
import { formatDateTime } from '../lib/helpers'

const channels = ['general', 'ops', 'sales']

export default function ChatPage({ user }) {
  const { channel, setChannel, messages, loading, loadMessages, sendMessage, onlineUsers, typingUsers, startTyping, stopTyping } = useChat('general')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const listRef = useRef(null)

  const myUserId = String(user?.id || user?._id || '')

  useEffect(() => {
    if (!listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages])

  const send = async event => {
    event.preventDefault()
    if (!text.trim()) return

    setError('')
    try {
      await sendMessage({ message: text.trim() })
      setText('')
    } catch (err) {
      setError(err.message)
    }
  }

  const summaryHint = useMemo(
    () => messages.some(message => message.senderType === 'bot') ? 'Bot active. Use /summary for KPI recap.' : 'Tip: send /summary to get quick CRM health in chat.',
    [messages]
  )

  const typingText = useMemo(() => {
    const others = typingUsers.filter(typingUser => String(typingUser.userId || '') !== myUserId)
    if (!others.length) return ''
    if (others.length === 1) return `${others[0].name} is typing...`
    return `${others.length} people are typing...`
  }, [typingUsers, myUserId])

  return (
    <div className="card chat-wrap">
      <div className="card-headline">
        <div className="card-title">Team chat</div>
        <div className="filters-inline">
          <select className="inline-filter" value={channel} onChange={event => setChannel(event.target.value)}>
            {channels.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
          <button type="button" className="btn-ghost" onClick={loadMessages}>{loading ? 'Refreshing...' : 'Refresh'}</button>
        </div>
      </div>

      <div className="muted">{summaryHint}</div>
      <div className="chat-presence muted">
        Online: {onlineUsers.length || 0}
      </div>

      <div className="chat-messages" ref={listRef}>
        {!messages.length ? <div className="empty">No messages yet for this channel.</div> : messages.map(message => (
          <div key={message._id} className={`chat-message ${message.isMine && message.senderType === 'user' ? 'mine' : 'other'}`}>
            <div className="chat-meta">
              <strong>{message.senderName || (message.senderType === 'bot' ? 'Fjädr Bot' : 'User')}</strong>
              <span>{formatDateTime(message.createdAt)}</span>
            </div>
            <div>{message.message}</div>
          </div>
        ))}
      </div>

      {typingText ? <div className="chat-typing muted">{typingText}</div> : null}

      <form onSubmit={send} className="chat-input-row">
        <input
          value={text}
          onChange={event => {
            setText(event.target.value)
            if (event.target.value.trim()) {
              startTyping()
            } else {
              stopTyping()
            }
          }}
          onBlur={stopTyping}
          placeholder="Write a message..."
        />
        <button type="submit" className="btn-primary">Send</button>
      </form>

      {error ? <div className="msg error">{error}</div> : null}
    </div>
  )
}
