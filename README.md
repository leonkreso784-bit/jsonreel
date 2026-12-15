# jsonreel

**JSON in. Animated explainer video out.**

jsonreel turns a short script into an animated video that plays right in the browser: characters walk in,
props pop up, quizzes wait for an answer. No video files, no editing, no dependencies. Your AI writes the
JSON; jsonreel draws it.

[![MIT License](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](./LICENSE)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-4f46e5?style=flat-square)
![Size](https://img.shields.io/badge/size-~23%20KB%20gzipped-0ea5e9?style=flat-square)

<p align="center">
  <img src="media/demo.gif" alt="A jsonreel video: a title scene, a receptionist greeting a tourist in an office, and a quiz with the correct answer highlighted" width="720">
</p>

👉 **[Live demo and playground](https://leonkreso784-bit.github.io/jsonreel/)**

## Why

Short explainer videos work: one idea, under a minute, something moving on screen. Making them is slow:
you need animation software, assets and editing. jsonreel makes the video **data** instead:

```json
{
  "type": "scene",
  "background": "classroom",
  "characters": [{ "who": "professor2", "pose": "point", "motion": "approach" }],
  "props": [{ "name": "chart" }],
  "narration": "Plants turn light, water and air into sugar."
}
```

That makes it perfect for AI: a language model is great at writing a small, strict JSON file, and bad at
drawing. jsonreel does the drawing.

- **8 scene types**: title, term, list, compare, formula (KaTeX), quiz, scene and summary
- **21 characters × 7 poses × 4 moods**, with 5 motions (enter, approach, jump, nod, still), plus breathing and blinking
- **16 props and 5 backgrounds**, drawn as flat vector SVG
- **Narration and captions**, with the browser's voice or your own TTS
- **Interactive quizzes** that wait for an answer
- **Phone-friendly**: tap zones like stories, reduced-motion support
- **Safe by design**: scenes only *name* things from a closed library, every string is escaped, so a script can never inject markup
- **Tiny**: plain JavaScript and CSS, no framework, no build step

## Quick start

```html
<link rel="stylesheet" href="src/jsonreel.css">
<script src="src/library.js"></script>
<script src="src/jsonreel.js"></script>

<div id="reel"></div>
<script>
  JsonReel.mount(document.getElementById("reel"), {
    title: "Photosynthesis",
    color: "#65a30d",
    scenes: [
      { type: "title", title: "Photosynthesis", subtitle: "How plants make food from light",
        narration: "How does a plant make its own food?" },
      { type: "scene", background: "classroom",
        characters: [{ who: "professor2", pose: "point" }, { who: "student", pose: "wave", mood: "think" }],
        narration: "Leaves are green because chlorophyll reflects green light." },
      { type: "quiz", question: "Which gas do plants release?", options: ["Carbon dioxide", "Oxygen"],
        correct: 1, explain: "Plants take in CO₂ and give back oxygen." }
    ]
  });
</script>
```

Want formulas? Add [KaTeX](https://katex.org) to the page and `formula` scenes render LaTeX.

## Let your AI write it

Open the [playground](https://leonkreso784-bit.github.io/jsonreel/#ai), copy the ready-made prompt, add your
topic and paste it into ChatGPT, Claude or any assistant. Paste the answer back into the playground. If
something is off, `JsonReel.validate()` explains exactly what to fix, in words you can hand straight back
to the AI:

```text
Scene 3: unknown character "pirate". Use one of: student, student2, professor, …
```

The full contract is a JSON Schema: [`schema/jsonreel.schema.json`](./schema/jsonreel.schema.json). Most AI
tools can take it as a structured-output format.

## Scene types

| type | fields |
| --- | --- |
| `title` | `title`, `subtitle` |
| `term` | `term`, `definition` |
| `list` | `heading`, `items` (2–5) |
| `compare` | `left` and `right`, each `{ label, title, text }` |
| `formula` | `latex`, `label`, `example` |
| `quiz` | `question`, `options` (2–4), `correct` (index), `explain` |
| `scene` | `heading`, `text`, `background`, `characters` (up to 2), `props` (up to 3) |
| `summary` | `heading`, `items` (2–5) |

Every scene can also have `narration`: the caption, and what the voice reads. A scene stays on screen long
enough to read it (3.5 to 9 seconds), and waits for the voice to finish.

The reel itself takes `title`, `category` (small label above the title), `color` (stage colour; text colour
is picked automatically for contrast) and `lang` (for the voice).

## The library

| | names |
| --- | --- |
| **characters** | student, student2, professor, professor2, entrepreneur, accountant, customer, worker, receptionist, waiter, chef, housekeeper, tourist, tourist2, captain, sailor, doctor, lawyer, judge, grandma, grandpa |
| **poses** | stand, walk, wave, sit, work, hold, point |
| **moods** | calm, happy, sad, think |
| **motions** | enter, approach, jump, nod, still |
| **props** | scale, money, coins, invoice, promissory-note, contract, calculator, laptop, cash-register, boxes, building, bank, machine, chart, binder, truck |
| **backgrounds** | office, classroom, shop, warehouse, city |

See them all in the [demo](https://leonkreso784-bit.github.io/jsonreel/#library).

## API

```js
const player = JsonReel.mount(element, reel, {
  autoplay: true,            // start playing right away
  sound: false,              // voice on from the start (browsers need a tap first)
  speak: (text, lang) => {}, // your own TTS; return a Promise that resolves when it has finished
  labels: { check: "Test yourself" }, // translate the interface
  onScene: (index, scene) => {},
  onAnswer: ({ index, scene, choice, correct }) => {}, // a quiz was answered (once per quiz)
  onEnd: () => {}
});
player.play(); player.pause(); player.next(); player.prev(); player.goTo(2); player.destroy();

JsonReel.validate(reel);     // → [] or a list of readable problems
```

Theme it with CSS variables on `.jr`: `--jr-radius`, `--jr-radius-sm`, `--jr-font`.

## Roadmap

- **Export to MP4**: `npx jsonreel video.json` → `video.mp4`, for sharing anywhere
- More characters, props and backgrounds (contributions very welcome)
- More scene types: timeline, chart, map
- A React and a Web Component wrapper

Ideas? [Open an issue](https://github.com/leonkreso784-bit/jsonreel/issues).

## Contributing

New characters, props, backgrounds and scene types are the most fun place to start. A new library item is
a function that returns SVG, plus its name in the schema; `npm test` checks that the library, the schema and
the player all agree. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## Credits

jsonreel was extracted from [Sokrat Study](https://www.sokratstudy.com), a free study platform, where it
draws short videos for university subjects.

## About the author

Hi, I'm **Leon Kreso**. I build websites, automation, 3D and motion graphics, and jsonreel is one of the
small tools I make along the way.

- **[Sokrat Study](https://www.sokratstudy.com)**: a free, open-source study platform built around an MCP
  connector. Students connect Claude or ChatGPT, and their assistant turns notes into flashcards, quizzes
  and a full study text. 64 subjects at 3 faculties, 800 users in its first month. jsonreel started there.
- **HotelixSim**: a hotel management simulation for hospitality students, in the STEP RI startup incubator.
- **[Ivana White for LaSalle](https://www.ivanawhiteforlasalle.ca)**: campaign website for a town council
  run in Ontario, with contact and lawn-sign forms, events and endorsements. She was elected.
- **StageMedia (Opatija)**: automation that turns a photo and a short note into a branded Instagram Reel.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Leon%20Kreso-0a66c2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/leon-kreso-16b518339/)
[![GitHub](https://img.shields.io/badge/GitHub-leonkreso784--bit-181717?style=flat-square&logo=github)](https://github.com/leonkreso784-bit)

If jsonreel is useful to you, a ⭐ on the repo helps a lot.

## License

[MIT](./LICENSE): code and art. Use it anywhere, including commercial projects.
