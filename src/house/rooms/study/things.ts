import { en } from '../../../content/i18n/en.ts'
import type { RoomThing } from '../../world.ts'

/** In Tab order. He stands beside what he uses; the lamp hangs above him. */
export const things: readonly RoomThing[] = [
  { id: 'sunflower', label: en.ui.sunflower, box: [48, 154, 27, 60], at: 35, face: 1 },
  { id: 'sunshroom', label: en.ui.sunshroom, box: [84, 187, 16, 26], at: 112, face: -1 },
  { id: 'fan', label: en.ui.fan, box: [139, 141, 18, 30], at: 126, face: 1 },
  { id: 'study-pylon', label: 'Pylon: X-ray', box: [147, 188, 15, 23], at: 175, face: -1, opens: 'xray' },
  { id: 'album', label: en.ui.hotspots.album, box: [164, 153, 30, 18], at: 207, face: -1, opens: 'gallery' },
  { id: 'study-lamp', label: 'Lamp', box: [217, 20, 23, 50], at: 222, face: 1 },
  { id: 'study-laptop', label: en.ui.hotspots.pc, box: [236, 139, 52, 32], at: 301, face: -1, opens: 'projects' },
  { id: 'drawer', label: en.ui.hotspots.drawer, box: [290, 179, 28, 31], at: 331, face: -1, opens: 'cv' },
]
