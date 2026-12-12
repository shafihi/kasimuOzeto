import { useState } from 'react'
import type { FormEvent } from 'react'

type VentilationMode = 'SUPPLY' | 'EXTRACT' | 'BOTH'
type BalanceMethod = 'PERCENTAGE' | 'FIXED_FLOWS'
type ReferenceSide = 'SUPPLY' | 'EXTRACT'

export type VentilationConfiguration = {
  ventilationMode: VentilationMode
  airflowBalanceMethod: BalanceMethod | null
  airflowReferenceSide: ReferenceSide | null
  airflowPercentage: number | null
  fixedSupplyLps: number | null
  fixedExtractLps: number | null
}

function isNullablePositive(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value) && value > 0)
}

export function isVentilationConfiguration(value: unknown): value is VentilationConfiguration {
  if (typeof value !== 'object' || value === null ||
      !('ventilationMode' in value) ||
      (value.ventilationMode !== 'SUPPLY' && value.ventilationMode !== 'EXTRACT' && value.ventilationMode !== 'BOTH') ||
      !('airflowBalanceMethod' in value) ||
      (value.airflowBalanceMethod !== null && value.airflowBalanceMethod !== 'PERCENTAGE' && value.airflowBalanceMethod !== 'FIXED_FLOWS') ||
      !('airflowReferenceSide' in value) ||
      (value.airflowReferenceSide !== null && value.airflowReferenceSide !== 'SUPPLY' && value.airflowReferenceSide !== 'EXTRACT') ||
      !('airflowPercentage' in value) || !isNullablePositive(value.airflowPercentage) ||
      !('fixedSupplyLps' in value) || !isNullablePositive(value.fixedSupplyLps) ||
      !('fixedExtractLps' in value) || !isNullablePositive(value.fixedExtractLps)) return false
  if (value.ventilationMode !== 'BOTH') return true
  if (value.airflowBalanceMethod === 'PERCENTAGE') {
    return value.airflowReferenceSide !== null && value.airflowPercentage !== null &&
      value.airflowPercentage >= 1 && value.airflowPercentage <= 100
  }
  return value.airflowBalanceMethod === 'FIXED_FLOWS' && value.fixedSupplyLps !== null && value.fixedExtractLps !== null
}

export function describeVentilation(configuration: VentilationConfiguration | null): string {
  if (!configuration) return 'Not configured'
  if (configuration.ventilationMode === 'SUPPLY') return 'Supply only'
  if (configuration.ventilationMode === 'EXTRACT') return 'Extract only'
  if (configuration.airflowBalanceMethod === 'PERCENTAGE') {
    const side = configuration.airflowReferenceSide === 'SUPPLY' ? 'Extract as a percentage of supply' : 'Supply as a percentage of extract'
    return `Supply and extract — ${side}: ${configuration.airflowPercentage}%`
  }
  return `Supply and extract — fixed supply: ${configuration.fixedSupplyLps} L/s, fixed extract: ${configuration.fixedExtractLps} L/s`
}

export function RoomVentilation({ roomId, url, current, onSaved, onCancel }: {
  roomId: number
  url: string
  current: VentilationConfiguration | null
  onSaved: (configuration: VentilationConfiguration) => void
  onCancel: () => void
}) {
  const [mode, setMode] = useState<VentilationMode>(current?.ventilationMode ?? 'SUPPLY')
  const [method, setMethod] = useState<BalanceMethod>(current?.airflowBalanceMethod ?? 'PERCENTAGE')
  const [reference, setReference] = useState<ReferenceSide>(current?.airflowReferenceSide ?? 'SUPPLY')
  const [percentage, setPercentage] = useState(String(current?.airflowPercentage ?? 100))
  const [supply, setSupply] = useState(current?.fixedSupplyLps == null ? '' : String(current.fixedSupplyLps))
  const [extract, setExtract] = useState(current?.fixedExtractLps == null ? '' : String(current.fixedExtractLps))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const percentageValue = Number(percentage)
    const supplyValue = Number(supply)
    const extractValue = Number(extract)
    if (mode === 'BOTH' && method === 'PERCENTAGE' &&
        (!Number.isFinite(percentageValue) || percentageValue < 1 || percentageValue > 100)) {
      setError('Enter a percentage between 1 and 100.')
      return
    }
    if (mode === 'BOTH' && method === 'FIXED_FLOWS' &&
        (!Number.isFinite(supplyValue) || supplyValue <= 0 || !Number.isFinite(extractValue) || extractValue <= 0)) {
      setError('Enter positive supply and extract flows.')
      return
    }
    const configuration: VentilationConfiguration = {
      ventilationMode: mode,
      airflowBalanceMethod: mode === 'BOTH' ? method : null,
      airflowReferenceSide: mode === 'BOTH' && method === 'PERCENTAGE' ? reference : null,
      airflowPercentage: mode === 'BOTH' && method === 'PERCENTAGE' ? percentageValue : null,
      fixedSupplyLps: mode === 'BOTH' && method === 'FIXED_FLOWS' ? supplyValue : null,
      fixedExtractLps: mode === 'BOTH' && method === 'FIXED_FLOWS' ? extractValue : null,
    }
    setSaving(true)
    setError(null)
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configuration),
      })
      if (!response.ok) throw new Error(`Failed to save ventilation: ${response.status}`)
      onSaved(configuration)
    } catch (requestError) {
      console.error('Unable to save room ventilation', requestError)
      setError('Unable to save room ventilation.')
    } finally {
      setSaving(false)
    }
  }

  const percentageLabel = reference === 'SUPPLY' ? 'Extract (% of supply)' : 'Supply (% of extract)'
  return (
    <form onSubmit={save} className="mt-2" noValidate>
      <h4 className="h6">Room ventilation</h4>
      <label htmlFor={`ventilation-mode-${roomId}`} className="form-label">Ventilation mode</label>
      <select id={`ventilation-mode-${roomId}`} className="form-select mb-2" value={mode} disabled={saving}
        onChange={(event) => {
          const value = event.target.value
          if (value === 'SUPPLY' || value === 'EXTRACT' || value === 'BOTH') setMode(value)
        }}>
        <option value="SUPPLY">Supply only</option>
        <option value="EXTRACT">Extract only</option>
        <option value="BOTH">Supply and extract</option>
      </select>
      {mode !== 'BOTH' && <p>The airflow is calculated from this room’s criteria.</p>}
      {mode === 'BOTH' && (
        <>
          <label htmlFor={`ventilation-method-${roomId}`} className="form-label">Airflow balance</label>
          <select id={`ventilation-method-${roomId}`} className="form-select mb-2" value={method} disabled={saving}
            onChange={(event) => {
              const value = event.target.value
              if (value === 'PERCENTAGE' || value === 'FIXED_FLOWS') setMethod(value)
            }}>
            <option value="PERCENTAGE">Percentage of reference airflow</option>
            <option value="FIXED_FLOWS">Fixed supply and extract flows</option>
          </select>
          {method === 'PERCENTAGE' ? (
            <>
              <p>The reference airflow is calculated from this room’s criteria.</p>
              <label htmlFor={`ventilation-reference-${roomId}`} className="form-label">Reference airflow</label>
              <select id={`ventilation-reference-${roomId}`} className="form-select mb-2" value={reference} disabled={saving}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === 'SUPPLY' || value === 'EXTRACT') setReference(value)
                }}>
                <option value="SUPPLY">Supply</option>
                <option value="EXTRACT">Extract</option>
              </select>
              <label htmlFor={`ventilation-percentage-${roomId}`} className="form-label">{percentageLabel}</label>
              <input id={`ventilation-percentage-${roomId}`} type="number" min="1" max="100" step="any"
                className="form-control mb-2" value={percentage} onChange={(event) => setPercentage(event.target.value)} disabled={saving} />
              <label htmlFor={`ventilation-slider-${roomId}`} className="form-label">{percentageLabel} slider</label>
              <input id={`ventilation-slider-${roomId}`} type="range" min="1" max="100" step="0.01"
                className="form-range mb-2" value={percentage} onChange={(event) => setPercentage(event.target.value)} disabled={saving} />
            </>
          ) : (
            <>
              <p>These fixed flows are used instead of the criteria airflow for this room.</p>
              <label htmlFor={`ventilation-supply-${roomId}`} className="form-label">Fixed supply (L/s)</label>
              <input id={`ventilation-supply-${roomId}`} type="number" step="any" className="form-control mb-2"
                value={supply} onChange={(event) => setSupply(event.target.value)} disabled={saving} />
              <label htmlFor={`ventilation-extract-${roomId}`} className="form-label">Fixed extract (L/s)</label>
              <input id={`ventilation-extract-${roomId}`} type="number" step="any" className="form-control mb-2"
                value={extract} onChange={(event) => setExtract(event.target.value)} disabled={saving} />
            </>
          )}
        </>
      )}
      <button type="submit" className="btn btn-primary me-2" disabled={saving}>{saving ? 'Saving...' : 'Save ventilation'}</button>
      <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={onCancel}>Cancel ventilation</button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
