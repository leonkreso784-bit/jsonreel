/*!
 * jsonreel — short animated explainer videos from JSON
 * https://github.com/leonkreso784-bit/jsonreel · MIT License
 *
 * A reel is DATA: a list of scenes from a closed set of templates. This module draws them in the
 * browser. There is no server rendering and no user code: a template the player doesn't know is
 * drawn as an empty scene, never as HTML. Every string from the data is escaped, a colour must be
 * a #rrggbb hex, and characters/props/backgrounds come only from the library (library.js).
 */
(function () {
  'use strict';

  var MIN_MS = 3500;
  var MAX_MS = 9000;
  var SCENE_TYPES = ['title', 'term', 'list', 'compare', 'formula', 'quiz', 'scene', 'summary'];

  var DEFAULT_LABELS = {
    term: 'Term', check: 'Check yourself', remember: 'Remember', correct: 'Correct!', wrong: 'Not quite.',
    prev: 'Previous scene', next: 'Next scene', play: 'Play', pause: 'Pause', replay: 'Replay',
    soundOn: 'Turn on voice', soundOff: 'Turn off voice', count: '{n} / {total}'
  };

  // Inline icons (no icon font needed).
  var ICON = {
    prev: '<path d="M6 5h2v14H6zM20 5v14L9 12z"/>',
    next: '<path d="M16 5h2v14h-2zM4 5l11 7-11 7z"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z"/>',
    pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
    replay: '<path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/>',
    soundOn: '<path d="M4 9v6h4l5 4V5L8 9zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
    soundOff: '<path d="M4 9v6h4l5 4V5L8 9zm12.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/>',
    check: '<path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/>'
  };
  function icon(name) {
    return '<svg class="jr-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>';
  }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hex(c) { return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : ''; }
  /** Dark or light text on a background colour (WCAG relative luminance). */
  function inkFor(c) {
    var v = [1, 3, 5].map(function (i) {
      var x = parseInt(c.substr(i, 2), 16) / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    var L = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    return (1.05 / (L + 0.05)) >= ((L + 0.05) / 0.05) ? 'light' : 'dark';
  }
  function fmt(s, params) {
    s = String(s);
    if (params) Object.keys(params).forEach(function (k) { s = s.split('{' + k + '}').join(params[k]); });
    return s;
  }

  function sceneText(sc) {
    return [sc.narration, sc.title, sc.subtitle, sc.term, sc.definition, sc.heading, sc.question, sc.text]
      .concat(sc.items || []).filter(Boolean).join(' ');
  }
  /** How long a scene stays: enough time to read it (≈ 55 ms per character), within bounds. */
  function duration(sc) {
    return Math.max(MIN_MS, Math.min(MAX_MS, 2000 + sceneText(sc || {}).length * 55));
  }
  function formula(latex) {
    if (typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function') {
      try { return window.katex.renderToString(String(latex), { throwOnError: false, displayMode: true }); }
      catch (e) { /* falls back to the escaped source below */ }
    }
    return '<code>' + esc(latex) + '</code>';
  }

  // ── VOICE ────────────────────────────────────────────────────────────────────
  // Default: the browser's own speech (Web Speech API). Pass `opts.speak(text, lang)` returning a
  // Promise to plug in any TTS (pre-generated mp3s, a cloud voice…). Off until the viewer turns it on:
  // browsers don't play sound without a user gesture anyway.
  function hasSynth() { return typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function'; }
  function browserSpeak(text, lang) {
    return new Promise(function (resolve) {
      if (!hasSynth()) { resolve(); return; }
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(String(text));
      var want = String(lang || document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
      var v = window.speechSynthesis.getVoices().filter(function (x) { return String(x.lang).toLowerCase().indexOf(want) === 0; })[0];
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = want;
      u.rate = 1.02;
      u.onend = resolve; u.onerror = resolve;
      window.speechSynthesis.speak(u);
    });
  }
  function silence() { if (hasSynth()) window.speechSynthesis.cancel(); }

  // ── SCENE TEMPLATES ─────────────────────────────────────────────────────────
  var MOTION_CLASS = { enter: 'jrp-char--enter', approach: 'jrp-char--approach', jump: 'jrp-char--jump', nod: 'jrp-char--nod', still: 'jrp-char--still' };

  var SCENE = {
    title: function (sc, ctx) {
      return (ctx.category ? '<div class="jr-k">' + esc(ctx.category) + '</div>' : '') +
        '<h3 class="jr-big">' + esc(sc.title) + '</h3>' +
        (sc.subtitle ? '<p class="jr-t">' + esc(sc.subtitle) + '</p>' : '');
    },
    term: function (sc, ctx) {
      return '<div class="jr-card"><div class="jr-k">' + esc(ctx.labels.term) + '</div>' +
        '<h3 class="jr-h">' + esc(sc.term) + '</h3><p class="jr-t">' + esc(sc.definition) + '</p></div>';
    },
    list: function (sc) {
      return '<h3 class="jr-h">' + esc(sc.heading) + '</h3><ol class="jr-items">' +
        (sc.items || []).map(function (it, i) { return '<li class="jr-card" style="--jr-i:' + i + '">' + esc(it) + '</li>'; }).join('') + '</ol>';
    },
    compare: function (sc) {
      var side = function (s) {
        s = s || {};
        return '<div class="jr-card"><div class="jr-k">' + esc(s.label) + '</div><h3 class="jr-h">' + esc(s.title) + '</h3>' +
          (s.text ? '<p class="jr-t">' + esc(s.text) + '</p>' : '') + '</div>';
      };
      return '<div class="jr-cmp">' + side(sc.left) + side(sc.right) + '</div>';
    },
    formula: function (sc) {
      return (sc.label ? '<div class="jr-k">' + esc(sc.label) + '</div>' : '') +
        '<div class="jr-card jr-formula">' + formula(sc.latex) + '</div>' +
        (sc.example ? '<p class="jr-t">' + esc(sc.example) + '</p>' : '');
    },
    quiz: function (sc, ctx) {
      return '<div class="jr-k">' + esc(ctx.labels.check) + '</div>' +
        '<h3 class="jr-h">' + esc(sc.question) + '</h3><div class="jr-opts">' +
        (sc.options || []).map(function (o, i) { return '<button type="button" class="jr-opt" data-jr-opt="' + i + '">' + esc(o) + '</button>'; }).join('') +
        '</div><p class="jr-t jr-explain" hidden>' + esc(sc.explain) + '</p>';
    },
    // Characters, props and a background, all NAMED from the library.
    scene: function (sc, ctx) {
      var L = ctx.library;
      var chars = (Array.isArray(sc.characters) ? sc.characters : []).slice(0, 2);
      var props = (Array.isArray(sc.props) ? sc.props : []).slice(0, 3);
      var art = '';
      if (L) {
        var bg = L.background(sc.background);
        var person = function (c, side) {
          var svg = c ? L.character(c.who, { pose: c.pose, mood: c.mood }) : '';
          if (!svg) return '';
          var m = Object.prototype.hasOwnProperty.call(MOTION_CLASS, c.motion) ? c.motion : (c.pose === 'sit' ? 'still' : 'enter');
          var walking = (m === 'enter' || m === 'approach') && c.pose !== 'walk' ? L.character(c.who, { pose: 'walk', mood: c.mood }) : '';
          return '<div class="jrp-char ' + side + ' ' + MOTION_CLASS[m] + '">' +
            (walking ? '<div class="jrp-phase jrp-phase--walk">' + walking + '</div>' : '') +
            '<div class="jrp-phase' + (walking ? ' jrp-phase--after' : '') + '">' + svg + '</div></div>';
        };
        var layout = ['jrp--l0', 'jrp--l1', 'jrp--l2'][chars.length];
        var p = props.map(function (x, i) {
          var svg = x ? L.prop(x.name, { label: x.label }) : '';
          return svg ? '<div class="jrp-p" style="--jrl-i:' + i + '">' + svg + '</div>' : '';
        }).join('');
        art = '<div class="jrp ' + layout + (bg ? '' : ' jrp--plain') + '">' + bg +
          person(chars[0], 'jrp-char--l') + (p ? '<div class="jrp-props">' + p + '</div>' : '') + person(chars[1], 'jrp-char--r') + '</div>';
      }
      return (sc.heading ? '<h3 class="jr-h">' + esc(sc.heading) + '</h3>' : '') +
        (sc.text ? '<p class="jr-t">' + esc(sc.text) + '</p>' : '') + art;
    },
    summary: function (sc, ctx) {
      return '<h3 class="jr-h">' + esc(sc.heading || ctx.labels.remember) + '</h3><ul class="jr-items">' +
        (sc.items || []).map(function (it, i) { return '<li class="jr-card" style="--jr-i:' + i + '">' + icon('check') + ' ' + esc(it) + '</li>'; }).join('') + '</ul>';
    }
  };

  // ── PLAYER ──────────────────────────────────────────────────────────────────
  /**
   * Mount one reel into `host`.
   * @param {HTMLElement} host
   * @param {{title?:string, category?:string, color?:string, lang?:string, scenes:object[]}} reel
   * @param {{autoplay?:boolean, sound?:boolean, speak?:(text:string, lang:string)=>Promise<void>,
   *          labels?:object, library?:object, onEnd?:Function, onScene?:Function,
   *          onAnswer?:(answer:{index:number, scene:object, choice:number, correct:boolean})=>void}} [opts]
   * @returns {{play:Function, pause:Function, next:Function, prev:Function, goTo:Function, destroy:Function}}
   */
  function mount(host, reel, opts) {
    opts = opts || {};
    reel = reel || {};
    var labels = {};
    Object.keys(DEFAULT_LABELS).forEach(function (k) { labels[k] = (opts.labels && typeof opts.labels[k] === 'string') ? opts.labels[k] : DEFAULT_LABELS[k]; });
    var library = opts.library || (typeof window !== 'undefined' ? window.JsonReelLibrary : null);
    var speak = typeof opts.speak === 'function' ? opts.speak : browserSpeak;
    var canSpeak = typeof opts.speak === 'function' || hasSynth();
    var scenes = Array.isArray(reel.scenes) ? reel.scenes : [];
    var st = { i: 0, playing: opts.autoplay !== false, timer: null, start: 0, left: 0, answered: false, sound: !!opts.sound && canSpeak, speaking: false, expired: false, gen: 0, done: false };
    var acc = hex(reel.color) || '#4f46e5';

    host.innerHTML =
      '<div class="jr" data-ink="' + inkFor(acc) + '" style="--jr-acc:' + acc + '">' +
        '<div class="jr-bars" aria-hidden="true">' + scenes.map(function () { return '<span class="jr-bar"><span></span></span>'; }).join('') + '</div>' +
        '<div class="jr-stage" aria-live="polite"></div>' +
        '<p class="jr-caption"></p>' +
        '<div class="jr-controls">' +
          '<button type="button" class="jr-btn" data-jr="prev" aria-label="' + esc(labels.prev) + '">' + icon('prev') + '</button>' +
          '<button type="button" class="jr-btn jr-btn--main" data-jr="play"></button>' +
          '<button type="button" class="jr-btn" data-jr="next" aria-label="' + esc(labels.next) + '">' + icon('next') + '</button>' +
          '<span class="jr-count"></span>' +
          (canSpeak ? '<button type="button" class="jr-btn" data-jr="sound"></button>' : '') +
        '</div>' +
      '</div>';

    var root = host.querySelector('.jr');
    var stage = root.querySelector('.jr-stage');
    var caption = root.querySelector('.jr-caption');
    var playBtn = root.querySelector('[data-jr="play"]');
    var count = root.querySelector('.jr-count');
    var soundBtn = root.querySelector('[data-jr="sound"]');
    var bars = root.querySelectorAll('.jr-bar');
    var ctx = { category: reel.category || '', labels: labels, library: library };

    function visible() { return root.isConnected && root.offsetParent !== null; }
    function stop() { if (st.timer) { clearTimeout(st.timer); st.timer = null; } }
    function isQuiz() { var sc = scenes[st.i]; return !!sc && sc.type === 'quiz'; }
    function last() { return st.i >= scenes.length - 1; }
    function toSpeak() { var sc = scenes[st.i] || {}; return (sc.type === 'quiz' && st.answered) ? sc.explain : sc.narration; }
    function mute() { st.gen++; silence(); }

    function talk() {
      if (!st.sound || !st.playing) return;
      var mine = ++st.gen;
      var text = toSpeak();
      if (!text) { st.speaking = false; return; }
      st.speaking = true;
      Promise.resolve(speak(text, reel.lang)).catch(function () {}).then(function () {
        if (mine !== st.gen || !st.playing || !st.sound) return;
        st.speaking = false;
        if (st.expired) advance();
      });
    }

    function drawControls() {
      var finished = last() && !st.playing && st.done;
      playBtn.innerHTML = icon(finished ? 'replay' : (st.playing ? 'pause' : 'play'));
      playBtn.setAttribute('aria-label', finished ? labels.replay : (st.playing ? labels.pause : labels.play));
      count.textContent = fmt(labels.count, { n: st.i + 1, total: scenes.length });
      root.classList.toggle('is-paused', !st.playing || (isQuiz() && !st.answered));
      if (soundBtn) {
        soundBtn.innerHTML = icon(st.sound ? 'soundOn' : 'soundOff');
        soundBtn.setAttribute('aria-label', st.sound ? labels.soundOff : labels.soundOn);
        soundBtn.setAttribute('aria-pressed', st.sound ? 'true' : 'false');
      }
    }

    function drawBars() {
      bars.forEach(function (b, n) {
        b.classList.toggle('is-done', n < st.i);
        b.classList.toggle('is-on', n === st.i);
        if (n === st.i) {
          b.classList.remove('is-on'); void b.offsetWidth; b.classList.add('is-on');   // restart the fill animation
          b.style.setProperty('--jr-dur', duration(scenes[n]) + 'ms');
        }
      });
    }

    function advance() {
      if (!visible()) { st.playing = false; mute(); drawControls(); return; }
      if (last()) {
        st.playing = false; st.done = true; drawControls();
        if (typeof opts.onEnd === 'function') opts.onEnd();
        return;
      }
      goTo(st.i + 1);
    }
    // A scene moves on when its READING time is up and (with voice on) when the voice has finished.
    function schedule(ms) {
      stop();
      st.expired = false;
      if (!st.playing || (isQuiz() && !st.answered)) return;
      st.start = Date.now(); st.left = ms;
      st.timer = setTimeout(function () {
        st.timer = null;
        st.expired = true;
        if (st.sound && st.speaking) return;   // waits for the voice; talk() calls advance()
        advance();
      }, ms);
    }

    function goTo(n) {
      if (!scenes.length) return;
      st.i = Math.max(0, Math.min(scenes.length - 1, n));
      st.answered = false; st.done = false;
      var sc = scenes[st.i] || {};
      var draw = Object.prototype.hasOwnProperty.call(SCENE, sc.type) ? SCENE[sc.type] : null;
      stage.innerHTML = '<div class="jr-scene' + (draw ? ' jr-scene--' + sc.type : '') + '">' + (draw ? draw(sc, ctx) : '') + '</div>';
      caption.textContent = sc.narration || '';
      caption.hidden = !caption.textContent;
      drawBars();
      drawControls();
      st.speaking = false;
      schedule(duration(sc));
      if (st.sound && st.playing) talk(); else mute();
      if (typeof opts.onScene === 'function') opts.onScene(st.i, sc);
    }

    function answer(btn) {
      var sc = scenes[st.i];
      if (!sc || st.answered) return;
      var pick = Number(btn.getAttribute('data-jr-opt'));
      st.answered = true;
      stage.querySelectorAll('.jr-opt').forEach(function (b) {
        var i = Number(b.getAttribute('data-jr-opt'));
        b.disabled = true;
        if (i === sc.correct) b.classList.add('is-ok');
        else if (i === pick) b.classList.add('is-bad');
      });
      var ex = stage.querySelector('.jr-explain');
      if (ex) {
        ex.hidden = false;
        ex.insertAdjacentHTML('afterbegin', '<strong>' + esc(pick === sc.correct ? labels.correct : labels.wrong) + '</strong> ');
      }
      drawControls();
      // Lets the host page record the answer, e.g. to bring a missed question back later (spaced review).
      if (typeof opts.onAnswer === 'function') opts.onAnswer({ index: st.i, scene: sc, choice: pick, correct: pick === sc.correct });
      st.speaking = false;
      schedule(duration({ narration: sc.explain }));
      if (st.sound && st.playing) talk();
    }

    function play() {
      if (st.done) { st.playing = true; goTo(0); return; }
      if (st.playing) return;
      st.playing = true;
      schedule(Math.max(800, st.left || duration(scenes[st.i])));
      talk();
      drawControls();
    }
    function pause() {
      if (!st.playing) return;
      st.playing = false;
      if (st.timer) { st.left = Math.max(800, st.left - (Date.now() - st.start)); stop(); }
      mute(); st.speaking = false;
      drawControls();
    }

    function onClick(e) {
      var opt = e.target.closest('[data-jr-opt]');
      if (opt && root.contains(opt)) { answer(opt); return; }
      var b = e.target.closest('[data-jr]');
      // Tap zones like "stories": left third = previous scene, right = next (touch screens only).
      if (!b && stage.contains(e.target) && window.matchMedia && window.matchMedia('(hover: none)').matches) {
        var rc = stage.getBoundingClientRect(), x = (e.clientX - rc.left) / (rc.width || 1);
        if (x < 0.3) { st.playing = true; goTo(st.i - 1); } else if (x > 0.7) { st.playing = true; goTo(st.i + 1); }
        return;
      }
      if (!b || !root.contains(b)) return;
      var a = b.getAttribute('data-jr');
      if (a === 'prev') { st.playing = true; goTo(st.i - 1); }
      else if (a === 'next') { st.playing = true; goTo(st.i + 1); }
      else if (a === 'sound') {
        st.sound = !st.sound;
        if (st.sound) talk();
        else { mute(); st.speaking = false; if (st.expired) advance(); }
        drawControls();
      }
      else if (a === 'play') { if (st.playing && !st.done) pause(); else play(); }
    }

    root.addEventListener('click', onClick);
    goTo(0);
    return {
      play: play,
      pause: pause,
      next: function () { st.playing = true; goTo(st.i + 1); },
      prev: function () { st.playing = true; goTo(st.i - 1); },
      goTo: function (n) { goTo(n); },
      destroy: function () { stop(); mute(); root.removeEventListener('click', onClick); host.innerHTML = ''; }
    };
  }

  // ── VALIDATION ──────────────────────────────────────────────────────────────
  // A light check without dependencies, with messages written so a person (or an AI) can fix the
  // reel. The full contract is schema/jsonreel.schema.json; the player itself never needs this to
  // be safe: unknown types and names are simply not drawn.
  var REQUIRED = {
    title: ['title'], term: ['term', 'definition'], list: ['heading', 'items'], compare: ['left', 'right'],
    formula: ['latex'], quiz: ['question', 'options', 'correct', 'explain'], scene: [], summary: ['items']
  };
  function validate(reel, library) {
    var L = library || (typeof window !== 'undefined' ? window.JsonReelLibrary : null);
    var errors = [];
    if (!reel || typeof reel !== 'object' || Array.isArray(reel)) return ['The reel must be a JSON object with a "scenes" array.'];
    if (reel.color != null && !hex(reel.color)) errors.push('"color" must be a hex colour like "#4f46e5".');
    if (!Array.isArray(reel.scenes) || !reel.scenes.length) { errors.push('"scenes" must be a non-empty array.'); return errors; }
    if (reel.scenes.length > 12) errors.push('A reel has at most 12 scenes (found ' + reel.scenes.length + ').');
    reel.scenes.forEach(function (sc, n) {
      var at = 'Scene ' + (n + 1);
      if (!sc || typeof sc !== 'object') { errors.push(at + ' must be an object.'); return; }
      if (SCENE_TYPES.indexOf(sc.type) === -1) { errors.push(at + ': unknown "type" ' + JSON.stringify(sc.type) + '. Use one of: ' + SCENE_TYPES.join(', ') + '.'); return; }
      REQUIRED[sc.type].forEach(function (k) { if (sc[k] == null || sc[k] === '') errors.push(at + ' (' + sc.type + ') needs "' + k + '".'); });
      if (sc.type === 'quiz' && Array.isArray(sc.options) && (typeof sc.correct !== 'number' || sc.correct < 0 || sc.correct >= sc.options.length)) {
        errors.push(at + ' (quiz): "correct" must be the index of an option, 0 to ' + (sc.options.length - 1) + '.');
      }
      if (sc.type === 'scene' && L) {
        if (sc.background != null && L.BACKGROUNDS.indexOf(sc.background) === -1) errors.push(at + ': unknown background ' + JSON.stringify(sc.background) + '. Use one of: ' + L.BACKGROUNDS.join(', ') + '.');
        (sc.characters || []).forEach(function (c) {
          if (!c || L.CHARACTERS.indexOf(c.who) === -1) errors.push(at + ': unknown character ' + JSON.stringify(c && c.who) + '. Use one of: ' + L.CHARACTERS.join(', ') + '.');
          else {
            if (c.pose != null && L.POSES.indexOf(c.pose) === -1) errors.push(at + ': unknown pose ' + JSON.stringify(c.pose) + '. Use one of: ' + L.POSES.join(', ') + '.');
            if (c.mood != null && L.MOODS.indexOf(c.mood) === -1) errors.push(at + ': unknown mood ' + JSON.stringify(c.mood) + '. Use one of: ' + L.MOODS.join(', ') + '.');
            if (c.motion != null && L.MOTIONS.indexOf(c.motion) === -1) errors.push(at + ': unknown motion ' + JSON.stringify(c.motion) + '. Use one of: ' + L.MOTIONS.join(', ') + '.');
          }
        });
        (sc.props || []).forEach(function (p) {
          if (!p || L.PROPS.indexOf(p.name) === -1) errors.push(at + ': unknown prop ' + JSON.stringify(p && p.name) + '. Use one of: ' + L.PROPS.join(', ') + '.');
        });
        if ((sc.characters || []).length > 2) errors.push(at + ': at most 2 characters.');
        if ((sc.props || []).length > 3) errors.push(at + ': at most 3 props.');
      }
    });
    return errors;
  }

  var api = { mount: mount, validate: validate, SCENE_TYPES: SCENE_TYPES.slice(), duration: duration, version: '0.1.0' };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.JsonReel = api;
})();
