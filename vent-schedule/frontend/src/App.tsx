import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AssignCriteriaTemplate, CriteriaTemplates, RoomCriteria, criterionLabels, isCriteriaSet } from './CriteriaTemplates'
import type { CriteriaSet, CriteriaTemplate, TemplateSummary } from './CriteriaTemplates'
import { RoomVentilation, describeVentilation, isVentilationConfiguration } from './RoomVentilation'
import type { VentilationConfiguration } from './RoomVentilation'
import { RoomAirflow } from './RoomAirflow'
import { DeleteButton } from './DeleteButton'
import { RenameButton } from './RenameButton'
import { AirflowTotals } from './AirflowTotals'
import { VentilationSystems } from './VentilationSystems'
import { CriterionSelection } from './CriterionSelection'
import { RoomOccupancy, describeOccupancy } from './RoomOccupancy'

type Theme = 'light' | 'dark' | 'system'

function isTheme(value: string | null): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system'
}

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem('ventschedule-theme')
    if (saved === null) return 'system'
    if (isTheme(saved)) return saved
    console.warn('Invalid saved theme preference:', saved)
  } catch (error) {
    console.warn('Unable to read theme preference', error)
  }
  return 'system'
}

type Project = {
  id: number
  name: string
}

type ProjectListState =
  | { status: 'loading' }
  | { status: 'success'; projects: Project[] }
  | { status: 'error' }

type Room = {
  id: number
  name: string
  areaM2: number | null
  heightM: number | null
  volumeM3: number
  volumeOverridden: boolean
  numberOfPeople?: number | null
  criteriaTemplate?: TemplateSummary | null
  criteriaOverride?: CriteriaSet | null
  ventilationConfiguration?: VentilationConfiguration | null
  effectiveCriteria?: CriteriaSet | null
  selectedCriterionId?: string | null
}

type Floor = {
  id: number
  name: string
  rooms: Room[]
}

type Building = {
  id: number
  name: string
  floors: Floor[]
}

type ProjectDetails = Project & {
  buildings: Building[]
}

type Selection =
  | { kind: 'building'; buildingId: number }
  | { kind: 'floor'; buildingId: number; floorId: number }
  | { kind: 'room'; buildingId: number; floorId: number; roomId: number }

type ProjectDetailsState =
  | { status: 'loading' }
  | { status: 'success'; project: ProjectDetails }
  | { status: 'error' }

function isProject(value: unknown): value is Project {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'number' && Number.isSafeInteger(value.id) &&
    'name' in value && typeof value.name === 'string'
}

function isRoom(value: unknown): value is Room {
  return isProject(value) &&
    'areaM2' in value && (value.areaM2 === null || (typeof value.areaM2 === 'number' && Number.isFinite(value.areaM2) && value.areaM2 > 0)) &&
    'heightM' in value && (value.heightM === null || (typeof value.heightM === 'number' && Number.isFinite(value.heightM) && value.heightM > 0)) &&
    'volumeM3' in value && typeof value.volumeM3 === 'number' && Number.isFinite(value.volumeM3) && value.volumeM3 > 0 &&
    'volumeOverridden' in value && typeof value.volumeOverridden === 'boolean' &&
    (!('numberOfPeople' in value) || value.numberOfPeople === null ||
      (typeof value.numberOfPeople === 'number' && Number.isSafeInteger(value.numberOfPeople) && value.numberOfPeople > 0)) &&
    (!('criteriaTemplate' in value) || value.criteriaTemplate === null || isProject(value.criteriaTemplate)) &&
    (!('criteriaOverride' in value) || value.criteriaOverride === null || isCriteriaSet(value.criteriaOverride)) &&
    (!('effectiveCriteria' in value) || value.effectiveCriteria === null || isCriteriaSet(value.effectiveCriteria)) &&
    (!('selectedCriterionId' in value) || value.selectedCriterionId === null || typeof value.selectedCriterionId === 'string') &&
    (!('ventilationConfiguration' in value) || value.ventilationConfiguration === null ||
      isVentilationConfiguration(value.ventilationConfiguration)) &&
    (value.volumeOverridden || (value.areaM2 !== null && value.heightM !== null))
}

function validateRoomInputs(name: string, area: number | null, height: number | null, volume: number | null): string | null {
  if (!name || (area !== null && (!Number.isFinite(area) || area <= 0)) ||
      (height !== null && (!Number.isFinite(height) || height <= 0)) ||
      (volume === null && (area === null || height === null))) {
    return 'Enter a room name and positive area and height.'
  }
  if (volume !== null && (!Number.isFinite(volume) || volume <= 0)) {
    return 'Enter a positive volume.'
  }
  return null
}

function optionalNumber(value: string): number | null {
  return value.trim() === '' ? null : Number(value)
}

function isFloor(value: unknown): value is Floor {
  return isProject(value) && 'rooms' in value &&
    Array.isArray(value.rooms) && value.rooms.every(isRoom)
}

function isBuilding(value: unknown): value is Building {
  return isProject(value) && 'floors' in value &&
    Array.isArray(value.floors) && value.floors.every(isFloor)
}

function isProjectDetails(value: unknown): value is ProjectDetails {
  return isProject(value) && 'buildings' in value &&
    Array.isArray(value.buildings) && value.buildings.every(isBuilding)
}

function RoomCreationForm({ projectId, buildingId, floorId, busy, onCreated, onBusyChange }: {
  projectId: number
  buildingId: number
  floorId: number
  busy: boolean
  onCreated: (room: Room) => void
  onBusyChange: (busy: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [area, setArea] = useState('')
  const [height, setHeight] = useState('')
  const [manualVolume, setManualVolume] = useState(false)
  const [volume, setVolume] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setOpen(false)
    setName('')
    setArea('')
    setHeight('')
    setManualVolume(false)
    setVolume('')
    setError(null)
  }

  async function createRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    const areaM2 = optionalNumber(area)
    const heightM = optionalNumber(height)
    const volumeM3 = manualVolume ? Number(volume) : null
    const validationError = validateRoomInputs(trimmedName, areaM2, heightM, volumeM3)
    if (validationError) {
      setError(validationError)
      return
    }

    setCreating(true)
    onBusyChange(true)
    setError(null)
    try {
      const response = await fetch(`/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName, areaM2, heightM, ...(manualVolume ? { volumeM3 } : {}) }),
      })
      if (response.status === 409) {
        setError('A room with this name already exists on this floor.')
        return
      }
      if (!response.ok) {
        throw new Error(`Failed to create room: ${response.status}`)
      }

      const data: unknown = await response.json()
      if (!isRoom(data)) {
        throw new Error('Invalid created room response')
      }

      onCreated(data)
      reset()
    } catch (requestError) {
      console.error('Unable to create room', requestError)
      setError('Unable to create room.')
    } finally {
      setCreating(false)
      onBusyChange(false)
    }
  }

  if (!open) {
    return <button type="button" className="btn btn-primary mt-2" disabled={busy} onClick={() => setOpen(true)}>Create room</button>
  }

  return (
    <form onSubmit={createRoom} className="my-2" noValidate>
      <label htmlFor={`room-name-${floorId}`} className="form-label">Room name</label>
      <input id={`room-name-${floorId}`} className="form-control mb-2" value={name}
        onChange={(event) => setName(event.target.value)} disabled={busy} />
      <label htmlFor={`room-area-${floorId}`} className="form-label">Area (m²)</label>
      <input id={`room-area-${floorId}`} type="number" step="any" className="form-control mb-2" value={area}
        onChange={(event) => setArea(event.target.value)} disabled={busy} />
      <label htmlFor={`room-height-${floorId}`} className="form-label">Height (m)</label>
      <input id={`room-height-${floorId}`} type="number" step="any" className="form-control mb-2" value={height}
        onChange={(event) => setHeight(event.target.value)} disabled={busy} />
      <div className="form-check mb-2">
        <input id={`room-manual-volume-${floorId}`} type="checkbox" className="form-check-input"
          checked={manualVolume} onChange={(event) => setManualVolume(event.target.checked)} disabled={busy} />
        <label htmlFor={`room-manual-volume-${floorId}`} className="form-check-label">Set volume manually</label>
      </div>
      {manualVolume && (
        <>
          <p>Area and height are optional when entering volume manually.</p>
          <label htmlFor={`room-volume-${floorId}`} className="form-label">Volume (m³)</label>
          <input id={`room-volume-${floorId}`} type="number" step="any" className="form-control mb-2" value={volume}
            onChange={(event) => setVolume(event.target.value)} disabled={busy} />
        </>
      )}
      <button type="submit" className="btn btn-primary me-2" disabled={busy}>
        {creating ? 'Creating...' : 'Save room'}
      </button>
      <button type="button" className="btn btn-outline-secondary" onClick={reset} disabled={busy}>
        Cancel room creation
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

function RoomDetails({ projectId, buildingId, floorId, room, onUpdated }: {
  projectId: number
  buildingId: number
  floorId: number
  room: Room
  onUpdated: (update: (room: Room) => Room) => void
}) {
  const [editing, setEditing] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [editingCriteria, setEditingCriteria] = useState(false)
  const [editingVentilation, setEditingVentilation] = useState(false)
  const [editingOccupancy, setEditingOccupancy] = useState(false)
  const [name, setName] = useState(room.name)
  const [area, setArea] = useState(room.areaM2 === null ? '' : String(room.areaM2))
  const [height, setHeight] = useState(room.heightM === null ? '' : String(room.heightM))
  const [manualVolume, setManualVolume] = useState(room.volumeOverridden)
  const [volume, setVolume] = useState(String(room.volumeM3))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function refreshRoom() {
    const response = await fetch(`/api/projects/${projectId}`)
    if (!response.ok) throw new Error(`Failed to refresh project: ${response.status}`)
    const data: unknown = await response.json()
    if (!isProjectDetails(data) || data.id !== projectId) throw new Error('Invalid project details response')
    const updated = data.buildings.find((item) => item.id === buildingId)
      ?.floors.find((item) => item.id === floorId)?.rooms.find((item) => item.id === room.id)
    if (!updated) throw new Error('Updated room not found in project')
    onUpdated(() => updated)
  }

  async function saveRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    const areaM2 = optionalNumber(area)
    const heightM = optionalNumber(height)
    const volumeM3 = manualVolume ? Number(volume) : null
    const validationError = validateRoomInputs(trimmedName, areaM2, heightM, volumeM3)
    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)
    setError(null)
    try {
      const response = await fetch(
        `/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms/${room.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: trimmedName, areaM2, heightM,
            ...(manualVolume ? { volumeM3 } : {}),
          }),
        },
      )
      if (response.status === 409) {
        setError('A room with this name already exists on this floor.')
        return
      }
      if (!response.ok) {
        throw new Error(`Failed to update room: ${response.status}`)
      }

      const data: unknown = await response.json()
      if (!isRoom(data)) {
        throw new Error('Invalid updated room response')
      }

      onUpdated(() => data)
      setName(data.name)
      setArea(data.areaM2 === null ? '' : String(data.areaM2))
      setHeight(data.heightM === null ? '' : String(data.heightM))
      setManualVolume(data.volumeOverridden)
      setVolume(String(data.volumeM3))
      setEditing(false)
    } catch (requestError) {
      console.error('Unable to update room', requestError)
      setError('Unable to update room.')
    } finally {
      setSaving(false)
    }
  }

  if (!editing) {
    return (
      <div className="mt-2">
        <div className="mb-4">
          <RoomAirflow
            url={`/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms/${room.id}/airflow`}
            revision={room} ventilation={room.ventilationConfiguration ?? null}
            hasCriteria={room.criteriaOverride != null || room.criteriaTemplate != null} />
        </div>
        <div className="row g-3">
          <div className="col-12 col-xl-6">
            <section className="card h-100"><div className="card-body">
              <h3 className="h6 text-uppercase text-body-secondary">Dimensions</h3>
              <p className="mb-1">Area: {room.areaM2 === null ? 'Not provided' : `${room.areaM2} m²`}</p>
              <p className="mb-1">Height: {room.heightM === null ? 'Not provided' : `${room.heightM} m`}</p>
              <p>Volume: {room.volumeM3} m³ ({room.volumeOverridden ? 'manual' : 'calculated'})</p>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditing(true)}>Edit room</button>
            </div></section>
          </div>
          <div className="col-12 col-xl-6">
            <section className="card h-100"><div className="card-body">
              <h3 className="h6 text-uppercase text-body-secondary">Ventilation</h3>
              <p>Ventilation: {describeVentilation(room.ventilationConfiguration ?? null)}</p>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditingVentilation(true)} disabled={editingVentilation}>
                {room.ventilationConfiguration ? 'Edit ventilation' : 'Set ventilation'}
              </button>
            {editingVentilation && (
              <RoomVentilation roomId={room.id}
                url={`/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms/${room.id}/ventilation`}
                current={room.ventilationConfiguration ?? null}
                onSaved={(configuration) => {
                  onUpdated((current) => ({ ...current, ventilationConfiguration: configuration }))
                  setEditingVentilation(false)
                }}
                onCancel={() => setEditingVentilation(false)} />
            )}
            </div></section>
          </div>
          <div className="col-12 col-xl-6">
            <section className="card h-100"><div className="card-body">
              <h3 className="h6 text-uppercase text-body-secondary">Occupancy</h3>
              <p>Occupancy: {describeOccupancy(room.numberOfPeople ?? null)}</p>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditingOccupancy(true)} disabled={editingOccupancy}>
                {room.numberOfPeople == null ? 'Set occupancy' : 'Edit occupancy'}
              </button>
            {editingOccupancy && (
              <RoomOccupancy roomId={room.id}
                url={`/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms/${room.id}/occupancy`}
                current={room.numberOfPeople ?? null}
                onSaved={(numberOfPeople) => {
                  onUpdated((current) => ({ ...current, numberOfPeople }))
                  setEditingOccupancy(false)
                }}
                onCancel={() => setEditingOccupancy(false)} />
            )}
            </div></section>
          </div>
          <div className="col-12 col-xl-6">
            <section className="card h-100"><div className="card-body">
              <h3 className="h6 text-uppercase text-body-secondary">Criteria</h3>
              <p className="mb-1">Criteria template: {room.criteriaTemplate?.name ?? 'None assigned'}</p>
            {room.effectiveCriteria?.combination === 'COMPARE' && (
              <CriterionSelection roomId={room.id}
                url={`/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms/${room.id}/selected-criterion`}
                criteriaSet={room.effectiveCriteria} selectedId={room.selectedCriterionId ?? null}
                onSelected={(criterionId) => onUpdated((current) => ({ ...current, selectedCriterionId: criterionId }))} />
            )}
            {room.criteriaOverride != null && <p>{room.criteriaTemplate
              ? 'Room-specific criteria override the assigned template.'
              : 'This room uses room-specific criteria.'}</p>}
            {room.criteriaOverride && (
              <>
                <p>{room.criteriaOverride.combination === 'SUM' ? 'Add together' : 'Compare and choose'}</p>
                <ul>{room.criteriaOverride.criteria.map((criterion) => (
                  <li key={criterion.id}>{criterionLabels[criterion.type]}: {criterion.value}</li>
                ))}</ul>
              </>
            )}
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setAssigning((current) => !current)}>
                  {assigning ? 'Close template assignment' : 'Choose criteria template'}
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditingCriteria(true)} disabled={editingCriteria}>
                  {room.criteriaOverride ? 'Edit room criteria' : 'Set room-specific criteria'}
                </button>
              </div>
            {assigning && (
              <AssignCriteriaTemplate roomId={room.id}
                url={`/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms/${room.id}/criteria-template`}
                current={room.criteriaTemplate ?? null}
                onAssigned={async () => {
                  await refreshRoom()
                  setAssigning(false)
                }} />
            )}
            {editingCriteria && (
              <RoomCriteria roomId={room.id}
                url={`/api/projects/${projectId}/buildings/${buildingId}/floors/${floorId}/rooms/${room.id}/criteria-override`}
                current={room.criteriaOverride ?? null} hasTemplate={room.criteriaTemplate != null}
                onSaved={async () => {
                  await refreshRoom()
                  setEditingCriteria(false)
                }}
                onCleared={async () => {
                  await refreshRoom()
                  setEditingCriteria(false)
                }}
                onCancel={() => setEditingCriteria(false)} />
            )}
            </div></section>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={saveRoom} className="mt-2" noValidate>
      <label htmlFor={`edit-room-name-${room.id}`} className="form-label">Room name</label>
      <input id={`edit-room-name-${room.id}`} className="form-control mb-2" value={name}
        onChange={(event) => setName(event.target.value)} disabled={saving} />
      <label htmlFor={`edit-room-area-${room.id}`} className="form-label">Area (m²)</label>
      <input id={`edit-room-area-${room.id}`} type="number" step="any" className="form-control mb-2" value={area}
        onChange={(event) => setArea(event.target.value)} disabled={saving} />
      <label htmlFor={`edit-room-height-${room.id}`} className="form-label">Height (m)</label>
      <input id={`edit-room-height-${room.id}`} type="number" step="any" className="form-control mb-2" value={height}
        onChange={(event) => setHeight(event.target.value)} disabled={saving} />
      <div className="form-check mb-2">
        <input id={`edit-room-manual-volume-${room.id}`} type="checkbox" className="form-check-input"
          checked={manualVolume} onChange={(event) => setManualVolume(event.target.checked)} disabled={saving} />
        <label htmlFor={`edit-room-manual-volume-${room.id}`} className="form-check-label">Set volume manually</label>
      </div>
      {manualVolume && (
        <>
          <p>Area and height are optional when entering volume manually.</p>
          <label htmlFor={`edit-room-volume-${room.id}`} className="form-label">Volume (m³)</label>
          <input id={`edit-room-volume-${room.id}`} type="number" step="any" className="form-control mb-2" value={volume}
            onChange={(event) => setVolume(event.target.value)} disabled={saving} />
        </>
      )}
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : 'Save changes'}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

function App({ userEmail, onLogout }: { userEmail?: string; onLogout?: () => void }) {
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [section, setSection] = useState<'projects' | 'criteria'>('projects')
  const [projectList, setProjectList] = useState<ProjectListState>({ status: 'loading' })
  const [showArchived, setShowArchived] = useState(false)
  const [archivedProjects, setArchivedProjects] = useState<Project[] | null>(null)
  const [archiveError, setArchiveError] = useState<string | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null)
  const [projectDetails, setProjectDetails] = useState<ProjectDetailsState | null>(null)
  const [projectName, setProjectName] = useState('')
  const [creatingProject, setCreatingProject] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [buildingName, setBuildingName] = useState('')
  const [creatingBuilding, setCreatingBuilding] = useState(false)
  const [buildingError, setBuildingError] = useState<string | null>(null)
  const [floorNames, setFloorNames] = useState<Record<number, string>>({})
  const [creatingFloor, setCreatingFloor] = useState<number | null>(null)
  const [floorError, setFloorError] = useState<{ buildingId: number; message: string } | null>(null)
  const [creatingRoom, setCreatingRoom] = useState(false)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [showBuildingForm, setShowBuildingForm] = useState(false)
  const [floorFormBuildingId, setFloorFormBuildingId] = useState<number | null>(null)
  const [expandedBuildings, setExpandedBuildings] = useState<Set<number>>(new Set())
  const [expandedFloors, setExpandedFloors] = useState<Set<number>>(new Set())
  const [selection, setSelection] = useState<Selection | null>(null)

  useEffect(() => {
    const deviceTheme = window.matchMedia('(prefers-color-scheme: dark)')
    function applyTheme() {
      document.documentElement.setAttribute(
        'data-bs-theme',
        theme === 'system' ? (deviceTheme.matches ? 'dark' : 'light') : theme,
      )
    }

    applyTheme()
    if (theme === 'system') {
      deviceTheme.addEventListener('change', applyTheme)
      return () => deviceTheme.removeEventListener('change', applyTheme)
    }
  }, [theme])

  function changeTheme(value: string) {
    if (!isTheme(value)) {
      console.error('Invalid theme selection:', value)
      return
    }
    setTheme(value)
    try {
      localStorage.setItem('ventschedule-theme', value)
    } catch (error) {
      console.warn('Unable to save theme preference', error)
    }
  }

  useEffect(() => {
    let active = true

    async function loadProjects() {
      try {
        const response = await fetch('/api/projects')
        if (!response.ok) {
          throw new Error(`Failed to load projects: ${response.status}`)
        }

        const data: unknown = await response.json()
        if (!Array.isArray(data) || !data.every(isProject)) {
          throw new Error('Invalid project list response')
        }

        if (active) {
          setProjectList({ status: 'success', projects: data })
        }
      } catch (error) {
        if (active) {
          console.error('Unable to load projects', error)
          setProjectList({ status: 'error' })
        }
      }
    }

    void loadProjects()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (selectedProjectId === null) return

    let active = true
    setProjectDetails({ status: 'loading' })

    async function loadProject() {
      try {
        const response = await fetch(`/api/projects/${selectedProjectId}`)
        if (!response.ok) {
          throw new Error(`Failed to load project: ${response.status}`)
        }

        const data: unknown = await response.json()
        if (!isProjectDetails(data) || data.id !== selectedProjectId) {
          throw new Error('Invalid project details response')
        }

        if (active) {
          setProjectDetails({ status: 'success', project: data })
        }
      } catch (error) {
        if (active) {
          console.error('Unable to load project details', error)
          setProjectDetails({ status: 'error' })
        }
      }
    }

    void loadProject()
    return () => {
      active = false
    }
  }, [selectedProjectId])

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = projectName.trim()
    if (!name) {
      setCreateError('Enter a project name.')
      return
    }

    setCreatingProject(true)
    setCreateError(null)
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (response.status === 409) {
        setCreateError('A project with this name already exists.')
        return
      }
      if (!response.ok) {
        throw new Error(`Failed to create project: ${response.status}`)
      }

      const data: unknown = await response.json()
      if (!isProject(data)) {
        throw new Error('Invalid created project response')
      }

      setProjectList((current) => current.status === 'success'
        ? { status: 'success', projects: [...current.projects, data] }
        : current)
      setProjectName('')
      setShowProjectForm(false)
      selectProject(data.id)
    } catch (error) {
      console.error('Unable to create project', error)
      setCreateError('Unable to create project.')
    } finally {
      setCreatingProject(false)
    }
  }

  async function createBuilding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (projectDetails?.status !== 'success') return

    const name = buildingName.trim()
    if (!name) {
      setBuildingError('Enter a building name.')
      return
    }

    const projectId = projectDetails.project.id
    setCreatingBuilding(true)
    setBuildingError(null)
    try {
      const response = await fetch(`/api/projects/${projectId}/buildings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (response.status === 409) {
        setBuildingError('A building with this name already exists in this project.')
        return
      }
      if (!response.ok) {
        throw new Error(`Failed to create building: ${response.status}`)
      }

      const data: unknown = await response.json()
      if (!isBuilding(data)) {
        throw new Error('Invalid created building response')
      }

      setProjectDetails((current) => current?.status === 'success' && current.project.id === projectId
        ? { status: 'success', project: { ...current.project, buildings: [...current.project.buildings, data] } }
        : current)
      setBuildingName('')
      setShowBuildingForm(false)
      setExpandedBuildings((current) => new Set(current).add(data.id))
      setSelection({ kind: 'building', buildingId: data.id })
    } catch (error) {
      console.error('Unable to create building', error)
      setBuildingError('Unable to create building.')
    } finally {
      setCreatingBuilding(false)
    }
  }

  async function createFloor(event: FormEvent<HTMLFormElement>, buildingId: number) {
    event.preventDefault()
    if (projectDetails?.status !== 'success') return

    const name = (floorNames[buildingId] ?? '').trim()
    if (!name) {
      setFloorError({ buildingId, message: 'Enter a floor name.' })
      return
    }

    const projectId = projectDetails.project.id
    setCreatingFloor(buildingId)
    setFloorError(null)
    try {
      const response = await fetch(`/api/projects/${projectId}/buildings/${buildingId}/floors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (response.status === 409) {
        setFloorError({ buildingId, message: 'A floor with this name already exists in this building.' })
        return
      }
      if (!response.ok) {
        throw new Error(`Failed to create floor: ${response.status}`)
      }

      const data: unknown = await response.json()
      if (!isFloor(data)) {
        throw new Error('Invalid created floor response')
      }

      setProjectDetails((current) => current?.status === 'success' && current.project.id === projectId
        ? {
            status: 'success',
            project: {
              ...current.project,
              buildings: current.project.buildings.map((building) => building.id === buildingId
                ? { ...building, floors: [...building.floors, data] }
                : building),
            },
          }
        : current)
      setFloorNames((current) => ({ ...current, [buildingId]: '' }))
      setFloorFormBuildingId(null)
      setExpandedBuildings((current) => new Set(current).add(buildingId))
      setExpandedFloors((current) => new Set(current).add(data.id))
      setSelection({ kind: 'floor', buildingId, floorId: data.id })
    } catch (error) {
      console.error('Unable to create floor', error)
      setFloorError({ buildingId, message: 'Unable to create floor.' })
    } finally {
      setCreatingFloor(null)
    }
  }

  function updateProjectBuildings(projectId: number, update: (buildings: Building[]) => Building[]) {
    setProjectDetails((current) => current?.status === 'success' && current.project.id === projectId
      ? { status: 'success', project: { ...current.project, buildings: update(current.project.buildings) } }
      : current)
  }

  function clearDeletedTemplate(templateId: number) {
    setProjectDetails((current) => current?.status === 'success'
      ? {
          status: 'success',
          project: {
            ...current.project,
            buildings: current.project.buildings.map((building) => ({
              ...building,
              floors: building.floors.map((floor) => ({
                ...floor,
                rooms: floor.rooms.map((room) => room.criteriaTemplate?.id === templateId
                  ? { ...room, criteriaTemplate: null }
                  : room),
              })),
            })),
          },
        }
      : current)
  }

  function renameTemplateOnRooms(templateId: number, name: string) {
    setProjectDetails((current) => current?.status === 'success'
      ? {
          status: 'success',
          project: {
            ...current.project,
            buildings: current.project.buildings.map((building) => ({
              ...building,
              floors: building.floors.map((floor) => ({
                ...floor,
                rooms: floor.rooms.map((room) => room.criteriaTemplate?.id === templateId
                  ? { ...room, criteriaTemplate: { ...room.criteriaTemplate, name } }
                  : room),
              })),
            })),
          },
        }
      : current)
  }

  // Rooms using an edited template take its new name and criteria, unless they have their own override.
  function applyEditedTemplate(template: CriteriaTemplate) {
    setProjectDetails((current) => current?.status === 'success'
      ? {
          status: 'success',
          project: {
            ...current.project,
            buildings: current.project.buildings.map((building) => ({
              ...building,
              floors: building.floors.map((floor) => ({
                ...floor,
                rooms: floor.rooms.map((room) => room.criteriaTemplate?.id === template.id
                  ? {
                      ...room,
                      criteriaTemplate: { id: template.id, name: template.name },
                      effectiveCriteria: room.criteriaOverride ?? { combination: template.combination, criteria: template.criteria },
                      selectedCriterionId: null,
                    }
                  : room),
              })),
            })),
          },
        }
      : current)
  }

  function updateFloorRooms(projectId: number, buildingId: number, floorId: number, update: (rooms: Room[]) => Room[]) {
    updateProjectBuildings(projectId, (buildings) => buildings.map((building) => building.id === buildingId
      ? {
          ...building,
          floors: building.floors.map((floor) => floor.id === floorId ? { ...floor, rooms: update(floor.rooms) } : floor),
        }
      : building))
  }

  function toggle(set: Set<number>, id: number) {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  async function loadArchivedProjects() {
    try {
      const response = await fetch('/api/projects?archived=true')
      if (!response.ok) throw new Error(`Failed to load archived projects: ${response.status}`)
      const data: unknown = await response.json()
      if (!Array.isArray(data) || !data.every(isProject)) throw new Error('Invalid archived project list response')
      setArchivedProjects(data)
    } catch (error) {
      console.error('Unable to load archived projects', error)
      setArchiveError('Unable to load archived projects.')
    }
  }

  function toggleArchived() {
    const next = !showArchived
    setShowArchived(next)
    setArchiveError(null)
    if (next) void loadArchivedProjects()
  }

  async function changeArchived(project: Project, archive: boolean) {
    setArchiveError(null)
    try {
      const response = await fetch(`/api/projects/${project.id}/${archive ? 'archive' : 'restore'}`, { method: 'PUT' })
      if (!response.ok) throw new Error(`Failed to ${archive ? 'archive' : 'restore'} project: ${response.status}`)
    } catch (error) {
      console.error('Unable to change project archive state', error)
      setArchiveError(archive ? 'Unable to archive project.' : 'Unable to restore project.')
      return
    }
    if (archive) {
      setProjectList((current) => current.status === 'success'
        ? { status: 'success', projects: current.projects.filter((item) => item.id !== project.id) }
        : current)
      setSelectedProjectId(null)
      setSelection(null)
      setProjectDetails(null)
      if (showArchived) void loadArchivedProjects()
    } else {
      setProjectList((current) => current.status === 'success'
        ? { status: 'success', projects: [...current.projects, project] }
        : current)
      setArchivedProjects((current) => current && current.filter((item) => item.id !== project.id))
    }
  }

  function selectProject(projectId: number) {
    setBuildingName('')
    setBuildingError(null)
    setFloorNames({})
    setFloorError(null)
    setShowBuildingForm(false)
    setFloorFormBuildingId(null)
    setExpandedBuildings(new Set())
    setExpandedFloors(new Set())
    setSelection(null)
    setProjectDetails(null)
    setSelectedProjectId(selectedProjectId === projectId ? null : projectId)
  }

  const openProject = projectDetails?.status === 'success' && projectDetails.project.id === selectedProjectId
    ? projectDetails.project
    : null
  const selectedBuilding = openProject && selection
    ? openProject.buildings.find((building) => building.id === selection.buildingId) ?? null
    : null
  const selectedFloor = selectedBuilding && selection && selection.kind !== 'building'
    ? selectedBuilding.floors.find((floor) => floor.id === selection.floorId) ?? null
    : null
  const selectedRoom = selectedFloor && selection?.kind === 'room'
    ? selectedFloor.rooms.find((room) => room.id === selection.roomId) ?? null
    : null
  const openProjectName = projectList.status === 'success'
    ? projectList.projects.find((project) => project.id === selectedProjectId)?.name ?? ''
    : ''

  function renderProjectTree() {
    return (
      <>
        {!showProjectForm ? (
          <button type="button" className="btn btn-primary w-100 mb-3" onClick={() => setShowProjectForm(true)}>
            Create project
          </button>
        ) : (
          <form onSubmit={createProject} className="mb-3">
            <label htmlFor="project-name" className="form-label">Project name</label>
            <input id="project-name" className="form-control mb-2" value={projectName}
              onChange={(event) => setProjectName(event.target.value)} disabled={creatingProject} />
            <button type="submit" className="btn btn-primary me-2" disabled={creatingProject || projectList.status !== 'success'}>
              {creatingProject ? 'Creating...' : 'Save project'}
            </button>
            <button type="button" className="btn btn-outline-secondary" disabled={creatingProject} onClick={() => {
              setShowProjectForm(false)
              setProjectName('')
              setCreateError(null)
            }}>Cancel project creation</button>
            {createError && <p role="alert">{createError}</p>}
          </form>
        )}
        {projectList.status === 'loading' && <p>Loading projects...</p>}
        {projectList.status === 'error' && <p role="alert">Unable to load projects.</p>}
        {projectList.status === 'success' && (
          projectList.projects.length === 0 ? <p>No projects yet.</p> : (
            <ul className="list-unstyled mb-0">
              {projectList.projects.map((project) => (
                <li key={project.id}>
                  <button type="button"
                    className={`btn w-100 text-start text-truncate ${selectedProjectId === project.id && !selection ? 'btn-primary' : 'btn-outline-secondary border-0'}`}
                    disabled={creatingBuilding || creatingFloor !== null || creatingRoom}
                    aria-expanded={selectedProjectId === project.id}
                    onClick={() => selectProject(project.id)}>
                    <span aria-hidden="true" className="me-2">{selectedProjectId === project.id ? '-' : '+'}</span>
                    {project.name}
                  </button>
                  {selectedProjectId === project.id && (
                    <div className="ms-3">
                      {projectDetails?.status === 'loading' && <p>Loading project details...</p>}
                      {projectDetails?.status === 'error' && <p role="alert">Unable to load project details.</p>}
                      {openProject && openProject.id === project.id && (
                        openProject.buildings.length === 0 ? <p className="small mb-0">No buildings yet.</p> : (
                          <ul className="list-unstyled mb-0">
                            {openProject.buildings.map((building) => (
                              <li key={building.id}>
                                <button type="button"
                                  className={`btn btn-sm w-100 text-start text-truncate ${selection?.kind === 'building' && selection.buildingId === building.id ? 'btn-primary' : 'btn-outline-secondary border-0'}`}
                                  aria-expanded={expandedBuildings.has(building.id)}
                                  disabled={creatingFloor !== null || creatingRoom}
                                  onClick={() => {
                                    setExpandedBuildings((current) => toggle(current, building.id))
                                    setSelection({ kind: 'building', buildingId: building.id })
                                  }}>
                                  <span aria-hidden="true" className="me-2">{expandedBuildings.has(building.id) ? '-' : '+'}</span>
                                  {building.name}
                                </button>
                                {expandedBuildings.has(building.id) && (
                                  <ul className="list-unstyled ms-3 mb-0">
                                    {building.floors.map((floor) => (
                                      <li key={floor.id}>
                                        <button type="button"
                                          className={`btn btn-sm w-100 text-start text-truncate ${selection?.kind === 'floor' && selection.floorId === floor.id ? 'btn-primary' : 'btn-outline-secondary border-0'}`}
                                          aria-expanded={expandedFloors.has(floor.id)}
                                          disabled={creatingRoom}
                                          onClick={() => {
                                            setExpandedFloors((current) => toggle(current, floor.id))
                                            setSelection({ kind: 'floor', buildingId: building.id, floorId: floor.id })
                                          }}>
                                          <span aria-hidden="true" className="me-2">{expandedFloors.has(floor.id) ? '-' : '+'}</span>
                                          {floor.name}
                                        </button>
                                        {expandedFloors.has(floor.id) && (
                                          <ul className="list-unstyled ms-3 mb-0">
                                            {floor.rooms.map((room) => (
                                              <li key={room.id}>
                                                <button type="button"
                                                  className={`btn btn-sm w-100 text-start text-truncate ${selection?.kind === 'room' && selection.roomId === room.id ? 'btn-primary' : 'btn-outline-secondary border-0'}`}
                                                  aria-current={selection?.kind === 'room' && selection.roomId === room.id ? 'true' : undefined}
                                                  onClick={() => setSelection({
                                                    kind: 'room', buildingId: building.id, floorId: floor.id, roomId: room.id,
                                                  })}>
                                                  {room.name}
                                                </button>
                                              </li>
                                            ))}
                                          </ul>
                                        )}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </li>
                            ))}
                          </ul>
                        )
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )
        )}
        <div className="mt-4">
          <button type="button" className="btn btn-sm btn-outline-secondary w-100 text-start"
            aria-expanded={showArchived} onClick={toggleArchived}>
            <span aria-hidden="true" className="me-2">{showArchived ? '-' : '+'}</span>
            Archived{archivedProjects ? ` (${archivedProjects.length})` : ''}
          </button>
          {showArchived && (
            <div className="mt-2">
              {archivedProjects?.length === 0 && <p className="small mb-0">No archived projects.</p>}
              <ul className="list-unstyled mb-0">
                {archivedProjects?.map((project) => (
                  <li key={project.id} className="d-flex align-items-center justify-content-between gap-2 mb-1">
                    <span className="text-truncate">{project.name}</span>
                    <button type="button" className="btn btn-sm btn-outline-primary"
                      aria-label={`Restore ${project.name}`} onClick={() => void changeArchived(project, false)}>
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {archiveError && <p role="alert" className="small mt-2 mb-0">{archiveError}</p>}
      </>
    )
  }

  function renderBuildingForm() {
    return !showBuildingForm ? (
      <button type="button" className="btn btn-primary mb-3" onClick={() => setShowBuildingForm(true)}>
        Create building
      </button>
    ) : (
      <form onSubmit={createBuilding} className="mb-3">
        <label htmlFor="building-name" className="form-label">Building name</label>
        <input id="building-name" className="form-control mb-2" value={buildingName}
          onChange={(event) => setBuildingName(event.target.value)} disabled={creatingBuilding} />
        <button type="submit" className="btn btn-primary me-2" disabled={creatingBuilding}>
          {creatingBuilding ? 'Creating...' : 'Save building'}
        </button>
        <button type="button" className="btn btn-outline-secondary" disabled={creatingBuilding} onClick={() => {
          setShowBuildingForm(false)
          setBuildingName('')
          setBuildingError(null)
        }}>Cancel building creation</button>
        {buildingError && <p role="alert">{buildingError}</p>}
      </form>
    )
  }

  function renderFloorForm(building: Building) {
    return floorFormBuildingId !== building.id ? (
      <button type="button" className="btn btn-primary mb-3" disabled={creatingFloor !== null}
        onClick={() => { setFloorFormBuildingId(building.id); setFloorError(null) }}>
        Create floor
      </button>
    ) : (
      <form onSubmit={(event) => createFloor(event, building.id)} className="mb-3">
        <label htmlFor={`floor-name-${building.id}`} className="form-label">Floor name</label>
        <input id={`floor-name-${building.id}`} className="form-control mb-2" value={floorNames[building.id] ?? ''}
          onChange={(event) => {
            const value = event.target.value
            setFloorNames((current) => ({ ...current, [building.id]: value }))
          }} disabled={creatingFloor !== null} />
        <button type="submit" className="btn btn-primary me-2" disabled={creatingFloor !== null}>
          {creatingFloor === building.id ? 'Creating...' : 'Save floor'}
        </button>
        <button type="button" className="btn btn-outline-secondary" disabled={creatingFloor !== null} onClick={() => {
          setFloorFormBuildingId(null)
          setFloorNames((current) => ({ ...current, [building.id]: '' }))
          setFloorError(null)
        }}>Cancel floor creation</button>
        {floorError?.buildingId === building.id && <p role="alert">{floorError.message}</p>}
      </form>
    )
  }

  function renderMainPanel() {
    if (!openProject) {
      return <p>Select or create a project to get started.</p>
    }
    const projectId = openProject.id
    if (selectedRoom && selectedFloor && selectedBuilding) {
      return (
        <>
          <p className="text-body-secondary mb-1">{openProject.name} / {selectedBuilding.name} / {selectedFloor.name}</p>
          <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
            <h2 className="h4">{selectedRoom.name}</h2>
            <DeleteButton key={`room-${selectedRoom.id}`} label="Delete room" warning={`Delete ${selectedRoom.name}? This cannot be undone.`}
              url={`/api/projects/${projectId}/buildings/${selectedBuilding.id}/floors/${selectedFloor.id}/rooms/${selectedRoom.id}`}
              onDeleted={() => {
                updateFloorRooms(projectId, selectedBuilding.id, selectedFloor.id, (rooms) => rooms.filter((room) => room.id !== selectedRoom.id))
                setSelection({ kind: 'floor', buildingId: selectedBuilding.id, floorId: selectedFloor.id })
              }} />
          </div>
          <RoomDetails key={selectedRoom.id} projectId={projectId} buildingId={selectedBuilding.id} floorId={selectedFloor.id} room={selectedRoom}
            onUpdated={(updateRoom) => updateFloorRooms(projectId, selectedBuilding.id, selectedFloor.id, (rooms) =>
              rooms.map((existing) => existing.id === selectedRoom.id ? updateRoom(existing) : existing))} />
        </>
      )
    }
    if (selectedFloor && selectedBuilding) {
      return (
        <>
          <p className="text-body-secondary mb-1">{openProject.name} / {selectedBuilding.name}</p>
          <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
            <h2 className="h4">{selectedFloor.name}</h2>
            <div className="d-flex flex-wrap justify-content-end align-items-start gap-2">
            <RenameButton key={`rename-floor-${selectedFloor.id}`} label="Rename floor" currentName={selectedFloor.name}
              url={`/api/projects/${projectId}/buildings/${selectedBuilding.id}/floors/${selectedFloor.id}`}
              onRenamed={(name) => updateProjectBuildings(projectId, (buildings) => buildings.map((building) => building.id === selectedBuilding.id
                ? { ...building, floors: building.floors.map((floor) => floor.id === selectedFloor.id ? { ...floor, name } : floor) }
                : building))} />
            <DeleteButton key={`floor-${selectedFloor.id}`} label="Delete floor"
              warning={`Delete ${selectedFloor.name} and its ${selectedFloor.rooms.length} room(s)? This cannot be undone.`}
              url={`/api/projects/${projectId}/buildings/${selectedBuilding.id}/floors/${selectedFloor.id}`}
              onDeleted={() => {
                updateProjectBuildings(projectId, (buildings) => buildings.map((building) => building.id === selectedBuilding.id
                  ? { ...building, floors: building.floors.filter((floor) => floor.id !== selectedFloor.id) }
                  : building))
                setSelection({ kind: 'building', buildingId: selectedBuilding.id })
              }} />
            </div>
          </div>
          <AirflowTotals label="Floor totals"
            url={`/api/projects/${projectId}/buildings/${selectedBuilding.id}/floors/${selectedFloor.id}/airflow-totals`}
            revision={openProject} />
          <RoomCreationForm projectId={projectId} buildingId={selectedBuilding.id} floorId={selectedFloor.id}
            busy={creatingRoom} onBusyChange={setCreatingRoom}
            onCreated={(room) => {
              updateFloorRooms(projectId, selectedBuilding.id, selectedFloor.id, (rooms) => [...rooms, room])
              setExpandedBuildings((current) => new Set(current).add(selectedBuilding.id))
              setExpandedFloors((current) => new Set(current).add(selectedFloor.id))
              setSelection({ kind: 'room', buildingId: selectedBuilding.id, floorId: selectedFloor.id, roomId: room.id })
            }} />
          {selectedFloor.rooms.length === 0 && <p className="mt-2 mb-0">No rooms yet.</p>}
        </>
      )
    }
    if (selectedBuilding) {
      return (
        <>
          <p className="text-body-secondary mb-1">{openProject.name}</p>
          <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
            <h2 className="h4">{selectedBuilding.name}</h2>
            <div className="d-flex flex-wrap justify-content-end align-items-start gap-2">
            <RenameButton key={`rename-building-${selectedBuilding.id}`} label="Rename building" currentName={selectedBuilding.name}
              url={`/api/projects/${projectId}/buildings/${selectedBuilding.id}`}
              onRenamed={(name) => updateProjectBuildings(projectId, (buildings) => buildings.map((building) =>
                building.id === selectedBuilding.id ? { ...building, name } : building))} />
            <DeleteButton key={`building-${selectedBuilding.id}`} label="Delete building"
              warning={`Delete ${selectedBuilding.name} and everything inside it (${selectedBuilding.floors.length} floor(s))? This cannot be undone.`}
              url={`/api/projects/${projectId}/buildings/${selectedBuilding.id}`}
              onDeleted={() => {
                updateProjectBuildings(projectId, (buildings) => buildings.filter((building) => building.id !== selectedBuilding.id))
                setSelection(null)
              }} />
            </div>
          </div>
          <AirflowTotals label="Building totals"
            url={`/api/projects/${projectId}/buildings/${selectedBuilding.id}/airflow-totals`} revision={openProject} />
          {renderFloorForm(selectedBuilding)}
          {selectedBuilding.floors.length === 0 && <p>No floors yet.</p>}
        </>
      )
    }
    return (
      <section aria-label={`Buildings in ${openProject.name}`}>
        <div className="d-flex justify-content-between align-items-start">
          <h2 className="h4">{openProjectName}</h2>
          <div className="d-flex flex-wrap justify-content-end align-items-start gap-2">
            <RenameButton key={`rename-project-${projectId}`} label="Rename project" currentName={openProjectName}
              url={`/api/projects/${projectId}`}
              onRenamed={(name) => {
                setProjectList((current) => current.status === 'success'
                  ? { status: 'success', projects: current.projects.map((item) => item.id === projectId ? { ...item, name } : item) }
                  : current)
                setProjectDetails((current) => current?.status === 'success' && current.project.id === projectId
                  ? { status: 'success', project: { ...current.project, name } }
                  : current)
              }} />
            <a className="btn btn-sm btn-outline-primary" href={`/api/projects/${projectId}/export`} download>
              Export to Excel
            </a>
            <button type="button" className="btn btn-sm btn-outline-secondary"
              onClick={() => void changeArchived({ id: projectId, name: openProjectName }, true)}>
              Archive project
            </button>
            <DeleteButton key={`project-${projectId}`} label="Delete project"
              warning={`Delete ${openProjectName} and everything inside it? This cannot be undone. Archive it instead to keep the data.`}
              url={`/api/projects/${projectId}`}
              onDeleted={() => {
                setProjectList((current) => current.status === 'success'
                  ? { status: 'success', projects: current.projects.filter((item) => item.id !== projectId) }
                  : current)
                setSelectedProjectId(null)
                setSelection(null)
                setProjectDetails(null)
              }} />
          </div>
        </div>
        <AirflowTotals label="Project totals" url={`/api/projects/${projectId}/airflow-totals`} revision={openProject} />
        <VentilationSystems projectId={projectId} project={openProject} />
        <h3 className="h5">Buildings</h3>
        {renderBuildingForm()}
        {openProject.buildings.length === 0 && <p>No buildings yet.</p>}
      </section>
    )
  }

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <header className="bg-body border-bottom px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <h1 className="h4 mb-0">VentSchedule</h1>
        <nav aria-label="Main navigation" className="d-flex gap-2">
          {section === 'projects'
            ? <span aria-current="page" className="rounded bg-primary-subtle text-body-emphasis fw-semibold px-3 py-2">Projects</span>
            : <button type="button" className="btn" onClick={() => setSection('projects')}>Projects</button>}
          {section === 'criteria'
            ? <span aria-current="page" className="rounded bg-primary-subtle text-body-emphasis fw-semibold px-3 py-2">Criteria templates</span>
            : <button type="button" className="btn" onClick={() => setSection('criteria')}>Criteria templates</button>}
        </nav>
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="theme" className="form-label mb-0">Theme</label>
          <select id="theme" className="form-select" value={theme} onChange={(event) => changeTheme(event.target.value)}>
            <option value="system">Match device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          {userEmail && <span className="text-body-secondary small ms-2">{userEmail}</span>}
          {onLogout && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onLogout}>Log out</button>}
        </div>
      </header>
      <div className="container-fluid">
        <div className="row">
          {section === 'projects' && (
            <aside aria-label="Project tree" className="col-12 col-md-4 col-lg-3 bg-body border-end p-3">
              <h2 className="h6 text-uppercase text-body-secondary">Projects</h2>
              {renderProjectTree()}
            </aside>
          )}
          <main className={section === 'projects' ? 'col-12 col-md-8 col-lg-9 p-4' : 'col-12 p-4'}>
            {section === 'criteria' ? <CriteriaTemplates onTemplateDeleted={clearDeletedTemplate} onTemplateRenamed={renameTemplateOnRooms} onTemplateEdited={applyEditedTemplate} /> : renderMainPanel()}
          </main>
        </div>
      </div>
    </div>
  )
}

export default App
