function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'))
    event.target.classList.add('active')
    document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none'
    document.getElementById('register-form').style.display = tab === 'register' ? 'block' : 'none'
    clearMessages()
    }

    function showError(msg) {
    const el = document.getElementById('error')
    el.textContent = msg
    el.style.display = 'block'
    document.getElementById('success').style.display = 'none'
    }

    function showSuccess(msg) {
    const el = document.getElementById('success')
    el.textContent = msg
    el.style.display = 'block'
    document.getElementById('error').style.display = 'none'
    }

    function clearMessages() {
    document.getElementById('error').style.display = 'none'
    document.getElementById('success').style.display = 'none'
    }

    async function handleLogin(e) {
    e.preventDefault()
    clearMessages()
    const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value
        })
    })
    const data = await res.json()
    if (!res.ok) return showError(data.message)
    showSuccess('Logged in! Redirecting...')
    setTimeout(() => window.location.href = '/dashboard', 1000)
    }

    async function handleRegister(e) {
    e.preventDefault()
    clearMessages()
    const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
        firstName: document.getElementById('reg-firstname').value,
        lastName: document.getElementById('reg-lastname').value,
        username: document.getElementById('reg-username').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value
        })
    })
    const data = await res.json()
    if (!res.ok) return showError(data.message)
    showSuccess('Account created! You can now log in.')
    switchTab('login')
    }

    if (localStorage.getItem('token')) window.location.href = '/dashboard'