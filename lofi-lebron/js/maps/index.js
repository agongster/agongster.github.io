// The places you can play: the built-in backdrops, then every map that lives in its own file here.
import { registerMap } from '../art.js';
import harbor from './harbor.js';
import street from './street.js';
import beach from './beach.js';
import snow from './snow.js';
import storm from './storm.js';
import tokyo from './tokyo.js';
import arena from './arena.js';
import space from './space.js';

const EXTRA = [harbor, street, beach, snow, storm, tokyo, arena, space];
for (const m of EXTRA) registerMap(m);

export const MAPS = [
  { id: 'dusk', name: 'sunset rooftop' },
  { id: 'gold', name: 'golden hour gym' },
  { id: 'wave', name: 'neon grid' },
  { id: 'arcade', name: 'moonlit night' },
  ...EXTRA.map((m) => ({ id: m.id, name: m.name })),
];
