import type { AssetModel } from '../api'

const units: Record<string, number> = {
  mm: 0.001, cm: 0.01, m: 1, metre: 1, metres: 1, meter: 1, meters: 1, km: 1000, ft: 0.3048, feet: 0.3048,
  l: 1, litre: 1, litres: 1, liter: 1, liters: 1, kl: 1000, 'lakh litres': 100_000, 'lakh liters': 100_000,
  'sq m': 1, sqm: 1, 'm2': 1, 'm²': 1, 'sq ft': 0.0929, sqft: 0.0929, cent: 40.47, cents: 40.47, acre: 4047, acres: 4047, hectare: 10_000, hectares: 10_000, ha: 10_000,
}

/** Reads a measurement such as "1,00,000 litres" or "0.6 m". Nothing if it is missing or not understood. */
export function measured(specs: Record<string, string>, ...names: string[]): number | undefined {
  const key = Object.keys(specs).find((k) => names.includes(k.trim().toLowerCase()))
  const found = key && /^\s*([\d,]*\.?\d+)\s*([a-z²2 ]*)/i.exec(specs[key])
  if (!found) return
  const unit = found[2].trim().toLowerCase()
  const value = Number(found[1].replaceAll(',', '')) * (unit in units ? units[unit] : 1)
  return value > 0 ? value : undefined
}

export const written = (specs: Record<string, string>, ...names: string[]) =>
  specs[Object.keys(specs).find((k) => names.includes(k.trim().toLowerCase())) ?? '']?.trim() ?? ''

const within = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value))

export const tankSize = ({ specs }: AssetModel) => ({
  height: within(5, measured(specs, 'height') ?? 13, 40),
  litres: within(5_000, measured(specs, 'capacity') ?? 60_000, 2_000_000),
})
export const buildingSize = ({ specs }: AssetModel) => {
  const floors = within(1, Math.round(measured(specs, 'floors') ?? 1), 5)
  return { floors, footprint: within(20, (measured(specs, 'floor area', 'area') ?? 140 * floors) / floors, 3000) }
}
export const poleSize = ({ specs }: AssetModel) => ({ height: within(3, measured(specs, 'height', 'pole') ?? 8, 20) })
export const roadSize = ({ specs }: AssetModel) => ({ width: within(1.5, measured(specs, 'width') ?? 3.75, 20) })
export const drainSize = ({ specs }: AssetModel) => {
  const width = within(0.25, measured(specs, 'width') ?? 0.6, 6)
  return { width, depth: within(0.3, measured(specs, 'depth') ?? Math.max(0.5, width), 3) }
}
export const pondArea = ({ specs }: AssetModel) => within(50, measured(specs, 'surface area', 'area') ?? 1800, 60_000)

const wanted: Record<AssetModel['type'], [label: string, ...names: string[]][]> = {
  tank: [['height', 'height'], ['capacity', 'capacity']],
  building: [['floors', 'floors'], ['floor area', 'floor area', 'area']],
  pond: [['area', 'surface area', 'area']],
  streetlight: [['height', 'height', 'pole']],
  road: [['width', 'width']],
  drain: [['width', 'width'], ['depth', 'depth']],
}

/** Says which sizes come from the record, so nobody takes a standard size for a measurement. */
export function sizeNote(model: AssetModel): string {
  const shape = model.geometry.type !== 'Point'
  const [known, missing]: [string[], string[]] = [[], []]
  for (const [label, ...names] of wanted[model.type]) {
    if (model.type === 'pond' && shape) continue
    if (measured(model.specs, ...names)) known.push(`${label} ${written(model.specs, ...names)}`)
    else missing.push(label)
  }
  if (shape) known.unshift('shape on the map')
  else if (model.type === 'road' || model.type === 'drain') missing.unshift('line on the map')
  return [known.length ? `From the record: ${known.join(', ')}.` : '', missing.length ? `Standard size used for: ${missing.join(', ')}.` : ''].join(' ').trim()
}
