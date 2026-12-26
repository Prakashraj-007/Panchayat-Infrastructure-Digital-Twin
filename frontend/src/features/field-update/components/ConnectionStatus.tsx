import { Wifi, WifiOff } from 'lucide-react'
import { useOnline } from '@/shared/hooks/useOnline'

export function ConnectionStatus() {
  const online = useOnline()
  const Icon = online ? Wifi : WifiOff
  return (
    <p role="status" className="flex items-start gap-3 rounded-lg border border-line bg-white p-4">
      <Icon size={20} className="mt-0.5 shrink-0 text-brand" aria-hidden />
      <span>
        <span className="block font-semibold">{online ? 'Online' : 'Offline'}</span>
        <span className="text-sm text-muted">{online ? '2 sample updates are waiting to be sent.' : 'Saving updates for later is not built yet.'}</span>
      </span>
    </p>
  )
}
