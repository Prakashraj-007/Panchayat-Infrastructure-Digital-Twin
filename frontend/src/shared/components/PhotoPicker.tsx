import { Camera } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Opens the phone camera or a file chooser. The photo stays in the browser unless `onPick` sends it. */
export function PhotoPicker({ label, hint = 'The photo stays on this device', onPick }: { label: string; hint?: string; onPick?: (file: File) => void }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return (
    <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border-2 border-dashed border-line bg-paper text-center hover:border-brand focus-within:border-brand">
      {url ? (
        <img src={url} alt="Your selected photo" className="max-h-80 w-full object-contain" />
      ) : (
        <span className="flex flex-col items-center gap-2 p-6">
          <Camera size={28} className="text-brand" aria-hidden />
          <span className="font-semibold">{label}</span>
          <span className="text-sm text-muted">{hint}</span>
        </span>
      )}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (!file) return
          setUrl(URL.createObjectURL(file))
          onPick?.(file)
        }}
      />
    </label>
  )
}
