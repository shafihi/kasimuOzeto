import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'

beforeEach(() => {
  const media = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => [],
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.removeAttribute('data-bs-theme')
})

test('shows the VentSchedule heading', () => {
  render(<App />)

  const heading = screen.queryByRole('heading', { name: 'VentSchedule' })
  expect(heading).not.toBeNull()
})

test('shows the main navigation', () => {
  render(<App />)

  const navigation = screen.queryByRole('navigation', { name: 'Main navigation' })
  expect(navigation).not.toBeNull()
})

test('marks Projects as the current navigation section', () => {
  render(<App />)

  const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
  const currentSection = within(navigation).getByText('Projects')
  expect(currentSection.getAttribute('aria-current')).toBe('page')
  expect(currentSection.tagName).not.toBe('BUTTON')
})

test('shows the projects section heading', () => {
  render(<App />)

  const heading = screen.queryByRole('heading', { name: 'Projects' })
  expect(heading).not.toBeNull()
})

test('shows projects returned by the API', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => [{ id: 1, name: 'Hospital' }],
  }))

  render(<App />)

  expect(await screen.findByText('Hospital')).not.toBeNull()
  expect(fetch).toHaveBeenCalledWith('/api/projects')
})

test('shows criteria templates returned by the API', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [] }
    }
    if (url === '/api/criteria-templates') {
      return {
        ok: true,
        json: async () => [{
          id: 1,
          name: 'Bathroom',
          combination: 'SUM',
          criteria: [{
            id: '550e8400-e29b-41d4-a716-446655440000',
            type: 'AIR_CHANGES_PER_HOUR',
            value: 6,
          }],
        }],
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
  fireEvent.click(within(navigation).getByRole('button', { name: 'Criteria templates' }))

  expect(await screen.findByText('Bathroom')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/criteria-templates')
})

test('creates a template with multiple criteria and assigns it to a room', async () => {
  const template = {
    id: 5, name: 'Bathroom', combination: 'SUM',
    criteria: [
      { id: '550e8400-e29b-41d4-a716-446655440000', type: 'AIR_CHANGES_PER_HOUR', value: 6 },
      { id: '550e8400-e29b-41d4-a716-446655440001', type: 'FIXED_FLOW', value: 30 },
    ],
  }
  const templates: typeof template[] = []
  let assigned = false
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{
            id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            criteriaTemplate: assigned ? { id: 5, name: 'Bathroom' } : null,
            effectiveCriteria: assigned ? { combination: template.combination, criteria: template.criteria } : null,
          }],
        }],
      }],
    }) }
    if (url === '/api/criteria-templates' && options?.method === 'POST') {
      templates.push(template)
      return { ok: true, json: async () => template }
    }
    if (url === '/api/criteria-templates') return { ok: true, json: async () => templates }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms/30/criteria-template' && options?.method === 'PUT') {
      assigned = true
      return { ok: true }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' }))
    .getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Create template' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Template name' }), { target: { value: 'Bathroom' } })
  fireEvent.change(within(screen.getByRole('group', { name: 'Criterion 1' }))
    .getByRole('spinbutton', { name: 'Value' }), { target: { value: '6' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add criterion' }))
  const second = screen.getByRole('group', { name: 'Criterion 2' })
  fireEvent.change(within(second).getByRole('combobox', { name: 'Criterion type' }), { target: { value: 'FIXED_FLOW' } })
  fireEvent.change(within(second).getByRole('spinbutton', { name: 'Value' }), { target: { value: '30' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
  expect(await screen.findByText('Bathroom')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/criteria-templates', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({
      name: 'Bathroom', combination: 'SUM',
      criteria: [{ type: 'AIR_CHANGES_PER_HOUR', value: 6 }, { type: 'FIXED_FLOW', value: 30 }],
    }),
  }))

  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' }))
    .getByRole('button', { name: 'Projects' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  fireEvent.click(screen.getByRole('button', { name: 'Choose criteria template' }))
  fireEvent.change(await screen.findByRole('combobox', { name: 'Criteria template' }), { target: { value: '5' } })
  fireEvent.click(screen.getByRole('button', { name: 'Assign template' }))
  expect(await screen.findByText('Criteria template: Bathroom')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30/criteria-template',
    expect.objectContaining({ method: 'PUT', body: JSON.stringify({ criteriaTemplateId: 5 }) }),
  )
})

test('rejects an invalid template without posting it', async () => {
  const fetchMock = vi.fn(async () => ({ ok: true, json: async () => [] }))
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' }))
    .getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Create template' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Template name' }), { target: { value: 'Bathroom' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
  expect(screen.getByRole('alert').textContent).toBe('Enter a template name and a positive value for each criterion.')
  expect(fetchMock).not.toHaveBeenCalledWith('/api/criteria-templates', expect.objectContaining({ method: 'POST' }))
})

test('keeps template details when creation fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, options?: RequestInit) =>
    options?.method === 'POST'
      ? { ok: false, status: 500 }
      : { ok: true, json: async () => [] }))
  render(<App />)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' }))
    .getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Create template' }))
  const name = screen.getByRole('textbox', { name: 'Template name' }) as HTMLInputElement
  fireEvent.change(name, { target: { value: 'Bathroom' } })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Value' }), { target: { value: '6' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Unable to create criteria template.')
  expect(name.value).toBe('Bathroom')
  expect((screen.getByRole('spinbutton', { name: 'Value' }) as HTMLInputElement).value).toBe('6')
})

test('shows an error and keeps the selected template when assignment fails', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
        }],
      }],
    }) }
    if (url === '/api/criteria-templates') return { ok: true, json: async () => [{
      id: 5, name: 'Bathroom', combination: 'SUM',
      criteria: [{ id: 'criterion-1', type: 'FIXED_FLOW', value: 30 }],
    }] }
    if (options?.method === 'PUT') return { ok: false, status: 500 }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  fireEvent.click(screen.getByRole('button', { name: 'Choose criteria template' }))
  const select = await screen.findByRole('combobox', { name: 'Criteria template' }) as HTMLSelectElement
  fireEvent.change(select, { target: { value: '5' } })
  fireEvent.click(screen.getByRole('button', { name: 'Assign template' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Unable to assign criteria template.')
  expect(select.value).toBe('5')
  expect(screen.getByText('Criteria template: None assigned')).not.toBeNull()
})

test('saves room-specific criteria and returns to the assigned template', async () => {
  const override = {
    combination: 'SUM',
    criteria: [{ id: 'criterion-1', type: 'FIXED_FLOW', value: 30 }],
  }
  let roomCriteria: typeof override | null = null
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{
            id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            criteriaTemplate: { id: 5, name: 'Bathroom' }, criteriaOverride: roomCriteria,
          }],
        }],
      }],
    }) }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms/30/criteria-override') {
      if (options?.method === 'PUT') roomCriteria = override
      if (options?.method === 'DELETE') roomCriteria = null
      return { ok: true }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  fireEvent.click(screen.getByRole('button', { name: 'Set room-specific criteria' }))
  fireEvent.change(screen.getByRole('combobox', { name: 'Criterion type' }), { target: { value: 'FIXED_FLOW' } })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Value' }), { target: { value: '30' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save room criteria' }))

  expect(await screen.findByText('Room-specific criteria override the assigned template.')).not.toBeNull()
  expect(screen.getByText('Fixed airflow (L/s): 30')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30/criteria-override',
    expect.objectContaining({ method: 'PUT', body: JSON.stringify({
      combination: 'SUM', criteria: [{ type: 'FIXED_FLOW', value: 30 }],
    }) }),
  )

  fireEvent.click(screen.getByRole('button', { name: 'Edit room criteria' }))
  expect((screen.getByRole('spinbutton', { name: 'Value' }) as HTMLInputElement).value).toBe('30')
  fireEvent.click(screen.getByRole('button', { name: 'Use assigned template' }))
  expect(await screen.findByText('Criteria template: Bathroom')).not.toBeNull()
  expect(screen.queryByText('Room-specific criteria override the assigned template.')).toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30/criteria-override', { method: 'DELETE' },
  )
})

test('saves standalone room criteria without assigning a template', async () => {
  let saved = false
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{
            id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            criteriaTemplate: null,
            criteriaOverride: saved ? {
              combination: 'SUM', criteria: [{ id: 'criterion-1', type: 'FIXED_FLOW', value: 30 }],
            } : null,
          }],
        }],
      }],
    }) }
    if (url.endsWith('/criteria-override') && options?.method === 'PUT') {
      saved = true
      return { ok: true }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  fireEvent.click(screen.getByRole('button', { name: 'Set room-specific criteria' }))
  fireEvent.change(screen.getByRole('combobox', { name: 'Criterion type' }), { target: { value: 'FIXED_FLOW' } })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Value' }), { target: { value: '30' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save room criteria' }))

  expect(await screen.findByText('This room uses room-specific criteria.')).not.toBeNull()
  expect(screen.getByText('Criteria template: None assigned')).not.toBeNull()
  expect(screen.getByText('Fixed airflow (L/s): 30')).not.toBeNull()
})

test('rejects invalid room-specific criteria without saving', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
        }],
      }],
    }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  fireEvent.click(screen.getByRole('button', { name: 'Set room-specific criteria' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save room criteria' }))
  expect(screen.getByRole('alert').textContent).toBe('Enter a positive value for each criterion.')
  expect(fetchMock).not.toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30/criteria-override', expect.anything(),
  )
})

test('updates room occupancy and recalculates per-person airflow', async () => {
  let numberOfPeople = 2
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{
            id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            numberOfPeople: 2,
            criteriaOverride: { combination: 'SUM', criteria: [{ id: 'criterion-1', type: 'AIR_FLOW_PER_PERSON', value: 10 }] },
            ventilationConfiguration: {
              ventilationMode: 'SUPPLY', airflowBalanceMethod: null, airflowReferenceSide: null,
              airflowPercentage: null, fixedSupplyLps: null, fixedExtractLps: null,
            },
          }],
        }],
      }],
    }) }
    if (url.endsWith('/rooms/30/occupancy') && options?.method === 'PUT') {
      numberOfPeople = 3
      return { ok: true }
    }
    if (url.endsWith('/rooms/30/airflow')) return { ok: true, json: async () => ({
      status: 'READY', supplyLps: numberOfPeople * 10, extractLps: 0,
    }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  expect(screen.getByText('Occupancy: 2 people')).not.toBeNull()
  expect(await screen.findByRole('group', { name: 'Supply airflow: 20 L/s' })).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Edit occupancy' }))
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Number of people' }), { target: { value: '3' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save occupancy' }))
  expect(await screen.findByText('Occupancy: 3 people')).not.toBeNull()
  expect(await screen.findByRole('group', { name: 'Supply airflow: 30 L/s' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30/occupancy',
    expect.objectContaining({ method: 'PUT', body: JSON.stringify({ numberOfPeople: 3 }) }),
  )
})

test('chooses the winning criterion for a compare room and recalculates airflow', async () => {
  let selected: string | null = null
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{
            id: 30, name: 'Office', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            selectedCriterionId: selected,
            effectiveCriteria: { combination: 'COMPARE', criteria: [
              { id: 'c1', type: 'FIXED_FLOW', value: 100 }, { id: 'c2', type: 'FIXED_FLOW', value: 40 }] },
            criteriaOverride: { combination: 'COMPARE', criteria: [
              { id: 'c1', type: 'FIXED_FLOW', value: 100 }, { id: 'c2', type: 'FIXED_FLOW', value: 40 }] },
            ventilationConfiguration: {
              ventilationMode: 'SUPPLY', airflowBalanceMethod: null, airflowReferenceSide: null,
              airflowPercentage: null, fixedSupplyLps: null, fixedExtractLps: null,
            },
          }],
        }],
      }],
    }) }
    if (url.endsWith('/rooms/30/selected-criterion') && options?.method === 'PUT') {
      selected = JSON.parse(String(options.body)).criterionId
      return { ok: true }
    }
    if (url.endsWith('/rooms/30/airflow')) return { ok: true, json: async () => selected === 'c2'
      ? { status: 'READY', supplyLps: 40, extractLps: 0 }
      : { status: 'INCOMPLETE', message: 'Select a criterion before calculating a COMPARE criteria set.' } }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Office' }))
  expect(await screen.findByText('Choose which criterion applies to this room.')).not.toBeNull()
  fireEvent.click(screen.getByRole('radio', { name: 'Fixed airflow (L/s): 40' }))
  expect(await screen.findByRole('group', { name: 'Supply airflow: 40 L/s' })).not.toBeNull()
  expect((screen.getByRole('radio', { name: 'Fixed airflow (L/s): 40' }) as HTMLInputElement).checked).toBe(true)
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30/selected-criterion',
    expect.objectContaining({ method: 'PUT', body: JSON.stringify({ criterionId: 'c2' }) }),
  )
})

test('shows project, building and floor airflow totals', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{ id: 20, name: 'Ground floor', rooms: [] }],
      }],
    }) }
    if (url === '/api/projects/1/airflow-totals') return { ok: true, json: async () => ({ supplyLps: 300, extractLps: 250, incompleteRoomCount: 2 }) }
    if (url === '/api/projects/1/buildings/10/airflow-totals') return { ok: true, json: async () => ({ supplyLps: 200, extractLps: 150, incompleteRoomCount: 0 }) }
    if (url === '/api/projects/1/buildings/10/floors/20/airflow-totals') return { ok: true, json: async () => ({ supplyLps: 100, extractLps: 50, incompleteRoomCount: 0 }) }
    if (url === '/api/projects/1/ventilation-systems') return { ok: true, json: async () => [] }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  expect(await screen.findByRole('group', { name: 'Project totals: Supply 300 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Project totals: Extract 250 L/s' })).not.toBeNull()
  expect(screen.getByText('2 rooms are not included because their airflow cannot be calculated yet.')).not.toBeNull()
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  expect(await screen.findByRole('group', { name: 'Building totals: Supply 200 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Building totals: Extract 150 L/s' })).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  expect(await screen.findByRole('group', { name: 'Floor totals: Supply 100 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'Floor totals: Extract 50 L/s' })).not.toBeNull()
})

test('creates a ventilation system, adds a room and floor to it, and shows its totals', async () => {
  const system = { id: 7, name: 'AHU-1', roomIds: [] as number[], floorIds: [] as number[], buildingIds: [] as number[] }
  let created = false
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
        }],
      }],
    }) }
    if (url === '/api/projects/1/ventilation-systems' && options?.method === 'POST') {
      created = true
      return { ok: true, status: 201, json: async () => system }
    }
    if (url === '/api/projects/1/ventilation-systems') return { ok: true, json: async () => created ? [system] : [] }
    if (url === '/api/projects/1/ventilation-systems/7' && options?.method === 'PUT') return { ok: true, status: 200, json: async () => ({}) }
    if (url === '/api/projects/1/ventilation-systems/7' && options?.method === 'DELETE') {
      return { ok: true, status: 204 }
    }
    if (url === '/api/projects/1/ventilation-systems/7/rooms/30' && options?.method === 'PUT') {
      system.roomIds = [30]
      return { ok: true, status: 204 }
    }
    if (url === '/api/projects/1/ventilation-systems/7/rooms/30' && options?.method === 'DELETE') {
      system.roomIds = []
      return { ok: true, status: 204 }
    }
    if (url === '/api/projects/1/ventilation-systems/7/airflow-totals') return { ok: true, json: async () => (
      { supplyLps: system.roomIds.length * 100, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  expect(await screen.findByText('No ventilation systems yet.')).not.toBeNull()
  expect(screen.queryByRole('textbox', { name: 'Ventilation system name' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'New ventilation system' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Ventilation system name' }), { target: { value: 'AHU-1' } })
  fireEvent.click(screen.getByRole('button', { name: 'Create ventilation system' }))
  expect(await screen.findByRole('heading', { name: 'AHU-1' })).not.toBeNull()
  expect(await screen.findByRole('group', { name: 'AHU-1 totals: Supply 0 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'AHU-1 totals: Extract 0 L/s' })).not.toBeNull()

  fireEvent.change(screen.getByRole('combobox', { name: 'Add to AHU-1' }), { target: { value: 'room:30' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add to AHU-1' }))
  expect(await screen.findByRole('group', { name: 'AHU-1 totals: Supply 100 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'AHU-1 totals: Extract 0 L/s' })).not.toBeNull()
  expect(await screen.findByRole('button', { name: 'Remove room Reception from AHU-1' })).not.toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Remove room Reception from AHU-1' }))
  expect(await screen.findByRole('group', { name: 'AHU-1 totals: Supply 0 L/s' })).not.toBeNull()
  expect(screen.getByRole('group', { name: 'AHU-1 totals: Extract 0 L/s' })).not.toBeNull()
  expect(screen.queryByRole('button', { name: 'Remove room Reception from AHU-1' })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Rename ventilation system AHU-1' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'New name' }), { target: { value: 'AHU-2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
  expect(await screen.findByRole('heading', { name: 'AHU-2' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1/ventilation-systems/7', expect.objectContaining({ method: 'PUT' }))

  fireEvent.click(screen.getByRole('button', { name: 'Delete ventilation system AHU-2' }))
  expect(screen.getByText(/rooms, floors and buildings in it are kept/)).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))
  expect(await screen.findByText('No ventilation systems yet.')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1/ventilation-systems/7', { method: 'DELETE' })
})

test('rejects invalid occupancy without sending a request', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
        }],
      }],
    }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  expect(screen.getByText('Occupancy: Not set')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Set occupancy' }))
  for (const invalid of ['0', '2.5', '']) {
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Number of people' }), { target: { value: invalid } })
    fireEvent.click(screen.getByRole('button', { name: 'Save occupancy' }))
    expect(screen.getByRole('alert').textContent).toBe('Enter a whole number of people greater than zero.')
  }
  expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('/occupancy'), expect.anything())
})

test('configures a room for extract and shows the saved setting', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
        }],
      }],
    }) }
    if (url.endsWith('/rooms/30/ventilation') && options?.method === 'PUT') return { ok: true }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  expect(screen.getByText('Ventilation: Not configured')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Set ventilation' }))
  fireEvent.change(screen.getByRole('combobox', { name: 'Ventilation mode' }), { target: { value: 'EXTRACT' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save ventilation' }))
  expect(await screen.findByText('Ventilation: Extract only')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30/ventilation',
    expect.objectContaining({ method: 'PUT', body: JSON.stringify({
      ventilationMode: 'EXTRACT', airflowBalanceMethod: null, airflowReferenceSide: null,
      airflowPercentage: null, fixedSupplyLps: null, fixedExtractLps: null,
    }) }),
  )
})

test('refreshes room airflow after changing its ventilation settings', async () => {
  let extract = 90
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{
            id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            criteriaOverride: { combination: 'SUM', criteria: [{ id: 'criterion-1', type: 'FIXED_FLOW', value: 100 }] },
            ventilationConfiguration: {
              ventilationMode: 'BOTH', airflowBalanceMethod: 'PERCENTAGE', airflowReferenceSide: 'SUPPLY',
              airflowPercentage: 90, fixedSupplyLps: null, fixedExtractLps: null,
            },
          }],
        }],
      }],
    }) }
    if (url.endsWith('/rooms/30/ventilation') && options?.method === 'PUT') {
      extract = 80
      return { ok: true }
    }
    if (url.endsWith('/rooms/30/airflow')) return { ok: true, json: async () => ({
      status: 'READY', supplyLps: 100, extractLps: extract,
    }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  expect(await screen.findByRole('group', { name: 'Extract airflow: 90 L/s' })).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Edit ventilation' }))
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Extract (% of supply)' }), { target: { value: '80' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save ventilation' }))
  expect(await screen.findByRole('group', { name: 'Extract airflow: 80 L/s' })).not.toBeNull()
})

test('shows a duplicate template name error without discarding the form', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, options?: RequestInit) =>
    options?.method === 'POST'
      ? { ok: false, status: 409 }
      : { ok: true, json: async () => [] }))
  render(<App />)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' }))
    .getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Create template' }))
  const name = screen.getByRole('textbox', { name: 'Template name' }) as HTMLInputElement
  fireEvent.change(name, { target: { value: 'Bathroom' } })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Value' }), { target: { value: '6' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
  expect((await screen.findByRole('alert')).textContent).toBe('A criteria template with this name already exists.')
  expect(name.value).toBe('Bathroom')
})

test('shows an error when projects cannot be loaded', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: false,
    status: 500,
  }))

  render(<App />)

  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toBe('Unable to load projects.')
})

test('shows project details when a project is selected', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1,
          name: 'Hospital',
          buildings: [{ id: 10, name: 'Main block', floors: [] }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)

  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))

  expect(await screen.findByText('Main block')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1')
})

test('creates a project and displays it in the list', async () => {
  const fetchMock = vi.fn(async (_url: string, options?: RequestInit) => {
    if (options?.method === 'POST') {
      return {
        ok: true,
        json: async () => ({ id: 1, name: 'New Hospital', buildings: [] }),
      }
    }
    return { ok: true, json: async () => [] }
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)

  await screen.findByText('No projects yet.')
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Project name' }), {
    target: { value: 'New Hospital' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save project' }))

  expect(await screen.findByRole('button', { name: 'New Hospital' })).not.toBeNull()
  expect(screen.queryByRole('textbox', { name: 'Project name' })).toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1')
  expect(fetchMock).toHaveBeenCalledWith('/api/projects', expect.objectContaining({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'New Hospital' }),
  }))
})

test('shows an error and keeps the name when project creation fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, options?: RequestInit) => {
    if (options?.method === 'POST') {
      return { ok: false, status: 500 }
    }
    return { ok: true, json: async () => [] }
  }))

  render(<App />)

  await screen.findByText('No projects yet.')
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))
  const nameInput = screen.getByRole('textbox', { name: 'Project name' })
  fireEvent.change(nameInput, { target: { value: 'New Hospital' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save project' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Unable to create project.')
  expect(nameInput).toHaveProperty('value', 'New Hospital')
  expect(screen.queryByRole('button', { name: 'New Hospital' })).toBeNull()
})

test('shows floors within the selected project’s buildings', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1,
          name: 'Hospital',
          buildings: [{
            id: 10,
            name: 'Main block',
            floors: [{ id: 20, name: 'Ground floor', rooms: [] }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)

  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))

  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  expect(await screen.findByText('Ground floor')).not.toBeNull()
})

test('shows rooms under their floor', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1,
          name: 'Hospital',
          buildings: [{
            id: 10,
            name: 'Main block',
            floors: [{
              id: 20,
              name: 'Ground floor',
              rooms: [{
                id: 30,
                name: 'Reception',
                areaM2: 20,
                heightM: 3,
                volumeM3: 60, volumeOverridden: false,
                criteriaTemplate: null,
                criteriaOverride: null,
                ventilationConfiguration: null,
              }],
            }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))

  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  expect(await screen.findByRole('button', { name: 'Reception' })).not.toBeNull()
})

test('creates a building in the selected project', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return { ok: true, json: async () => ({ id: 1, name: 'Hospital', buildings: [] }) }
    }
    if (url === '/api/projects/1/buildings' && options?.method === 'POST') {
      return { ok: true, json: async () => ({ id: 10, name: 'Main block', floors: [] }) }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  await screen.findAllByText('No buildings yet.')

  fireEvent.click(screen.getByRole('button', { name: 'Create building' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Building name' }), {
    target: { value: 'Main block' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save building' }))

  expect(await screen.findByRole('button', { name: 'Main block' })).not.toBeNull()
  expect(screen.queryByRole('textbox', { name: 'Building name' })).toBeNull()
  expect(within(screen.getByRole('main')).getByRole('button', { name: 'Create floor' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1/buildings', expect.objectContaining({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Main block' }),
  }))
})

test('creates a floor in a building', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1,
          name: 'Hospital',
          buildings: [{ id: 10, name: 'Main block', floors: [] }],
        }),
      }
    }
    if (url === '/api/projects/1/buildings/10/floors' && options?.method === 'POST') {
      return { ok: true, json: async () => ({ id: 20, name: 'Ground floor', rooms: [] }) }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))

  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  const building = screen.getByRole('main')
  fireEvent.click(within(building).getByRole('button', { name: 'Create floor' }))
  fireEvent.change(within(building).getByRole('textbox', { name: 'Floor name' }), {
    target: { value: 'Ground floor' },
  })
  fireEvent.click(within(building).getByRole('button', { name: 'Save floor' }))

  expect(await screen.findByRole('button', { name: 'Ground floor' })).not.toBeNull()
  expect(within(building).queryByRole('textbox', { name: 'Floor name' })).toBeNull()
  expect(within(screen.getByRole('main')).getByRole('button', { name: 'Create room' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1/buildings/10/floors', expect.objectContaining({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Ground floor' }),
  }))
})

test('expands and collapses the hierarchy beneath the selected rows', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }, { id: 2, name: 'Office' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital',
          buildings: [{ id: 10, name: 'Main block', floors: [{
            id: 20, name: 'Ground floor', rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
          }] }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)
  const project = await screen.findByRole('button', { name: 'Hospital' })
  const projectRow = project.closest('li')
  if (!projectRow) throw new Error('Project row not found')
  expect(project.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByText('Main block')).toBeNull()
  fireEvent.click(project)
  expect(project.getAttribute('aria-expanded')).toBe('true')

  const building = await within(projectRow).findByRole('button', { name: 'Main block' })
  const buildingRow = building.closest('li')
  if (!buildingRow) throw new Error('Building row not found')
  expect(within(buildingRow).queryByText('Ground floor')).toBeNull()
  fireEvent.click(building)

  const floor = within(buildingRow).getByRole('button', { name: 'Ground floor' })
  const floorRow = floor.closest('li')
  if (!floorRow) throw new Error('Floor row not found')
  expect(within(floorRow).queryByText('Reception')).toBeNull()
  fireEvent.click(floor)
  expect(within(floorRow).getByText('Reception')).not.toBeNull()
  fireEvent.click(floor)
  expect(within(floorRow).queryByText('Reception')).toBeNull()
  fireEvent.click(building)
  expect(within(buildingRow).queryByText('Ground floor')).toBeNull()
  fireEvent.click(project)
  expect(within(projectRow).queryByText('Main block')).toBeNull()
  expect(project.getAttribute('aria-expanded')).toBe('false')
})

test('shows creation forms only after their create buttons are clicked', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return { ok: true, json: async () => ({
        id: 1, name: 'Hospital', buildings: [{ id: 10, name: 'Main block', floors: [] }],
      }) }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)
  expect(screen.queryByRole('textbox', { name: 'Project name' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))
  expect(screen.getByRole('textbox', { name: 'Project name' })).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel project creation' }))
  expect(screen.queryByRole('textbox', { name: 'Project name' })).toBeNull()

  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  const building = await screen.findByRole('button', { name: 'Main block' })
  expect(screen.queryByRole('textbox', { name: 'Building name' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Create building' }))
  expect(screen.getByRole('textbox', { name: 'Building name' })).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel building creation' }))
  fireEvent.click(building)
  expect(screen.queryByRole('textbox', { name: 'Floor name' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Create floor' }))
  expect(screen.getByRole('textbox', { name: 'Floor name' })).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel floor creation' }))
  expect(screen.queryByRole('textbox', { name: 'Floor name' })).toBeNull()
})

test('allows theme selection and remembers it after reopening', () => {
  render(<App />)

  const theme = screen.getByRole('combobox', { name: 'Theme' })
  fireEvent.change(theme, { target: { value: 'dark' } })
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
  expect(localStorage.getItem('ventschedule-theme')).toBe('dark')

  cleanup()
  render(<App />)
  expect(screen.getByRole('combobox', { name: 'Theme' })).toHaveProperty('value', 'dark')
  fireEvent.change(screen.getByRole('combobox', { name: 'Theme' }), { target: { value: 'light' } })
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
  expect(localStorage.getItem('ventschedule-theme')).toBe('light')
})

test('matches device theme changes only when match device is selected', () => {
  const media = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  render(<App />)

  const theme = screen.getByRole('combobox', { name: 'Theme' })
  expect(theme).toHaveProperty('value', 'system')
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')

  media.matches = true
  act(() => { media.dispatchEvent(new Event('change')) })
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')

  fireEvent.change(theme, { target: { value: 'light' } })
  media.matches = false
  act(() => { media.dispatchEvent(new Event('change')) })
  media.matches = true
  act(() => { media.dispatchEvent(new Event('change')) })
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')

  fireEvent.change(theme, { target: { value: 'system' } })
  expect(localStorage.getItem('ventschedule-theme')).toBe('system')
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
})

test('creates a room in the selected floor', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{ id: 20, name: 'Ground floor', rooms: [] }],
          }],
        }),
      }
    }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms' && options?.method === 'POST') {
      return {
        ok: true,
        json: async () => ({
          id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
          criteriaTemplate: null, criteriaOverride: null, ventilationConfiguration: null,
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  const floor = screen.getByRole('main')
  fireEvent.click(within(floor).getByRole('button', { name: 'Create room' }))
  fireEvent.change(within(floor).getByRole('textbox', { name: 'Room name' }), {
    target: { value: 'Reception' },
  })
  fireEvent.change(within(floor).getByRole('spinbutton', { name: 'Area (m²)' }), {
    target: { value: '20' },
  })
  fireEvent.change(within(floor).getByRole('spinbutton', { name: 'Height (m)' }), {
    target: { value: '3' },
  })
  fireEvent.click(within(floor).getByRole('button', { name: 'Save room' }))

  expect(await screen.findByRole('button', { name: 'Reception' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms',
    expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Reception', areaM2: 20, heightM: 3 }),
    }),
  )
  expect(screen.getByRole('button', { name: 'Reception' }).getAttribute('aria-current')).toBe('true')
})

test('rejects a room with a non-positive area without sending a request', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{ id: 20, name: 'Ground floor', rooms: [] }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Room name' }), {
    target: { value: 'Reception' },
  })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Area (m²)' }), {
    target: { value: '0' },
  })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Height (m)' }), {
    target: { value: '3' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save room' }))

  expect(screen.getByRole('alert').textContent).toBe('Enter a room name and positive area and height.')
  expect(fetchMock).not.toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms',
    expect.anything(),
  )
})

test('keeps the room details when creation fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{ id: 20, name: 'Ground floor', rooms: [] }],
          }],
        }),
      }
    }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms' && options?.method === 'POST') {
      return { ok: false, status: 500 }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
  const name = screen.getByRole('textbox', { name: 'Room name' })
  const area = screen.getByRole('spinbutton', { name: 'Area (m²)' })
  const height = screen.getByRole('spinbutton', { name: 'Height (m)' })
  fireEvent.change(name, { target: { value: 'Reception' } })
  fireEvent.change(area, { target: { value: '20' } })
  fireEvent.change(height, { target: { value: '3' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save room' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Unable to create room.')
  expect(name).toHaveProperty('value', 'Reception')
  expect(area).toHaveProperty('value', '20')
  expect(height).toHaveProperty('value', '3')
  expect(screen.queryByText('Reception')).toBeNull()
  expect(screen.getByRole('button', { name: 'Save room' })).toHaveProperty('disabled', false)
})

test('expands a room to show its dimensions and collapses it again', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
            }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  const room = screen.getByRole('button', { name: 'Reception' })
  const roomRow = screen.getByRole('main')
  expect(within(roomRow).queryByText('Area: 20 m²')).toBeNull()

  fireEvent.click(room)
  expect(within(roomRow).getByText('Area: 20 m²')).not.toBeNull()
  expect(within(roomRow).getByText('Height: 3 m')).not.toBeNull()

})

test('shows the actual room volume returned by the API', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [
                { id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 45, volumeOverridden: true },
                { id: 31, name: 'Ward', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false },
              ],
            }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  expect(screen.queryByText('Volume: 45 m³ (manual)')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Ward' }))
  expect(screen.queryByText('Volume: 60 m³ (calculated)')).not.toBeNull()
})

test('edits a room and shows the updated details', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
            }],
          }],
        }),
      }
    }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms/30' && options?.method === 'PUT') {
      return {
        ok: true,
        json: async () => ({
          id: 30, name: 'Waiting room', areaM2: 25, heightM: 4, volumeM3: 100, volumeOverridden: false,
          criteriaTemplate: null, criteriaOverride: null, ventilationConfiguration: null,
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  const roomRow = screen.getByRole('main')
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Edit room' }))
  fireEvent.change(within(roomRow).getByRole('textbox', { name: 'Room name' }), {
    target: { value: 'Waiting room' },
  })
  fireEvent.change(within(roomRow).getByRole('spinbutton', { name: 'Area (m²)' }), {
    target: { value: '25' },
  })
  fireEvent.change(within(roomRow).getByRole('spinbutton', { name: 'Height (m)' }), {
    target: { value: '4' },
  })
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Save changes' }))

  expect(await within(roomRow).findByRole('heading', { name: 'Waiting room' })).not.toBeNull()
  expect(within(roomRow).getByText('Volume: 100 m³ (calculated)')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30',
    expect.objectContaining({
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Waiting room', areaM2: 25, heightM: 4 }),
    }),
  )
})

test('rejects a room edit with a non-positive area without sending a request', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
            }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  const roomRow = screen.getByRole('main')
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Edit room' }))
  fireEvent.change(within(roomRow).getByRole('spinbutton', { name: 'Area (m²)' }), {
    target: { value: '0' },
  })
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Save changes' }))

  expect(within(roomRow).getByRole('alert').textContent)
    .toBe('Enter a room name and positive area and height.')
  expect(fetchMock).not.toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30',
    expect.anything(),
  )
})

test('keeps the room edit form open with its values when saving fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
            }],
          }],
        }),
      }
    }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms/30' && options?.method === 'PUT') {
      return { ok: false, status: 500, json: async () => ({}) }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))
  vi.spyOn(console, 'error').mockImplementation(() => {})

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  const roomRow = screen.getByRole('main')
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Edit room' }))
  fireEvent.change(within(roomRow).getByRole('textbox', { name: 'Room name' }), {
    target: { value: 'Waiting room' },
  })
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Save changes' }))

  expect((await within(roomRow).findByRole('alert')).textContent).toBe('Unable to update room.')
  const nameInput = within(roomRow).getByRole('textbox', { name: 'Room name' }) as HTMLInputElement
  expect(nameInput.value).toBe('Waiting room')
})

test('switching on manual volume keeps dimensions optional and shows a volume input', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [{
                id: 30, name: 'Reception', areaM2: 20, heightM: 3,
                volumeM3: 60, volumeOverridden: false,
              }],
            }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  const roomRow = screen.getByRole('main')
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Edit room' }))

  expect(within(roomRow).queryByRole('spinbutton', { name: 'Volume (m³)' })).toBeNull()

  fireEvent.click(within(roomRow).getByRole('checkbox', { name: 'Set volume manually' }))

  const area = within(roomRow).getByRole('spinbutton', { name: 'Area (m²)' }) as HTMLInputElement
  const height = within(roomRow).getByRole('spinbutton', { name: 'Height (m)' }) as HTMLInputElement
  const volume = within(roomRow).getByRole('spinbutton', { name: 'Volume (m³)' }) as HTMLInputElement
  expect(area.disabled).toBe(false)
  expect(height.disabled).toBe(false)
  expect(volume.value).toBe('60')
  expect((within(roomRow).getByRole('button', { name: 'Save changes' }) as HTMLButtonElement).disabled).toBe(false)

  fireEvent.click(within(roomRow).getByRole('checkbox', { name: 'Set volume manually' }))
  expect(area.disabled).toBe(false)
  expect(height.disabled).toBe(false)
  expect(within(roomRow).queryByRole('spinbutton', { name: 'Volume (m³)' })).toBeNull()
  expect((within(roomRow).getByRole('button', { name: 'Save changes' }) as HTMLButtonElement).disabled).toBe(false)
})

test('creates a room with manual volume and no dimensions', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return { ok: true, json: async () => ({
        id: 1, name: 'Hospital', buildings: [{
          id: 10, name: 'Main block', floors: [{ id: 20, name: 'Ground floor', rooms: [] }],
        }],
      }) }
    }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms' && options?.method === 'POST') {
      return { ok: true, json: async () => ({
        id: 30, name: 'Reception', areaM2: null, heightM: null,
        volumeM3: 45, volumeOverridden: true,
      }) }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Room name' }), { target: { value: 'Reception' } })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Set volume manually' }))
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Volume (m³)' }), { target: { value: '45' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save room' }))

  fireEvent.click(await screen.findByRole('button', { name: 'Reception' }))
  expect(screen.getByText('Volume: 45 m³ (manual)')).not.toBeNull()
  expect(screen.getByText('Area: Not provided')).not.toBeNull()
  expect(screen.getByText('Height: Not provided')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ name: 'Reception', areaM2: null, heightM: null, volumeM3: 45 }),
    }),
  )

  fireEvent.click(screen.getByRole('button', { name: 'Edit room' }))
  expect((screen.getByRole('checkbox', { name: 'Set volume manually' }) as HTMLInputElement).checked).toBe(true)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Set volume manually' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(screen.getByRole('alert').textContent).toBe('Enter a room name and positive area and height.')
  expect(fetchMock).not.toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30',
    expect.anything(),
  )
})

test('saves a manual volume and displays it as manual', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [{
                id: 30, name: 'Reception', areaM2: 20, heightM: 3,
                volumeM3: 60, volumeOverridden: false,
              }],
            }],
          }],
        }),
      }
    }
    if (url === '/api/projects/1/buildings/10/floors/20/rooms/30' && options?.method === 'PUT') {
      return {
        ok: true,
        json: async () => ({
          id: 30, name: 'Reception', areaM2: 20, heightM: 3,
          volumeM3: 45, volumeOverridden: true,
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  const roomRow = screen.getByRole('main')
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Edit room' }))
  fireEvent.click(within(roomRow).getByRole('checkbox', { name: 'Set volume manually' }))
  fireEvent.change(within(roomRow).getByRole('spinbutton', { name: 'Volume (m³)' }), {
    target: { value: '45' },
  })
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Save changes' }))

  expect(await within(roomRow).findByText('Volume: 45 m³ (manual)')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30',
    expect.objectContaining({
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 45 }),
    }),
  )
})

test('rejects a non-positive manual volume without sending a request', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    }
    if (url === '/api/projects/1') {
      return {
        ok: true,
        json: async () => ({
          id: 1, name: 'Hospital', buildings: [{
            id: 10, name: 'Main block', floors: [{
              id: 20, name: 'Ground floor',
              rooms: [{
                id: 30, name: 'Reception', areaM2: 20, heightM: 3,
                volumeM3: 60, volumeOverridden: false,
              }],
            }],
          }],
        }),
      }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  const roomRow = screen.getByRole('main')
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Edit room' }))
  fireEvent.click(within(roomRow).getByRole('checkbox', { name: 'Set volume manually' }))
  fireEvent.change(within(roomRow).getByRole('spinbutton', { name: 'Volume (m³)' }), {
    target: { value: '0' },
  })
  fireEvent.click(within(roomRow).getByRole('button', { name: 'Save changes' }))

  expect(within(roomRow).getByRole('alert').textContent).toBe('Enter a positive volume.')
  expect(fetchMock).not.toHaveBeenCalledWith(
    '/api/projects/1/buildings/10/floors/20/rooms/30',
    expect.anything(),
  )
})

test('archives a project and restores it from the archived section', async () => {
  let archived = false
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') {
      return { ok: true, json: async () => (archived ? [] : [{ id: 1, name: 'Hospital' }]) }
    }
    if (url === '/api/projects?archived=true') {
      return { ok: true, json: async () => (archived ? [{ id: 1, name: 'Hospital' }] : []) }
    }
    if (url === '/api/projects/1') {
      return { ok: true, json: async () => ({ id: 1, name: 'Hospital', buildings: [] }) }
    }
    if (url === '/api/projects/1/archive' && options?.method === 'PUT') {
      archived = true
      return { ok: true, status: 204 }
    }
    if (url === '/api/projects/1/restore' && options?.method === 'PUT') {
      archived = false
      return { ok: true, status: 204 }
    }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Archive project' }))

  expect(await screen.findByText('No projects yet.')).not.toBeNull()
  expect(screen.queryByRole('button', { name: 'Hospital' })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: /Archived/ }))
  fireEvent.click(await screen.findByRole('button', { name: 'Restore Hospital' }))

  expect(await screen.findByRole('button', { name: 'Hospital' })).not.toBeNull()
  expect(screen.queryByRole('button', { name: 'Restore Hospital' })).toBeNull()
})

test('deletes a room, floor and building after confirmation', async () => {
  const deleted: string[] = []
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') {
      return { ok: true, json: async () => ({
        id: 1, name: 'Hospital', buildings: [{ id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false }],
        }] }],
      }) }
    }
    if (options?.method === 'DELETE') { deleted.push(url); return { ok: true, status: 204 } }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    if (url.endsWith('/airflow')) return { ok: true, json: async () => ({ status: 'INCOMPLETE', message: 'Set ventilation.' }) }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))

  fireEvent.click(screen.getByRole('button', { name: 'Delete room' }))
  expect(deleted).toEqual([])
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))
  await waitFor(() => expect(deleted).toEqual(['/api/projects/1/buildings/10/floors/20/rooms/30']))
  expect(await screen.findByText('No rooms yet.')).not.toBeNull()
  expect(screen.queryByRole('button', { name: 'Reception' })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Delete floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))
  await waitFor(() => expect(deleted).toContain('/api/projects/1/buildings/10/floors/20'))
  expect(await screen.findByText('No floors yet.')).not.toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Delete building' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))
  await waitFor(() => expect(deleted).toContain('/api/projects/1/buildings/10'))
  expect(await screen.findAllByText('No buildings yet.')).not.toBeNull()
})

test('deletes a project after confirmation', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1' && options?.method === 'DELETE') return { ok: true, status: 204 }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({ id: 1, name: 'Hospital', buildings: [] }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Delete project' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))

  expect(await screen.findByText('No projects yet.')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1', { method: 'DELETE' })
})

test('warns how many rooms use a template, then deletes it and unassigns them after confirmation', async () => {
  const template = {
    id: 1, name: 'Bathroom', combination: 'SUM',
    criteria: [{ id: '550e8400-e29b-41d4-a716-446655440000', type: 'AIR_CHANGES_PER_HOUR', value: 6 }],
  }
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [] }
    if (url === '/api/criteria-templates') return { ok: true, json: async () => [template] }
    if (url === '/api/criteria-templates/1/usage') return { ok: true, json: async () => ({ roomCount: 3 }) }
    if (url === '/api/criteria-templates/1?unassignRooms=true' && options?.method === 'DELETE') {
      return { ok: true, status: 204 }
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' }))
    .getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Delete template Bathroom' }))

  expect(await screen.findByText(/3 rooms use Bathroom/)).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))

  expect(await screen.findByText('No criteria templates yet.')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/criteria-templates/1?unassignRooms=true', { method: 'DELETE' })
})

test('rooms stop showing a criteria template once it has been deleted', async () => {
  const template = { id: 1, name: 'Bathroom', combination: 'SUM', criteria: [{ id: '550e8400-e29b-41d4-a716-446655440000', type: 'AIR_CHANGES_PER_HOUR', value: 6 }] }
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            criteriaTemplate: { id: 1, name: 'Bathroom' } }],
        }],
      }],
    }) }
    if (url === '/api/criteria-templates') return { ok: true, json: async () => [template] }
    if (url === '/api/criteria-templates/1/usage') return { ok: true, json: async () => ({ roomCount: 1 }) }
    if (url === '/api/criteria-templates/1?unassignRooms=true' && options?.method === 'DELETE') return { ok: true, status: 204 }
    if (url.endsWith('/airflow')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0 }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))
  expect(screen.getByText('Criteria template: Bathroom')).not.toBeNull()

  const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
  fireEvent.click(within(navigation).getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Delete template Bathroom' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm delete' }))
  expect(await screen.findByText('No criteria templates yet.')).not.toBeNull()

  fireEvent.click(within(navigation).getByRole('button', { name: 'Projects' }))
  expect(await screen.findByText('Criteria template: None assigned')).not.toBeNull()
})

test('renames a floor, building and project and shows the new names everywhere', async () => {
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{ id: 20, name: 'Ground floor', rooms: [] }],
      }],
    }) }
    if (options?.method === 'PUT') return { ok: true, status: 200, json: async () => ({}) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  const rename = async (button: string, newName: string) => {
    fireEvent.click(await screen.findByRole('button', { name: button }))
    fireEvent.change(screen.getByRole('textbox', { name: 'New name' }), { target: { value: newName } })
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(await screen.findByRole('button', { name: newName })).not.toBeNull()
  }
  const sidebar = () => screen.getByRole('complementary', { name: 'Project tree' })

  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  await rename('Rename floor', 'Lower ground')
  expect(within(sidebar()).getByRole('button', { name: 'Lower ground' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1/buildings/10/floors/20', expect.objectContaining({ method: 'PUT' }))

  fireEvent.click(within(sidebar()).getByRole('button', { name: 'Main block' }))
  await rename('Rename building', 'North block')
  expect(screen.getByRole('heading', { name: 'North block' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1/buildings/10', expect.objectContaining({ method: 'PUT' }))

  fireEvent.click(within(sidebar()).getByRole('button', { name: 'Hospital' }))
  fireEvent.click(await within(sidebar()).findByRole('button', { name: 'Hospital' }))
  await rename('Rename project', 'General Hospital')
  expect(screen.getByRole('heading', { name: 'General Hospital' })).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/projects/1', expect.objectContaining({ method: 'PUT' }))
})

test('renames a criteria template and rooms show the new name', async () => {
  const template = { id: 1, name: 'Bathroom', combination: 'SUM', criteria: [{ id: '550e8400-e29b-41d4-a716-446655440000', type: 'AIR_CHANGES_PER_HOUR', value: 6 }] }
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({
      id: 1, name: 'Hospital', buildings: [{
        id: 10, name: 'Main block', floors: [{
          id: 20, name: 'Ground floor',
          rooms: [{ id: 30, name: 'Reception', areaM2: 20, heightM: 3, volumeM3: 60, volumeOverridden: false,
            criteriaTemplate: { id: 1, name: 'Bathroom' } }],
        }],
      }],
    }) }
    if (url === '/api/criteria-templates') return { ok: true, json: async () => [template] }
    if (url === '/api/criteria-templates/1' && options?.method === 'PUT') return { ok: true, status: 200, json: async () => ({}) }
    if (url.endsWith('/airflow')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0 }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Main block' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ground floor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Reception' }))

  const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
  fireEvent.click(within(navigation).getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Rename template Bathroom' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'New name' }), { target: { value: 'WC' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
  expect(await screen.findByText('WC')).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/criteria-templates/1', expect.objectContaining({ method: 'PUT' }))

  fireEvent.click(within(navigation).getByRole('button', { name: 'Projects' }))
  expect(await screen.findByText('Criteria template: WC')).not.toBeNull()
})

test('offers an Excel export download for the open project', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/projects') return { ok: true, json: async () => [{ id: 1, name: 'Hospital' }] }
    if (url === '/api/projects/1') return { ok: true, json: async () => ({ id: 1, name: 'Hospital', buildings: [] }) }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  }))
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Hospital' }))

  const link = await screen.findByRole('link', { name: 'Export to Excel' })
  expect(link.getAttribute('href')).toBe('/api/projects/1/export')
  expect(link.hasAttribute('download')).toBe(true)
})

test('shows the signed-in email and a log out button when given them', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })))
  const onLogout = vi.fn()

  render(<App userEmail="ada@example.com" onLogout={onLogout} />)

  expect(screen.getByText('ada@example.com')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
  expect(onLogout).toHaveBeenCalledTimes(1)
  await screen.findByText('No projects yet.')
})

test('edits the criteria and combination of an existing template', async () => {
  const original = {
    id: 1, name: 'Bathroom', combination: 'SUM',
    criteria: [{ id: '550e8400-e29b-41d4-a716-446655440000', type: 'AIR_CHANGES_PER_HOUR', value: 6 }],
  }
  const edited = {
    id: 1, name: 'Bathroom', combination: 'COMPARE',
    criteria: [{ id: '550e8400-e29b-41d4-a716-446655440001', type: 'AIR_CHANGES_PER_HOUR', value: 9 }],
  }
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/projects') return { ok: true, json: async () => [] }
    if (url === '/api/criteria-templates') return { ok: true, json: async () => [original] }
    if (url === '/api/criteria-templates/1/criteria' && options?.method === 'PUT') return { ok: true, json: async () => edited }
    if (url.endsWith('/airflow-totals')) return { ok: true, json: async () => ({ supplyLps: 0, extractLps: 0, incompleteRoomCount: 0 }) }
    if (url.endsWith('/ventilation-systems')) return { ok: true, json: async () => [] }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)

  render(<App />)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' }))
    .getByRole('button', { name: 'Criteria templates' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Edit template Bathroom' }))
  fireEvent.change(screen.getByRole('combobox', { name: 'Combine criteria' }), { target: { value: 'COMPARE' } })
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Value' }), { target: { value: '9' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  expect(await screen.findByText('Compare and choose')).not.toBeNull()
  expect(screen.getByText(/: 9$/)).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledWith('/api/criteria-templates/1/criteria', expect.objectContaining({
    method: 'PUT',
    body: JSON.stringify({ name: 'Bathroom', combination: 'COMPARE', criteria: [{ type: 'AIR_CHANGES_PER_HOUR', value: 9 }] }),
  }))
})
