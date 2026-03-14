import { useState } from 'react'

export default function LoginPage({ onLogin, onRegister, loading }) {
  const [tab, setTab] = useState('login')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [registerForm, setRegisterForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: ''
  })

  const clearFeedback = () => {
    setMessage('')
    setError('')
  }

  const handleLogin = async event => {
    event.preventDefault()
    clearFeedback()

    try {
      await onLogin(loginForm)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRegister = async event => {
    event.preventDefault()
    clearFeedback()

    try {
      await onRegister(registerForm)
      setMessage('Account created! You can now sign in.')
      setTab('login')
      setRegisterForm({ firstName: '', lastName: '', username: '', email: '', password: '' })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-logo">fjädr<span className="logo-dot">.</span></div>
      <div className="auth-card">
        <div className="auth-title">{tab === 'login' ? 'Welcome back' : 'Create your account'}</div>
        <div className="auth-sub">{tab === 'login' ? 'Sign in to your workspace' : 'Get started with Fjädr'}</div>

        <div className="tabs">
          <button className={`tab ${tab === 'login' ? 'active' : ''}`} onClick={() => { setTab('login'); clearFeedback() }}>Sign in</button>
          <button className={`tab ${tab === 'register' ? 'active' : ''}`} onClick={() => { setTab('register'); clearFeedback() }}>Create account</button>
        </div>

        {error ? <div className="msg error">{error}</div> : null}
        {message ? <div className="msg success">{message}</div> : null}

        {tab === 'login' ? (
          <form onSubmit={handleLogin}>
            <label>Email address</label>
            <input
              type="email"
              value={loginForm.email}
              onChange={event => setLoginForm(prev => ({ ...prev, email: event.target.value }))}
              required
            />
            <label>Password</label>
            <input
              type="password"
              value={loginForm.password}
              onChange={event => setLoginForm(prev => ({ ...prev, password: event.target.value }))}
              required
            />
            <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <label>First name</label>
            <input value={registerForm.firstName} onChange={event => setRegisterForm(prev => ({ ...prev, firstName: event.target.value }))} />
            <label>Last name</label>
            <input value={registerForm.lastName} onChange={event => setRegisterForm(prev => ({ ...prev, lastName: event.target.value }))} />
            <label>Username</label>
            <input required value={registerForm.username} onChange={event => setRegisterForm(prev => ({ ...prev, username: event.target.value }))} />
            <label>Email address</label>
            <input type="email" required value={registerForm.email} onChange={event => setRegisterForm(prev => ({ ...prev, email: event.target.value }))} />
            <label>Password</label>
            <input type="password" required minLength={8} value={registerForm.password} onChange={event => setRegisterForm(prev => ({ ...prev, password: event.target.value }))} />
            <button type="submit" disabled={loading}>{loading ? 'Creating…' : 'Create account'}</button>
          </form>
        )}
      </div>
    </div>
  )
}
