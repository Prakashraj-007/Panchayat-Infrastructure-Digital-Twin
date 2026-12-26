import { createBrowserRouter, Navigate, RouterProvider, type RouteObject } from 'react-router'
import { ToastProvider } from '@/shared/components/Toast'
import { Loading } from '@/shared/components/ui'
import { paths } from '@/shared/paths'
import { RegistryContext } from '@/shared/registry'
import { RoleProvider } from '@/shared/role'
import { Layout } from './Layout'
import { RoleGate } from './RoleGate'
import { NotFound, RouteError } from './RouteStates'
import { features } from './registry'

const insideLayout: RouteObject[] = features
  .filter((f) => !f.standalone)
  .map((f) => ({ element: <RoleGate roles={f.roles} />, errorElement: <RouteError />, children: f.routes }))

const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    hydrateFallbackElement: <Loading />,
    children: [
      ...features.filter((f) => f.standalone).flatMap((f) => f.routes),
      {
        element: <Layout />,
        children: [
          { index: true, element: <Navigate to={paths.dashboard} replace /> },
          ...insideLayout,
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])

export function App() {
  return (
    <RegistryContext value={features}>
      <RoleProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </RoleProvider>
    </RegistryContext>
  )
}
