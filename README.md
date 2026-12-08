<div align="center">
  <img src="public/pixel-thief-logo.svg" width="128" alt="Pixel Thief logo" />
  <h1>Pixel Thief</h1>
  <p><strong>A top-down pixel stealth game about planning the route, grabbing the score, and getting out clean.</strong></p>
</div>

Pixel Thief is a single-file, browser-based stealth-heist game set in the
neon-lit town of Robintown. Choose a procedural contract, buy equipment from
the back-alley broker, pack a four-slot toolbelt, and infiltrate a multi-floor
location. Find all four vault keys, secure the target, and return to the
getaway van.

## Highlights

- Procedural mansions, banks, storefronts, galleries, docks, and vault layouts
- Top-down stealth with wall-clipped sight, visible sound waves, cover, vents, and multi-floor traversal
- Four-key objectives, optional valuables, security sabotage, and extraction
- Physical doors that begin closed, open on player or NPC contact, close after the tile is clear, and keep picked locked doors open
- Solid furniture and props with overlap-safe procedural placement
- Embedded 32x32 SVG sprite assets for core furniture and floor/wall surfaces
- NPC witnesses who physically reach a guard to report crimes
- Cabinets and closets that can conceal bodies; occupied hiding places cannot be used by the player
- Breakable display glass with an audible shatter and a high-radius noise wave
- One-stop timing interactions with safe retries
- Persistent careers, three save slots, JSON backups, and resumable heist checkpoints
- Keyboard, mouse, and gamepad-aware controls
- Original pixel-art presentation with a slate, teal, and purple UI

## Play

Download the latest Windows portable executable from the repository's
**Releases** page. It is 64-bit, offline, and does not require Node.js, npm, or
an installer.

For a browser build, run `npm run build` and then open the generated
`PixelThief.html` directly. It embeds the game code, styles, logo, and world
art, so no local server is required.

Generated files are intentionally not committed to GitHub.

## Develop Locally

### Requirements

- Node.js 22.12 or newer
- npm

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Windows Desktop Build

The desktop edition loads the generated `dist/PixelThief.html` directly, with
no local web server and no network connection required. Electron bundles its
runtime into the executable, so the downloaded portable `.exe` does not require
Node.js or npm to be installed.

Desktop packaging requires Node.js 22.12 or newer and npm. Install dependencies,
then choose an output:

```bash
npm install
npm run electron:dir       # Unpacked Windows x64 app in release/win-unpacked/
npm run electron:portable  # Portable Windows x64 .exe in release/
```

To download a desktop release, use the `PixelThief-*-Windows-x64.exe` portable
artifact from the project's release page. It targets 64-bit Windows 10 or
newer. No installer, Node.js, npm, or local server is required: copy the `.exe`
to a writable folder and run it. An unsigned community build may show a Windows
SmartScreen warning until the release is code-signed.

## Quick Controls

| Input | Action |
| --- | --- |
| WASD | Move (rebindable to arrow keys in Settings) |
| C | Crouch |
| Shift | Sprint |
| E | Interact |
| 1–4 | Select a toolbelt slot |
| Q or right mouse | Use the selected gadget |
| F | Attack |
| H | Draw or holster |
| R | Reload |
| G | Whistle or distract nearby patrols |
| T | Use Slow Time after unlocking it |
| N | Toggle the zoomed mission map |
| M | Mute audio |
| J | Toggle objectives |
| Tab | Toggle debug overlays |
| Esc | Pause, cancel interaction, or skip the intro |

All keyboard, mouse, and Xbox actions can be changed in **Settings**. Xbox uses
the left stick to move, A/B/X/Y for core actions, bumpers/triggers for tools,
View for the map, Menu for pause, and the D-pad for tool selection/objective
navigation. The HUD automatically switches to Xbox button names when a
controller is used.

Walking over loose loot, vault keys, keycards, and stairs uses them
automatically. Pressing `E` is used for doors, hiding places, stations, bodies,
targets, and extraction. A selected weapon does not turn `Q` into a weapon-use
shortcut; use `F` to attack and `H` to draw or holster.

## Heist Flow

1. Choose a contract.
2. Buy optional intel, equipment, and gadget refills.
3. Fill up to four toolbelt slots.
4. Enter the location, collect the four vault keys, and reach the target.
5. Secure optional loot or disable security if the route is safe.
6. Return to the street-level getaway van and interact to extract.

Fresh careers begin with balanced standing, no free XP, a Tier 1 starter
contract, a knife, a lockpick rig, and an acoustic decoy. NPCs patrol at
deliberate speeds, remain inside the location, and open doors as they route
through rooms.

## Development

```bash
npm test
npm run lint
npm run audit:unused
npm run build
```

The production site is written to `dist/`. The build then embeds the compiled
JavaScript, CSS, and logo into `PixelThief.html` and
`dist/PixelThief.html`. The standalone output intentionally has no server or
remote-asset dependency.

## Project Structure

```text
src/
  components/     React menus, HUD, modals, and onboarding
  game/           Simulation, mechanics, world generation, sprites, and state
  index.css       Shared visual system
electron/
  main.cjs        Offline desktop host and local-file save bridge
  preload.cjs     Narrow save-folder API exposed to the game
dev/tests/        Game, save, controller, placement, and reliability tests
public/           Static assets, including the Pixel Thief logo
dev/tests/        Regression and reliability tests
.github/workflows CI and tagged Windows release automation
```

## Saves

Career progress is stored locally in the browser. The Safehouse **Saves** panel
supports three persistent slots plus JSON export and import for portable
backups. Occupied-slot overwrites, imports, deletion, and new careers require
confirmation to reduce accidental loss. Save cards show success or failure
directly in place, not only in a temporary toast.

During a heist, quiet autosaves run every 30 seconds when the immediate area
is safe and whenever the player changes floors. **Pause > Save & Return**
creates an explicit checkpoint immediately. The safehouse **Resume Heist**
button restores the exact map, floor, position, health, stamina, loot, gadgets,
objectives, enemies, and security state after a reload. The in-game HUD labels
each checkpoint as **SAVED** or **AUTOSAVED** with its time. If another heist
would replace a checkpoint, the safehouse asks whether to keep the checkpoint
or discard and continue.

Keyboard action keys are remappable in Settings, and interaction assistance
can be switched between assisted and precise reach. The toolbelt and loadout
use distinct states for selected, equipped, usable, and unavailable items.

The simulation pauses while the browser tab is hidden. NPC route planning is
cached per floor, patrol goals are staggered and separated, and particles,
sound ripples, projectiles, and floating labels are bounded to prevent a long
mission from gradually degrading frame rate.

Clearing browser storage, changing browsers, moving the standalone HTML file,
or using a private-browsing session can make local saves unavailable. Use JSON
export for durable career backups.

In the Windows desktop edition, save slots and mission checkpoints are written
as JSON files under the Electron `userData` directory in its `saves` folder.
The Safehouse save panel shows the exact folder path and includes **Open Local
Save Folder**. This keeps saves separate from the executable while retaining
normal browser `localStorage` behavior for the standalone HTML edition.
