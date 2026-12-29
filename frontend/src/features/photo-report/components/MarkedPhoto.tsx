import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { RoadPicture } from '@/shared/components/RoadPicture'
import { Button } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { usesSampleData, type Box, type Defect, type DefectKind, type Report } from '../api'
import { defectLabel } from '../defects'

const SMALLEST = 0.015 // a tap, not a box

type Point = [x: number, y: number]
const between = (a: Point, b: Point): Box => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]

/** The photo keeps its full shape, because cropping it would move the boxes. While `marking` is set, staff drag a box on it. */
export function MarkedPhoto({ report, defects, marking = null, onMark, onCancel }: {
  report: Report
  defects: Defect[]
  marking?: DefectKind | null
  onMark?: (box: Box) => void
  onCancel?: () => void
}) {
  const figure = useRef<HTMLElement>(null)
  const date = formatDate(report.takenOn)

  // On a phone the photo is above the button that starts marking.
  useEffect(() => {
    if (marking) figure.current?.scrollIntoView({ block: 'nearest' })
  }, [marking])

  if (!report.photoUrl && !usesSampleData) {
    return <p className="self-start rounded-lg border border-line bg-white p-6 text-muted">The photo could not be opened. Refresh the page to try again.</p>
  }
  return (
    <figure ref={figure} className="scroll-mt-20 space-y-2 self-start">
      {marking && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-md bg-brand-soft px-3 py-2 text-brand-dark">
          <span>Drag a box around the defect: <strong>{defectLabel[marking]}</strong></span>
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        </div>
      )}
      <div className="relative overflow-hidden rounded-lg">
        {report.photoUrl
          ? <img src={report.photoUrl} alt={`${report.road}, ${date}`} className="block h-auto w-full" />
          : <RoadPicture damaged className="block w-full" />}
        {defects.map((d, i) => d.box && <Outline key={i} box={d.box} label={i + 1} />)}
        {marking && onMark && <DrawArea onMark={onMark} />}
      </div>
      <figcaption className="text-sm text-muted">{report.photoUrl ? `Taken ${date}.` : `Drawing in place of the photo, ${date}.`}</figcaption>
    </figure>
  )
}

function Outline({ box: [x, y, width, height], label }: { box: Box; label?: number }) {
  return (
    <span
      className="absolute border-2 border-white outline-2 outline-ink"
      style={{ left: `${(x - width / 2) * 100}%`, top: `${(y - height / 2) * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` }}
    >
      {label && <span className="absolute left-0 top-0 bg-ink px-1 text-xs font-semibold text-white">{label}</span>}
    </span>
  )
}

/** Covers the photo and turns one drag, by mouse, pen or finger, into a box. */
function DrawArea({ onMark }: { onMark: (box: Box) => void }) {
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)

  function point(e: PointerEvent): Point {
    const area = e.currentTarget.getBoundingClientRect()
    const share = (value: number) => Math.min(Math.max(value, 0), 1)
    return [share((e.clientX - area.left) / area.width), share((e.clientY - area.top) / area.height)]
  }

  return (
    <div
     
      className="absolute inset-0 cursor-crosshair touch-none select-none"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        const start = point(e)
        setDrag({ from: start, to: start })
      }}
      onPointerMove={(e) => {
        if (drag && e.isPrimary) setDrag({ ...drag, to: point(e) })
      }}
      onPointerUp={(e) => {
        if (!drag || !e.isPrimary) return
        const box = between(drag.from, point(e))
        setDrag(null)
        if (box[2] >= SMALLEST && box[3] >= SMALLEST) onMark(box)
      }}
      onPointerCancel={() => setDrag(null)}
    >
      {drag && <Outline box={between(drag.from, drag.to)} />}
    </div>
  )
}
