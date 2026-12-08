<p align="center">
  <img src="public/pixel-thief-logo.jpg" width="960" alt="Pixel Thief key art">
</p>

<h1 align="center">Pixel Thief</h1>

<p align="center">
  A top-down stealth-heist game about reading the room, owning the route, and getting out clean.
</p>

<p align="center">
  <a href="../../releases/latest"><b>Download for Windows</b></a>
  ·
  <a href="#controls">Controls</a>
  ·
  <a href="#development">Development</a>
</p>

<p align="center">
  <img alt="Windows 10+" src="https://img.shields.io/badge/Windows-10%2B-0078D4">
  <img alt="Xbox controller" src="https://img.shields.io/badge/Xbox-controller-107C10">
  <img alt="Offline" src="https://img.shields.io/badge/Mode-offline-8B5CF6">
  <img alt="Version" src="https://img.shields.io/badge/version-0.0.1-A78BFA">
</p>

## The Job

Scout a generated location. Pack four tool slots. Find four vault keys. Secure
the primary target. Decide how much optional loot and security work is worth the
risk, then return to the getaway van.

<table>
  <tr>
    <td><b>Every route is generated</b><br>Mansions, banks, galleries, storefronts, docks, and vault wings.</td>
    <td><b>Stealth has readable rules</b><br>Walls cut vision, sound travels, doors move, furniture blocks.</td>
  </tr>
  <tr>
    <td><b>Objectives have layers</b><br>Vault keys, primary target, optional score, security goals, extraction.</td>
    <td><b>Your career persists</b><br>Three saves, local checkpoints, portable JSON backups, and resumable jobs.</td>
  </tr>
</table>

## Play

### Windows

1. Open [Releases](../../releases/latest).
2. Download `PixelThief-*-Windows-x64.exe`.
3. Run it from any writable folder.

No installer, server, Node.js, or npm is required. The executable is currently
unsigned, so Windows SmartScreen may warn on first launch.

### Browser

```bash
npm run build
```

Open the generated `PixelThief.html` directly. The build embeds its scripts,
styles, logo, and game art.

## What Stands Out

- **Physical spaces:** desks, shelves, plants, cases, cabinets, and other solid
  props block movement; curtains are placed against walls.
- **Physical security:** patrols see and hear; cameras sweep from their visible
  lenses; staff report crimes to a guard in person.
- **Physical doors:** regular doors open on contact and close when clear; locked
  doors stay shut until opened.
- **Meaningful choices:** go quiet, disable systems, steal optional valuables,
  conceal bodies, or accept the consequences of making noise.
- **Real input support:** remappable keyboard, mouse, and Xbox controller
  bindings with UI prompts that follow the active input scheme.
- **Distinct presentation:** embedded pixel sprites, asset-backed architecture,
  a case-file premission flow, and restrained ambient motion.

## Controls

<details>
  <summary><b>Keyboard + mouse</b></summary>

| Input | Action |
| --- | --- |
| WASD | Move |
| Shift | Sprint |
| C | Crouch |
| E | Interact |
| F / Left mouse | Attack |
| Q / Right mouse | Use selected gadget |
| H | Draw or holster |
| R | Reload |
| G | Whistle |
| T | Slow Time |
| 1-4 | Select toolbelt slot |
| N | Mission map |
| J | Objectives |
| M | Mute |
| Esc | Pause |

Every action is remappable in Settings.

</details>

<details>
  <summary><b>Xbox controller</b></summary>

- **Left Stick:** move
- **A:** interact
- **B:** crouch
- **X:** attack
- **Y:** reload
- **LB:** holster
- **RB:** gadget
- **RS / RT:** run / Slow Time
- **View:** mission map
- **Menu:** pause
- **D-pad:** cycle tools and objectives

Button bindings and HUD prompts can be changed in Settings.

</details>

## Development

Requires Node.js 22.12+ and npm.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

```bash
npm test
npm run lint
npm run audit:unused
npm run build
```

<details>
  <summary><b>Build the Windows game</b></summary>

```bash
npm run electron:dir
npm run electron:portable
```

The portable executable is written to `release/`.

</details>

<details>
  <summary><b>Project map</b></summary>

```text
src/
  components/        Menus, HUD, settings, and case-file UI
  game/              Simulation, mechanics, generation, sprites, and saves
  index.css          Shared visual system
electron/            Offline Windows host and local-file save bridge
dev/tests/           Gameplay, placement, controller, and save tests
public/              Pixel art and key art
.github/workflows/   CI and tagged Windows release automation
```

</details>

## Saves

- **Browser build:** local browser storage
- **Windows build:** JSON files in the app's local save folder
- **Backups:** three save slots with JSON import/export
- **Checkpoints:** safe autosaves, floor changes, and manual Save & Return
- **Resume:** the last checkpoint opens directly with its mission settings

The Safehouse shows the Windows save-folder path and can open it for you.

## Release Notes

See [Releases](../../releases) for downloadable builds and changes. Tagged `v*`
commits automatically build the Windows portable release.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please include tests and a screenshot or
short recording for visible UI or world-art changes.
