# Contributing to jsonreel

Thanks for helping! The most fun places to start are **new characters, props, backgrounds and scene types**.

## Setup

```bash
git clone https://github.com/<you>/jsonreel.git
cd jsonreel
npm test          # no install needed: zero dependencies, Node 18+
npm run serve     # → http://localhost:5070 (demo and playground)
```

## Adding to the library

1. Add the drawing to `src/library.js` (`CHARACTERS`, `PROPS` or `BACKGROUNDS`). A prop or background is a
   function that returns an `<svg>` string. Keep the flat vector style and the existing palette, and never use
   `Math.random`: the same script must always look the same.
2. Any text from data that ends up in the SVG must go through `esc()`.
3. Add the name to `schema/jsonreel.schema.json`. `npm test` fails if the library and the schema disagree.
4. Check it in the demo's library gallery, on a phone-sized window too, and add a screenshot to your PR.

## Adding a scene type

Add a template to `SCENE` in `src/jsonreel.js`, its required fields to `REQUIRED`, its entry to the schema,
and an example scene in `examples/`. Every string from data goes through `esc()`.

## Pull requests

One topic per PR, `npm test` green, a short description of what and why. AI-assisted contributions are
welcome. You are responsible for every line, so say in the PR that AI helped.

By contributing you agree that your contribution is licensed under the MIT License.
