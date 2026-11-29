// The setlist: the four built-in tracks, then every track that lives in its own file here.
import { TRACKS as CORE, prepareTrack } from '../song.js';
import bossa from './bossa.js';
import boombap from './boombap.js';
import reggae from './reggae.js';
import citypop from './citypop.js';
import house from './house.js';
import dnb from './dnb.js';
import trap from './trap.js';
import future from './future.js';

const EXTRA = [bossa, boombap, reggae, citypop, house, dnb, trap, future];

// three tracks are written at half tempo so their charts stay playable; show the tempo they feel like
const FEEL = { dnb: 174, trap: 144, future: 160 };

export const TRACKS = [...CORE, ...EXTRA.map(prepareTrack)].map((t) => ({ ...t, feel: FEEL[t.id] ?? t.bpm }));
