async function init() {
  // Auth check
  const authRes = await fetch('/api/auth/me', { credentials: 'include' })
  if (!authRes.ok) return window.location.href = '/'
  const user = await authRes.json()

  // User info
  const initials = [user.firstName, user.lastName]
    .filter(Boolean).map(n => n[0]).join('').toUpperCase() || user.username[0].toUpperCase()
  document.getElementById('user-avatar').textContent = initials
  document.getElementById('user-name').textContent =
    [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username
  document.getElementById('user-role').textContent = user.type

  // Greeting
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  document.getElementById('greeting').textContent =
    `${greeting}, ${user.firstName || user.username}`

  // Date
  document.getElementById('today-date').textContent =
    new Date().toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' })

  // Projects
  const projRes = await fetch('/api/projects', { credentials: 'include' })
  if (!projRes.ok) return
  const projects = await projRes.json()

  const active = projects.filter(p => p.status === 'active').length
  const onhold = projects.filter(p => p.status === 'on-hold').length
  const completed = projects.filter(p => p.status === 'completed').length
  const total = projects.length

  document.getElementById('kpi-projects').textContent = active
  document.getElementById('kpi-onhold').textContent = onhold
  document.getElementById('kpi-completed').textContent = completed
  document.getElementById('kpi-total').textContent = total

  // Recent projects
  const recentWrap = document.getElementById('recent-projects')
  if (!projects.length) {
    recentWrap.innerHTML = '<div class="empty">No projects yet</div>'
  } else {
    recentWrap.innerHTML = projects.slice(0, 6).map(p => `
      <div class="project-row">
        <div>
          <div class="project-name">${p.name}</div>
          <div class="project-client">${p.client}</div>
        </div>
        <span class="badge badge-${p.status}">${p.status}</span>
      </div>`).join('')
  }

  // Status breakdown
  const breakdown = document.getElementById('status-breakdown')
  const items = [
    { label: 'Active', count: active, cls: 'active' },
    { label: 'On hold', count: onhold, cls: 'on-hold' },
    { label: 'Completed', count: completed, cls: 'completed' },
  ]
  breakdown.innerHTML = items.map(item => {
    const pct = total ? Math.round(item.count / total * 100) : 0
    return `
      <div class="breakdown-item">
        <div class="breakdown-label">
          <span>${item.label}</span>
          <span>${item.count} project${item.count !== 1 ? 's' : ''} · ${pct}%</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill bar-${item.cls}" style="width:${pct}%"></div>
        </div>
      </div>`
  }).join('')
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
  window.location.href = '/'
}

init()