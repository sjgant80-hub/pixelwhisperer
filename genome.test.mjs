// PixelWhisperer as a cell of the estate genome: its judge (the sealed-card reader, kards/seal.mjs), its lane and its
// health.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, inLane, health } from './genome/cell.mjs';
import { sealCard, KEYWORD } from './kards/seal.mjs';
import { paintArt } from './kards/kardart.mjs';
import { pngOf, crc32 } from './kards/kardpng.mjs';
import { SAMPLES } from './kards/samples.mjs';

const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const b64 = (u) => Buffer.from(u).toString('base64');
const CARD = { facts: SAMPLES[0], theme: 'synthwave-v1', w: 64, h: 64 };
const A = sealCard(CARD);
const cat = (...ps) => Uint8Array.from(ps.flatMap((p) => Array.from(p)));
const be = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const chunk = (type, data) => { const body = cat(ascii(type), data); return cat(be(data.length), body, be(crc32(body))); };
const recLen = (r) => 12 + KEYWORD.length + 1 + JSON.stringify(r.card).length;   // the record's tEXt chunk, right after the header

test('judge: every sample card, sealed, opens face up and is verified', async () => {
  for (const [i, facts] of SAMPLES.entries()) {
    const r = sealCard({ facts, theme: i % 2 ? 'lcd-v1' : 'blueprint-v1', w: 64, h: 64 });
    assert.equal(await judge({ png: b64(r.png) }), 'verified', facts.id);
  }
  assert.equal(await judge({ png: b64(A.png) }), 'verified');
});

test('judge: a face under an edited record, or a card file carrying something extra, stays face down: unverified', async () => {
  const E = sealCard({ ...CARD, facts: { ...SAMPLES[0], rarity: 'legendary' } });
  const forged = cat(E.png.subarray(0, 33 + recLen(E)), A.png.subarray(33 + recLen(A)));
  assert.equal(await judge({ png: b64(forged) }), 'unverified');
  const extra = cat(A.png.subarray(0, 33), chunk('tEXt', ascii('comment a note')), A.png.subarray(33));
  assert.equal(await judge({ png: b64(extra) }), 'unverified');
});

test('judge: a plain picture with no card record, a damaged file, or text that is not canonical base64 is refused', async () => {
  const plain = pngOf(paintArt(CARD.facts, CARD.theme, 64, 64).px, 64, 64).png;
  const damaged = Uint8Array.from(A.png); damaged[40] ^= 1;
  const good = b64(A.png);
  for (const b of [{ png: b64(plain) }, { png: b64(damaged) }, { png: good.slice(0, -4) }, { png: good + ' ' }, { png: ' ' + good },
    { png: good.replace(/=+$/, '') }, { png: '' }, { png: 5 }, { png: Array.from(A.png) }, null, 'x', {}, seed.boundary.outOfLane]) {
    assert.equal(await judge(b), 'refused', String(JSON.stringify(b)).slice(0, 60));
    assert.equal(await inLane(b), false, String(JSON.stringify(b)).slice(0, 60));
  }
});

test('judge: the seed cases are the first sample card and its forgery, and split good from bad', async () => {
  assert.equal(seed.judge.cases.good.png, b64(A.png));
  assert.equal(await judge(seed.judge.cases.good), 'verified');
  assert.equal(await judge(seed.judge.cases.bad), 'unverified');
});

test('lane: a card file is in lane whichever way it opens', async () => {
  assert.equal(await inLane({ png: b64(A.png) }), true);
  assert.equal(await inLane(seed.boundary.inLane), true);
  assert.equal(await inLane(seed.judge.cases.bad), true);
});

test('health says what PixelWhisperer cannot measure from inside its repository', async () => {
  assert.deepEqual(await health(), { used: null, dependedOn: null, lastEarned: null });
});
