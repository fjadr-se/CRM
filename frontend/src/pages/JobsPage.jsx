import { useMemo, useState } from 'react'
import useJobs from '../hooks/useJobs'
import { formatDateTime } from '../lib/helpers'

const defaultForm = {
  name: '',
  type: 'email',
  schedule: 'manual',
  targetUrl: '',
  isActive: true
}

export default function JobsPage() {
  const { jobs, runningId, createJob, updateJob, deleteJob: removeJob, runJob } = useJobs()
  const [form, setForm] = useState(defaultForm)
  const [editingId, setEditingId] = useState('')
  const [error, setError] = useState('')

  const saveJob = async event => {
    event.preventDefault()
    setError('')

    try {
      const payload = {
        name: form.name,
        type: form.type,
        schedule: form.schedule,
        targetUrl: form.targetUrl || '',
        isActive: Boolean(form.isActive)
      }

      if (editingId) {
        await updateJob(editingId, payload)
      } else {
        await createJob(payload)
      }

      setEditingId('')
      setForm(defaultForm)
    } catch (err) {
      setError(err.message)
    }
  }

  const editJob = job => {
    setEditingId(job._id)
    setForm({
      name: job.name || '',
      type: job.type || 'email',
      schedule: job.schedule || 'manual',
      targetUrl: job.targetUrl || '',
      isActive: job.isActive !== false
    })
  }

  const deleteJob = async id => {
    if (!window.confirm('Delete this automation job?')) return
    try {
      await removeJob(id)
      if (editingId === id) {
        setEditingId('')
        setForm(defaultForm)
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const triggerJob = async id => {
    setError('')
    try {
      await runJob(id)
    } catch (err) {
      setError(err.message)
    }
  }

  const stats = useMemo(() => {
    const active = jobs.filter(job => job.isActive).length
    const last24h = jobs.filter(job => job.lastRunAt && (Date.now() - new Date(job.lastRunAt).getTime()) < 24 * 60 * 60 * 1000).length
    const failed = jobs.filter(job => job.lastStatus === 'failed').length

    return { active, last24h, failed }
  }, [jobs])

  return (
    <div className="split">
      <div className="card">
        <div className="card-title">{editingId ? 'Edit job' : 'New automation job'}</div>
        <form onSubmit={saveJob}>
          <label>Job name</label>
          <input required value={form.name} onChange={event => setForm(prev => ({ ...prev, name: event.target.value }))} />

          <label>Type</label>
          <select value={form.type} onChange={event => setForm(prev => ({ ...prev, type: event.target.value }))}>
            <option value="email">Email</option>
            <option value="webhook">Webhook</option>
            <option value="cicd">CI/CD</option>
            <option value="digest">Digest</option>
          </select>

          <label>Schedule</label>
          <input value={form.schedule} onChange={event => setForm(prev => ({ ...prev, schedule: event.target.value }))} placeholder="manual, daily 08:00, every monday" />

          <label>Target URL (optional)</label>
          <input value={form.targetUrl} onChange={event => setForm(prev => ({ ...prev, targetUrl: event.target.value }))} placeholder="https://..." />

          <div className="checkbox-row">
            <input type="checkbox" checked={form.isActive} onChange={event => setForm(prev => ({ ...prev, isActive: event.target.checked }))} />
            <span>Active</span>
          </div>

          {error ? <div className="msg error">{error}</div> : null}
          <div className="actions">
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(''); setForm(defaultForm) }}>Clear</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-title">Automation jobs</div>

        <div className="mini-stats compact">
          <div className="mini-stat"><div className="mini-stat-label">Total</div><div className="mini-stat-value">{jobs.length}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Active</div><div className="mini-stat-value">{stats.active}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Runs 24h</div><div className="mini-stat-value">{stats.last24h}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Failed</div><div className="mini-stat-value">{stats.failed}</div></div>
        </div>

        {!jobs.length ? <div className="empty">No automation jobs created yet.</div> : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Last run</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map(job => (
                <tr key={job._id}>
                  <td>
                    <div>{job.name}</div>
                    <div className="muted">{job.schedule || 'manual'}</div>
                  </td>
                  <td><span className="badge">{job.type}</span></td>
                  <td><span className="badge">{job.lastStatus || 'idle'}</span></td>
                  <td>{job.lastRunAt ? formatDateTime(job.lastRunAt) : 'Never'}</td>
                  <td>
                    <div className="actions left wrap">
                      <button type="button" className="btn-ghost" onClick={() => editJob(job)}>Edit</button>
                      <button type="button" className="btn-ghost" disabled={runningId === job._id} onClick={() => triggerJob(job._id)}>
                        {runningId === job._id ? 'Running...' : 'Run now'}
                      </button>
                      <button type="button" className="btn-danger" onClick={() => deleteJob(job._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
