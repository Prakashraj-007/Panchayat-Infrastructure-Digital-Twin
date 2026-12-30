import { Download } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, Page, Panel, SampleNote } from '@/shared/components/ui'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { importAssets, usesSampleData, type ImportResult } from '../api'

const example = `asset_id,name,type,panchayat,block,latitude,longitude,end_latitude,end_longitude,inspection_every_days,height_m,capacity_litres,floors,floor_area_sq_m,surface_area_sq_m,width_m,depth_m
,Example market drain,drain,Rajakkamangalam,Rajakkamangalam,8.13500,77.36850,8.13590,77.36980,90,,,,,,0.6,0.75
,Example water tank,tank,Rajakkamangalam,Rajakkamangalam,8.13520,77.37020,,,28,12,60000,,,,,
`

export function ImportPage() {
  const { role } = useRole()
  const back = <ButtonLink to={paths.map} variant="secondary">Back to map</ButtonLink>
  return (
    <Page title="Add many assets from a file" intro="Fill in a CSV file, check it here, then save the good rows." actions={back}>
      {role === 'field' ? <p>Only officers can add assets from a file.</p> : <ImportForm />}
    </Page>
  )
}

function ImportForm() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const notSaved = useNotSaved()

  async function send(chosen: File, save: boolean) {
    setBusy(true)
    setError('')
    try {
      const answer = await importAssets(chosen, save)
      if (save && !answer.saved) notSaved('No assets were added.')
      setResult(answer)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The file could not be checked. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function choose(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0]
    e.target.value = '' // so the same file can be chosen again after a correction
    if (!chosen) return
    setFile(chosen)
    setResult(null)
    void send(chosen, false)
  }

  const bad = result?.rows.filter((r) => r.problems.length > 0) ?? []
  const good = (result?.rows.length ?? 0) - bad.length
  return (
    <div className="space-y-6">
      {usesSampleData && <SampleNote>Sample data. Every file gives the same answer, and nothing is saved.</SampleNote>}
      <Panel title="1. Prepare the file" className="space-y-3">
        <p>Download the example, open it in Excel, replace the example rows with your assets and save it as CSV.</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Type is one of: road, tank, drain, building, pond, streetlight.</li>
          <li>The end position is only for roads and drains. It draws a straight line from start to end.</li>
          <li>Leave the asset ID empty to get a new one. Leave the inspection days empty for no routine inspections.</li>
          <li>Sizes are numbers without the unit. They are optional, and the 3D map draws with them.</li>
          <li>Tank: height and capacity. Building: floors and floor area. Pond: surface area. Streetlight: height. Road: width. Drain: width and depth.</li>
        </ul>
        <a download="assets-example.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(example)}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand hover:underline">
          <Download size={18} aria-hidden /> Download the example file
        </a>
      </Panel>
      <Panel title="2. Check the file" className="space-y-3">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">CSV file</span>
          <input type="file" accept=".csv,text/csv" disabled={busy} onChange={choose} className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-md file:border file:border-line file:bg-white file:px-4 file:font-semibold" />
        </label>
        <p role="status" className="text-sm text-muted">{busy ? 'Working…' : file ? `File: ${file.name}` : 'Nothing is saved until you press Save.'}</p>
        <ActionError message={error} />
      </Panel>
      {result && (
        <Panel title={result.saved > 0 ? 'Saved' : '3. Save the good rows'} className="space-y-4">
          {result.saved > 0
            ? <p role="status">{result.saved} {result.saved === 1 ? 'asset was' : 'assets were'} added to the map.{bad.length > 0 && ` ${bad.length} not added. Put only those rows in a new file and correct them.`}</p>
            : <p role="status">{good} good, {bad.length} with a problem.</p>}
          {bad.length > 0 && (
            <ul className="divide-y divide-line border-y border-line">
              {bad.map((r) => (
                <li key={r.row} className="py-2.5">
                  <p className="font-semibold wrap-anywhere">Row {r.row}: {r.name || 'no name'}</p>
                  {r.problems.map((p) => <p key={p} className="text-sm">{p}</p>)}
                </li>
              ))}
            </ul>
          )}
          {result.saved > 0
            ? <ButtonLink to={paths.map}>Open the map</ButtonLink>
            : good > 0 && file && <Button disabled={busy} onClick={() => send(file, true)}>{busy ? 'Saving…' : `Save ${good} good ${good === 1 ? 'row' : 'rows'}`}</Button>}
        </Panel>
      )}
    </div>
  )
}
