import { useEffect, useState } from 'react'
import { initialsFromUser } from '../lib/helpers'

export default function ProfilePage({ user, onProfileUpdate }) {
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    status: user?.status || '',
    bio: user?.bio || '',
    profilePicture: user?.profilePicture || ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setForm({
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      status: user?.status || '',
      bio: user?.bio || '',
      profilePicture: user?.profilePicture || ''
    })
  }, [user])

  const onFileChange = event => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setForm(prev => ({ ...prev, profilePicture: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  const save = async event => {
    event.preventDefault()
    setError('')
    setSuccess('')

    try {
      await onProfileUpdate(form)
      setSuccess('Profile updated')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="split">
      <div className="card">
        <div className="card-title">Profile card</div>
        <div className="profile-avatar">
          {form.profilePicture ? <img src={form.profilePicture} alt="Profile" /> : initialsFromUser(user)}
        </div>
        <div className="muted center">{[user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username}</div>
        <div className="muted center">{user?.type}</div>

        <label>Upload image</label>
        <input type="file" accept="image/*" onChange={onFileChange} />
        <label>Or image URL</label>
        <input value={form.profilePicture} onChange={event => setForm(prev => ({ ...prev, profilePicture: event.target.value }))} />
      </div>

      <div className="card">
        <div className="card-title">Account details</div>
        <form onSubmit={save}>
          <div className="grid-2">
            <div><label>First name</label><input value={form.firstName} onChange={event => setForm(prev => ({ ...prev, firstName: event.target.value }))} /></div>
            <div><label>Last name</label><input value={form.lastName} onChange={event => setForm(prev => ({ ...prev, lastName: event.target.value }))} /></div>
            <div><label>Username</label><input value={user?.username || ''} disabled /></div>
            <div><label>Email</label><input value={user?.email || ''} disabled /></div>
          </div>
          <label>Status</label>
          <input value={form.status} onChange={event => setForm(prev => ({ ...prev, status: event.target.value }))} />
          <label>Bio</label>
          <textarea value={form.bio} onChange={event => setForm(prev => ({ ...prev, bio: event.target.value }))} />
          {error ? <div className="msg error">{error}</div> : null}
          {success ? <div className="msg success">{success}</div> : null}
          <div className="actions">
            <button type="submit" className="btn-primary">Save profile</button>
          </div>
        </form>
      </div>
    </div>
  )
}
