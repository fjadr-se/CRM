import { useEffect, useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import CommandPalette from './CommandPalette'
import { initialsFromUser } from '../../lib/helpers'

export default function Shell({ user, onLogout, children, title, subtitle }) {
  const navigate = useNavigate()
  const [paletteOpen, setPaletteOpen] = useState(false)

  const commands = useMemo(() => {
    return [
      { id: 'go-dashboard', label: 'Go to Dashboard', group: 'Navigation', shortcut: 'D', keywords: 'home overview', action: () => navigate('/dashboard') },
      { id: 'go-projects', label: 'Go to Projects', group: 'Navigation', shortcut: 'P', keywords: 'board project', action: () => navigate('/projects') },
      { id: 'go-clients', label: 'Go to Clients', group: 'Navigation', shortcut: 'C', keywords: 'contacts crm', action: () => navigate('/clients') },
      { id: 'go-timelog', label: 'Go to Time Log', group: 'Navigation', shortcut: 'T', keywords: 'track hours timer', action: () => navigate('/timelog') },
      { id: 'go-invoices', label: 'Go to Invoices', group: 'Navigation', shortcut: 'I', keywords: 'billing finance', action: () => navigate('/invoices') },
      { id: 'go-jobs', label: 'Go to Jobs', group: 'Navigation', shortcut: 'J', keywords: 'automation email cicd', action: () => navigate('/jobs') },
      { id: 'go-chat', label: 'Go to Chat', group: 'Navigation', shortcut: 'H', keywords: 'messages team bot', action: () => navigate('/chat') },
      { id: 'go-files', label: 'Go to Files', group: 'Navigation', shortcut: 'F', keywords: 'storage upload documents', action: () => navigate('/files') },
      { id: 'go-profile', label: 'Open Profile', group: 'Account', shortcut: 'U', keywords: 'user settings', action: () => navigate('/profile') },
      { id: 'logout', label: 'Sign out', group: 'Account', shortcut: 'L', keywords: 'logout', action: onLogout }
    ]
  }, [navigate, onLogout])

  useEffect(() => {
    const onKeyDown = event => {
      const isMetaK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
      if (isMetaK) {
        event.preventDefault()
        setPaletteOpen(true)
      }

      if (event.key === 'Escape') {
        setPaletteOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo">fjädr<span className="logo-dot">.</span></div>
        <nav className="nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◈ Dashboard</NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◧ Projects</NavLink>
          <NavLink to="/clients" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◉ Clients</NavLink>
          <NavLink to="/timelog" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◷ Time log</NavLink>
          <NavLink to="/invoices" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◈ Invoices</NavLink>
          <NavLink to="/jobs" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◎ Jobs</NavLink>
          <NavLink to="/chat" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◍ Chat</NavLink>
          <NavLink to="/files" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>◫ Files</NavLink>
        </nav>

        <div className="sidebar-footer">
          <button className="user-block" onClick={() => navigate('/profile')}>
            <div className="user-avatar">
              {user?.profilePicture ? <img src={user.profilePicture} alt="Profile" /> : initialsFromUser(user)}
            </div>
            <div>
              <div className="user-name">{[user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username}</div>
              <div className="user-role">{user?.type}</div>
            </div>
          </button>
          <button className="logout" onClick={onLogout}>Sign out</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-row">
            <div>
              <div className="page-title">{title}</div>
              <div className="page-sub">{subtitle}</div>
            </div>
            <button type="button" className="btn-ghost" onClick={() => setPaletteOpen(true)}>
              Command menu ⌘K
            </button>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
    </div>
  )
}
