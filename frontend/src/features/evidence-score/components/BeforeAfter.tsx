import { useState } from 'react'
import { RoadPicture } from '@/shared/components/RoadPicture'

export function BeforeAfter() {
  const [split, setSplit] = useState(50)
  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-md">
        <RoadPicture damaged={false} className="block w-full" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
          <RoadPicture damaged className="block w-full" />
        </div>
        <span className="absolute inset-y-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${split}%` }} aria-hidden />
        <span className="absolute top-2 left-2 rounded bg-ink/80 px-2 py-1 text-xs font-semibold text-white">Before</span>
        <span className="absolute top-2 right-2 rounded bg-ink/80 px-2 py-1 text-xs font-semibold text-white">After</span>
      </div>
      <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} aria-label="Compare before and after" className="h-8 w-full accent-brand" />
      <p className="text-sm text-muted">Drag to compare. Drawings are used in place of photos.</p>
    </div>
  )
}
