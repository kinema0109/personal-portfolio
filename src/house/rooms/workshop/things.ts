import { en } from '../../../content/i18n/en.ts'
import type { RoomThing } from '../../world.ts'

const title = (id: keyof typeof en.cases) => en.cases[id].title

/** In Tab order; the small ones come last, so they lie over their neighbours where fingers need more room than the art. */
export const things: readonly RoomThing[] = [
  { id: 'boxes', label: `Parcels: ${title('cbpo-shipping')}`, box: [16, 155, 45, 52], at: 74, face: -1, opens: 'cbpo-shipping' },
  { id: 'printer', label: `3D printer: ${title('cbpo-cicd')}`, box: [68, 135, 46, 74], at: 127, face: -1, opens: 'cbpo-cicd' },
  { id: 'seer', label: 'Grey Seer', box: [188, 134, 75, 82], at: 168, face: 1, say: 'If it smears, the brush betrayed me.' },
  { id: 'lamp', label: 'Lamp', box: [241, 78, 96, 56], at: 298, face: 1 },
  { id: 'laptop', label: 'Laptop: Projects', box: [331, 133, 52, 36], at: 318, face: 1, opens: 'projects' },
  { id: 'rack', label: `Servers: ${title('cbpo-migration')}`, box: [334, 176, 33, 25], at: 380, face: -1, opens: 'cbpo-migration' },
  { id: 'cabinet', label: `Cabinet: ${title('cbpo-mcp')}`, box: [408, 121, 57, 92], at: 396, face: 1, opens: 'cbpo-mcp' },
  { id: 'probe', label: 'Robot', box: [351, 83, 28, 39], at: 338, face: 1, opens: 'robot' },
  { id: 'pylon', label: 'Pylon: X-ray', box: [391, 190, 15, 23], at: 418, face: -1, opens: 'xray' },
]
