import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { DeleteButton } from './DeleteButton'
import { RenameButton } from './RenameButton'

type CriterionType = 'AIR_CHANGES_PER_HOUR' | 'AIR_FLOW_PER_AREA' | 'AIR_FLOW_PER_PERSON' | 'FIXED_FLOW'
type Combination = 'SUM' | 'COMPARE'
type Criterion = { id: string; type: CriterionType; value: number }
export type CriteriaSet = { combination: Combination; criteria: Criterion[] }
type CriteriaRow = { id: number; type: CriterionType; value: string }
export type TemplateSummary = { id: number; name: string }
export type CriteriaTemplate = TemplateSummary & { combination: Combination; criteria: Criterion[] }
type TemplateState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; templates: CriteriaTemplate[] }

export const criterionLabels: Record<CriterionType, string> = {
  AIR_CHANGES_PER_HOUR: 'Air changes per hour (ACH)',
  AIR_FLOW_PER_AREA: 'Airflow per area (L/s per m²)',
  AIR_FLOW_PER_PERSON: 'Airflow per person (L/s per person)',
  FIXED_FLOW: 'Fixed airflow (L/s)',
}

function isCriterionType(value: unknown): value is CriterionType {
  return typeof value === 'string' && Object.hasOwn(criterionLabels, value)
}

export function isCriteriaSet(value: unknown): value is CriteriaSet {
  if (typeof value !== 'object' || value === null ||
      !('combination' in value) || (value.combination !== 'SUM' && value.combination !== 'COMPARE') ||
      !('criteria' in value) || !Array.isArray(value.criteria) || value.criteria.length === 0) return false
  return value.criteria.every((criterion: unknown) =>
    typeof criterion === 'object' && criterion !== null &&
    'id' in criterion && typeof criterion.id === 'string' &&
    'type' in criterion && isCriterionType(criterion.type) &&
    'value' in criterion && typeof criterion.value === 'number' &&
    Number.isFinite(criterion.value) && criterion.value > 0)
}

function isTemplate(value: unknown): value is CriteriaTemplate {
  if (typeof value !== 'object' || value === null ||
      !('id' in value) || typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0 ||
      !('name' in value) || typeof value.name !== 'string') return false
  return isCriteriaSet(value)
}

function CriteriaFields({ prefix, combination, onCombinationChange, rows, onRowsChange, disabled }: {
  prefix: string
  combination: Combination
  onCombinationChange: (value: Combination) => void
  rows: CriteriaRow[]
  onRowsChange: (rows: CriteriaRow[]) => void
  disabled: boolean
}) {
  return (
    <>
      <label htmlFor={`${prefix}-combination`} className="form-label">Combine criteria</label>
      <select id={`${prefix}-combination`} className="form-select mb-2" value={combination}
        onChange={(event) => {
          const value = event.target.value
          if (value === 'SUM' || value === 'COMPARE') onCombinationChange(value)
        }} disabled={disabled}>
        <option value="SUM">Add together</option>
        <option value="COMPARE">Compare and choose</option>
      </select>
      {combination === 'COMPARE' && <p>With this option, you choose which criterion applies on each room.</p>}
      {rows.map((row, index) => (
        <fieldset key={row.id} className="mb-3">
          <legend className="fs-6">Criterion {index + 1}</legend>
          <label htmlFor={`${prefix}-type-${row.id}`} className="form-label">Criterion type</label>
          <select id={`${prefix}-type-${row.id}`} className="form-select mb-2" value={row.type}
            onChange={(event) => {
              const type = event.target.value
              if (isCriterionType(type)) onRowsChange(rows.map((item) => item.id === row.id ? { ...item, type } : item))
            }} disabled={disabled}>
            {Object.entries(criterionLabels).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
          </select>
          <label htmlFor={`${prefix}-value-${row.id}`} className="form-label">Value</label>
          <input id={`${prefix}-value-${row.id}`} type="number" step="any" className="form-control mb-2" value={row.value}
            onChange={(event) => onRowsChange(rows.map((item) => item.id === row.id ? { ...item, value: event.target.value } : item))}
            disabled={disabled} />
          {rows.length > 1 && <button type="button" className="btn btn-outline-secondary" disabled={disabled}
            onClick={() => onRowsChange(rows.filter((item) => item.id !== row.id))}>Remove criterion {index + 1}</button>}
        </fieldset>
      ))}
      <button type="button" className="btn btn-outline-primary me-2" disabled={disabled}
        onClick={() => onRowsChange([...rows, { id: Math.max(...rows.map((row) => row.id)) + 1, type: 'AIR_CHANGES_PER_HOUR', value: '' }])}>
        Add criterion
      </button>
    </>
  )
}

function useTemplates(): [TemplateState, (templates: CriteriaTemplate[]) => void] {
  const [state, setState] = useState<TemplateState>({ status: 'loading' })

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetch('/api/criteria-templates')
        if (!response.ok) throw new Error(`Failed to load criteria templates: ${response.status}`)
        const data: unknown = await response.json()
        if (!Array.isArray(data) || !data.every(isTemplate)) throw new Error('Invalid criteria templates response')
        if (active) setState({ status: 'success', templates: data })
      } catch (error) {
        if (active) {
          console.error('Unable to load criteria templates', error)
          setState({ status: 'error' })
        }
      }
    }
    void load()
    return () => { active = false }
  }, [])

  return [state, (templates) => setState({ status: 'success', templates })]
}

export function CriteriaTemplates({ onTemplateDeleted, onTemplateRenamed, onTemplateEdited }: {
  onTemplateDeleted?: (id: number) => void
  onTemplateRenamed?: (id: number, name: string) => void
  onTemplateEdited?: (template: CriteriaTemplate) => void
}) {
  const [state, setTemplates] = useTemplates()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [combination, setCombination] = useState<Combination>('SUM')
  const [rows, setRows] = useState<CriteriaRow[]>([{ id: 1, type: 'AIR_CHANGES_PER_HOUR', value: '' }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editCombination, setEditCombination] = useState<Combination>('SUM')
  const [editRows, setEditRows] = useState<CriteriaRow[]>([])
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  function startEditing(template: CriteriaTemplate) {
    setEditingId(template.id)
    setEditName(template.name)
    setEditCombination(template.combination)
    setEditRows(template.criteria.map((criterion, index) => ({ id: index + 1, type: criterion.type, value: String(criterion.value) })))
    setEditError(null)
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.status !== 'success' || editingId === null) return
    const trimmedName = editName.trim()
    const criteria = editRows.map((row) => ({ type: row.type, value: Number(row.value) }))
    if (!trimmedName || criteria.some((criterion) => !Number.isFinite(criterion.value) || criterion.value <= 0)) {
      setEditError('Enter a template name and a positive value for each criterion.')
      return
    }
    setEditSaving(true)
    setEditError(null)
    try {
      const response = await fetch(`/api/criteria-templates/${editingId}/criteria`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName, combination: editCombination, criteria }),
      })
      if (response.status === 409) {
        setEditError('A criteria template with this name already exists.')
        return
      }
      if (!response.ok) throw new Error(`Failed to edit criteria template: ${response.status}`)
      const data: unknown = await response.json()
      if (!isTemplate(data)) throw new Error('Invalid edited criteria template response')
      setTemplates(state.templates.map((t) => t.id === data.id ? data : t))
      onTemplateEdited?.(data)
      setEditingId(null)
    } catch (requestError) {
      console.error('Unable to edit criteria template', requestError)
      setEditError('Unable to save changes.')
    } finally {
      setEditSaving(false)
    }
  }

  function reset() {
    setOpen(false)
    setName('')
    setCombination('SUM')
    setRows([{ id: 1, type: 'AIR_CHANGES_PER_HOUR', value: '' }])
    setError(null)
  }

  async function createTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    const criteria = rows.map((row) => ({ type: row.type, value: Number(row.value) }))
    if (!trimmedName || criteria.some((criterion) => !Number.isFinite(criterion.value) || criterion.value <= 0)) {
      setError('Enter a template name and a positive value for each criterion.')
      return
    }
    if (state.status !== 'success') {
      setError('Templates must be loaded before creating a template.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/criteria-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName, combination, criteria }),
      })
      if (response.status === 409) {
        setError('A criteria template with this name already exists.')
        return
      }
      if (!response.ok) throw new Error(`Failed to create criteria template: ${response.status}`)
      const data: unknown = await response.json()
      if (!isTemplate(data)) throw new Error('Invalid created criteria template response')
      setTemplates([...state.templates, data])
      reset()
    } catch (requestError) {
      console.error('Unable to create criteria template', requestError)
      setError('Unable to create criteria template.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <h2>Criteria templates</h2>
      {state.status === 'loading' && <p>Loading criteria templates...</p>}
      {state.status === 'error' && <p role="alert">Unable to load criteria templates.</p>}
      {state.status === 'success' && (
        <>
          {!open ? (
            <button type="button" className="btn btn-primary mb-3" onClick={() => setOpen(true)}>Create template</button>
          ) : (
            <form onSubmit={createTemplate} className="mb-4" noValidate>
              <label htmlFor="template-name" className="form-label">Template name</label>
              <input id="template-name" className="form-control mb-2" value={name}
                onChange={(event) => setName(event.target.value)} disabled={saving} />
              <CriteriaFields prefix="template" combination={combination} onCombinationChange={setCombination}
                rows={rows} onRowsChange={setRows} disabled={saving} />
              <button type="submit" className="btn btn-primary me-2" disabled={saving}>{saving ? 'Saving...' : 'Save template'}</button>
              <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={reset}>Cancel template creation</button>
              {error && <p role="alert">{error}</p>}
            </form>
          )}
          {state.templates.length === 0 ? <p>No criteria templates yet.</p> : (
            <ul className="list-group">
              {state.templates.map((template) => (
                <li key={template.id} className="list-group-item">
                  {editingId === template.id ? (
                    <form onSubmit={saveEdit} noValidate>
                      <label htmlFor="edit-template-name" className="form-label">Template name</label>
                      <input id="edit-template-name" className="form-control mb-2" value={editName}
                        onChange={(event) => setEditName(event.target.value)} disabled={editSaving} />
                      <CriteriaFields prefix="edit-template" combination={editCombination} onCombinationChange={setEditCombination}
                        rows={editRows} onRowsChange={setEditRows} disabled={editSaving} />
                      <div className="mt-2">
                        <button type="submit" className="btn btn-primary me-2" disabled={editSaving}>{editSaving ? 'Saving...' : 'Save changes'}</button>
                        <button type="button" className="btn btn-outline-secondary" disabled={editSaving}
                          onClick={() => setEditingId(null)}>Cancel editing</button>
                      </div>
                      {editError && <p role="alert">{editError}</p>}
                    </form>
                  ) : (<>
                  <strong>{template.name}</strong>
                  <p className="mb-1">{template.combination === 'SUM' ? 'Add together' : 'Compare and choose'}</p>
                  <ul>{template.criteria.map((criterion) => (
                    <li key={criterion.id}>{criterionLabels[criterion.type]}: {criterion.value}</li>
                  ))}</ul>
                  <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => startEditing(template)}>
                    Edit template {template.name}
                  </button>{' '}
                  <RenameButton label={`Rename template ${template.name}`} currentName={template.name}
                    url={`/api/criteria-templates/${template.id}`}
                    onRenamed={(name) => {
                      setTemplates(state.templates.map((t) => t.id === template.id ? { ...t, name } : t))
                      onTemplateRenamed?.(template.id, name)
                    }} />{' '}
                  <DeleteButton label={`Delete template ${template.name}`}
                    url={`/api/criteria-templates/${template.id}?unassignRooms=true`}
                    loadWarning={async () => {
                      const response = await fetch(`/api/criteria-templates/${template.id}/usage`)
                      if (!response.ok) throw new Error('usage failed')
                      const { roomCount } = await response.json() as { roomCount: number }
                      if (roomCount === 0) return `No rooms use ${template.name}. Delete this template?`
                      const rooms = roomCount === 1 ? '1 room uses' : `${roomCount} rooms use`
                      return `${rooms} ${template.name}. Deleting it will unassign ${roomCount === 1 ? 'that room' : 'those rooms'}.`
                    }}
                    onDeleted={() => {
                      setTemplates(state.templates.filter((t) => t.id !== template.id))
                      onTemplateDeleted?.(template.id)
                    }} />
                  </>)}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}

export function AssignCriteriaTemplate({ roomId, url, current, onAssigned }: {
  roomId: number
  url: string
  current: TemplateSummary | null
  onAssigned: (template: TemplateSummary) => void | Promise<void>
}) {
  const [state] = useTemplates()
  const [selectedId, setSelectedId] = useState(current ? String(current.id) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.status !== 'success') return
    const selected = state.templates.find((template) => String(template.id) === selectedId)
    if (!selected) {
      setError('Select a criteria template.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ criteriaTemplateId: selected.id }),
      })
      if (!response.ok) throw new Error(`Failed to assign criteria template: ${response.status}`)
      await onAssigned({ id: selected.id, name: selected.name })
    } catch (requestError) {
      console.error('Unable to assign criteria template', requestError)
      setError('Unable to assign criteria template.')
    } finally {
      setSaving(false)
    }
  }

  if (state.status === 'loading') return <p>Loading criteria templates...</p>
  if (state.status === 'error') return <p role="alert">Unable to load criteria templates.</p>
  if (state.templates.length === 0) return <p>No criteria templates yet. Create one in Criteria templates.</p>
  return (
    <form onSubmit={assign} className="mt-2">
      <label htmlFor={`room-template-${roomId}`} className="form-label">Criteria template</label>
      <select id={`room-template-${roomId}`} className="form-select mb-2" value={selectedId}
        onChange={(event) => setSelectedId(event.target.value)} disabled={saving}>
        <option value="">Select a template</option>
        {state.templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
      </select>
      {state.templates.find((template) => String(template.id) === selectedId)?.combination === 'COMPARE' &&
        <p>With this option, you choose which criterion applies on each room.</p>}
      <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Assigning...' : 'Assign template'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

export function RoomCriteria({ roomId, url, current, hasTemplate, onSaved, onCleared, onCancel }: {
  roomId: number
  url: string
  current: CriteriaSet | null
  hasTemplate: boolean
  onSaved: () => Promise<void>
  onCleared: () => void | Promise<void>
  onCancel: () => void
}) {
  const [combination, setCombination] = useState<Combination>(current?.combination ?? 'SUM')
  const [rows, setRows] = useState<CriteriaRow[]>(current
    ? current.criteria.map((criterion, index) => ({ id: index + 1, type: criterion.type, value: String(criterion.value) }))
    : [{ id: 1, type: 'AIR_CHANGES_PER_HOUR', value: '' }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const criteria = rows.map((row) => ({ type: row.type, value: Number(row.value) }))
    if (criteria.some((criterion) => !Number.isFinite(criterion.value) || criterion.value <= 0)) {
      setError('Enter a positive value for each criterion.')
      return
    }
    setSaving(true)
    setError(null)
    let saved = false
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ combination, criteria }),
      })
      if (!response.ok) throw new Error(`Failed to save room criteria: ${response.status}`)
      saved = true
      await onSaved()
    } catch (requestError) {
      console.error('Unable to save or refresh room criteria', requestError)
      setError(saved ? 'Criteria saved, but could not be refreshed. Reopen this project.' : 'Unable to save room criteria.')
    } finally {
      setSaving(false)
    }
  }

  async function clear() {
    setSaving(true)
    setError(null)
    try {
      const response = await fetch(url, { method: 'DELETE' })
      if (!response.ok) throw new Error(`Failed to remove room criteria: ${response.status}`)
      await onCleared()
    } catch (requestError) {
      console.error('Unable to remove room criteria', requestError)
      setError('Unable to remove room criteria.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="mt-2" noValidate>
      <h4 className="h6">Room-specific criteria</h4>
      <p>These criteria apply only to this room{hasTemplate ? ' and override its assigned template' : ''}.</p>
      <CriteriaFields prefix={`room-${roomId}-criteria`} combination={combination}
        onCombinationChange={setCombination} rows={rows} onRowsChange={setRows} disabled={saving} />
      <button type="submit" className="btn btn-primary me-2" disabled={saving}>{saving ? 'Saving...' : 'Save room criteria'}</button>
      <button type="button" className="btn btn-outline-secondary me-2" disabled={saving} onClick={onCancel}>Cancel room criteria</button>
      {current && <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={clear}>
        {hasTemplate ? 'Use assigned template' : 'Remove room-specific criteria'}
      </button>}
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
