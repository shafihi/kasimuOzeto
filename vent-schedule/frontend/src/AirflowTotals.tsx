import { useEffect, useState } from 'react'
import { formatFlow } from './RoomAirflow'

type Totals = { supplyLps: number; extractLps: number; incompleteRoomCount: number }

type LoadedTotals =
  | { revision: object; status: 'success'; totals: Totals }
  | { revision: object; status: 'error' }

function isFlow(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isTotals(value: unknown): value is Totals {
  return typeof value === 'object' && value !== null &&
    'supplyLps' in value && isFlow(value.supplyLps) &&
    'extractLps' in value && isFlow(value.extractLps) &&
    'incompleteRoomCount' in value && typeof value.incompleteRoomCount === 'number' &&
    Number.isSafeInteger(value.incompleteRoomCount) && value.incompleteRoomCount >= 0
}

export function AirflowTotals({ label, url, revision }: { label: string; url: string; revision: object }) {
  const [loaded, setLoaded] = useState<LoadedTotals | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetch(url)
        if (!response.ok) throw new Error(`Failed to load airflow totals: ${response.status}`)
        const data: unknown = await response.json()
        if (!isTotals(data)) throw new Error('Invalid airflow totals response')
        if (active) setLoaded({ revision, status: 'success', totals: data })
      } catch (error) {
        if (active) {
          console.error('Unable to calculate airflow totals', error)
          setLoaded({ revision, status: 'error' })
        }
      }
    }
    void load()
    return () => { active = false }
  }, [url, revision])

  if (!loaded || loaded.revision !== revision) return <p>Calculating {label.toLowerCase()}...</p>
  if (loaded.status === 'error') return <p role="alert">Unable to calculate {label.toLowerCase()}.</p>
  const { supplyLps, extractLps, incompleteRoomCount } = loaded.totals
  return (
    <div className="mb-3">
      <p className="small fw-semibold text-body-secondary mb-1">{label}</p>
      <div className="row g-2 mb-1">
        <div className="col-6 col-lg-4 col-xl-3"><TotalCard label={label} direction="Supply" value={supplyLps} /></div>
        <div className="col-6 col-lg-4 col-xl-3"><TotalCard label={label} direction="Extract" value={extractLps} /></div>
      </div>
      {incompleteRoomCount > 0 && (
        <p className="text-body-secondary">
          {incompleteRoomCount === 1
            ? '1 room is not included because its airflow cannot be calculated yet.'
            : `${incompleteRoomCount} rooms are not included because their airflow cannot be calculated yet.`}
        </p>
      )}
    </div>
  )
}

function TotalCard({ label, direction, value }: { label: string; direction: 'Supply' | 'Extract'; value: number }) {
  const colour = direction === 'Supply' ? 'text-bg-success' : 'text-bg-danger'
  return (
    <div role="group" aria-label={`${label}: ${direction} ${formatFlow(value)} L/s`} className={`card ${colour} text-center py-2`}>
      <div className="small text-uppercase fw-semibold">{direction}</div>
      <div className="fs-3 fw-bold lh-1">{formatFlow(value)}</div>
      <div className="small">L/s</div>
    </div>
  )
}
