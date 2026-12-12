// jsonreel demo page — examples, playground, AI prompt and the library gallery.
(function () {
  'use strict';
  var L = window.JsonReelLibrary;
  var R = window.JsonReel;
  var cache = {};
  var main = null;
  var pg = null;

  function load(name) {
    if (cache[name]) return Promise.resolve(cache[name]);
    return fetch('examples/' + name + '.json').then(function (r) { return r.json(); }).then(function (j) { cache[name] = j; return j; });
  }

  // Examples
  function show(name) {
    load(name).then(function (reel) {
      if (main) main.destroy();
      main = R.mount(document.getElementById('player'), reel);
      document.querySelectorAll('.tab').forEach(function (t) {
        var on = t.getAttribute('data-example') === name;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    });
  }
  document.querySelector('.tabs').addEventListener('click', function (e) {
    var t = e.target.closest('[data-example]');
    if (t) show(t.getAttribute('data-example'));
  });

  // Playground
  var code = document.getElementById('code');
  var errors = document.getElementById('errors');
  var status = document.getElementById('status');
  function run() {
    var reel;
    errors.hidden = true; errors.innerHTML = '';
    try { reel = JSON.parse(code.value); }
    catch (e) { status.textContent = 'Not valid JSON: ' + e.message; status.className = 'status is-bad'; return; }
    var list = R.validate(reel);
    if (list.length) {
      status.textContent = list.length + (list.length === 1 ? ' problem' : ' problems') + ' found. Playing what it can.';
      status.className = 'status is-warn';
      list.forEach(function (m) { var li = document.createElement('li'); li.textContent = m; errors.appendChild(li); });
      errors.hidden = false;
    } else {
      status.textContent = 'Valid reel.'; status.className = 'status is-ok';
    }
    if (pg) pg.destroy();
    pg = R.mount(document.getElementById('pg-player'), reel);
  }
  document.getElementById('run').addEventListener('click', run);
  document.getElementById('copy-json').addEventListener('click', function () { copy(code.value, this); });
  load('photosynthesis').then(function (j) { code.value = JSON.stringify(j, null, 2); run(); });

  // AI prompt: built from the live library, so it never goes out of date.
  var prompt = [
    'Write a short animated explainer as jsonreel JSON. Reply with JSON only.',
    '',
    'Topic: <YOUR TOPIC>',
    '',
    'Format: { "title", "category", "color": "#rrggbb", "lang": "en", "scenes": [ ... ] }, 5 to 8 scenes.',
    'Every scene has "type" and a short spoken "narration" (one sentence). Scene types:',
    '- title: { title, subtitle }',
    '- term: { term, definition }',
    '- list: { heading, items: 2-5 short strings }',
    '- compare: { left: { label, title, text }, right: { label, title, text } }',
    '- formula: { latex, label, example }',
    '- quiz: { question, options: 2-4, correct: index, explain }',
    '- scene: { heading, text, background, characters: up to 2 { who, pose, mood, motion }, props: up to 3 { name, label } }',
    '- summary: { heading, items: 2-5 }',
    '',
    'Use ONLY these names:',
    'backgrounds: ' + L.BACKGROUNDS.join(', '),
    'characters: ' + L.CHARACTERS.join(', '),
    'poses: ' + L.POSES.join(', '),
    'moods: ' + L.MOODS.join(', '),
    'motions: ' + L.MOTIONS.join(', '),
    'props: ' + L.PROPS.join(', '),
    '',
    'Start with a title scene, include at least one scene with characters and one quiz, end with a summary.'
  ].join('\n');
  document.getElementById('prompt-text').textContent = prompt;
  document.getElementById('copy-prompt').addEventListener('click', function () { copy(prompt, this); });

  function copy(text, btn) {
    var done = function () { var old = btn.textContent; btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = old; }, 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
  }

  // Library gallery
  function tile(svg, name, cls) {
    var d = document.createElement('figure');
    d.className = 'tile ' + (cls || '');
    d.innerHTML = '<div class="tile-art">' + svg + '</div>';
    var c = document.createElement('figcaption');
    c.textContent = name;
    d.appendChild(c);
    return d;
  }
  var ch = document.getElementById('characters');
  L.CHARACTERS.forEach(function (n) { ch.appendChild(tile(L.character(n, { pose: 'stand', mood: 'happy' }), n)); });
  var po = document.getElementById('poses');
  L.POSES.forEach(function (p) { po.appendChild(tile(L.character('student2', { pose: p, mood: 'happy' }), p)); });
  var pr = document.getElementById('props');
  L.PROPS.forEach(function (n) { pr.appendChild(tile(L.prop(n, { label: n === 'scale' ? 'A|B' : '' }), n)); });
  var bg = document.getElementById('backgrounds');
  L.BACKGROUNDS.forEach(function (n) { bg.appendChild(tile(L.background(n), n, 'tile--bg')); });
  document.getElementById('n-characters').textContent = L.CHARACTERS.length;
  document.getElementById('n-props').textContent = L.PROPS.length;
  document.getElementById('n-backgrounds').textContent = L.BACKGROUNDS.length;

  show('compound-interest');
})();
