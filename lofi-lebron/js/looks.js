// looks.js — the locker room's data: everything the player can change, what they have picked, and
// putting it on. Art lives elsewhere (bron.js, gear/*.js, dances.js); this is the one list of it all.

import { setBallSkin } from './art.js';
import { WARDROBE, setLook } from './bron.js';
import { BALLS } from './gear/balls.js';
import { SPEAKERS } from './gear/speakers.js';
import { PETS } from './gear/pets.js';
import { DANCES } from './dances.js';

/** Every category, in locker-room order: { id, name, group: 'king' | 'gear' | 'moves', options: [{ id, name, blurb, ... }] }. */
export const CATEGORIES = [
  ...WARDROBE.map((cat) => ({ ...cat, group: 'king' })),
  { id: 'ball', name: 'ball', group: 'gear', options: BALLS },
  { id: 'speaker', name: 'speaker', group: 'gear', options: SPEAKERS },
  { id: 'pet', name: 'sidekick', group: 'gear', options: PETS },
  { id: 'dance', name: 'victory dance', group: 'moves', options: DANCES },
];
const BY_ID = Object.fromEntries(CATEGORIES.map((cat) => [cat.id, cat]));

const KEY = 'lofi-lebron.look';
const picks = {}; // category id -> option id

function load() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch { /* private mode, or junk: start from the defaults */ }
  for (const cat of CATEGORIES) picks[cat.id] = cat.options.some((o) => o.id === saved[cat.id]) ? saved[cat.id] : cat.options[0].id;
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(picks));
  } catch { /* it just won't stick */ }
}

/** Push the current picks into the art modules. Called after every change. */
export function applyLook() {
  setLook(picks);
  setBallSkin(worn('ball'));
}

/** The option currently picked in a category (the whole object: a speaker's draw(), a dance's frame()...). */
export function worn(catId) {
  const cat = BY_ID[catId];
  return cat.options.find((o) => o.id === picks[catId]) ?? cat.options[0];
}

/** Its position in the category's list. */
export const wornIndex = (catId) => Math.max(0, BY_ID[catId].options.findIndex((o) => o.id === picks[catId]));

export function pick(catId, optId) {
  if (!BY_ID[catId]?.options.some((o) => o.id === optId)) return;
  picks[catId] = optId;
  save();
  applyLook();
}

/** Step a category's pick forward or back by d, wrapping around. */
export function step(catId, d) {
  const opts = BY_ID[catId].options;
  pick(catId, opts[(wornIndex(catId) + d + opts.length) % opts.length].id);
}

/** A whole new outfit at random (one category, or everything). */
export function randomize(catId = null) {
  for (const cat of CATEGORIES) {
    if (catId && cat.id !== catId) continue;
    picks[cat.id] = cat.options[Math.floor(Math.random() * cat.options.length)].id;
  }
  save();
  applyLook();
}

/** Back to how he started. */
export function resetLook() {
  for (const cat of CATEGORIES) picks[cat.id] = cat.options[0].id;
  save();
  applyLook();
}

/** A plain copy of the picks, e.g. for a test or a share code. */
export const currentLook = () => ({ ...picks });

load();
applyLook();
