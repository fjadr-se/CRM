let projects = []
let editingId = null

async function init() {
  const res = await fetch('/api/auth/me', { credentials: 'include' })
  if (!res.ok) return window.location.href = '/'
  const user = await res.json()

  const initials = [user.firstName, user.lastName]
    .filter(Boolean).map(n => n[0]).join('').toUpperCase() || user.username[0].toUpperCase()
  document.getElementById('user-avatar').textContent = initials
  document.getElementById('user-name').textContent =
    [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username
  document.getElementById('user-role').textContent = user.type

  await loadProjects()
}

async function loadProjects() {
  const res = await fetch('/api/projects', { credentials: 'include' })
  if (!res.ok) return
  projects = await res.json()
  renderBoard()
}

function renderBoard() {
  const columns = { active: [], 'on-hold': [], completed: [] }
  projects.forEach(p => columns[p.status]?.push(p))

  for (const [status, items] of Object.entries(columns)) {
    document.getElementById(`count-${status}`).textContent = items.length
    const col = document.getElementById(`col-${status}`)

    if (!items.length) {
      col.innerHTML = '<div class="col-empty">No projects</div>'
      continue
    }

    col.innerHTML = items.map(p => `
      <div class="project-card" onclick="openEdit('${p._id}')">
        <div class="project-card-name">${p.name}</div>
        <div class="project-card-client">${p.client}</div>
        <div class="project-card-meta">
          <span>${p.deadline ? formatDate(p.deadline) : 'No deadline'}</span>
          <span>${p.budget ? formatKr(p.budget) : 'No budget'}</span>
        </div>
        ${p.people?.length ? `
          <div class="project-card-people">
            ${p.people.map(person => `<span class="person-tag">${person}</span>`).join('')}
          </div>` : ''}
      </div>`).join('')
  }
}

function openModal() {
  editingId = null
  document.getElementById('modal-title').textContent = 'New project'
  document.getElementById('f-name').value = ''
  document.getElementById('f-client').value = ''
  document.getElementById('f-budget').value = ''
  document.getElementById('f-deadline').value = ''
  document.getElementById('f-status').value = 'active'
  document.getElementById('f-people').value = ''
  document.getElementById('modal-error').style.display = 'none'
  document.getElementById('delete-btn').style.display = 'none'
  document.getElementById('overlay').classList.add('open')
}

function openEdit(id) {
  const p = projects.find(p => p._id === id)
  if (!p) return
  editingId = id
  document.getElementById('modal-title').textContent = 'Edit project'
  document.getElementById('f-name').value = p.name
  document.getElementById('f-client').value = p.client
  document.getElementById('f-budget').value = p.budget || ''
  document.getElementById('f-deadline').value = p.deadline ? p.deadline.slice(0, 10) : ''
  document.getElementById('f-status').value = p.status
  document.getElementById('f-people').value = p.people?.join(', ') || ''
  document.getElementById('modal-error').style.display = 'none'
  document.getElementById('delete-btn').style.display = 'block'
  document.getElementById('overlay').classList.add('open')
}

function closeModal() {
  document.getElementById('overlay').classList.remove('open')
}

function closeModalOutside(e) {
  if (e.target === document.getElementById('overlay')) closeModal()
}

async function saveProject() {
  const name = document.getElementById('f-name').value.trim()
  const client = document.getElementById('f-client').value.trim()

  if (!name || !client) {
    const err = document.getElementById('modal-error')
    err.textContent = 'Project name and client are required'
    err.style.display = 'block'
    return
  }

  const body = {
    name,
    client,
    budget: document.getElementById('f-budget').value || null,
    deadline: document.getElementById('f-deadline').value || null,
    status: document.getElementById('f-status').value,
    people: document.getElementById('f-people').value
      .split(',').map(p => p.trim()).filter(Boolean)
  }

  const url = editingId ? `/api/projects/${editingId}` : '/api/projects'
  const method = editingId ? 'PATCH' : 'POST'

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body)
  })

  if (!res.ok) {
    const data = await res.json()
    const err = document.getElementById('modal-error')
    err.textContent = data.message
    err.style.display = 'block'
    return
  }

  closeModal()
  loadProjects()
}

async function deleteProject() {
  if (!editingId) return
  if (!confirm('Delete this project?')) return

  await fetch(`/api/projects/${editingId}`, {
    method: 'DELETE',
    credentials: 'include'
  })

  closeModal()
  loadProjects()
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
  window.location.href = '/'
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('sv-SE')
}

function formatKr(n) {
  return new Intl.NumberFormat('sv-SE').format(n) + ' kr'
}

init()