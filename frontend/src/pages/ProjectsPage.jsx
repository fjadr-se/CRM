import { useMemo, useState } from 'react'
import useProjects from '../hooks/useProjects'
import { containsText, daysUntil, formatDate, formatKr } from '../lib/helpers'

export default function ProjectsPage() {
  const { projects, createProject, updateProject, deleteProject: removeProject } = useProjects()
  const [form, setForm] = useState({ name: '', client: '', budget: '', deadline: '', status: 'active', people: '' })
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('updated')

  const saveProject = async event => {
    event.preventDefault()
    setError('')

    try {
      const payload = {
        name: form.name,
        client: form.client,
        budget: form.budget ? Number(form.budget) : null,
        deadline: form.deadline || null,
        status: form.status,
        people: form.people.split(',').map(value => value.trim()).filter(Boolean)
      }

      if (editingId) {
        await updateProject(editingId, payload)
      } else {
        await createProject(payload)
      }

      setForm({ name: '', client: '', budget: '', deadline: '', status: 'active', people: '' })
      setEditingId(null)
    } catch (err) {
      setError(err.message)
    }
  }

  const editProject = project => {
    setEditingId(project._id)
    setForm({
      name: project.name || '',
      client: project.client || '',
      budget: project.budget || '',
      deadline: project.deadline ? project.deadline.slice(0, 10) : '',
      status: project.status || 'active',
      people: (project.people || []).join(', ')
    })
  }

  const deleteProject = async id => {
    if (!window.confirm('Delete this project?')) return
    try {
      await removeProject(id)
      if (editingId === id) {
        setEditingId(null)
        setForm({ name: '', client: '', budget: '', deadline: '', status: 'active', people: '' })
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const grouped = useMemo(() => {
    const visible = projects.filter(project => {
      const matchesQuery = containsText(project.name, query) || containsText(project.client, query) || containsText((project.people || []).join(','), query)
      const matchesStatus = statusFilter === 'all' || project.status === statusFilter
      return matchesQuery && matchesStatus
    })

    const sorter = {
      updated: (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0),
      deadline: (a, b) => {
        const ad = daysUntil(a.deadline)
        const bd = daysUntil(b.deadline)
        if (ad === null && bd === null) return 0
        if (ad === null) return 1
        if (bd === null) return -1
        return ad - bd
      },
      budget: (a, b) => Number(b.budget || 0) - Number(a.budget || 0),
      name: (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'sv')
    }[sortBy]

    const sorted = [...visible].sort(sorter)

    return {
      active: sorted.filter(project => project.status === 'active'),
      'on-hold': sorted.filter(project => project.status === 'on-hold'),
      completed: sorted.filter(project => project.status === 'completed')
    }
  }, [projects, query, statusFilter, sortBy])

  const insights = useMemo(() => {
    const activeProjects = projects.filter(project => project.status === 'active')
    const atRisk = activeProjects.filter(project => {
      const days = daysUntil(project.deadline)
      return days !== null && days < 0
    }).length

    const averageBudget = projects.length
      ? projects.reduce((sum, project) => sum + Number(project.budget || 0), 0) / projects.length
      : 0

    const peopleCount = new Set(projects.flatMap(project => project.people || []).map(person => String(person).trim()).filter(Boolean)).size

    return {
      atRisk,
      averageBudget,
      peopleCount
    }
  }, [projects])

  const duplicateProject = async project => {
    try {
      await createProject({
        name: `${project.name} (copy)`,
        client: project.client,
        budget: project.budget || null,
        deadline: project.deadline || null,
        status: project.status,
        people: project.people || []
      })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="split">
      <div className="card">
        <div className="card-title">{editingId ? 'Edit project' : 'New project'}</div>
        <form onSubmit={saveProject}>
          <label>Project name</label>
          <input required value={form.name} onChange={event => setForm(prev => ({ ...prev, name: event.target.value }))} />
          <label>Client</label>
          <input required value={form.client} onChange={event => setForm(prev => ({ ...prev, client: event.target.value }))} />
          <label>Budget (kr)</label>
          <input type="number" value={form.budget} onChange={event => setForm(prev => ({ ...prev, budget: event.target.value }))} />
          <label>Deadline</label>
          <input type="date" value={form.deadline} onChange={event => setForm(prev => ({ ...prev, deadline: event.target.value }))} />
          <label>Status</label>
          <select value={form.status} onChange={event => setForm(prev => ({ ...prev, status: event.target.value }))}>
            <option value="active">Active</option>
            <option value="on-hold">On hold</option>
            <option value="completed">Completed</option>
          </select>
          <label>People (comma separated)</label>
          <input value={form.people} onChange={event => setForm(prev => ({ ...prev, people: event.target.value }))} />
          {error ? <div className="msg error">{error}</div> : null}
          <div className="actions">
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setForm({ name: '', client: '', budget: '', deadline: '', status: 'active', people: '' }) }}>Clear</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-title">Projects board</div>
        <div className="mini-stats compact">
          <div className="mini-stat"><div className="mini-stat-label">At risk</div><div className="mini-stat-value">{insights.atRisk}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Avg budget</div><div className="mini-stat-value">{formatKr(insights.averageBudget)}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">People</div><div className="mini-stat-value">{insights.peopleCount}</div></div>
        </div>
        <div className="filters-row">
          <input placeholder="Search project, client, person..." value={query} onChange={event => setQuery(event.target.value)} />
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="on-hold">On hold</option>
            <option value="completed">Completed</option>
          </select>
          <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
            <option value="updated">Sort: Recently updated</option>
            <option value="deadline">Sort: Closest deadline</option>
            <option value="budget">Sort: Highest budget</option>
            <option value="name">Sort: Name A-Z</option>
          </select>
        </div>
        <div className="columns">
          {Object.entries(grouped).map(([status, items]) => (
            <div className="column" key={status}>
              <div className="column-head">{status} <span>{items.length}</span></div>
              {!items.length ? <div className="empty">No projects</div> : items.map(project => (
                <div className="project-card" key={project._id}>
                  <div className="project-title">{project.name}</div>
                  <div className="muted">{project.client}</div>
                  <div className="muted">{project.deadline ? formatDate(project.deadline) : 'No deadline'} · {project.budget ? formatKr(project.budget) : 'No budget'}</div>
                  <div className="actions left">
                    <button type="button" className="btn-ghost" onClick={() => editProject(project)}>Edit</button>
                    <button type="button" className="btn-ghost" onClick={() => duplicateProject(project)}>Duplicate</button>
                    <button type="button" className="btn-danger" onClick={() => deleteProject(project._id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
