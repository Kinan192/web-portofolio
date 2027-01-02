import { useState } from 'react'
import { authClient } from '../authClient'

function loginMessage(status: number) {
  if (status === 400 || status === 401) return 'Email atau password salah.'
  if (status === 429) return 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'
  return 'Login gagal. Coba lagi sebentar lagi.'
}

/** Login admin dengan email dan password lewat Better Auth (architecture.md §7). */
export default function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit() {
    if (!email.trim() || !password) { setError('Email dan password wajib diisi.'); return }
    setLoading(true)
    setError(null)
    const result = await authClient.signIn.email({ email: email.trim(), password })
      .catch(() => ({ error: { status: 0 } }))
    if (!result.error) { window.location.href = '/admin'; return }
    setError(loginMessage(result.error.status))
    setLoading(false)
  }

  const invalid = error ? { 'aria-invalid': true, 'aria-describedby': 'admin-login-error' } : {}

  return (
    <form className="login-panel" onSubmit={event => { event.preventDefault(); submit() }} noValidate>
      <h1>Masuk ke dashboard</h1>
      <div className={`field${error ? ' has-error' : ''}`}>
        <label htmlFor="admin-email">Email</label>
        <input id="admin-email" type="email" autoComplete="username" value={email} autoFocus
          onChange={event => setEmail(event.target.value)} {...invalid} />
      </div>
      <div className={`field${error ? ' has-error' : ''}`}>
        <label htmlFor="admin-password">Password</label>
        <input id="admin-password" type="password" autoComplete="current-password" value={password}
          onChange={event => setPassword(event.target.value)} {...invalid} />
        {error && <p className="field-error" id="admin-login-error" role="alert">{error}</p>}
      </div>
      <button className="button primary" type="submit" disabled={loading}>{loading ? 'Memeriksa…' : 'Masuk'}</button>
    </form>
  )
}
