import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import AuthGate from './AuthGate'

vi.mock('./App', () => ({
  default: ({ userEmail, onLogout }: { userEmail?: string; onLogout?: () => void }) => (
    <div>
      <p>App for {userEmail}</p>
      <button type="button" onClick={onLogout}>Log out</button>
    </div>
  ),
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function stubAuth(handlers: Record<string, { ok: boolean; status: number; body?: unknown }>) {
  const fetchMock = vi.fn(async (url: string) => {
    const handler = handlers[url]
    if (!handler) throw new Error(`Unexpected request: ${url}`)
    return { ok: handler.ok, status: handler.status, json: async () => handler.body }
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

test('shows the app straight away when a session already exists', async () => {
  stubAuth({ '/api/auth/me': { ok: true, status: 200, body: { id: 1, email: 'ada@example.com' } } })

  render(<AuthGate />)

  expect(await screen.findByText('App for ada@example.com')).not.toBeNull()
})

test('shows the log in form when nobody is signed in', async () => {
  stubAuth({ '/api/auth/me': { ok: false, status: 401 } })

  render(<AuthGate />)

  expect(await screen.findByRole('button', { name: 'Log in' })).not.toBeNull()
  expect(screen.getByLabelText('Email')).not.toBeNull()
  expect(screen.getByLabelText('Password')).not.toBeNull()
})

test('logs in with the entered credentials and then shows the app', async () => {
  const fetchMock = stubAuth({
    '/api/auth/me': { ok: false, status: 401 },
    '/api/auth/login': { ok: true, status: 200, body: { id: 1, email: 'ada@example.com' } },
  })
  render(<AuthGate />)

  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'ada@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse' } })
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByText('App for ada@example.com')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ada@example.com', password: 'correct horse' }),
  }))
})

test('shows an error and stays on the form after a wrong password', async () => {
  stubAuth({
    '/api/auth/me': { ok: false, status: 401 },
    '/api/auth/login': { ok: false, status: 401 },
  })
  render(<AuthGate />)

  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'ada@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong password' } })
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Incorrect email or password.')
  expect(screen.getByRole('button', { name: 'Log in' })).not.toBeNull()
})

test('creates an account from the register form', async () => {
  const fetchMock = stubAuth({
    '/api/auth/me': { ok: false, status: 401 },
    '/api/auth/register': { ok: true, status: 201, body: { id: 2, email: 'new@example.com' } },
  })
  render(<AuthGate />)

  fireEvent.click(await screen.findByRole('button', { name: 'Create an account' }))
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse' } })
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))

  expect(await screen.findByText('App for new@example.com')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/auth/register', expect.objectContaining({ method: 'POST' }))
})

test('registration explains a taken email and a short password', async () => {
  stubAuth({
    '/api/auth/me': { ok: false, status: 401 },
    '/api/auth/register': { ok: false, status: 409 },
  })
  render(<AuthGate />)
  fireEvent.click(await screen.findByRole('button', { name: 'Create an account' }))

  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } })
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Password must be at least 8 characters.')

  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough' } })
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))
  expect((await screen.findByRole('alert')).textContent).toBe('An account with this email already exists.')
})

test('logging out returns to the log in form', async () => {
  const fetchMock = stubAuth({
    '/api/auth/me': { ok: true, status: 200, body: { id: 1, email: 'ada@example.com' } },
    '/api/auth/logout': { ok: true, status: 204 },
  })
  render(<AuthGate />)

  fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))

  expect(await screen.findByRole('button', { name: 'Log in' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({ method: 'POST' }))
})
