import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { AirflowTotals } from './AirflowTotals'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('shows totals and refreshes when the revision changes', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ supplyLps: 100, extractLps: 90, incompleteRoomCount: 0 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ supplyLps: 150.5, extractLps: 135, incompleteRoomCount: 0 }) })
  vi.stubGlobal('fetch', fetchMock)
  const { rerender } = render(<AirflowTotals label="Floor totals" url="/totals" revision={{}} />)
  expect(await screen.findByRole('group', { name: 'Floor totals: Supply 100 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Floor totals: Extract 90 L/s' })).not.toBeNull()

  rerender(<AirflowTotals label="Floor totals" url="/totals" revision={{}} />)
  expect(await screen.findByRole('group', { name: 'Floor totals: Supply 150.5 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Floor totals: Extract 135 L/s' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

test('says how many incomplete rooms are excluded', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ supplyLps: 100, extractLps: 0, incompleteRoomCount: 1 }),
  }))
  render(<AirflowTotals label="Project totals" url="/totals" revision={{}} />)
  expect(await screen.findByText('1 room is not included because its airflow cannot be calculated yet.')).not.toBeNull()
})

test('pluralises the excluded room count', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 3 }),
  }))
  render(<AirflowTotals label="Project totals" url="/totals" revision={{}} />)
  expect(await screen.findByText('3 rooms are not included because their airflow cannot be calculated yet.')).not.toBeNull()
})

test('reports a failed or invalid response', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ supplyLps: 'x' }) }))
  render(<AirflowTotals label="Project totals" url="/totals" revision={{}} />)
  expect((await screen.findByRole('alert')).textContent).toBe('Unable to calculate project totals.')
})
