/** Photos picked from the gallery were taken somewhere else, so only a fresh photo gets a position. */
const FRESH_MS = 5 * 60_000

const position = () =>
  new Promise<GeolocationPosition | null>((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), { enableHighAccuracy: true, timeout: 10_000 })
  })

/** The form that `save_photo` in backend/app/core/photos.py needs: file, time and position. */
export async function photoForm(file: File, extra: Record<string, string> = {}): Promise<FormData> {
  const form = new FormData()
  form.set('file', file)
  form.set('capturedAt', new Date(file.lastModified).toISOString())
  for (const [name, value] of Object.entries(extra)) form.set(name, value)
  const here = Date.now() - file.lastModified < FRESH_MS ? await position() : null
  if (here) {
    form.set('lat', String(here.coords.latitude))
    form.set('lng', String(here.coords.longitude))
    form.set('accuracyM', String(here.coords.accuracy))
  }
  return form
}
