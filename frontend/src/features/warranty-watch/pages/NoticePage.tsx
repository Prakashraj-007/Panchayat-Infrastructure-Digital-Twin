import { useParams } from 'react-router'
import { ButtonLink, Field, Input, Loaded, Page, Panel, SampleNote, TextArea } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { getNotice } from '../api'

export function NoticePage() {
  const { id = '' } = useParams()
  return (
    <Loaded result={useApi(id, () => getNotice(id))}>
      {(notice) => (
        <Page title="Notice draft" intro={notice.assetName} actions={<ButtonLink variant="secondary" to={paths.warranty}>All warranties</ButtonLink>}>
          <Panel className="max-w-3xl space-y-4">
            <SampleNote>Draft only. An officer must check the facts and wording before anything is sent.</SampleNote>
            <Field label="Subject"><Input defaultValue={notice.subject} /></Field>
            <Field label="Text"><TextArea rows={16} defaultValue={notice.body} /></Field>
          </Panel>
        </Page>
      )}
    </Loaded>
  )
}
