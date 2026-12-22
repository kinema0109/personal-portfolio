/**
 * Every colour the house's own code and shells use, by material. Change it here, run `py scripts/house/shell.py`, and the
 * whole house is recoloured. Finished pictures (rooms' pieces, sprites, Thọ) carry their colours in their PNGs.
 */
export const PALETTE = {
  outline: '#14121c',
  timber: { light: '#b07a48', main: '#8a5a34', dark: '#5e3c26' },
  wall: { main: '#3c4260', high: '#30354e', low: '#343a54' },
  libraryWall: { main: '#2c4a44', high: '#233c38', low: '#284340' },
  floor: { main: '#6e4a32', back: '#543826', edge: '#96683e' },
  stone: { main: '#6a6880', joint: '#4a485c', light: '#86849c' },
  roof: { main: '#3a4060', joint: '#2a2e48' },
  chimney: { main: '#744a4a', cap: '#6a6880' },
  night: { sky: '#1a2248', star: '#c8d0ec', town: '#141a38', window: '#d8a850', trees: '#101828' },
  garden: { grass: '#2c4632', bush: '#3a5a3c' },
  light: { lamp: '#ffe08a', halo: '#f4dca8' },
  shade: { off: 'rgb(10 12 30 / 0.4)', feet: 'rgb(8 10 22 / 0.45)' },
  paint: ['#c4413a', '#edc567', '#3b8f86', '#c4413a', '#8a5cc4'],
  interface: { text: '#ece6f5', ground: '#15121f', border: '#74669a', key: '#1a1208', paper: '#eadfc3', pen: '#1f2640' },
} as const
