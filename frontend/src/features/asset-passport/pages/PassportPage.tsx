import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { AssetTypeTag, ButtonLink, Loaded, Page } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { getPassport } from '../api'
import { Condition } from '../components/Condition'
import { Details } from '../components/Details'
import { History } from '../components/History'
import { OldRecords } from '../components/OldRecords'
import { Repairs } from '../components/Repairs'
import { Tabs } from '../components/Tabs'

const tabs = [
  { id: 'details', label: 'Details' },
  { id: 'history', label: 'Work history' },
  { id: 'old-records', label: 'Old records' },
  { id: 'repairs', label: 'Repairs' },
]

export function PassportPage() {
  const { id = '' } = useParams()
  const { role } = useRole()
  const [search, setSearch] = useSearchParams()
  const tab = search.get('tab') ?? 'details'
  // Counts saves, so the passport is loaded again after one.
  const [version, setVersion] = useState(0)
  const saved = () => setVersion((v) => v + 1)
  const result = useApi(`${id}:${version}`, () => getPassport(id))

  return (
    <Loaded result={result}>
      {(passport) => (
        <Page
          title={passport.asset.name}
          intro={<span className="flex flex-wrap items-center gap-3"><AssetTypeTag type={passport.asset.type} /><Condition value={passport.asset.condition} /><span className="text-sm">{passport.asset.id}</span></span>}
          actions={
            <>
              <ButtonLink variant="secondary" to={paths.assets}>All assets</ButtonLink>
              {(role === 'field' || role === 'panchayat') && <ButtonLink to={paths.fieldUpdateForm(passport.asset.id)}>Update condition</ButtonLink>}
            </>
          }
        >
          <Tabs tabs={tabs} active={tab} onChange={(t) => setSearch({ tab: t }, { replace: true })} />
          {tab === 'history' && <History passport={passport} />}
          {tab === 'old-records' && <OldRecords passport={passport} onSaved={saved} />}
          {tab === 'repairs' && <Repairs passport={passport} onSaved={saved} />}
          {!['history', 'old-records', 'repairs'].includes(tab) && <Details asset={passport.asset} />}
        </Page>
      )}
    </Loaded>
  )
}
