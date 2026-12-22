import type { Look } from '../draw'
import type { RoomId } from '../layout.ts'
import { look as gallery } from './gallery/look'
import { look as garden } from './garden/look'
import { look as hall } from './hall/look'
import { look as landing } from './landing/look'
import { look as library } from './library/look'
import { look as study } from './study/look'
import { look as workshop } from './workshop/look'

/** Every room's pictures. All seven are listed already: finishing a room touches only its own folder. */
export const LOOKS: Record<RoomId, Look> = { garden, study, hall, workshop, gallery, landing, library }
