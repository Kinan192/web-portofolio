import { useState } from 'react'
import { api, errorMessage } from '../api'

/** Login admin dengan satu password (architecture.md §7b). */
export default function LoginForm() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit() {
    if (!password) { setError('Password wajib diisi.'); return }
    setLoading(true)
    setError(null)
    try {
      await api('/api/auth/login', { body: { password } })
      window.location.href = '/admin'
    } catch (loginError) {
      setError(errorMessage(loginError))
      setLoading(false)
    }
  }

  return (
    <form className="login-panel" onSubmit={event => { event.preventDefault(); submit() }} noValidate>
      <div className="admin-brand">Portofolio<small>Masuk ke dashboard admin</small></div>
      <div className={`field${error ? ' has-error' : ''}`}>
        <label htmlFor="admin-password">Password</label>
        <input id="admin-password" type="password" autoComplete="current-password" value={password} autoFocus
          onChange={event => setPassword(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? 'admin-password-error' : undefined} />
        {error && <p className="field-error" id="admin-password-error" role="alert">{error}</p>}
      </div>
      <button className="button primary" type="submit" disabled={loading}>{loading ? 'Memeriksa…' : 'Masuk'}</button>
    </form>
  )
}
