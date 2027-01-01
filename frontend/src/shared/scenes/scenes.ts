import day from './day.webp'
import dayBanner from './day-banner.webp'
import night from './night.webp'
import nightBanner from './night-banner.webp'
import sunrise from './sunrise.webp'
import sunriseBanner from './sunrise-banner.webp'
import sunset from './sunset.webp'
import sunsetBanner from './sunset-banner.webp'

export interface Scene {
  src: string
  /** A small, wide version for the top of the dashboard. */
  banner: string
  greeting: string
  /** Shown while the picture loads. */
  colour: string
}

const scenes = {
  sunrise: { src: sunrise, banner: sunriseBanner, greeting: 'Good morning', colour: '#6b5a8c' },
  day: { src: day, banner: dayBanner, greeting: 'Good day', colour: '#3f8fc9' },
  sunset: { src: sunset, banner: sunsetBanner, greeting: 'Good evening', colour: '#7a3f70' },
  night: { src: night, banner: nightBanner, greeting: 'Good evening', colour: '#16233f' },
} satisfies Record<string, Scene>

/** The scene for this time of day in Kanniyakumari, wherever the device is. */
export function sceneAt(date: Date): Scene {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(date))
  if (hour >= 5 && hour < 9) return scenes.sunrise
  if (hour >= 9 && hour < 16) return scenes.day
  if (hour >= 16 && hour < 19) return scenes.sunset
  return scenes.night
}
