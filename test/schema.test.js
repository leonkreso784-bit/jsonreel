// The schema, the library and the player must agree on every closed set. A name added to the library
// but not to the schema would be refused by validators; a scene type in the schema the player can't draw
// would play as an empty scene.
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/library.js');
const R = require('../src/jsonreel.js');
const schema = require('../schema/jsonreel.schema.json');

const sorted = (a) => [...a].sort();

test('schema enums match the library', () => {
  const d = schema.definitions;
  assert.deepStrictEqual(sorted(d.character.properties.who.enum), sorted(L.CHARACTERS));
  assert.deepStrictEqual(sorted(d.character.properties.pose.enum), sorted(L.POSES));
  assert.deepStrictEqual(sorted(d.character.properties.mood.enum), sorted(L.MOODS));
  assert.deepStrictEqual(sorted(d.character.properties.motion.enum), sorted(L.MOTIONS));
  assert.deepStrictEqual(sorted(d.prop.properties.name.enum), sorted(L.PROPS));
});

test('schema scene types match the player', () => {
  const types = schema.properties.scenes.items.oneOf.map((s) => s.properties.type.const);
  assert.deepStrictEqual(sorted(types), sorted(R.SCENE_TYPES));
  const bg = schema.properties.scenes.items.oneOf.find((s) => s.properties.type.const === 'scene').properties.background.enum;
  assert.deepStrictEqual(sorted(bg), sorted(L.BACKGROUNDS));
});
