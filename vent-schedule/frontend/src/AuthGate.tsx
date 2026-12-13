import { useEffect, useState, type FormEvent } from 'react'
import App from './App'

type User = { id: number; email: string }
type AuthState = { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; user: User }

function isUser(value: unknown): value is User {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'number' &&
    'email' in value && typeof value.email === 'string'
}

async function readUser(response: Response): Promise<User> {
  const data: unknown = await response.json()
  if (!isUser(data)) throw new Error('Invalid user response')
  return data
}

function AuthGate() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' })
  const [registering, setRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    async function checkSession() {
      try {
        const response = await fetch('/api/auth/me')
        if (!response.ok) {
          if (active) setAuth({ status: 'signedOut' })
          return
        }
        const user = await readUser(response)
        if (active) setAuth({ status: 'signedIn', user })
      } catch (requestError) {
        console.error('Unable to check the session', requestError)
        if (active) setAuth({ status: 'signedOut' })
      }
    }
    void checkSession()
    return () => {
      active = false
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Enter your email and password.')
      return
    }
    if (registering && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setBusy(true)
    setError(null)
    try {
      const response = await fetch(registering ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      })
      if (response.status === 401) {
        setError('Incorrect email or password.')
        return
      }
      if (response.status === 409) {
        setError('An account with this email already exists.')
        return
      }
      if (response.status === 400) {
        setError('Enter a valid email and a password of 8 to 72 characters.')
        return
      }
      if (!response.ok) throw new Error(`Authentication failed: ${response.status}`)

      const user = await readUser(response)
      setPassword('')
      setAuth({ status: 'signedIn', user })
    } catch (requestError) {
      console.error('Unable to sign in', requestError)
      setError('Unable to reach the server. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (requestError) {
      console.error('Unable to log out cleanly', requestError)
    }
    setEmail('')
    setPassword('')
    setError(null)
    setAuth({ status: 'signedOut' })
  }

  if (auth.status === 'loading') {
    return <p className="p-4">Loading…</p>
  }

  if (auth.status === 'signedIn') {
    return <App key={auth.user.id} userEmail={auth.user.email} onLogout={() => void logout()} />
  }

  return (
    <div className="min-vh-100 bg-body-tertiary d-flex align-items-center justify-content-center p-3">
      <form onSubmit={(event) => void submit(event)} noValidate className="card shadow-sm p-4 w-100" style={{ maxWidth: '24rem' }}>
        <h1 className="h4 mb-1">VentSchedule</h1>
        <h2 className="h6 text-body-secondary mb-3">{registering ? 'Create an account' : 'Log in to continue'}</h2>
        <div className="mb-3">
          <label htmlFor="auth-email" className="form-label">Email</label>
          <input id="auth-email" type="email" className="form-control" autoComplete="email"
            value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div className="mb-3">
          <label htmlFor="auth-password" className="form-label">Password</label>
          <input id="auth-password" type="password" className="form-control"
            autoComplete={registering ? 'new-password' : 'current-password'}
            value={password} onChange={(event) => setPassword(event.target.value)} />
          {registering && <div className="form-text">At least 8 characters.</div>}
        </div>
        {error && <div role="alert" className="alert alert-danger py-2">{error}</div>}
        <button type="submit" className="btn btn-primary w-100" disabled={busy}>
          {registering ? 'Register' : 'Log in'}
        </button>
        <button type="button" className="btn btn-link mt-2" disabled={busy}
          onClick={() => { setRegistering(!registering); setError(null) }}>
          {registering ? 'I already have an account' : 'Create an account'}
        </button>
      </form>
    </div>
  )
}

export default AuthGate
