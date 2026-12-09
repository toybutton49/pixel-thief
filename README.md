<p align="center">
  <img src="public/pixel-thief-logo.jpg" width="300" alt="Pixel Thief logo">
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

The build creates `PixelThief-*-Windows-x64.exe` and a `saves\` folder in
`release\`. Run `npm run electron:release` to also create the GitHub-ready ZIP
and SHA-256 checksum manifest.

The ZIP is the recommended download: extract it, keep the executable and
`saves\` folder together, and run the executable. A direct EXE download also
works and creates `saves\` beside itself on first launch. Node.js and an
internet connection are not required to play. Do not distribute the
development checkout or an executable from an unpacked folder.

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

The desktop game creates a `saves\` folder beside the portable executable.
Career progress, settings, save slots, and the active mission checkpoint are
stored there as JSON files. The Safehouse Saves panel displays the folder and
can open it. Keep that folder with the executable when moving the game, or use
the panel to export and import career backups.

On relaunch, the title screen offers **Resume Heist** when a checkpoint exists,
or **Continue Career** when only career progress exists. Starting a new career
requires confirmation and deletes only the active checkpoint and career, not
the three manual save slots.

## Publish to GitHub Releases

Pushing a `v*` tag runs the Windows release workflow. It tests, lints, builds,
checksums, and uploads the portable EXE, portable ZIP, and `SHA256SUMS.txt` to
the matching GitHub Release.

Before tagging, update `package.json` to the release version and commit the
change. The tag must match the package version:

```powershell
git tag v0.0.2
git push origin main
git push origin v0.0.2
```

Published downloads appear under the repository's **Releases** page. The release
workflow requires GitHub Actions with `contents: write` permission.

## Verify

```powershell
npm test
npm run lint
npm run build
```
