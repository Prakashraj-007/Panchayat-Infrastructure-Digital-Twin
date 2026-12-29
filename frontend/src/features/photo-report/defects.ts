import type { Defect, DefectKind } from './api'

/** The codes come from the RDD2022 road damage photos, which the model learns from. */
export const defectLabel: Record<DefectKind, string> = {
  D40: 'Pothole',
  D00: 'Crack along the road',
  D10: 'Crack across the road',
  D20: 'Net-like cracks',
}
export const defectKinds = Object.keys(defectLabel) as DefectKind[]

const count = (n: number, word: string) => (n ? [`${n} ${word}${n === 1 ? '' : 's'}`] : [])

/** For example "2 potholes, 1 crack". */
export function summary(defects: Defect[]): string {
  const potholes = defects.filter((d) => d.kind === 'D40').length
  return [...count(potholes, 'pothole'), ...count(defects.length - potholes, 'crack')].join(', ') || 'No defects marked'
}
