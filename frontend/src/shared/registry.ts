import { createContext, useContext } from 'react'
import type { FeatureModule } from './types'

/** Filled by app/, so a feature can use what others registered without importing them. */
export const RegistryContext = createContext<FeatureModule[]>([])
export const useFeatures = () => useContext(RegistryContext)
