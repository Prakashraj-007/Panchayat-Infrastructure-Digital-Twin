import { formatDate } from '@/shared/format'
import type { Photo } from '../api'

const stageLabel = { before: 'Before', during: 'During', after: 'After' }

/** The score and its reasons are shown, so an officer can judge a doubtful photo. */
export function Photos({ photos }: { photos: Photo[] }) {
  if (!photos.length) return null
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map((p) => {
        const label = `${p.stage ? `${stageLabel[p.stage]}, ` : ''}${formatDate(p.capturedOn)}`
        return (
          <li key={p.id} className="space-y-1 text-sm">
            {p.url ? (
              <a href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt={`Photo: ${label}`} loading="lazy" className="aspect-square w-full rounded-md object-cover" /></a>
            ) : (
              <span className="grid aspect-square place-items-center rounded-md bg-paper p-2 text-center text-muted">Photo cannot be opened</span>
            )}
            <p className="font-semibold">{label}</p>
            <p className="text-muted">
              {p.reviewStatus === 'pending' ? p.trustScore !== null && `Score ${p.trustScore}` : p.reviewStatus === 'accepted' ? 'Accepted' : 'Rejected'}
              {p.trustReasons.length > 0 && `. ${p.trustReasons.join(', ')}`}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
