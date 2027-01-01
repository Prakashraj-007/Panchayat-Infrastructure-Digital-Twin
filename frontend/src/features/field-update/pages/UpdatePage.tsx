import { CheckCircle2, CloudUpload, TriangleAlert } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { photoForm } from '@/shared/api/photo'
import { PhotoPicker } from '@/shared/components/PhotoPicker'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, ConditionBadge, Field, Loaded, Page, Panel, Select, TextArea } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { conditionLabel, conditions } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Condition } from '@/shared/types'
import { usingMock, type RainOutcome, type UpdateForm } from '../api'
import { compressPhoto, formatBytes } from '../compressPhoto'
import { ChecklistInput } from '../components/ChecklistInput'
import { ConnectionStatus } from '../components/ConnectionStatus'
import { CopyNote } from '../components/CopyNote'
import { PartPicker } from '../components/PartPicker'
import { RepairRequestForm } from '../components/RepairRequestForm'
import { DueText, taskLabel } from '../components/TaskText'
import { openForm } from '../copies'
import { submit } from '../outbox'
import { nearestPart, ON_ROAD_M } from '../nearestPart'
import { newId } from '../phoneStore'

const outcomes: Record<RainOutcome, string> = { fine: 'No problem', flooded: 'Flooded', blocked: 'Blocked', damaged: 'Damaged' }
const notice = 'flex items-start gap-2 rounded-md border p-3 text-sm'

interface ReadyPhoto {
  file: File
  /** Time and position, read when the photo was taken and not when it is sent. */
  fields: Record<string, string>
  sizeText: string
}

interface Finished {
  inspectionId: string
  assetId: string
  assetName: string
  condition: Condition
  waiting: boolean
  hadPhoto: boolean
}

async function readPhoto(original: File): Promise<ReadyPhoto> {
  const { file, compressed, originalBytes } = await compressPhoto(original)
  const form = await photoForm(file)
  form.delete('file')
  const fields = Object.fromEntries([...form].map(([name, value]) => [name, String(value)]))
  const sizeText = compressed ? `Made smaller: ${formatBytes(originalBytes)} to ${formatBytes(file.size)}.` : `Size: ${formatBytes(file.size)}.`
  return { file, fields, sizeText }
}

function PhotoNote({ photo }: { photo: ReadyPhoto }) {
  const located = 'lat' in photo.fields
  return (
    <p className={`${notice} ${located ? 'border-line bg-paper' : 'border-ink/30 bg-white'}`}>
      {located
        ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
        : <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />}
      <span>
        {located
          ? `Time and position recorded, accurate to about ${Math.round(Number(photo.fields.accuracyM))} m.`
          : 'This photo has no position, because it is an old photo or location is switched off. An officer must check it before the condition changes.'}
        {' '}{photo.sizeText}
      </span>
    </p>
  )
}

function InspectionForm({ asset, checklist, parts, tasks }: UpdateForm) {
  const notSaved = useNotSaved()
  const taskId = useSearchParams()[0].get('task')
  const linked = tasks.find((t) => t.id === taskId)
  const [targetId, setTargetId] = useState(linked?.assetId ?? (parts.length ? '' : asset.id))
  const [condition, setCondition] = useState<Condition | ''>('')
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [notes, setNotes] = useState('')
  const [photo, setPhoto] = useState<ReadyPhoto | null>(null)
  const [photoKey, setPhotoKey] = useState(0)
  const [partNote, setPartNote] = useState('')
  const [reading, setReading] = useState(false)
  const [skipped, setSkipped] = useState<string[]>([])
  const [finishedTasks, setFinishedTasks] = useState<string[]>([])
  const [outcome, setOutcome] = useState<RainOutcome | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [finished, setFinished] = useState<Finished | null>(null)
  const newestPick = useRef(0)
  const inFlight = useRef(false)

  const target = targetId === asset.id ? asset : parts.find((p) => p.id === targetId)
  const open = tasks.filter((t) => t.assetId === targetId && !finishedTasks.includes(t.id))
  const closing = open.filter((t) => !skipped.includes(t.id))
  const items = [...new Set([...checklist, ...closing.flatMap((t) => t.checklist)])]

  /** The photo's position says which 200 m of the road it shows. The user can still change it. */
  function choosePart(fields: Record<string, string>) {
    if (!parts.length) return
    if (!('lat' in fields)) return setPartNote('This photo has no position. Choose the part of the road yourself.')
    const near = nearestPart([Number(fields.lng), Number(fields.lat)], parts)
    if (!near || near.metres > ON_ROAD_M) {
      return setPartNote(`This photo was taken about ${near?.metres ?? 0} m from this road. Check that it is the right road, then choose the part yourself.`)
    }
    // A task for the whole road can only be finished by an inspection of the whole road.
    if (linked?.assetId === asset.id && !finishedTasks.includes(linked.id)) return setPartNote(`This task is for the whole road. The photo was taken at ${near.part.name}.`)
    setTargetId(near.part.id)
    setPartNote(`Chosen from the photo's position: ${near.part.name}. Change it below if it is wrong.`)
  }

  async function pickPhoto(file: File) {
    const pick = ++newestPick.current
    setError('')
    setPhoto(null)
    setPartNote('')
    setReading(true)
    try {
      const ready = await readPhoto(file)
      if (pick !== newestPick.current) return
      setPhoto(ready)
      choosePart(ready.fields)
    } catch (cause) {
      if (pick !== newestPick.current) return
      setError(cause instanceof Error ? cause.message : 'This photo could not be read.')
      setPhotoKey((k) => k + 1)
    } finally {
      if (pick === newestPick.current) setReading(false)
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (inFlight.current || reading || !condition || !target) return
    if (!photo && closing.some((t) => t.kind === 'warranty')) return setError('A warranty check needs a photo.')
    if (usingMock) return notSaved('The field update was not sent.')
    inFlight.current = true
    setBusy(true)
    setError('')
    const inspectionId = newId()
    try {
      const result = await submit(target.name, {
        kind: 'inspection',
        update: {
          id: inspectionId, assetId: target.id, condition, notes, capturedAt: new Date().toISOString(),
          checklist: Object.fromEntries(items.map((item) => [item, Boolean(checked[item])])),
        },
        photo: photo && { id: newId(), file: photo.file, fields: photo.fields },
        tasks: closing.map((t) => ({ id: t.id, outcome: t.kind === 'rain' && outcome ? outcome : null })),
      })
      if (result.state === 'refused' && !result.inspectionSent) return setError(result.message)
      if (result.state === 'refused') setError(`The inspection is saved, but the photo or the task was not accepted. ${result.message}`)
      else setFinishedTasks((done) => [...done, ...closing.map((t) => t.id)])
      setFinished({
        inspectionId, assetId: target.id, assetName: target.name, condition,
        waiting: result.state === 'waiting', hadPhoto: Boolean(photo) && result.state !== 'refused',
      })
      setCondition('')
      setChecked({})
      setNotes('')
      setOutcome('')
      setPhoto(null)
      setPartNote('')
      if (parts.length) setTargetId('') // the next photo may show another part
      setPhotoKey((k) => k + 1)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The update could not be saved. Try again.')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {finished && (
        <div className="space-y-6">
          <p role="status" className={`${notice} border-brand/30 bg-brand-soft text-brand-dark`}>
            {finished.waiting ? <CloudUpload size={18} className="mt-0.5 shrink-0" aria-hidden /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />}
            <span>
              {finished.waiting
                ? `Kept on this phone: ${finished.assetName}. It is sent when the network returns.`
                : <>Inspection saved: <Link to={paths.asset(finished.assetId)} className="font-semibold underline">{finished.assetName}</Link>.</>}
              {!finished.hadPhoto && ' Without an accepted photo, the recorded condition does not change.'}
            </span>
          </p>
          <RepairRequestForm key={finished.inspectionId} assetName={finished.assetName} inspectionId={finished.inspectionId} condition={finished.condition} />
          <h2 className="text-xl font-semibold">Another update for {asset.name}</h2>
        </div>
      )}
      <form onSubmit={save} className="space-y-6">
        {parts.length > 0 && <PartPicker roadId={asset.id} parts={parts} value={targetId} disabled={busy} fromPhoto={partNote} onChange={setTargetId} />}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Panel title="Photo" className="space-y-3">
            <PhotoPicker key={photoKey} label="Take a photo" hint="Stand close to the asset and switch on location" onPick={(file) => void pickPhoto(file)} />
            {reading && <p role="status" className="text-sm text-muted">Reading the photo and your position…</p>}
            {photo && <PhotoNote photo={photo} />}
            {!photo && !reading && <p className="text-sm text-muted">The recorded condition changes only with a photo taken at the asset.</p>}
          </Panel>
          <Panel title="What you see" className="space-y-4">
            <Field label="Condition">
              <Select name="condition" required value={condition} disabled={busy} onChange={(e) => setCondition(e.target.value as Condition)}>
                <option value="">Choose what you see now</option>
                {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
              </Select>
            </Field>
            {target && (
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                Recorded until now: {target.condition ? <ConditionBadge condition={target.condition} /> : 'not inspected'}
              </p>
            )}
            <ChecklistInput legend="Checklist" items={items} values={checked} onChange={(item, value) => setChecked((now) => ({ ...now, [item]: value }))} />
            <Field label="Notes">
              <TextArea name="notes" maxLength={2000} value={notes} disabled={busy} onChange={(e) => setNotes(e.target.value)} placeholder="Anything else worth recording" />
            </Field>
            {open.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-semibold">This inspection finishes</legend>
                {open.map((task) => (
                  <label key={task.id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-5 shrink-0 accent-brand"
                      checked={!skipped.includes(task.id)}
                      onChange={(e) => setSkipped((now) => (e.target.checked ? now.filter((id) => id !== task.id) : [...now, task.id]))}
                    />
                    <span>
                      <span className="block">{taskLabel[task.kind]}: {task.reason}</span>
                      <span className="block text-sm"><DueText task={task} /></span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            {closing.some((t) => t.kind === 'rain') && (
              <Field label="After the rain">
                <Select required value={outcome} onChange={(e) => setOutcome(e.target.value as RainOutcome)}>
                  <option value="">Choose what you found</option>
                  {Object.entries(outcomes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
            )}
            <ActionError message={error} />
            <Button type="submit" className="w-full" disabled={busy || reading}>{busy ? 'Saving…' : reading ? 'Reading the photo…' : 'Save update'}</Button>
          </Panel>
        </div>
      </form>
    </div>
  )
}

export function UpdatePage() {
  const { id = '' } = useParams()
  return (
    <Loaded result={useApi(id, () => openForm(id))}>
      {({ data: form, savedAt }) => (
        <Page title={form.asset.name} intro={form.asset.id} actions={<ButtonLink variant="secondary" to={paths.asset(form.asset.id)}>Open passport</ButtonLink>}>
          <ConnectionStatus />
          <CopyNote savedAt={savedAt} />
          <InspectionForm key={form.asset.id} {...form} />
        </Page>
      )}
    </Loaded>
  )
}
