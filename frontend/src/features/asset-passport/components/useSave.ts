import { useState } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import type { Saved } from '../api'

/** Runs one save at a time and keeps its error. `sampleMessage` is shown when only sample data is used. */
export function useSave(onSaved: () => void) {
  const notSaved = useNotSaved()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(action: () => Promise<Saved>, sampleMessage: string) {
    setBusy(true)
    setError('')
    try {
      if ((await action()).saved) onSaved()
      else notSaved(sampleMessage)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This was not saved. Try again.')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, save }
}
