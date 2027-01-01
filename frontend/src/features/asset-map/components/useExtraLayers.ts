import { useEffect, useMemo, useState } from 'react'
import { useFeatures } from '@/shared/registry'
import type { MapLayer } from '@/shared/types'

/** Layers that other features registered. They load when they are first on, and again after `reload`. */
export function useExtraLayers() {
  const features = useFeatures()
  const definitions = useMemo(() => features.flatMap((f) => f.mapLayers ?? []), [features])
  const [on, setOn] = useState<string[]>(() => definitions.filter((d) => d.startsOn).map((d) => d.id))
  const [loaded, setLoaded] = useState<Record<string, MapLayer>>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    for (const d of definitions) {
      if (!on.includes(d.id) || loaded[d.id]) continue
      d.load().then(
        (layer) => setLoaded((all) => (all[d.id] ? all : { ...all, [d.id]: layer })),
        () => setError(`${d.label} could not be loaded.`),
      )
    }
  }, [definitions, on, loaded])

  const layers = useMemo(() => on.flatMap((id) => loaded[id] ?? []), [on, loaded])
  const toggle = (id: string) => setOn((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  const reload = () => setLoaded({})
  return { reload, definitions, on, toggle, layers, error }
}
