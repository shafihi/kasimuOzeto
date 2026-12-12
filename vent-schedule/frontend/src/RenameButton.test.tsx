import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { RenameButton } from './RenameButton'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderButton(onRenamed = vi.fn()) {
  render(<RenameButton label="Rename floor" currentName="Ground floor" url="/api/floors/1" onRenamed={onRenamed} />)
  return onRenamed
}

test('opens a form with the current name and sends the trimmed new name', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 })
  vi.stubGlobal('fetch', fetchMock)
  const onRenamed = renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Rename floor' }))
  const input = screen.getByRole('textbox', { name: 'New name' }) as HTMLInputElement
  expect(input.value).toBe('Ground floor')
  fireEvent.change(input, { target: { value: '  Lower ground  ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }))

  await vi.waitFor(() => expect(onRenamed).toHaveBeenCalledWith('Lower ground'))
  expect(fetchMock).toHaveBeenCalledWith('/api/floors/1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Lower ground' }),
  })
  expect(screen.queryByRole('textbox', { name: 'New name' })).toBeNull()
})

test('rejects a blank name without sending a request', () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Rename floor' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'New name' }), { target: { value: '   ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }))

  expect(screen.getByRole('alert').textContent).toBe('Enter a name.')
  expect(fetchMock).not.toHaveBeenCalled()
})

test('shows a clear message for a duplicate name and keeps the form open', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 409 }))
  const onRenamed = renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Rename floor' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'New name' }), { target: { value: 'First floor' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }))

  expect((await screen.findByRole('alert')).textContent).toBe('An item with this name already exists here.')
  expect(onRenamed).not.toHaveBeenCalled()
  expect(screen.getByRole('textbox', { name: 'New name' })).not.toBeNull()
})

test('cancel closes the form and sends nothing', () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Rename floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Cancel rename' }))

  expect(screen.queryByRole('textbox', { name: 'New name' })).toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()
})
