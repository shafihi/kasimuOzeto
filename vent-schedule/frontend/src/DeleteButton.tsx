import { useState } from 'react'

export function DeleteButton({ label, url, warning, loadWarning, onDeleted }: {
  label: string
  url: string
  warning?: string
  loadWarning?: () => Promise<string>
  onDeleted: () => void | Promise<void>
}) {
  const [confirming, setConfirming] = useState(false)
  const [loadedWarning, setLoadedWarning] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function startConfirming() {
    setError(null)
    if (!loadWarning) {
      setConfirming(true)
      return
    }
    setBusy(true)
    try {
      setLoadedWarning(await loadWarning())
      setConfirming(true)
    } catch (caught) {
      console.error('Unable to load delete warning', caught)
      setError('Unable to check what this affects.')
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(url, { method: 'DELETE' })
      if (!response.ok) throw new Error(`Failed to delete: ${response.status}`)
      await onDeleted()
    } catch (caught) {
      console.error('Unable to delete', caught)
      setError('Unable to delete.')
      setBusy(false)
    }
  }

  if (!confirming) {
    return (
      <>
        <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => void startConfirming()}>
          {label}
        </button>
        {error && <p role="alert" className="text-danger mt-2 mb-0">{error}</p>}
      </>
    )
  }

  return (
    <div className="border border-danger rounded p-3 mt-2">
      <p className="mb-2">{loadedWarning ?? warning}</p>
      <button type="button" className="btn btn-sm btn-danger me-2" disabled={busy} onClick={() => void confirmDelete()}>
        {busy ? 'Deleting...' : 'Confirm delete'}
      </button>
      <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy}
        onClick={() => { setConfirming(false); setError(null) }}>
        Cancel
      </button>
      {error && <p role="alert" className="text-danger mt-2 mb-0">{error}</p>}
    </div>
  )
}
