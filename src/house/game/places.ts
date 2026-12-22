/** Where Sparkle hides, and every word of the game. The rules: docs/PIXEL_HOUSE_TRIAL.md. */
import { place, top, type Lane, type RoomId } from '../layout.ts'
import { spot, type Spot } from '../world.ts'

export type PlaceId = 'umbrella' | 'plush' | 'flower' | 'statue' | 'parcel' | 'shroom' | 'picture' | 'plaque' | 'book'
/** A place, in the form of a thing of its room: positions count from the room's own top left corner. */
export interface Hide {
  id: PlaceId
  room: RoomId
  box: readonly [x: number, y: number, w: number, h: number]
  at: number
  face: 1 | -1
  label: string
  /** What a seeing visitor sees that gives her away, for one who listens. */
  heard: string
  line: string
}

export const HIDES: readonly Hide[] = [
  { id: 'umbrella', room: 'hall', box: [103, 133, 15, 65], at: 134, face: -1, label: 'Umbrella?', heard: 'With two red ribbons', line: 'Upside down, and still no applause.' },
  { id: 'plush', room: 'study', box: [424, 115, 17, 18], at: 402, face: 1, label: 'Plush?', heard: 'Its eyes move', line: 'I live here. That one doesn\'t count.' },
  { id: 'flower', room: 'garden', box: [130, 166, 28, 48], at: 112, face: 1, label: 'Sunflower?', heard: 'With a face and red ribbons', line: 'Soil. In my good socks.' },
  { id: 'statue', room: 'workshop', box: [187, 97, 15, 15], at: 148, face: 1, label: 'Grey figure?', heard: 'With red ribbons and red eyes', line: 'Grey does nothing for me.' },
  { id: 'parcel', room: 'workshop', box: [17, 153, 34, 16], at: 94, face: -1, label: 'Parcel?', heard: 'With two eyes under the lid', line: 'You could have signed for me.' },
  { id: 'shroom', room: 'gallery', box: [281, 158, 28, 25], at: 328, face: -1, label: 'Sun-shroom?', heard: 'With twintails and one eye open', line: 'That one snores. I was the quiet one.' },
  { id: 'picture', room: 'gallery', box: [184, 86, 60, 42], at: 214, face: 1, label: 'Golden field?', heard: 'With someone in a red kimono', line: 'I was the best part of that one.' },
  { id: 'plaque', room: 'landing', box: [172, 101, 22, 25], at: 160, face: 1, label: 'Plaque?', heard: 'With a face and two red ribbons', line: 'Too soon?' },
  { id: 'book', room: 'library', box: [205, 87, 14, 26], at: 206, face: 1, label: 'Red book?', heard: 'With two eyes in the label', line: 'You skipped to the end.' },
]
export const IDS: readonly PlaceId[] = HIDES.map((h) => h.id)
export const hide = (id: PlaceId) => HIDES.find((h) => h.id === id)!

/** She is one thing to use, wherever she is. */
export const SPARKLE = 'sparkle'
const inWorld = (h: Omit<Hide, 'id' | 'line'>, say?: string, instead?: string): Spot & { lane: Lane } => {
  const { x, lane } = place(h.room), [bx, by, bw, bh] = h.box
  return { id: SPARKLE, label: h.label, heard: h.heard || undefined, box: [bx + x, by + top(lane), bw, bh], at: h.at + x, face: h.face, say, instead, room: h.room, lane }
}
const SPOT = Object.fromEntries(HIDES.map((h) => [h.id, inWorld(h, h.line, h.id === 'picture' ? 'picture-2' : undefined)])) as Record<PlaceId, Spot & { lane: Lane }>
export const spotOf = (id: PlaceId) => SPOT[id]
/** On her shelf after a round; what she says there depends on her notes. */
export const HOME: Spot & { lane: Lane } = { ...inWorld({ ...hide('plush'), label: 'Sparkle', heard: '' }), say: undefined }

/** The fifth hiding place is a second Thọ. */
export const DOUBLE = { label: 'Thọ?', heard: 'With red ribbons and a fox mask', line: 'I do your walk better.' }
/** Between the middles of two who stand side by side. */
export const BESIDE = 26
/** The double at `x` as a thing to use, for Thọ at `from`. */
export function guestAt(x: number, from: number): Spot {
  const side = from < x ? -1 : 1
  return { id: SPARKLE, label: DOUBLE.label, heard: DOUBLE.heard, say: DOUBLE.line, box: [x - 12, 160, 25, 71], at: x + side * BESIDE, face: side === -1 ? 1 : -1, room: 'landing', lane: 'upper' }
}

export const LINES = {
  theft: 'Five pots I had. Now someone with very small feet has five pots.',
  back: 'Five. I knew where they were the whole time.',
  again: 'Count to twenty. Slowly.',
  usual: ({ room, always }: { room: RoomId; always: boolean }) => `You look in the ${place(room).name} first. ${always ? 'Every time.' : 'I noticed.'}`,
}
export const SEER = spot('seer')
/** What his label says as long as there is paint to bring him. */
export const PAINT = 'Grey Seer: Give the paint back'
