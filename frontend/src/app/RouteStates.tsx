import { useRouteError } from 'react-router'
import { ButtonLink, ErrorMessage, Page } from '@/shared/components/ui'
import { paths } from '@/shared/paths'

export function NotFound() {
  return (
    <Page title="Page not found" intro="The link may be old, or the feature is not in this version.">
      <ButtonLink to={paths.dashboard}>Go to dashboard</ButtonLink>
    </Page>
  )
}

export function RouteError() {
  const error = useRouteError()
  return (
    <Page title="This screen stopped working">
      <ErrorMessage message={error instanceof Error ? error.message : 'Unknown error.'} />
      <ButtonLink to={paths.dashboard} reloadDocument>Reload dashboard</ButtonLink>
    </Page>
  )
}
