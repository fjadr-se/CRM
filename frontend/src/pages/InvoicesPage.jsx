import { useMemo, useState } from 'react'
import useInvoices from '../hooks/useInvoices'
import { buildInvoiceNumber, containsText, daysUntil, formatDate, formatKr } from '../lib/helpers'

export default function InvoicesPage() {
  const { invoices, createInvoice, updateInvoice, deleteInvoice } = useInvoices()
  const [form, setForm] = useState({ invoiceNumber: '', client: '', amount: '', dueDate: '', status: 'draft', notes: '' })
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const saveInvoice = async event => {
    event.preventDefault()
    setError('')

    try {
      const payload = {
        ...form,
        amount: Number(form.amount)
      }

      if (editingId) {
        await updateInvoice(editingId, payload)
      } else {
        await createInvoice(payload)
      }

      setEditingId(null)
      setForm({ invoiceNumber: '', client: '', amount: '', dueDate: '', status: 'draft', notes: '' })
    } catch (err) {
      setError(err.message)
    }
  }

  const totalAmount = invoices.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0)
  const statusMetrics = useMemo(() => {
    return {
      draft: invoices.filter(invoice => invoice.status === 'draft').length,
      sent: invoices.filter(invoice => invoice.status === 'sent').length,
      paid: invoices.filter(invoice => invoice.status === 'paid').length,
      overdue: invoices.filter(invoice => invoice.status === 'overdue').length
    }
  }, [invoices])

  const filteredInvoices = useMemo(() => {
    return invoices.filter(invoice => {
      const matchesQuery = containsText(invoice.invoiceNumber, query) || containsText(invoice.client, query)
      const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter
      return matchesQuery && matchesStatus
    })
  }, [invoices, query, statusFilter])

  const getDueLabel = invoice => {
    const days = daysUntil(invoice.dueDate)
    if (days === null) return '—'
    if (invoice.status === 'paid') return 'Paid'
    if (days < 0) return `${Math.abs(days)}d overdue`
    if (days === 0) return 'Due today'
    return `${days}d left`
  }

  const markSent = async invoice => {
    try {
      await updateInvoice(invoice._id, { status: 'sent' })
    } catch (err) {
      setError(err.message)
    }
  }

  const markPaid = async invoice => {
    try {
      await updateInvoice(invoice._id, { status: 'paid' })
    } catch (err) {
      setError(err.message)
    }
  }

  const duplicateInvoice = async invoice => {
    try {
      await createInvoice({
        ...invoice,
        invoiceNumber: buildInvoiceNumber(),
        status: 'draft'
      })
    } catch (err) {
      setError(err.message)
    }
  }

  const markPastDueAsOverdue = async () => {
    try {
      const candidates = invoices.filter(invoice => {
        if (invoice.status === 'paid' || invoice.status === 'overdue') return false
        const days = daysUntil(invoice.dueDate)
        return days !== null && days < 0
      })

      await Promise.all(candidates.map(invoice => updateInvoice(invoice._id, { status: 'overdue' })))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-title">{editingId ? 'Edit invoice' : 'New invoice'}</div>
        <div className="actions left">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setForm(prev => ({ ...prev, invoiceNumber: buildInvoiceNumber() }))}
          >
            Generate number
          </button>
          <button type="button" className="btn-ghost" onClick={markPastDueAsOverdue}>
            Mark past due
          </button>
        </div>
        <form onSubmit={saveInvoice}>
          <div className="grid-2">
            <div><label>Invoice number</label><input required value={form.invoiceNumber} onChange={event => setForm(prev => ({ ...prev, invoiceNumber: event.target.value }))} /></div>
            <div><label>Client</label><input required value={form.client} onChange={event => setForm(prev => ({ ...prev, client: event.target.value }))} /></div>
            <div><label>Amount (kr)</label><input type="number" required value={form.amount} onChange={event => setForm(prev => ({ ...prev, amount: event.target.value }))} /></div>
            <div><label>Due date</label><input type="date" required value={form.dueDate} onChange={event => setForm(prev => ({ ...prev, dueDate: event.target.value }))} /></div>
          </div>
          <label>Status</label>
          <select value={form.status} onChange={event => setForm(prev => ({ ...prev, status: event.target.value }))}>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
          <label>Notes</label>
          <textarea value={form.notes} onChange={event => setForm(prev => ({ ...prev, notes: event.target.value }))} />
          {error ? <div className="msg error">{error}</div> : null}
          <div className="actions">
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setForm({ invoiceNumber: '', client: '', amount: '', dueDate: '', status: 'draft', notes: '' }) }}>Clear</button>
            <button type="submit" className="btn-primary">Save invoice</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="mini-stats compact">
          <div className="mini-stat"><div className="mini-stat-label">Draft</div><div className="mini-stat-value">{statusMetrics.draft}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Sent</div><div className="mini-stat-value">{statusMetrics.sent}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Paid</div><div className="mini-stat-value">{statusMetrics.paid}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Overdue</div><div className="mini-stat-value">{statusMetrics.overdue}</div></div>
        </div>
        <div className="card-headline">
          <div className="card-title">Invoices · {formatKr(totalAmount)}</div>
          <div className="filters-inline">
            <input className="inline-filter" placeholder="Search number/client..." value={query} onChange={event => setQuery(event.target.value)} />
            <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
        </div>
        <table className="table">
          <thead><tr><th>Number</th><th>Client</th><th>Amount</th><th>Due</th><th>Due status</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {!filteredInvoices.length ? <tr><td colSpan={7} className="empty">No invoices found</td></tr> : filteredInvoices.map(invoice => (
              <tr key={invoice._id}>
                <td>{invoice.invoiceNumber}</td>
                <td>{invoice.client}</td>
                <td>{formatKr(invoice.amount)}</td>
                <td>{formatDate(invoice.dueDate)}</td>
                <td>
                  <span className={`due-pill ${invoice.status === 'paid' ? '' : (daysUntil(invoice.dueDate) ?? 1) < 0 ? 'danger' : 'warn'}`}>
                    {getDueLabel(invoice)}
                  </span>
                </td>
                <td>{invoice.status}</td>
                <td>
                  <div className="actions left">
                    <button type="button" className="btn-ghost" onClick={() => {
                      setEditingId(invoice._id)
                      setForm({
                        invoiceNumber: invoice.invoiceNumber || '',
                        client: invoice.client || '',
                        amount: invoice.amount || '',
                        dueDate: invoice.dueDate ? String(invoice.dueDate).slice(0, 10) : '',
                        status: invoice.status || 'draft',
                        notes: invoice.notes || ''
                      })
                    }}>Edit</button>
                    {invoice.status === 'draft' ? (
                      <button type="button" className="btn-ghost" onClick={() => markSent(invoice)}>Mark sent</button>
                    ) : null}
                    {invoice.status !== 'paid' ? (
                      <button type="button" className="btn-ghost" onClick={() => markPaid(invoice)}>Mark paid</button>
                    ) : null}
                    <button type="button" className="btn-ghost" onClick={() => duplicateInvoice(invoice)}>Duplicate</button>
                    <button type="button" className="btn-danger" onClick={async () => {
                      if (!window.confirm('Delete this invoice?')) return
                      try {
                        await deleteInvoice(invoice._id)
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
