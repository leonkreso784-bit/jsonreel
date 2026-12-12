// The library must draw every name it advertises, draw nothing for unknown names, and escape labels.
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/library.js');

test('every character renders in every pose and mood', () => {
  for (const c of L.CHARACTERS) for (const pose of L.POSES) for (const mood of L.MOODS) {
    assert.match(L.character(c, { pose, mood }), /^<svg /, `${c} / ${pose} / ${mood}`);
  }
});

test('every prop and background renders', () => {
  for (const p of L.PROPS) assert.match(L.prop(p, { label: 'A|B' }), /^<svg /, p);
  for (const b of L.BACKGROUNDS) assert.match(L.background(b), /^<svg /, b);
});

test('unknown names render as nothing, never as an error', () => {
  assert.strictEqual(L.character('nobody'), '');
  assert.strictEqual(L.prop('nothing'), '');
  assert.strictEqual(L.background('nowhere'), '');
  assert.strictEqual(L.character('__proto__'), '');
});

test('a prop label is escaped, so data cannot inject markup', () => {
  const svg = L.prop('contract', { label: '<img src=x onerror=alert(1)>' });
  assert.ok(!svg.includes('<img'), 'label must be escaped');
  assert.ok(svg.includes('&lt;img'));
});

test('rendering is deterministic (apart from the unique ids that keep two copies apart on one page)', () => {
  const norm = (s) => s.replace(/chx\d+/g, 'chx');
  assert.strictEqual(norm(L.background('city')), norm(L.background('city')));
  assert.strictEqual(norm(L.character('chef', { pose: 'wave' })), norm(L.character('chef', { pose: 'wave' })));
  const a = L.character('chef'), b = L.character('chef');
  assert.notStrictEqual(a.match(/chx\d+/)[0], b.match(/chx\d+/)[0], 'two copies need different clip-path ids');
});
