import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ActionError, AssetTypeTag, Button, Loaded, Panel } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { generateRoutineTasks, getTasks, type TaskKind } from '../api'

const kindLabel: Record<TaskKind, string> = {
  routine: 'Routine',
  warranty: 'Warranty',
  rain: 'Rain check',
}

export function TaskList() {
  const officer = useRole().role !== 'field'
  const [reload, setReload] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const result = useApi(`tasks:${reload}`, getTasks)

  async function runRoutine() {
    setGenerating(true)
    setMessage('')
    setError('')
    try {
      const res = await generateRoutineTasks()
      setMessage(
        res.created > 0
          ? `Created ${res.created} routine task${res.created === 1 ? '' : 's'} (${res.skipped} skipped).`
          : `No new routine tasks needed (${res.skipped} skipped).`,
      )
      setReload((n) => n + 1)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create routine tasks.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Panel
      title="Open tasks"
      aside={
        officer ? (
          <Button variant="secondary" disabled={generating} onClick={runRoutine}>
            {generating ? 'Checking…' : 'Create routine tasks'}
          </Button>
        ) : undefined
      }
      className="space-y-3"
    >
      {message && <p role="status" className="rounded-md bg-brand-soft p-3 text-sm text-brand-dark">{message}</p>}
      <ActionError message={error} />
      <Loaded result={result}>
        {(tasks) =>
          tasks.length === 0 ? (
            <p className="text-sm text-muted">No open tasks assigned to you right now.</p>
          ) : (
            <ul className="divide-y divide-line rounded-md border border-line">
              {tasks.map((task) => (
                <li key={task.id}>
                  <Link
                    to={`${paths.fieldUpdateForm(task.assetId)}?task=${encodeURIComponent(task.id)}`}
                    className="flex items-center gap-3 p-3 hover:bg-paper"
                  >
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{task.assetName}</span>
                        <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-ink">{kindLabel[task.kind]}</span>
                        {task.overdue && (
                          <span className="rounded-full bg-critical px-2 py-0.5 text-xs font-semibold text-white">Overdue</span>
                        )}
                      </span>
                      <span className="block text-sm text-muted">{task.reason}</span>
                      <span className="flex flex-wrap items-center gap-3 text-sm text-muted">
                        <AssetTypeTag type={task.assetType} />
                        {task.dueOn && <span>Due {formatDate(task.dueOn)}</span>}
                      </span>
                    </span>
                    <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
    </Panel>
  )
}
