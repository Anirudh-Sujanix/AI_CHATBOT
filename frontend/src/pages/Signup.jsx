import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function Signup() {
  const navigate = useNavigate()
  const { saveSession } = useAuth()
  const [form, setForm] = useState({
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    confirm_password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const response = await api.post('/auth/signup/', form)
      saveSession(response.data)
      navigate('/')
    } catch (err) {
      const data = err.response?.data
      if (data && typeof data === 'object') {
        const first = Object.values(data)[0]
        setError(Array.isArray(first) ? first[0] : String(first))
      } else {
        setError('Unable to create your account.')
      }
    } finally {
      setLoading(false)
    }
  }

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="brand-mark">AI</div>
        <h1>Create account</h1>
        <p className="auth-subtitle">Start a private local AI workspace.</p>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="name-grid">
          <label>
            First name
            <input value={form.first_name} onChange={update('first_name')} required />
          </label>
          <label>
            Last name
            <input value={form.last_name} onChange={update('last_name')} required />
          </label>
        </div>
        <label>
          Email
          <input type="email" value={form.email} onChange={update('email')} required autoComplete="email" />
        </label>
        <label>
          Password
          <input type="password" value={form.password} onChange={update('password')} required autoComplete="new-password" />
        </label>
        <label>
          Confirm password
          <input type="password" value={form.confirm_password} onChange={update('confirm_password')} required autoComplete="new-password" />
        </label>
        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </button>
        <p className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </main>
  )
}
