# Contributing to Pixel Thief

## Requirements

- Node.js 22.12 or newer
- npm

## Local setup

```bash
npm ci
npm run dev
```

## Before opening a pull request

```bash
npm test
npm run lint
npm run audit:unused
npm run build
```

For Windows packaging changes, also run:

```bash
npm run electron:portable
```

## Project conventions

- Keep gameplay tuning in `src/game/data/gameConfig.js` and game-facing data in
  `src/game/data/`.
- Keep `src/` JavaScript and JSX files below 500 lines.
- Put regression tests under `dev/tests/`.
- Do not commit generated `dist/`, `release/`, `node_modules/`, or standalone
  `PixelThief.html` output.
- Keep standalone-browser and Electron save behavior compatible.
- Update `README.md` when controls, packaging, saves, or setup behavior changes.

## Pull requests

Describe the player-visible change, the affected gameplay system, and the
validation performed. Include a screenshot or short recording for visible UI or
world-art changes.
