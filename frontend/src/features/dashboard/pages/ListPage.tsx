import { useParams } from 'react-router'
import { ButtonLink, Loaded, Page, Panel } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { getList, type ListKind } from '../api'
import { ItemList } from '../components/ItemList'
import { lists } from '../components/lists'

export function ListPage() {
  const { kind = '' } = useParams()
  const back = <ButtonLink to={paths.dashboard} variant="secondary">Back to dashboard</ButtonLink>
  if (!Object.hasOwn(lists, kind)) return <Page title="List not found" actions={back}><p>Open a list from the dashboard.</p></Page>
  const known = kind as ListKind
  return <Page title={lists[known].title} intro={lists[known].intro} actions={back}><List kind={known} /></Page>
}

function List({ kind }: { kind: ListKind }) {
  const role = useRole().role ?? 'field'
  const result = useApi(`${kind}:${role}`, () => getList(kind, role))
  return (
    <Loaded result={result}>
      {(items) => <Panel title={`${items.length} in this list`}>{items.length ? <ItemList items={items} /> : <p className="text-muted">Nothing here right now.</p>}</Panel>}
    </Loaded>
  )
}
