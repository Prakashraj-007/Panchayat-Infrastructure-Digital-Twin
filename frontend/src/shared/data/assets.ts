import { daysFromToday } from '../format'
import type { Asset, AssetType, Condition } from '../types'

/*
 * SAMPLE DATA. Place names are real; positions are approximate. Conditions, costs,
 * dates and contractors are invented and say nothing about real assets or firms.
 */
const places = {
  RJ: { block: 'Rajakkamangalam', panchayat: 'Rajakkamangalam' },
  DH: { block: 'Rajakkamangalam', panchayat: 'Dharmapuram' },
  TH: { block: 'Thovalai', panchayat: 'Thovalai' },
  CH: { block: 'Thovalai', panchayat: 'Chenbagaramanputhoor' },
  VT: { block: 'Agastheeswaram', panchayat: 'Vadakku Thamaraikulam' },
  VL: { block: 'Kurunthancode', panchayat: 'Vellichanthai' },
}

const contractors = ['Sample Contractor A', 'Sample Contractor B', 'Sample Contractor C', 'Sample Contractor D']

function asset(
  place: keyof typeof places,
  code: string,
  type: AssetType,
  name: string,
  condition: Condition,
  [lng, lat]: [number, number],
  [builtDaysAgo, inspectedDaysAgo, warrantyInDays]: [number, number, number | null],
  cost: number,
  contractor: number,
  specs: Record<string, string>,
): Asset {
  return {
    id: `KK-${place}-${code}-01`,
    name,
    type,
    condition,
    ...places[place],
    lng,
    lat,
    builtOn: daysFromToday(-builtDaysAgo),
    lastInspectedOn: daysFromToday(-inspectedDaysAgo),
    warrantyEndsOn: warrantyInDays === null ? null : daysFromToday(warrantyInDays),
    contractor: contractors[contractor],
    cost,
    specs,
  }
}

export const assets: Asset[] = [
  asset('RJ', 'RD', 'road', 'Rajakkamangalam main link road', 'poor', [77.36906, 8.13548], [1069, 34, 26], 4200000, 0, { Length: '1.8 km', Width: '3.75 m', Surface: 'Bituminous' }),
  asset('RJ', 'OT', 'tank', 'Rajakkamangalam east overhead tank', 'fair', [77.3702, 8.1352], [2900, 61, null], 2850000, 1, { Capacity: '60,000 litres', Height: '12 m', Material: 'Reinforced concrete' }),
  asset('RJ', 'BL', 'building', 'Rajakkamangalam panchayat office', 'good', [77.3689, 8.1345], [1500, 20, 325], 3600000, 2, { Floors: '1', 'Floor area': '180 sq m', Use: 'Office' }),
  asset('RJ', 'PD', 'pond', 'Rajakkamangalam community pond', 'fair', [77.3712, 8.1342], [3600, 92, null], 1200000, 3, { 'Surface area': '2,400 sq m', Depth: '3 m', Embankment: 'Earthen' }),
  asset('RJ', 'SL', 'streetlight', 'Rajakkamangalam junction streetlight', 'critical', [77.3696, 8.136], [353, 6, 12], 48000, 0, { Lamp: 'LED 90 W', Pole: '8 m steel', Power: 'Grid' }),

  asset('DH', 'RD', 'road', 'Dharmapuram school road', 'critical', [77.39287, 8.14768], [1103, 12, -8], 3100000, 1, { Length: '1.0 km', Width: '3 m', Surface: 'Bituminous' }),
  asset('DH', 'OT', 'tank', 'Dharmapuram overhead tank', 'good', [77.3939, 8.1492], [1250, 45, 575], 3100000, 2, { Capacity: '1,00,000 litres', Height: '14 m', Material: 'Reinforced concrete' }),
  asset('DH', 'DR', 'drain', 'Dharmapuram market drain', 'poor', [77.391, 8.1461], [700, 38, 30], 760000, 3, { Length: '420 m', Type: 'Covered', Width: '0.6 m' }),
  asset('DH', 'BL', 'building', 'Dharmapuram anganwadi centre', 'good', [77.3949, 8.1478], [900, 25, 195], 1450000, 0, { Floors: '1', 'Floor area': '75 sq m', Use: 'Anganwadi' }),
  asset('DH', 'PD', 'pond', 'Dharmapuram temple pond', 'fair', [77.3902, 8.1484], [4100, 120, null], 950000, 1, { 'Surface area': '1,800 sq m', Depth: '2.5 m', Embankment: 'Stone lined' }),

  asset('TH', 'RD', 'road', 'Thovalai flower market road', 'fair', [77.5041, 8.22991], [780, 50, 315], 3900000, 2, { Length: '1.4 km', Width: '3.75 m', Surface: 'Concrete' }),
  asset('TH', 'OT', 'tank', 'Thovalai north overhead tank', 'critical', [77.5061, 8.2336], [6100, 9, null], 1900000, 3, { Capacity: '30,000 litres', Height: '10 m', Material: 'Reinforced concrete' }),
  asset('TH', 'DR', 'drain', 'Thovalai bus stop drain', 'good', [77.5028, 8.2281], [410, 28, 320], 680000, 0, { Length: '300 m', Type: 'Open', Width: '0.5 m' }),
  asset('TH', 'BL', 'building', 'Thovalai community hall', 'fair', [77.5055, 8.2299], [2200, 75, null], 4200000, 1, { Floors: '2', 'Floor area': '340 sq m', Use: 'Community hall' }),
  asset('TH', 'SL', 'streetlight', 'Thovalai market streetlight', 'good', [77.5036, 8.2309], [240, 15, 125], 52000, 2, { Lamp: 'LED 90 W', Pole: '8 m steel', Power: 'Grid' }),

  asset('CH', 'OT', 'tank', 'Chenbagaramanputhoor overhead tank', 'good', [77.4782, 8.2438], [980, 33, 845], 2700000, 3, { Capacity: '60,000 litres', Height: '12 m', Material: 'Reinforced concrete' }),
  asset('CH', 'DR', 'drain', 'Chenbagaramanputhoor canal side drain', 'poor', [77.4768, 8.2424], [1020, 48, 75], 540000, 0, { Length: '260 m', Type: 'Open', Width: '0.45 m' }),
  asset('CH', 'BL', 'building', 'Chenbagaramanputhoor library', 'good', [77.4795, 8.2429], [640, 40, 455], 1650000, 1, { Floors: '1', 'Floor area': '95 sq m', Use: 'Library' }),
  asset('CH', 'PD', 'pond', 'Chenbagaramanputhoor irrigation pond', 'poor', [77.4774, 8.2447], [3900, 135, null], 1350000, 2, { 'Surface area': '3,200 sq m', Depth: '3.5 m', Embankment: 'Earthen' }),
  asset('CH', 'SL', 'streetlight', 'Chenbagaramanputhoor solar streetlight', 'fair', [77.4789, 8.2418], [360, 70, 5], 61000, 3, { Lamp: 'LED 40 W', Pole: '6 m steel', Power: 'Solar' }),

  asset('VT', 'RD', 'road', 'Thamaraikulam coconut grove road', 'good', [77.47436, 8.10068], [300, 18, 795], 5200000, 0, { Length: '1.9 km', Width: '3.75 m', Surface: 'Bituminous' }),
  asset('VT', 'OT', 'tank', 'Thamaraikulam overhead tank', 'fair', [77.4757, 8.1021], [2400, 66, null], 2450000, 1, { Capacity: '60,000 litres', Height: '12 m', Material: 'Reinforced concrete' }),
  asset('VT', 'DR', 'drain', 'Thamaraikulam colony drain', 'critical', [77.4731, 8.103], [1090, 4, 44], 610000, 2, { Length: '340 m', Type: 'Open', Width: '0.5 m' }),
  asset('VT', 'PD', 'pond', 'Thamaraikulam lotus pond', 'good', [77.4766, 8.1007], [2800, 30, null], 1800000, 3, { 'Surface area': '4,000 sq m', Depth: '3 m', Embankment: 'Stone lined' }),
  asset('VT', 'SL', 'streetlight', 'Thamaraikulam bus stand streetlight', 'good', [77.4748, 8.0996], [200, 22, 165], 50000, 0, { Lamp: 'LED 90 W', Pole: '8 m steel', Power: 'Grid' }),

  asset('VL', 'RD', 'road', 'Vellichanthai hospital road', 'fair', [77.31611, 8.16111], [850, 55, 245], 2900000, 1, { Length: '1.0 km', Width: '3 m', Surface: 'Paver block' }),
  asset('VL', 'DR', 'drain', 'Vellichanthai main drain', 'fair', [77.3148, 8.1618], [600, 58, 130], 820000, 2, { Length: '510 m', Type: 'Covered', Width: '0.6 m' }),
  asset('VL', 'BL', 'building', 'Vellichanthai primary school block', 'poor', [77.317, 8.1624], [5200, 82, null], 2100000, 3, { Floors: '1', 'Floor area': '210 sq m', Use: 'School' }),
  asset('VL', 'PD', 'pond', 'Vellichanthai village pond', 'good', [77.3154, 8.1599], [2600, 42, null], 890000, 0, { 'Surface area': '1,600 sq m', Depth: '2 m', Embankment: 'Earthen' }),
  asset('VL', 'SL', 'streetlight', 'Vellichanthai school streetlight', 'fair', [77.3178, 8.1613], [330, 64, 35], 47000, 1, { Lamp: 'LED 60 W', Pole: '7 m steel', Power: 'Grid' }),
]

/** Asset by ID. Throws so that a typo in a mock file is noticed at once. */
export function assetById(id: string): Asset {
  const found = assets.find((a) => a.id === id)
  if (!found) throw new Error(`No asset with ID ${id}.`)
  return found
}
