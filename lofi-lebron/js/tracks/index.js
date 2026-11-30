// tracks/index.js — the setlist: the four built into song.js, then one file per track.
import { TRACKS as CORE, prepareTrack } from '../song.js';
import bossa from './bossa.js';
import boombap from './boombap.js';
import reggae from './reggae.js';
import citypop from './citypop.js';
import house from './house.js';
import dnb from './dnb.js';
import trap from './trap.js';
import future from './future.js';
import afro from './afro.js';
import chacha from './chacha.js';
import ragtime from './ragtime.js';
import grieg from './grieg.js';
import pop from './pop.js';
import rock from './rock.js';
import brass from './brass.js';
import swing from './swing.js';

const EXTRA = [bossa, boombap, reggae, citypop, house, dnb, trap, future, pop, rock, afro, chacha, brass, ragtime, grieg, swing];
// tracks written at half tempo so their charts stay playable: the menu shows the tempo they feel like
const FEEL = { dnb: 174, trap: 144, future: 160 };

export const TRACKS = [...CORE, ...EXTRA.map(prepareTrack)].map((t) => ({ ...t, feel: FEEL[t.id] ?? t.bpm }));
