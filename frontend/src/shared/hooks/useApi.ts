import { useEffect, useState } from 'react'

interface Result<T> {
  key: string
  data?: T
  error?: string
}

/** Loads data when the screen opens and again whenever `key` changes. */
export function useApi<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<Result<T>>({ key: '' })

  useEffect(() => {
    let current = true
    load().then(
      (data) => current && setResult({ key, data }),
      (error: unknown) => current && setResult({ key, error: error instanceof Error ? error.message : String(error) }),
    )
    return () => {
      current = false
    }
    // `load` is a new function each render; `key` says when the request really changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const ready = result.key === key
  return { data: ready ? result.data : undefined, error: ready ? result.error : undefined }
}
