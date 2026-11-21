// cell.mjs — PixelWhisperer's three answers for the birth check (seed.json, genome/).
//
// judge  the sealed-card reader (openCard in kards/seal.mjs, the same reader the Kards page and the Kardlings game use):
//        a card file is verified when the reader makes the whole file again from the record it carries and every byte
//        matches (face up); unverified when it carries a card but is not that file (face down: an edited record, a
//        repainted pixel, anything extra); refused when it is not a card file at all. It proves the face matches the
//        record; it does not check the maker's signature.
// lane   the card file as base64 text (JSON cannot carry bytes), written the one canonical way, that the reader takes
//        as a card file.
import { openCard } from '../kards/seal.mjs';

function bytesOf(s) {
  if (typeof s !== 'string') return null;
  const b = Buffer.from(s, 'base64');
  return b.toString('base64') === s ? new Uint8Array(b) : null;
}
const read = (input) => openCard(bytesOf(input?.png));

export async function inLane(input) {
  return read(input).ok === true;
}

export async function judge(input) {
  const r = read(input);
  if (r.ok !== true) return 'refused';
  return r.face === 'up' ? 'verified' : 'unverified';
}

// health: PixelWhisperer runs in a visitor's browser and sends nothing back, so its use, who depends on it and when it
// last earned its keep cannot be seen from inside the repository: null, said honestly
export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
