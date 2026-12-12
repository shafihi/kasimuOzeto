import { useEffect, useState } from 'react'
import type { VentilationConfiguration } from './RoomVentilation'

type AirflowResponse =
  | { status: 'READY'; supplyLps: number; extractLps: number }
  | { status: 'INCOMPLETE'; message: string }

type LoadedAirflow =
  | { revision: object; status: 'success'; data: AirflowResponse }
  | { revision: object; status: 'error' }

function isAirflowResponse(value: unknown): value is AirflowResponse {
  if (typeof value !== 'object' || value === null || !('status' in value)) return false
  if (value.status === 'INCOMPLETE') {
    return 'message' in value && typeof value.message === 'string' && value.message.trim().length > 0
  }
  return value.status === 'READY' &&
    'supplyLps' in value && typeof value.supplyLps === 'number' && Number.isFinite(value.supplyLps) && value.supplyLps >= 0 &&
    'extractLps' in value && typeof value.extractLps === 'number' && Number.isFinite(value.extractLps) && value.extractLps >= 0
}

export function formatFlow(value: number): string {
  if (value > 0 && value < 0.01) return '<0.01'
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)
}

export function RoomAirflow({ url, revision, ventilation, hasCriteria }: {
  url: string
  revision: object
  ventilation: VentilationConfiguration | null
  hasCriteria: boolean
}) {
  const [loaded, setLoaded] = useState<LoadedAirflow | null>(null)
  const requiresCriteria = !(ventilation?.ventilationMode === 'BOTH' && ventilation.airflowBalanceMethod === 'FIXED_FLOWS')
  const canCalculate = ventilation !== null && (!requiresCriteria || hasCriteria)

  useEffect(() => {
    if (!canCalculate) return
    let active = true
    async function load() {
      try {
        const response = await fetch(url)
        if (!response.ok) throw new Error(`Failed to load room airflow: ${response.status}`)
        const data: unknown = await response.json()
        if (!isAirflowResponse(data)) throw new Error('Invalid room airflow response')
        if (active) setLoaded({ revision, status: 'success', data })
      } catch (error) {
        if (active) {
          console.error('Unable to calculate room airflow', error)
          setLoaded({ revision, status: 'error' })
        }
      }
    }
    void load()
    return () => { active = false }
  }, [url, revision, canCalculate])

  if (!ventilation) return <p>Airflow: Set ventilation to calculate airflow.</p>
  if (requiresCriteria && !hasCriteria) return <p>Airflow: Set room criteria to calculate airflow.</p>
  if (!loaded || loaded.revision !== revision) return <p>Calculating airflow...</p>
  if (loaded.status === 'error') return <p role="alert">Unable to calculate room airflow.</p>
  if (loaded.data.status === 'INCOMPLETE') return <p>Airflow: {loaded.data.message}</p>
  const { supplyLps, extractLps } = loaded.data
  return (
    <div>
      <div className="row g-3">
        {supplyLps > 0 && <div className="col-12 col-md"><AirflowCard direction="Supply" value={supplyLps} /></div>}
        {extractLps > 0 && <div className="col-12 col-md"><AirflowCard direction="Extract" value={extractLps} /></div>}
      </div>
      <p className="small text-body-secondary mt-2 mb-0">Airflow values are rounded to 2 decimal places.</p>
    </div>
  )
}

function AirflowCard({ direction, value }: { direction: 'Supply' | 'Extract'; value: number }) {
  const colour = direction === 'Supply' ? 'text-bg-success' : 'text-bg-danger'
  return (
    <div role="group" aria-label={`${direction} airflow: ${formatFlow(value)} L/s`} className={`card ${colour} text-center py-4`}>
      <div className="text-uppercase fw-semibold">{direction}</div>
      <div className="display-3 fw-bold">{formatFlow(value)}</div>
      <div className="fs-4">L/s</div>
    </div>
  )
}
