import type { RoomId } from '../layout.ts'
import type { RoomThing } from '../world.ts'
import { things as gallery } from './gallery/things.ts'
import { things as garden } from './garden/things.ts'
import { things as hall } from './hall/things.ts'
import { things as landing } from './landing/things.ts'
import { things as library } from './library/things.ts'
import { things as study } from './study/things.ts'
import { things as workshop } from './workshop/things.ts'

/** Every room's things. All seven are listed already: finishing a room touches only its own folder. */
export const THINGS: Record<RoomId, readonly RoomThing[]> = { garden, study, hall, workshop, gallery, landing, library }
