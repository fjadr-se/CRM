import { useMemo } from 'react'
import { NavLink } from 'react-router-dom'
import useDashboardData from '../hooks/useDashboardData'
import { daysUntil, formatKr, startOfCurrentWeek, toDateOnly } from '../lib/helpers'

export default function DashboardPage({ user }) {
  const { projects, clients, logs, invoices, metrics } = useDashboardData()

  const upcomingDeadlines = useMemo(() => {
    return projects
      .filter(project => project.status !== 'completed' && toDateOnly(project.deadline))
      .map(project => ({ ...project, daysLeft: daysUntil(project.deadline) }))
      .filter(project => project.daysLeft !== null && project.daysLeft >= 0 && project.daysLeft <= 14)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5)
  }, [projects])

  const urgentInvoices = useMemo(() => {
    return invoices
      .filter(invoice => invoice.status !== 'paid' && toDateOnly(invoice.dueDate))
      .map(invoice => ({ ...invoice, daysLeft: daysUntil(invoice.dueDate) }))
      .filter(invoice => invoice.daysLeft !== null && invoice.daysLeft <= 7)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5)
  }, [invoices])

  const topClients = useMemo(() => {
    const grouped = new Map()
    for (const invoice of invoices) {
      const key = String(invoice.client || '').trim()
      if (!key) continue
      grouped.set(key, (grouped.get(key) || 0) + Number(invoice.amount || 0))
    }

    return Array.from(grouped.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
  }, [invoices])

  const weeklyProductivity = useMemo(() => {
    const weekStart = startOfCurrentWeek()
    if (!weekStart) return { hours: 0, billableHours: 0 }

    let hours = 0
    let billableHours = 0
    for (const entry of logs) {
      const date = toDateOnly(entry.date)
      if (!date || date < weekStart) continue
      const parsedHours = Number(entry.hours || 0)
      hours += parsedHours
      if (entry.billable) billableHours += parsedHours
    }

    return {
      hours,
      billableHours
    }
  }, [logs])

  const recommendations = useMemo(() => {
    const items = []

    if (metrics.overdueCount > 0) {
      items.push({
        id: 'overdue-invoices',
        title: `Resolve ${metrics.overdueCount} overdue invoice${metrics.overdueCount > 1 ? 's' : ''}`,
        detail: 'Cashflow risk is rising. Prioritize reminders and payment follow-up.',
        to: '/invoices'
      })
    }

    if (upcomingDeadlines.length > 0) {
      items.push({
        id: 'upcoming-deadline',
        title: `${upcomingDeadlines[0].name} is due soon`,
        detail: `Deadline in ${upcomingDeadlines[0].daysLeft} day${upcomingDeadlines[0].daysLeft === 1 ? '' : 's'}. Plan the next delivery milestone.`,
        to: '/projects'
      })
    }

    if (weeklyProductivity.hours < 20) {
      items.push({
        id: 'low-hour-week',
        title: 'Low logged hours this week',
        detail: 'Capture more worked time to improve forecasting and billing confidence.',
        to: '/timelog'
      })
    }

    if (!projects.length) {
      items.push({
        id: 'first-project',
        title: 'Create your first project',
        detail: 'Start by defining one active project to unlock all reporting blocks.',
        to: '/projects'
      })
    }

    return items.slice(0, 3)
  }, [metrics.overdueCount, upcomingDeadlines, weeklyProductivity.hours, projects.length])

  return (
    <>
      <div className="kpi-row">
        <div className="kpi-card"><div className="kpi-label">Active projects</div><div className="kpi-value">{metrics.active}</div></div>
        <div className="kpi-card"><div className="kpi-label">On hold</div><div className="kpi-value">{metrics.onHold}</div></div>
        <div className="kpi-card"><div className="kpi-label">Completed</div><div className="kpi-value">{metrics.completed}</div></div>
        <div className="kpi-card accent"><div className="kpi-label">Total projects</div><div className="kpi-value">{projects.length}</div></div>
      </div>

      <div className="kpi-row four">
        <div className="kpi-card"><div className="kpi-label">Clients</div><div className="kpi-value">{clients.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Logged hours</div><div className="kpi-value">{metrics.totalHours.toFixed(1)}</div></div>
        <div className="kpi-card"><div className="kpi-label">Paid invoices</div><div className="kpi-value">{formatKr(metrics.paidAmount)}</div></div>
        <div className="kpi-card"><div className="kpi-label">Overdue invoices</div><div className="kpi-value">{metrics.overdueCount}</div></div>
      </div>

      <div className="card">
        <div className="card-title">Recent projects</div>
        {!projects.length ? (
          <div className="empty">No projects yet</div>
        ) : (
          <div className="list">
            {projects.slice(0, 6).map(project => (
              <div className="list-row" key={project._id}>
                <div>
                  <div>{project.name}</div>
                  <div className="muted">{project.client}</div>
                </div>
                <div className="badge">{project.status}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="insights-grid">
        <div className="card">
          <div className="card-title">Urgent deadlines (14 days)</div>
          {!upcomingDeadlines.length ? (
            <div className="empty">No urgent project deadlines</div>
          ) : (
            <div className="list">
              {upcomingDeadlines.map(project => (
                <div className="list-row" key={project._id}>
                  <div>
                    <div>{project.name}</div>
                    <div className="muted">{project.client}</div>
                  </div>
                  <div className={`due-pill ${project.daysLeft <= 3 ? 'danger' : 'warn'}`}>
                    {project.daysLeft === 0 ? 'Today' : `${project.daysLeft}d`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">Invoice pressure (7 days)</div>
          {!urgentInvoices.length ? (
            <div className="empty">No invoices requiring immediate action</div>
          ) : (
            <div className="list">
              {urgentInvoices.map(invoice => (
                <div className="list-row" key={invoice._id}>
                  <div>
                    <div>{invoice.invoiceNumber}</div>
                    <div className="muted">{invoice.client}</div>
                  </div>
                  <div className={`due-pill ${invoice.daysLeft < 0 ? 'danger' : 'warn'}`}>
                    {invoice.daysLeft < 0 ? `${Math.abs(invoice.daysLeft)}d late` : invoice.daysLeft === 0 ? 'Due today' : `${invoice.daysLeft}d`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="insights-grid">
        <div className="card">
          <div className="card-title">Top clients by billing</div>
          {!topClients.length ? (
            <div className="empty">No invoice history yet</div>
          ) : (
            <div className="list">
              {topClients.map(client => (
                <div className="list-row" key={client.name}>
                  <div>{client.name}</div>
                  <div className="badge">{formatKr(client.amount)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">This week productivity</div>
          <div className="mini-stats">
            <div className="mini-stat">
              <div className="mini-stat-label">Total hours</div>
              <div className="mini-stat-value">{weeklyProductivity.hours.toFixed(1)}h</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-label">Billable hours</div>
              <div className="mini-stat-value">{weeklyProductivity.billableHours.toFixed(1)}h</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Hello {user.firstName || user.username}</div>
        <div className="muted">Today is {new Date().toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      </div>

      <div className="card">
        <div className="card-title">Mission control</div>
        {!recommendations.length ? (
          <div className="empty">Everything looks healthy right now.</div>
        ) : (
          <div className="recommendations">
            {recommendations.map(item => (
              <NavLink key={item.id} className="recommendation" to={item.to}>
                <div className="recommendation-title">{item.title}</div>
                <div className="muted">{item.detail}</div>
              </NavLink>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">Quick actions</div>
        <div className="actions left wrap">
          <NavLink className="btn-ghost" to="/projects">+ New project</NavLink>
          <NavLink className="btn-ghost" to="/clients">+ Add client</NavLink>
          <NavLink className="btn-ghost" to="/timelog">+ Log time</NavLink>
          <NavLink className="btn-ghost" to="/invoices">+ Create invoice</NavLink>
        </div>
      </div>
    </>
  )
}
