<p align="center">
  <img src="public/pixel-thief-logo.jpg" width="350" alt="Pixel Thief key art">
</p>

<h1 align="center">Pixel Thief</h1>

<p align="center">
  An offline, single-player stealth-heist game about planning the route, securing the target, and getting out clean.
</p>

<p align="center">
  <a href="../../releases/latest"><b>Download Pixel Thief for Windows</b></a>
  ·
  <a href="#how-to-play">How to Play</a>
  ·
  <a href="#controls">Controls</a>
</p>

<p align="center">
  <img alt="Windows 10 64-bit" src="https://img.shields.io/badge/Windows-10%2B%20x64-0078D4">
  <img alt="Xbox controller support" src="https://img.shields.io/badge/Xbox-controller-107C10">
  <img alt="Offline single-player" src="https://img.shields.io/badge/Mode-offline-8B5CF6">
</p>

## Download and Play

1. Open the [latest release](../../releases/latest).
2. Under **Assets**, download `PixelThief-*-Windows-x64.exe`.
3. Move the downloaded file to a normal folder on your computer.
4. Double-click the `.exe` to start the game.

The download is a complete portable Windows game. It has no installer and does
not require Steam, a server, an internet connection, Node.js, or npm.

The executable is currently unsigned. Windows SmartScreen may therefore display
a warning on first launch. Confirm that the file came from this repository's
official Releases page before choosing to run it.

## The Job

Each contract generates a new location, patrol plan, and security setup. Prepare
in the Safehouse, pack up to four toolbelt slots, and enter the target location.

1. Scout the route and avoid or disable security.
2. Find all four color-coded vault keys.
3. Reach and secure the primary target.
4. Collect optional loot or sabotage security when it is worth the risk.
5. Return to the street-level getaway van and extract.

## How to Play

### Plan before the heist

- Choose a contract from the Safehouse inbox.
- Buy intel, equipment, ammunition, and gadget refills from the broker.
- Pack a four-slot loadout.
- Start the job when you are ready.

Weapons begin holstered. Ammunition is tracked separately and does not consume
a toolbelt slot.

### Read the location

- Walls block sight and help break line of sight.
- Noise travels through sound waves and can attract patrols.
- Guards and staff can see evidence and report crimes.
- Cameras sweep from visible lenses.
- Regular doors open on contact and close when the area is clear.
- Locked doors remain closed until opened.
- Solid furniture and other props block movement.
- Stairs connect the two generated levels.

### Stay in control

- Crouch to move quietly.
- Sprint when speed matters, but expect more noise.
- Use cover, vents, tools, and hiding places to control encounters.
- Interact with doors, bodies, objectives, stations, and stairs using the
  displayed prompt.
- Loose loot, vault keys, and keycards are collected when you walk over them.
- Optional objectives can increase the payout, but each one adds risk.

## Controls

All keyboard, mouse, and Xbox controller bindings can be remapped in
**Settings**.

### Keyboard and mouse

| Input | Action |
| --- | --- |
| WASD | Move |
| Left Shift | Sprint |
| C | Crouch |
| E | Interact |
| F or Left Mouse | Attack |
| Q or Right Mouse | Use selected gadget |
| H | Draw or holster |
| R | Reload |
| G | Whistle |
| T | Slow Time |
| 1-4 | Select toolbelt slot |
| N | Mission map |
| J | Objectives |
| M | Mute |
| Tab | Debug overlays |
| Esc | Pause |

During a timing interaction, use **Space**, **Enter**, **E**, or the left mouse
button to hit the timing window. Press **Esc** to cancel the interaction.

### Xbox controller

| Input | Action |
| --- | --- |
| Left Stick | Move |
| A | Interact |
| B | Crouch |
| X | Attack |
| Y | Reload |
| LB | Draw or holster |
| RB | Use selected gadget |
| RT | Slow Time |
| LS | Sprint |
| RS | Whistle |
| View | Mission map |
| Menu | Pause |
| D-pad Up | Objectives |
| D-pad Left / Right | Cycle toolbelt slots |

Menus can also be navigated with a connected controller.

## Saves

The desktop game keeps its saves separately from the portable `.exe`:

- Three manual career-save slots
- Safe autosaves during a heist
- A checkpoint when changing floors
- **Pause > Save & Return** for a manual checkpoint
- **Resume Heist** to continue the last active checkpoint
- JSON export and import for portable career backups

The Safehouse **Saves** panel shows the Windows save-folder path and can open it
for you. Keep the folder intact if you want to preserve your progress.

## Troubleshooting

### Windows blocks the game

The current release is unsigned, so SmartScreen may warn on first launch. Only
continue if the `.exe` was downloaded from this repository's official release.

### The game cannot save

Confirm that Windows security software has not blocked the game from writing
to its local save folder. The exact save path is displayed in the Safehouse.

### A controller is not detected

Connect the Xbox controller before launching the game. If prompts do not switch,
press a controller button or choose Xbox prompts in **Settings**.

### The game window is too large or small

The game opens in a resizable desktop window. Set your preferred window size
from the window border; the canvas scales to fit the available area.
