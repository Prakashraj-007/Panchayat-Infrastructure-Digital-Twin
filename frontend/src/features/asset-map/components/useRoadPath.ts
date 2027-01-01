import { useEffect, useMemo, useState } from 'react'
import type { LngLat } from '@/shared/types'
import { getRoadPath, type RoadPath } from '../api'
import { straightPath } from '../straightPath'

/** The line of the road being marked. With `follow` it takes the shape of the real road. */
export function useRoadPath(points: LngLat[], follow: boolean) {
  const [answer, setAnswer] = useState<{ points: LngLat[]; path: RoadPath | null; error: string } | null>(null)
  const wanted = follow && points.length > 1

  useEffect(() => {
    if (!wanted) return
    let current = true
    // A short wait, so several quick taps ask once.
    const timer = setTimeout(() => {
      getRoadPath(points).then(
        (path) => current && setAnswer({ points, path, error: '' }),
        (cause) => current && setAnswer({ points, path: null, error: cause instanceof Error ? cause.message : 'The road shape could not be loaded.' }),
      )
    }, 400)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [points, wanted])

  const ready = wanted && answer?.points === points ? answer : null
  const straight = useMemo(() => straightPath(points), [points])
  return { path: ready?.path ?? straight, fitting: wanted && !ready, error: ready?.error ?? '' }
}
