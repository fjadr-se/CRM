import { useMemo, useState } from 'react'
import useFocusTimer from '../hooks/useFocusTimer'
import useTimeLogs from '../hooks/useTimeLogs'
import { containsText, formatDate, toDateOnly } from '../lib/helpers'

export default function TimeLogPage() {
  const { logs, createLog, updateLog, deleteLog } = useTimeLogs()
  const timer = useFocusTimer()
  const [form, setForm] = useState({ project: '', client: '', date: new Date().toISOString().slice(0, 10), hours: '', note: '', billable: true })
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [billableFilter, setBillableFilter] = useState('all')

  const saveLog = async event => {
    event.preventDefault()
    setError('')

    try {
      const payload = {
        ...form,
        hours: Number(form.hours),
        billable: Boolean(form.billable)
      }

      if (editingId) {
        await updateLog(editingId, payload)
      } else {
        await createLog(payload)
      }

      setEditingId(null)
      setForm({ project: '', client: '', date: new Date().toISOString().slice(0, 10), hours: '', note: '', billable: true })
    } catch (err) {
      setError(err.message)
    }
  }

  const totalHours = logs.reduce((sum, entry) => sum + Number(entry.hours || 0), 0)
  const streakDays = useMemo(() => {
    const uniqueDays = new Set(
      logs
        .map(entry => toDateOnly(entry.date))
        .filter(Boolean)
        .map(date => date.toISOString().slice(0, 10))
    )

    let streak = 0
    const cursor = new Date()
    while (true) {
      const key = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()).toISOString().slice(0, 10)
      if (!uniqueDays.has(key)) break
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }

    return streak
  }, [logs])
  const filteredLogs = useMemo(() => {
    return logs.filter(entry => {
      const matchesQuery = containsText(entry.project, query) || containsText(entry.client, query) || containsText(entry.note, query)
      const matchesBillable = billableFilter === 'all' || String(Boolean(entry.billable)) === billableFilter
      return matchesQuery && matchesBillable
    })
  }, [logs, query, billableFilter])

  const addTodayEntry = () => {
    setEditingId(null)
    setForm({
      project: 'Daily work',
      client: '',
      date: new Date().toISOString().slice(0, 10),
      hours: '8',
      note: 'Standard workday',
      billable: true
    })
  }

  return (
    <>
      <div className="card">
        <div className="card-headline">
          <div className="card-title">Focus timer</div>
          <div className="badge">Streak {streakDays}d</div>
        </div>
        <div className="timer-wrap">
          <div className="timer-value">{timer.formatted}</div>
          <div className="timer-actions">
            {!timer.isRunning ? (
              <button type="button" className="btn-primary" onClick={timer.start}>Start</button>
            ) : (
              <button type="button" className="btn-ghost" onClick={timer.pause}>Pause</button>
            )}
            <button type="button" className="btn-ghost" onClick={() => {
              setForm(previous => ({ ...previous, hours: timer.decimalHours ? String(timer.decimalHours) : previous.hours }))
            }}>
              Use as hours ({timer.decimalHours}h)
            </button>
            <button type="button" className="btn-danger" onClick={timer.reset}>Reset</button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">{editingId ? 'Edit time entry' : 'New time entry'}</div>
        <div className="actions left">
          <button type="button" className="btn-ghost" onClick={addTodayEntry}>Quick add today (8h)</button>
        </div>
        <form onSubmit={saveLog}>
          <div className="grid-2">
            <div><label>Project</label><input required value={form.project} onChange={event => setForm(prev => ({ ...prev, project: event.target.value }))} /></div>
            <div><label>Client</label><input value={form.client} onChange={event => setForm(prev => ({ ...prev, client: event.target.value }))} /></div>
            <div><label>Date</label><input type="date" required value={form.date} onChange={event => setForm(prev => ({ ...prev, date: event.target.value }))} /></div>
            <div><label>Hours</label><input type="number" min="0.25" step="0.25" required value={form.hours} onChange={event => setForm(prev => ({ ...prev, hours: event.target.value }))} /></div>
          </div>
          <label>Note</label>
          <textarea value={form.note} onChange={event => setForm(prev => ({ ...prev, note: event.target.value }))} />
          <label>Billable</label>
          <select value={String(form.billable)} onChange={event => setForm(prev => ({ ...prev, billable: event.target.value === 'true' }))}>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
          {error ? <div className="msg error">{error}</div> : null}
          <div className="actions">
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setForm({ project: '', client: '', date: new Date().toISOString().slice(0, 10), hours: '', note: '', billable: true }) }}>Clear</button>
            <button type="submit" className="btn-primary">Save entry</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-headline">
          <div className="card-title">Recent entries · {totalHours.toFixed(2)}h</div>
          <div className="filters-inline">
            <input className="inline-filter" placeholder="Search entries..." value={query} onChange={event => setQuery(event.target.value)} />
            <select value={billableFilter} onChange={event => setBillableFilter(event.target.value)}>
              <option value="all">All</option>
              <option value="true">Billable</option>
              <option value="false">Non-billable</option>
            </select>
          </div>
        </div>
        <table className="table">
          <thead><tr><th>Date</th><th>Project</th><th>Client</th><th>Hours</th><th>Billable</th><th>Actions</th></tr></thead>
          <tbody>
            {!filteredLogs.length ? <tr><td colSpan={6} className="empty">No time entries found</td></tr> : filteredLogs.map(entry => (
              <tr key={entry._id}>
                <td>{formatDate(entry.date)}</td>
                <td>{entry.project}</td>
                <td>{entry.client || '—'}</td>
                <td>{Number(entry.hours || 0).toFixed(2)}</td>
                <td>{entry.billable ? 'Yes' : 'No'}</td>
                <td>
                  <div className="actions left">
                    <button type="button" className="btn-ghost" onClick={() => {
                      setEditingId(entry._id)
                      setForm({
                        project: entry.project || '',
                        client: entry.client || '',
                        date: entry.date ? String(entry.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
                        hours: entry.hours || '',
                        note: entry.note || '',
                        billable: Boolean(entry.billable)
                      })
                    }}>Edit</button>
                    <button type="button" className="btn-danger" onClick={async () => {
                      if (!window.confirm('Delete this time entry?')) return
                      try {
                        await deleteLog(entry._id)
                      } catch (err) {
                        setError(err.message)
                      }
                    }}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
