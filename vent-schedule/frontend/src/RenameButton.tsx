import { useState } from 'react'
import type { FormEvent } from 'react'

export function RenameButton({ label, currentName, url, onRenamed }: {
  label: string
  currentName: string
  url: string
  onRenamed: (name: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(currentName)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function close() {
    setOpen(false)
    setError(null)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Enter a name.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      })
      if (response.status === 409) {
        setError('An item with this name already exists here.')
        return
      }
      if (!response.ok) throw new Error(`Failed to rename: ${response.status}`)
      onRenamed(trimmed)
      setOpen(false)
    } catch (caught) {
      console.error('Unable to rename', caught)
      setError('Unable to rename.')
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-sm btn-outline-secondary"
        onClick={() => { setName(currentName); setOpen(true) }}>
        {label}
      </button>
    )
  }

  return (
    <form onSubmit={save} className="border rounded p-3 mt-2">
      <label htmlFor={`${url}-rename`} className="form-label">New name</label>
      <input id={`${url}-rename`} className="form-control mb-2" value={name} disabled={saving}
        onChange={(event) => setName(event.target.value)} />
      <button type="submit" className="btn btn-sm btn-primary me-2" disabled={saving}>
        {saving ? 'Saving...' : 'Save name'}
      </button>
      <button type="button" className="btn btn-sm btn-outline-secondary" disabled={saving} onClick={close}>
        Cancel rename
      </button>
      {error && <p role="alert" className="text-danger mt-2 mb-0">{error}</p>}
    </form>
  )
}
