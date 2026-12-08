<p align="center">
  <img src="public/pixel-thief-logo.png" width="300" alt="Pixel Thief logo">
</p>

<h1 align="center">Pixel Thief</h1>

<p align="center">
  An offline, single-player stealth-heist game. Each contract generates a new
  layout, patrol plan, and security setup.
</p>

## Run from source

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`.

## Build the portable Windows app

```powershell
npm run electron:portable
```

Distribute only the resulting `PixelThief-*-Windows-x64.exe` from `release\`.
It is a complete portable build; Node.js and an internet connection are not
required on the target machine. Do not distribute the development checkout or
copy an Electron executable from an unpacked folder.

Windows 10 64-bit or later is required. The executable is currently unsigned,
so Windows may show an unknown-publisher warning.

## How to play

1. Choose a contract in the Safehouse.
2. Buy gear and pack up to four toolbelt slots.
3. Find the four color-coded vault keys.
4. Secure the target and return to the street-level getaway van.

Use cover, crouch, and doors to control detection. Optional objectives and loot
raise the payout, but add risk.

## Controls

All bindings can be changed in **Settings**.

| Input | Action |
| --- | --- |
| WASD | Move |
| Left Shift | Sprint |
| C | Crouch |
| E | Interact |
| F or Left Mouse | Attack |
| Q or Right Mouse | Use gadget |
| H | Draw or holster |
| R | Reload |
| G | Whistle |
| T | Slow Time |
| 1-4 | Select tool |
| N | Mission map |
| J | Objectives |
| M | Mute |
| Esc | Pause |

Xbox: Left Stick moves, A interacts, B crouches, X attacks, RB uses a gadget,
Y reloads, Menu pauses, View opens the map, and the D-pad cycles tools.

## Saves

Desktop saves are stored separately from the portable executable in the
Windows user-data folder. The Safehouse Saves panel displays that folder and
can open it. Career backups can be exported and imported as JSON.

## Verify

```powershell
npm test
npm run lint
npm run build
```
