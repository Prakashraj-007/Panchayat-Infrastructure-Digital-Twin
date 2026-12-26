import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { AssetTypeTag, ButtonLink, Input, Loaded, Page } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { getAssets } from '../api'
import { Condition } from '../components/Condition'

export function AssetListPage() {
  const result = useApi('assets', getAssets)
  const [search, setSearch] = useState('')
  return (
    <Page title="Assets" intro="Open an asset to see its passport: details, history, old records and repairs." actions={<ButtonLink variant="secondary" to={paths.repairRequests}>Repair requests</ButtonLink>}>
      <Input type="search" aria-label="Search assets" placeholder="Search by name, ID or panchayat" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-md" />
      <Loaded result={result}>
        {(assets) => {
          const shown = assets.filter((a) => `${a.name} ${a.id} ${a.panchayat}`.toLowerCase().includes(search.trim().toLowerCase()))
          if (!shown.length) return <p className="text-muted">No assets match “{search}”.</p>
          return (
            <ul className="divide-y divide-line rounded-lg border border-line bg-white">
              {shown.map((a) => (
                <li key={a.id}>
                  <Link to={paths.asset(a.id)} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-paper md:grid-cols-[2fr_1fr_1fr_7rem_auto]">
                    <span className="min-w-0"><span className="block font-semibold">{a.name}</span><span className="block text-sm text-muted">{a.id}</span></span>
                    <span className="max-md:hidden"><AssetTypeTag type={a.type} /></span>
                    <span className="text-sm text-muted max-md:hidden">{a.panchayat}</span>
                    <span><Condition value={a.condition} /></span>
                    <ChevronRight size={18} className="text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )
        }}
      </Loaded>
    </Page>
  )
}
