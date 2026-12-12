import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { RoomAirflow } from './RoomAirflow'
import type { VentilationConfiguration } from './RoomVentilation'

const supply: VentilationConfiguration = {
  ventilationMode: 'SUPPLY', airflowBalanceMethod: null, airflowReferenceSide: null,
  airflowPercentage: null, fixedSupplyLps: null, fixedExtractLps: null,
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('shows calculated supply and extract and refreshes after a room change', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'READY', supplyLps: 100, extractLps: 90 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'READY', supplyLps: 150, extractLps: 135 }) })
  vi.stubGlobal('fetch', fetchMock)
  const revision = {}
  const { rerender } = render(<RoomAirflow url="/airflow" revision={revision} ventilation={supply} hasCriteria />)
  expect(await screen.findByRole('group', { name: 'Supply airflow: 100 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Extract airflow: 90 L/s' })).not.toBeNull()

  rerender(<RoomAirflow url="/airflow" revision={{}} ventilation={supply} hasCriteria />)
  expect(screen.queryByRole('group', { name: 'Supply airflow: 100 L/s' })).toBeNull()
  expect(await screen.findByRole('group', { name: 'Supply airflow: 150 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Extract airflow: 135 L/s' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

test('explains missing inputs without showing zero airflow', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ status: 'INCOMPLETE', message: 'Room occupancy is required for a per-person criterion.' }),
  })
  vi.stubGlobal('fetch', fetchMock)
  const revision = {}
  const { rerender } = render(<RoomAirflow url="/airflow" revision={revision} ventilation={null} hasCriteria={false} />)
  expect(screen.getByText('Airflow: Set ventilation to calculate airflow.')).not.toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()
  rerender(<RoomAirflow url="/airflow" revision={revision} ventilation={supply} hasCriteria={false} />)
  expect(screen.getByText('Airflow: Set room criteria to calculate airflow.')).not.toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()
  rerender(<RoomAirflow url="/airflow" revision={revision} ventilation={supply} hasCriteria />)
  expect(await screen.findByText('Airflow: Room occupancy is required for a per-person criterion.')).not.toBeNull()
  expect(screen.queryByRole('group', { name: 'Supply airflow: 0 L/s' })).toBeNull()
})

test('shows an explicit error when airflow cannot be loaded', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
  render(<RoomAirflow url="/airflow" revision={{}} ventilation={supply} hasCriteria />)
  expect((await screen.findByRole('alert')).textContent).toBe('Unable to calculate room airflow.')
})

test('rejects an invalid airflow response', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ status: 'READY', supplyLps: -1, extractLps: 90 }),
  }))
  render(<RoomAirflow url="/airflow" revision={{}} ventilation={supply} hasCriteria />)
  expect((await screen.findByRole('alert')).textContent).toBe('Unable to calculate room airflow.')
})

test('calculates fixed supply and extract without criteria', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ status: 'READY', supplyLps: 100, extractLps: 90 }),
  }))
  const fixed: VentilationConfiguration = {
    ventilationMode: 'BOTH', airflowBalanceMethod: 'FIXED_FLOWS', airflowReferenceSide: null,
    airflowPercentage: null, fixedSupplyLps: 100, fixedExtractLps: 90,
  }
  render(<RoomAirflow url="/airflow" revision={{}} ventilation={fixed} hasCriteria={false} />)
  expect(await screen.findByRole('group', { name: 'Supply airflow: 100 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Extract airflow: 90 L/s' })).not.toBeNull()
})

test('ignores a response for an older room revision', async () => {
  let resolveFirst!: (value: { ok: boolean; json: () => Promise<object> }) => void
  const first = new Promise<{ ok: boolean; json: () => Promise<object> }>((resolve) => { resolveFirst = resolve })
  vi.stubGlobal('fetch', vi.fn()
    .mockReturnValueOnce(first)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'READY', supplyLps: 150, extractLps: 135 }) }))
  const { rerender } = render(<RoomAirflow url="/airflow" revision={{}} ventilation={supply} hasCriteria />)
  rerender(<RoomAirflow url="/airflow" revision={{}} ventilation={supply} hasCriteria />)
  expect(await screen.findByRole('group', { name: 'Supply airflow: 150 L/s' })).not.toBeNull()
  await act(async () => {
    resolveFirst({ ok: true, json: async () => ({ status: 'READY', supplyLps: 100, extractLps: 90 }) })
    await first
  })
  expect(screen.getByRole('group', { name: 'Supply airflow: 150 L/s' })).not.toBeNull()
  expect(screen.queryByRole('group', { name: 'Supply airflow: 100 L/s' })).toBeNull()
})

test('shows supply in a green card and extract in a red card', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ status: 'READY', supplyLps: 100, extractLps: 90 }),
  }))
  render(<RoomAirflow url="/airflow" revision={{}} ventilation={supply} hasCriteria />)

  const supplyCard = await screen.findByRole('group', { name: 'Supply airflow: 100 L/s' })
  const extractCard = screen.getByRole('group', { name: 'Extract airflow: 90 L/s' })
  expect(supplyCard.className).toContain('text-bg-success')
  expect(extractCard.className).toContain('text-bg-danger')
})

test('omits the card for a direction with no airflow', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ status: 'READY', supplyLps: 40, extractLps: 0 }),
  }))
  render(<RoomAirflow url="/airflow" revision={{}} ventilation={supply} hasCriteria />)

  expect(await screen.findByRole('group', { name: 'Supply airflow: 40 L/s' })).not.toBeNull()
  expect(screen.queryByRole('group', { name: /Extract airflow/ })).toBeNull()
})
