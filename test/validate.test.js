// validate() gives messages a person or an AI can act on, and accepts every example.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../src/library.js');
const R = require('../src/jsonreel.js');

test('every example is valid', () => {
  const dir = path.join(__dirname, '..', 'examples');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    assert.deepStrictEqual(R.validate(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), L), [], f);
  }
});

test('unknown names are reported with the allowed list', () => {
  const errs = R.validate({ scenes: [{ type: 'scene', background: 'moon', characters: [{ who: 'pirate' }], props: [{ name: 'rocket' }] }] }, L);
  assert.strictEqual(errs.length, 3);
  assert.match(errs[0], /unknown background "moon"\. Use one of: office/);
  assert.match(errs[1], /unknown character "pirate"/);
  assert.match(errs[2], /unknown prop "rocket"/);
});

test('bad structure is reported', () => {
  assert.match(R.validate(null, L)[0], /JSON object/);
  assert.match(R.validate({ scenes: [] }, L)[0], /non-empty/);
  assert.match(R.validate({ color: 'red', scenes: [{ type: 'title', title: 'x' }] }, L)[0], /hex colour/);
  assert.match(R.validate({ scenes: [{ type: 'html' }] }, L)[0], /unknown "type"/);
  assert.match(R.validate({ scenes: [{ type: 'quiz', question: 'q', options: ['a', 'b'], correct: 5, explain: 'e' }] }, L)[0], /index of an option/);
});
