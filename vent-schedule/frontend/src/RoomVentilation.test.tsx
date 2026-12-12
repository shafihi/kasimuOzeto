import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { RoomVentilation } from './RoomVentilation'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('saves percentage balance with a synchronized slider and numeric input', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true })
  const onSaved = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  render(<RoomVentilation roomId={1} url="/ventilation" current={null} onSaved={onSaved} onCancel={() => {}} />)

  fireEvent.change(screen.getByRole('combobox', { name: 'Ventilation mode' }), { target: { value: 'BOTH' } })
  const slider = screen.getByRole('slider', { name: 'Extract (% of supply) slider' }) as HTMLInputElement
  expect(slider.step).toBe('0.01')
  fireEvent.change(slider, { target: { value: '90.75' } })
  expect((screen.getByRole('spinbutton', { name: 'Extract (% of supply)' }) as HTMLInputElement).value).toBe('90.75')
  fireEvent.click(screen.getByRole('button', { name: 'Save ventilation' }))

  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
  expect(fetchMock).toHaveBeenCalledWith('/ventilation', expect.objectContaining({
    method: 'PUT',
    body: JSON.stringify({
      ventilationMode: 'BOTH', airflowBalanceMethod: 'PERCENTAGE', airflowReferenceSide: 'SUPPLY',
      airflowPercentage: 90.75, fixedSupplyLps: null, fixedExtractLps: null,
    }),
  }))
})

test('validates percentage and fixed flows before sending them', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true })
  vi.stubGlobal('fetch', fetchMock)
  render(<RoomVentilation roomId={1} url="/ventilation" current={null} onSaved={() => {}} onCancel={() => {}} />)
  fireEvent.change(screen.getByRole('combobox', { name: 'Ventilation mode' }), { target: { value: 'BOTH' } })
  fireEvent.change(screen.getByRole('combobox', { name: 'Reference airflow' }), { target: { value: 'EXTRACT' } })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Supply (% of extract)' }), { target: { value: '0' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save ventilation' }))
  expect(screen.getByRole('alert').textContent).toBe('Enter a percentage between 1 and 100.')
  expect(fetchMock).not.toHaveBeenCalled()

  fireEvent.change(screen.getByRole('combobox', { name: 'Airflow balance' }), { target: { value: 'FIXED_FLOWS' } })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Fixed supply (L/s)' }), { target: { value: '100' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save ventilation' }))
  expect(screen.getByRole('alert').textContent).toBe('Enter positive supply and extract flows.')
  expect(fetchMock).not.toHaveBeenCalled()
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Fixed extract (L/s)' }), { target: { value: '90' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save ventilation' }))
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/ventilation', expect.objectContaining({
    body: JSON.stringify({
      ventilationMode: 'BOTH', airflowBalanceMethod: 'FIXED_FLOWS', airflowReferenceSide: null,
      airflowPercentage: null, fixedSupplyLps: 100, fixedExtractLps: 90,
    }),
  })))
})

test('keeps the form open with an error when saving fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
  render(<RoomVentilation roomId={1} url="/ventilation" current={null} onSaved={() => {}} onCancel={() => {}} />)
  fireEvent.change(screen.getByRole('combobox', { name: 'Ventilation mode' }), { target: { value: 'EXTRACT' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save ventilation' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Unable to save room ventilation.')
  expect((screen.getByRole('combobox', { name: 'Ventilation mode' }) as HTMLSelectElement).value).toBe('EXTRACT')
})
