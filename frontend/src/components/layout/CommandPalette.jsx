import { useEffect, useMemo, useState } from 'react'

export default function CommandPalette({ open, onClose, commands }) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) {
      setQuery('')
    }
  }, [open])

  const filteredCommands = useMemo(() => {
    const normalizedQuery = String(query || '').trim().toLowerCase()
    if (!normalizedQuery) return commands

    return commands.filter(command => {
      return String(command.label || '').toLowerCase().includes(normalizedQuery)
        || String(command.group || '').toLowerCase().includes(normalizedQuery)
        || String(command.keywords || '').toLowerCase().includes(normalizedQuery)
    })
  }, [commands, query])

  if (!open) return null

  return (
    <div className="palette-overlay" onClick={onClose}>
      <div className="palette" onClick={event => event.stopPropagation()}>
        <input
          autoFocus
          className="palette-input"
          placeholder="Search actions..."
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Escape') onClose()
            if (event.key === 'Enter' && filteredCommands[0]) {
              filteredCommands[0].action()
              onClose()
            }
          }}
        />

        <div className="palette-list">
          {!filteredCommands.length ? (
            <div className="empty">No actions found</div>
          ) : (
            filteredCommands.map(command => (
              <button
                type="button"
                key={command.id}
                className="palette-item"
                onClick={() => {
                  command.action()
                  onClose()
                }}
              >
                <div>
                  <div className="palette-item-title">{command.label}</div>
                  <div className="palette-item-sub">{command.group}</div>
                </div>
                <div className="palette-kbd">{command.shortcut || '↵'}</div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
