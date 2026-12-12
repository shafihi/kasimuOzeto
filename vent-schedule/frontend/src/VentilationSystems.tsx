import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { AirflowTotals } from './AirflowTotals'
import { DeleteButton } from './DeleteButton'
import { RenameButton } from './RenameButton'

type System = { id: number; name: string; roomIds: number[]; floorIds: number[]; buildingIds: number[] }
type Kind = 'room' | 'floor' | 'building'

export type SystemProject = {
  buildings: { id: number; name: string; floors: { id: number; name: string; rooms: { id: number; name: string }[] }[] }[]
}

type SystemsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; systems: System[] }

function isIdList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((id) => typeof id === 'number' && Number.isSafeInteger(id))
}

function isSystem(value: unknown): value is System {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'number' && Number.isSafeInteger(value.id) &&
    'name' in value && typeof value.name === 'string' &&
    'roomIds' in value && isIdList(value.roomIds) &&
    'floorIds' in value && isIdList(value.floorIds) &&
    'buildingIds' in value && isIdList(value.buildingIds)
}

function isSystemList(value: unknown): value is System[] {
  return Array.isArray(value) && value.every(isSystem)
}

function memberOptions(project: SystemProject) {
  return project.buildings.flatMap((building) => [
    { value: `building:${building.id}`, label: `Building: ${building.name}` },
    ...building.floors.flatMap((floor) => [
      { value: `floor:${floor.id}`, label: `Floor: ${building.name} / ${floor.name}` },
      ...floor.rooms.map((room) => (
        { value: `room:${room.id}`, label: `Room: ${building.name} / ${floor.name} / ${room.name}` })),
    ]),
  ])
}

function memberNames(project: SystemProject, system: System) {
  const members: { kind: Kind; id: number; name: string }[] = []
  for (const building of project.buildings) {
    if (system.buildingIds.includes(building.id)) members.push({ kind: 'building', id: building.id, name: building.name })
    for (const floor of building.floors) {
      if (system.floorIds.includes(floor.id)) members.push({ kind: 'floor', id: floor.id, name: floor.name })
      for (const room of floor.rooms) {
        if (system.roomIds.includes(room.id)) members.push({ kind: 'room', id: room.id, name: room.name })
      }
    }
  }
  return members
}

function SystemCard({ projectId, project, system, revision, onChanged, onDeleted }: {
  projectId: number
  project: SystemProject
  system: System
  revision: object
  onChanged: (system: System) => void
  onDeleted: () => void
}) {
  const [choice, setChoice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const base = `/api/projects/${projectId}/ventilation-systems/${system.id}`
  const members = memberNames(project, system)
  const taken = new Set(members.map((member) => `${member.kind}:${member.id}`))
  const options = memberOptions(project).filter((option) => !taken.has(option.value))

  async function change(kind: Kind, id: number, method: 'PUT' | 'DELETE') {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`${base}/${kind}s/${id}`, { method })
      if (!response.ok) throw new Error(`Failed to update ventilation system: ${response.status}`)
      const key = `${kind}Ids` as const
      onChanged({
        ...system,
        [key]: method === 'PUT' ? [...system[key], id] : system[key].filter((existing) => existing !== id),
      })
      setChoice('')
    } catch (requestError) {
      console.error('Unable to update ventilation system', requestError)
      setError('Unable to update the ventilation system.')
    } finally {
      setBusy(false)
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const [kind, id] = choice.split(':')
    if (kind !== 'room' && kind !== 'floor' && kind !== 'building') {
      setError('Select a building, floor or room to add.')
      return
    }
    void change(kind, Number(id), 'PUT')
  }

  return (
    <li className="card mb-3">
      <div className="card-body">
      <div className="d-flex justify-content-between align-items-start mb-2">
        <h4 className="h6 card-title mb-0">{system.name}</h4>
        <div className="d-flex flex-wrap justify-content-end align-items-start gap-2">
          <RenameButton label={`Rename ventilation system ${system.name}`} currentName={system.name} url={base}
            onRenamed={(name) => onChanged({ ...system, name })} />
          <DeleteButton label={`Delete ventilation system ${system.name}`} url={base}
            warning={`Delete ${system.name}? The rooms, floors and buildings in it are kept.`} onDeleted={onDeleted} />
        </div>
      </div>
      <AirflowTotals label={`${system.name} totals`} url={`${base}/airflow-totals`} revision={revision} />
      {members.length === 0 ? <p>No buildings, floors or rooms in this system yet.</p> : (
        <ul>
          {members.map((member) => (
            <li key={`${member.kind}:${member.id}`}>
              {member.kind[0].toUpperCase() + member.kind.slice(1)}: {member.name}{' '}
              <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy}
                aria-label={`Remove ${member.kind} ${member.name} from ${system.name}`}
                onClick={() => void change(member.kind, member.id, 'DELETE')}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      {options.length > 0 && (
        <form onSubmit={add}>
          <label htmlFor={`system-${system.id}-add`} className="form-label">Add to {system.name}</label>
          <select id={`system-${system.id}-add`} className="form-select mb-2" value={choice}
            onChange={(event) => setChoice(event.target.value)} disabled={busy}>
            <option value="">Select a building, floor or room</option>
            {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <button type="submit" className="btn btn-primary" disabled={busy} aria-label={`Add to ${system.name}`}>Add</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      </div>
    </li>
  )
}

export function VentilationSystems({ projectId, project }: { projectId: number; project: SystemProject }) {
  const [state, setState] = useState<SystemsState>({ status: 'loading' })
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const revision = useMemo(() => ({}), [project, state])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetch(`/api/projects/${projectId}/ventilation-systems`)
        if (!response.ok) throw new Error(`Failed to load ventilation systems: ${response.status}`)
        const data: unknown = await response.json()
        if (!isSystemList(data)) throw new Error('Invalid ventilation systems response')
        if (active) setState({ status: 'success', systems: data })
      } catch (requestError) {
        if (active) {
          console.error('Unable to load ventilation systems', requestError)
          setState({ status: 'error' })
        }
      }
    }
    void load()
    return () => { active = false }
  }, [projectId])

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Enter a ventilation system name.')
      return
    }
    setCreating(true)
    setError(null)
    try {
      const response = await fetch(`/api/projects/${projectId}/ventilation-systems`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      })
      if (response.status === 409) {
        setError('A ventilation system with this name already exists in this project.')
        return
      }
      if (!response.ok) throw new Error(`Failed to create ventilation system: ${response.status}`)
      const data: unknown = await response.json()
      if (!isSystem(data)) throw new Error('Invalid created ventilation system response')
      setState((current) => current.status === 'success'
        ? { status: 'success', systems: [...current.systems, data] }
        : current)
      setName('')
      setFormOpen(false)
    } catch (requestError) {
      console.error('Unable to create ventilation system', requestError)
      setError('Unable to create ventilation system.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <section aria-label="Ventilation systems" className="card mb-3">
      <div className="card-body">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="h5 mb-0">Ventilation systems</h3>
        {!formOpen && state.status === 'success' && (
          <button type="button" className="btn btn-sm btn-primary" onClick={() => setFormOpen(true)}>
            New ventilation system
          </button>
        )}
      </div>
      {state.status === 'loading' && <p>Loading ventilation systems...</p>}
      {state.status === 'error' && <p role="alert">Unable to load ventilation systems.</p>}
      {state.status === 'success' && (
        <>
          {state.systems.length === 0 ? <p>No ventilation systems yet.</p> : (
            <ul className="list-unstyled mb-3">
              {state.systems.map((system) => (
                <SystemCard key={system.id} projectId={projectId} project={project} system={system} revision={revision}
                  onChanged={(updated) => setState({
                    status: 'success',
                    systems: state.systems.map((existing) => existing.id === updated.id ? updated : existing),
                  })}
                  onDeleted={() => setState({
                    status: 'success',
                    systems: state.systems.filter((existing) => existing.id !== system.id),
                  })} />
              ))}
            </ul>
          )}
          {formOpen && <form onSubmit={create}>
            <label htmlFor="ventilation-system-name" className="form-label">Ventilation system name</label>
            <input id="ventilation-system-name" className="form-control mb-2" value={name}
              onChange={(event) => setName(event.target.value)} disabled={creating} />
            <button type="submit" className="btn btn-primary me-2" disabled={creating}>Create ventilation system</button>
            <button type="button" className="btn btn-outline-secondary" disabled={creating}
              onClick={() => { setFormOpen(false); setName(''); setError(null) }}>Cancel</button>
            {error && <p role="alert">{error}</p>}
          </form>}
        </>
      )}
      </div>
    </section>
  )
}
