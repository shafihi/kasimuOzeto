import { useState } from 'react'
import type { FormEvent } from 'react'

export function describeOccupancy(numberOfPeople: number | null): string {
  if (numberOfPeople === null) return 'Not set'
  return `${numberOfPeople} ${numberOfPeople === 1 ? 'person' : 'people'}`
}

export function RoomOccupancy({ roomId, url, current, onSaved, onCancel }: {
  roomId: number
  url: string
  current: number | null
  onSaved: (numberOfPeople: number) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState(current === null ? '' : String(current))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const numberOfPeople = Number(value)
    if (value.trim() === '' || !Number.isSafeInteger(numberOfPeople) || numberOfPeople <= 0) {
      setError('Enter a whole number of people greater than zero.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numberOfPeople }),
      })
      if (!response.ok) throw new Error(`Failed to save occupancy: ${response.status}`)
      onSaved(numberOfPeople)
    } catch (requestError) {
      console.error('Unable to save room occupancy', requestError)
      setError('Unable to save room occupancy.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="mt-2" noValidate>
      <h4 className="h6">Room occupancy</h4>
      <label htmlFor={`occupancy-${roomId}`} className="form-label">Number of people</label>
      <input id={`occupancy-${roomId}`} type="number" min="1" step="1" className="form-control mb-2"
        value={value} onChange={(event) => setValue(event.target.value)} disabled={saving} />
      <button type="submit" className="btn btn-primary me-2" disabled={saving}>{saving ? 'Saving...' : 'Save occupancy'}</button>
      <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={onCancel}>Cancel occupancy</button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
