import { useMemo, useState } from 'react'
import useClients from '../hooks/useClients'
import { containsText } from '../lib/helpers'

export default function ClientsPage() {
  const { clients, createClient, updateClient, deleteClient: removeClient } = useClients()
  const [form, setForm] = useState({ name: '', contactName: '', email: '', phone: '', notes: '' })
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  const saveClient = async event => {
    event.preventDefault()
    setError('')

    try {
      if (editingId) {
        await updateClient(editingId, form)
      } else {
        await createClient(form)
      }
      setEditingId(null)
      setForm({ name: '', contactName: '', email: '', phone: '', notes: '' })
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteClient = async id => {
    if (!window.confirm('Delete this client?')) return
    try {
      await removeClient(id)
    } catch (err) {
      setError(err.message)
    }
  }

  const filteredClients = useMemo(() => {
    return clients.filter(client => {
      return containsText(client.name, query)
        || containsText(client.contactName, query)
        || containsText(client.email, query)
        || containsText(client.phone, query)
    })
  }, [clients, query])

  return (
    <>
      <div className="card">
        <div className="card-title">{editingId ? 'Edit client' : 'New client'}</div>
        <form onSubmit={saveClient}>
          <div className="grid-2">
            <div><label>Name</label><input required value={form.name} onChange={event => setForm(prev => ({ ...prev, name: event.target.value }))} /></div>
            <div><label>Contact</label><input value={form.contactName} onChange={event => setForm(prev => ({ ...prev, contactName: event.target.value }))} /></div>
            <div><label>Email</label><input type="email" value={form.email} onChange={event => setForm(prev => ({ ...prev, email: event.target.value }))} /></div>
            <div><label>Phone</label><input value={form.phone} onChange={event => setForm(prev => ({ ...prev, phone: event.target.value }))} /></div>
          </div>
          <label>Notes</label>
          <textarea value={form.notes} onChange={event => setForm(prev => ({ ...prev, notes: event.target.value }))} />
          {error ? <div className="msg error">{error}</div> : null}
          <div className="actions">
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setForm({ name: '', contactName: '', email: '', phone: '', notes: '' }) }}>Clear</button>
            <button type="submit" className="btn-primary">Save client</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-headline">
          <div className="card-title">Clients ({filteredClients.length})</div>
          <input className="inline-filter" placeholder="Search clients..." value={query} onChange={event => setQuery(event.target.value)} />
        </div>
        <table className="table">
          <thead><tr><th>Name</th><th>Contact</th><th>Email</th><th>Phone</th><th>Actions</th></tr></thead>
          <tbody>
            {!filteredClients.length ? <tr><td colSpan={5} className="empty">No clients found</td></tr> : filteredClients.map(client => (
              <tr key={client._id}>
                <td>{client.name}</td>
                <td>{client.contactName || '—'}</td>
                <td>{client.email || '—'}</td>
                <td>{client.phone || '—'}</td>
                <td>
                  <div className="actions left">
                    <button type="button" className="btn-ghost" onClick={() => { setEditingId(client._id); setForm({ name: client.name || '', contactName: client.contactName || '', email: client.email || '', phone: client.phone || '', notes: client.notes || '' }) }}>Edit</button>
                    <button type="button" className="btn-danger" onClick={() => deleteClient(client._id)}>Delete</button>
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
