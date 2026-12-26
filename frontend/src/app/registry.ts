import type { FeatureModule } from '@/shared/types'

/** Finds every features/<name>/index.ts. Adding a folder is enough; there is no list to edit. */
const modules = import.meta.glob<{ feature: FeatureModule }>('../features/*/index.ts', { eager: true })

export const features: FeatureModule[] = Object.entries(modules).map(([file, module]) => {
  if (!module.feature) throw new Error(`${file} must export a constant named "feature".`)
  return module.feature
})
