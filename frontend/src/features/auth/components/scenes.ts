import day from '../assets/day.webp'
import night from '../assets/night.webp'
import sunrise from '../assets/sunrise.webp'
import sunset from '../assets/sunset.webp'

export interface Scene {
  src: string
  greeting: string
  /** Shown while the picture loads. */
  colour: string
}

const scenes = {
  sunrise: { src: sunrise, greeting: 'Good morning', colour: '#6b5a8c' },
  day: { src: day, greeting: 'Good day', colour: '#3f8fc9' },
  sunset: { src: sunset, greeting: 'Good evening', colour: '#7a3f70' },
  night: { src: night, greeting: 'Good evening', colour: '#16233f' },
} satisfies Record<string, Scene>

/** The scene for this time of day in Kanniyakumari, wherever the device is. */
export function sceneAt(date: Date): Scene {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(date))
  if (hour >= 5 && hour < 9) return scenes.sunrise
  if (hour >= 9 && hour < 16) return scenes.day
  if (hour >= 16 && hour < 19) return scenes.sunset
  return scenes.night
}
