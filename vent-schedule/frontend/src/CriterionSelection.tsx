import { useState } from 'react'
import { criterionLabels } from './CriteriaTemplates'
import type { CriteriaSet } from './CriteriaTemplates'

export function CriterionSelection({ roomId, url, criteriaSet, selectedId, onSelected }: {
  roomId: number
  url: string
  criteriaSet: CriteriaSet
  selectedId: string | null
  onSelected: (criterionId: string) => void
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function select(criterionId: string) {
    setSaving(true)
    setError(null)
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ criterionId }),
      })
      if (!response.ok) throw new Error(`Failed to select criterion: ${response.status}`)
      onSelected(criterionId)
    } catch (requestError) {
      console.error('Unable to select criterion', requestError)
      setError('Unable to save the selected criterion.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <fieldset className="mb-2" disabled={saving}>
      <legend className="fs-6">Choose which criterion applies to this room.</legend>
      {criteriaSet.criteria.map((criterion) => {
        const id = `room-${roomId}-criterion-${criterion.id}`
        return (
          <div key={criterion.id} className="form-check">
            <input id={id} type="radio" className="form-check-input" name={`room-${roomId}-selected-criterion`}
              checked={selectedId === criterion.id} onChange={() => void select(criterion.id)} />
            <label htmlFor={id} className="form-check-label">{criterionLabels[criterion.type]}: {criterion.value}</label>
          </div>
        )
      })}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  )
}
