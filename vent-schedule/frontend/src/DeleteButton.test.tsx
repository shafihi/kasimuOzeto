import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { DeleteButton } from './DeleteButton'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderButton(onDeleted = vi.fn()) {
  render(<DeleteButton label="Delete room" url="/api/rooms/1" warning="This will delete Ward." onDeleted={onDeleted} />)
  return onDeleted
}

test('asks for confirmation and sends nothing until confirmed', () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Delete room' }))

  expect(screen.getByText('This will delete Ward.')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByText('This will delete Ward.')).toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('deletes after confirmation and reports it', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 204 })
  vi.stubGlobal('fetch', fetchMock)
  const onDeleted = renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Delete room' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))

  await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1))
  expect(fetchMock).toHaveBeenCalledWith('/api/rooms/1', { method: 'DELETE' })
})

test('keeps the confirmation open and shows an error when deletion fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
  const onDeleted = renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Delete room' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Unable to delete.')
  expect(onDeleted).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Confirm delete' })).not.toBeNull()
})

test('loads the warning when clicked and shows it before confirming', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 204 })
  vi.stubGlobal('fetch', fetchMock)
  const loadWarning = vi.fn().mockResolvedValue('3 rooms use this template.')
  render(<DeleteButton label="Delete template" url="/api/templates/1" loadWarning={loadWarning} onDeleted={vi.fn()} />)

  fireEvent.click(screen.getByRole('button', { name: 'Delete template' }))

  expect(await screen.findByText('3 rooms use this template.')).not.toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('shows an error and no confirmation when the warning cannot be loaded', async () => {
  const loadWarning = vi.fn().mockRejectedValue(new Error('boom'))
  render(<DeleteButton label="Delete template" url="/api/templates/1" loadWarning={loadWarning} onDeleted={vi.fn()} />)

  fireEvent.click(screen.getByRole('button', { name: 'Delete template' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Unable to check what this affects.')
  expect(screen.queryByRole('button', { name: 'Confirm delete' })).toBeNull()
})
