import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { photoForm } from '@/shared/api/photo'
import { PhotoPicker } from '@/shared/components/PhotoPicker'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, Field, Loaded, Page, Panel, Select, TextArea } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { conditionLabel, conditions } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Condition } from '@/shared/types'
import { addInspectionPhoto, completeTask, getUpdateForm, sendUpdate, usingMock, type UpdateForm } from '../api'
import { compressPhoto, formatBytes, type PreparedPhoto } from '../compressPhoto'
import { ChecklistInput } from '../components/ChecklistInput'
import { ConnectionStatus } from '../components/ConnectionStatus'
import { RepairRequestForm } from '../components/RepairRequestForm'
import { currentUserId, saveQueuedInspection, type QueuedPhoto } from '../offlineQueue'

const FRESH_MS = 5 * 60_000

interface LocationNote {
  attached: boolean
  message: string
}

function describeLocation(form: FormData, capturedAtMs: number): LocationNote {
  const lat = form.get('lat')
  const lng = form.get('lng')
  if (lat !== null && lng !== null) {
    const accuracy = form.get('accuracyM')
    const detail = accuracy !== null ? `, accurate to about ${Math.round(Number(accuracy))} m` : ''
    return { attached: true, message: `Location and capture time recorded (${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}${detail}).` }
  }
  if (Date.now() - capturedAtMs >= FRESH_MS) {
    return {
      attached: false,
      message: 'This photo is more than 5 minutes old, so your current location was not attached. It loses 40 trust points and will need officer review.',
    }
  }
  return {
    attached: false,
    message: 'Location was not recorded (access may be denied or GPS is unavailable). The photo loses 40 trust points and will need officer review.',
  }
}

function formToQueuedPhoto(file: File, form: FormData): QueuedPhoto {
  const lat = form.get('lat')
  const lng = form.get('lng')
  const accuracy = form.get('accuracyM')
  return {
    blob: file,
    name: file.name,
    type: file.type || 'image/jpeg',
    capturedAt: String(form.get('capturedAt') ?? new Date(file.lastModified).toISOString()),
    lat: lat !== null ? Number(lat) : null,
    lng: lng !== null ? Number(lng) : null,
    accuracyM: accuracy !== null ? Number(accuracy) : null,
  }
}

function InspectionForm({ asset, checklist, taskId }: UpdateForm & { taskId: string | null }) {
  const notSaved = useNotSaved()
  const [draftId, setDraftId] = useState(() => crypto.randomUUID())
  const [condition, setCondition] = useState<Condition>(asset.condition)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [notes, setNotes] = useState('')
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null)
  const [photoKey, setPhotoKey] = useState(0)
  const [compressing, setCompressing] = useState(false)
  const [savedInspectionId, setSavedInspectionId] = useState<string | null>(null)
  const [taskDone, setTaskDone] = useState(false)
  const [taskError, setTaskError] = useState('')
  const [completedInspection, setCompletedInspection] = useState<{ id: string; condition: Condition } | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [savedMessage, setSavedMessage] = useState('')
  const [locationNote, setLocationNote] = useState<LocationNote | null>(null)
  const [error, setError] = useState('')

  function toggleItem(item: string, value: boolean) {
    setChecked((prev) => ({ ...prev, [item]: value }))
  }

  async function pickPhoto(file: File) {
    setError('')
    setSavedMessage('')
    setLocationNote(null)
    setCompressing(true)
    const prepared = await compressPhoto(file)
    setPhoto(prepared)
    setCompressing(false)
  }

  function resetForm() {
    setDraftId(crypto.randomUUID())
    setChecked({})
    setNotes('')
    setPhoto(null)
    setPhotoKey((k) => k + 1)
    setSavedInspectionId(null)
  }

  function startNewInspection() {
    resetForm()
    setCompletedInspection(null)
    setSavedMessage('')
    setLocationNote(null)
    setTaskDone(false)
    setTaskError('')
    setError('')
  }

  async function retryCompleteTask() {
    if (!taskId || !completedInspection) return
    setBusy(true)
    setTaskError('')
    try {
      await completeTask(taskId, { inspectionId: completedInspection.id })
      setTaskDone(true)
    } catch (cause) {
      setTaskError(cause instanceof Error ? cause.message : 'Could not mark the task as done.')
    } finally {
      setBusy(false)
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (compressing) return
    setBusy(true)
    setError('')
    setSavedMessage('')
    setLocationNote(null)
    setCompletedInspection(null)

    const answers = Object.fromEntries(checklist.map((item) => [item, Boolean(checked[item])]))
    const capturedAt = photo ? new Date(photo.file.lastModified).toISOString() : new Date().toISOString()
    let inspectionId = savedInspectionId
    let preparedForm: FormData | null = null

    async function queueOffline(inspectionSynced: boolean, photoSynced: boolean) {
      const userId = currentUserId()
      if (!userId) throw new Error('Sign in again to save inspections offline.')
      const queuedPhoto = photo && preparedForm ? formToQueuedPhoto(photo.file, preparedForm) : null
      await saveQueuedInspection({
        id: inspectionId ?? draftId,
        userId,
        assetId: asset.id,
        assetName: asset.name,
        condition,
        checklist: answers,
        notes,
        capturedAt,
        taskId,
        photo: queuedPhoto,
        inspectionSynced,
        photoSynced,
        taskSynced: false,
        status: 'pending',
        lastError: null,
        createdAt: new Date().toISOString(),
      })
      setSavedMessage('Saved offline as Pending. It will sync automatically when you are back online.')
      resetForm()
    }

    try {
      if (photo) {
        setStatusMessage('Getting location and capture time…')
        preparedForm = await photoForm(photo.file)
        setLocationNote(describeLocation(preparedForm, photo.file.lastModified))
      }

      if (!usingMock && !navigator.onLine) {
        await queueOffline(false, false)
        return
      }

      if (!inspectionId) {
        setStatusMessage('Saving inspection…')
        const result = await sendUpdate({
          id: draftId,
          assetId: asset.id,
          condition,
          checklist: answers,
          notes,
          capturedAt,
        })
        if (!result.saved || !result.inspectionId) {
          notSaved('The field update was not sent.')
          return
        }
        inspectionId = result.inspectionId
        setSavedInspectionId(inspectionId)
      }

      if (photo && preparedForm) {
        setStatusMessage('Uploading photo…')
        await addInspectionPhoto(inspectionId, preparedForm)
        setSavedMessage('Inspection and photo saved.')
      } else {
        setSavedMessage('Inspection saved without a photo.')
      }

      if (taskId && !taskDone) {
        setStatusMessage('Completing task…')
        try {
          await completeTask(taskId, { inspectionId })
          setTaskDone(true)
        } catch (cause) {
          setTaskError(cause instanceof Error ? cause.message : 'Inspection was saved, but the task could not be marked as done.')
        }
      }

      setCompletedInspection({ id: inspectionId, condition })
      resetForm()
    } catch (cause) {
      if (!usingMock && cause instanceof TypeError) {
        try {
          await queueOffline(Boolean(inspectionId), false)
          return
        } catch (queueErr) {
          setError(queueErr instanceof Error ? queueErr.message : 'Could not save offline.')
          return
        }
      }
      const reason = cause instanceof Error ? cause.message : 'Try again.'
      if (inspectionId && photo) {
        setError(`The inspection is saved, but the photo failed to upload. ${reason} You can retry without creating a second inspection.`)
      } else {
        setError(reason)
      }
    } finally {
      setStatusMessage('')
      setBusy(false)
    }
  }

  const buttonLabel = busy
    ? statusMessage || 'Saving…'
    : compressing
      ? 'Preparing photo…'
      : savedInspectionId
        ? 'Retry photo upload'
        : 'Send update'

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
        <Panel title="Photo" className="space-y-3">
          <PhotoPicker
            key={photoKey}
            label="Take a photo"
            hint="Opens the camera on a phone"
            onPick={pickPhoto}
          />
          {compressing && <p role="status" className="text-sm text-muted">Preparing photo…</p>}
          {photo && !compressing && (
            <p className="text-sm text-muted">
              {photo.compressed
                ? `Compressed from ${formatBytes(photo.originalBytes)} to ${formatBytes(photo.file.size)}.`
                : `Photo size: ${formatBytes(photo.file.size)}.`}
            </p>
          )}
          {!photo && !savedInspectionId && (
            <p className="text-sm text-muted">Add a fresh photo to record GPS and update the asset’s condition.</p>
          )}
        </Panel>
        <Panel title="What you see" className="space-y-4">
          <Field label="Condition">
            <Select name="condition" value={condition} disabled={Boolean(savedInspectionId)} onChange={(e) => setCondition(e.target.value as Condition)}>
              {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
            </Select>
          </Field>
          <ChecklistInput legend="Checklist" items={checklist} values={checked} onChange={toggleItem} />
          <Field label="Notes">
            <TextArea
              name="notes"
              maxLength={2000}
              value={notes}
              disabled={Boolean(savedInspectionId)}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anything else worth recording"
            />
          </Field>
          {savedMessage && (
            <p role="status" className="flex items-start gap-2 rounded-md border border-brand/30 bg-brand-soft p-3 text-sm text-brand-dark">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                {savedMessage} View it in the{' '}
                <Link to={paths.asset(asset.id)} className="font-semibold underline">asset passport</Link>, request a repair below, or submit another update.
              </span>
            </p>
          )}
          {locationNote && (
            <p
              role="status"
              className={
                locationNote.attached
                  ? 'flex items-start gap-2 rounded-md border border-line bg-paper p-3 text-sm text-ink'
                  : 'flex items-start gap-2 rounded-md border border-poor/40 bg-white p-3 text-sm text-ink'
              }
            >
              {locationNote.attached
                ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
                : <TriangleAlert size={18} className="mt-0.5 shrink-0 text-poor" aria-hidden />}
              <span>{locationNote.message}</span>
            </p>
          )}
          <ActionError message={error} />
          {taskDone && (
            <p role="status" className="rounded-md bg-brand-soft p-3 text-sm text-brand-dark">
              Task marked as completed.
            </p>
          )}
          {taskError && (
            <div className="space-y-2">
              <ActionError message={taskError} />
              <Button type="button" variant="secondary" disabled={busy} onClick={retryCompleteTask}>
                Retry completing task
              </Button>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={busy || compressing}>
            {buttonLabel}
          </Button>
          {savedInspectionId && (
            <Button type="button" variant="secondary" className="w-full" disabled={busy} onClick={startNewInspection}>
              Start a new inspection
            </Button>
          )}
        </Panel>
      </form>
      {completedInspection && (
        <RepairRequestForm
          key={completedInspection.id}
          assetId={asset.id}
          inspectionId={completedInspection.id}
          defaultSeverity={completedInspection.condition}
        />
      )}
    </div>
  )
}

export function UpdatePage() {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const taskId = searchParams.get('task')

  return (
    <Loaded result={useApi(id, () => getUpdateForm(id))}>
      {(form) => (
        <Page title={form.asset.name} intro={form.asset.id} actions={<ButtonLink variant="secondary" to={paths.asset(form.asset.id)}>Open passport</ButtonLink>}>
          <ConnectionStatus />
          {taskId && (
            <p role="status" className="rounded-md border border-line bg-paper p-3 text-sm text-ink">
              Completing an inspection task for this asset. It will be marked done only after your update saves.
            </p>
          )}
          <InspectionForm key={`${form.asset.id}:${taskId ?? ''}`} {...form} taskId={taskId} />
        </Page>
      )}
    </Loaded>
  )
}
