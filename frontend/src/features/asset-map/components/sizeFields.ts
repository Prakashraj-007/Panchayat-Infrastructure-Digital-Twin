import type { AssetType } from '@/shared/types'

export interface SizeField {
  /** Also the heading in the CSV file. Keep it the same as in the backend's `sizes.py`. */
  key: string
  label: string
  min: number
  max: number
  step: number | 'any'
  example: string
}

/** The sizes asked for when adding an asset. The 3D map draws the asset with them. */
export const sizeFields: Record<AssetType, SizeField[]> = {
  tank: [
    { key: 'height_m', label: 'Height (metres)', min: 1, max: 60, step: 'any', example: '12' },
    { key: 'capacity_litres', label: 'Capacity (litres)', min: 500, max: 5_000_000, step: 'any', example: '60000' },
  ],
  building: [
    { key: 'floors', label: 'Floors', min: 1, max: 20, step: 1, example: '1' },
    { key: 'floor_area_sq_m', label: 'Floor area of all floors (sq m)', min: 4, max: 50_000, step: 'any', example: '180' },
  ],
  pond: [{ key: 'surface_area_sq_m', label: 'Surface area (sq m)', min: 10, max: 5_000_000, step: 'any', example: '2400' }],
  streetlight: [{ key: 'height_m', label: 'Pole height (metres)', min: 2, max: 40, step: 'any', example: '8' }],
  road: [{ key: 'width_m', label: 'Width (metres)', min: 1, max: 40, step: 'any', example: '3.75' }],
  drain: [
    { key: 'width_m', label: 'Width (metres)', min: 0.1, max: 20, step: 'any', example: '0.6' },
    { key: 'depth_m', label: 'Depth (metres)', min: 0.1, max: 10, step: 'any', example: '0.75' },
  ],
}
