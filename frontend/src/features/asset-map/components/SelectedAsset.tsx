import { X } from 'lucide-react'
import { useState } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, AssetTypeTag, Button, ButtonLink } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { approveAsset, type MapAsset } from '../api'
import { Condition } from './Condition'

export function SelectedAsset({ asset, onClose, onApproved }: { asset: MapAsset; onClose: () => void; onApproved: () => void }) {
  const { role } = useRole()
  const notSaved = useNotSaved()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function approve() {
    setBusy(true)
    setError('')
    try {
      if ((await approveAsset(asset.id)).saved) onApproved()
      else notSaved('The asset was not approved.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The asset was not approved. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="absolute inset-x-3 bottom-8 z-10 rounded-lg border border-line bg-white p-4 shadow-lg sm:right-auto sm:w-80">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{asset.name}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center text-muted hover:text-ink"><X size={18} aria-hidden /></button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-3"><AssetTypeTag type={asset.type} /><Condition value={asset.condition} /></div>
      <p className="mt-2 text-sm text-muted">{asset.panchayat}. {asset.lastInspectedOn ? `Last inspected ${formatDate(asset.lastInspectedOn)}.` : 'No inspection yet.'}</p>
      {!asset.verified && <p className="mt-1 text-sm font-semibold">Waiting for an officer's approval</p>}
      {!asset.verified && role !== 'field' && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-muted">Check the name, type and position before approving.</p>
          <ActionError message={error} />
          <Button className="w-full" disabled={busy} onClick={approve}>{busy ? 'Saving…' : 'Approve asset'}</Button>
        </div>
      )}
      <ButtonLink to={paths.asset(asset.id)} variant={!asset.verified && role !== 'field' ? 'secondary' : 'primary'} className="mt-3 w-full">Open passport</ButtonLink>
    </div>
  )
}
