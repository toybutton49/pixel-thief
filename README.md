<p align="center">
  <img src="public/pixel-thief-logo.jpg" width="400" alt="Pixel Thief key art">
</p>

<h1 align="center">Pixel Thief</h1>

<p align="center">
  An offline, single-player stealth-heist game about reading the room, owning the route, and getting out clean.
</p>

<p align="center">
  <a href="../../releases/latest"><b>Download the Windows game</b></a>
  ·
  <a href="#controls">Controls</a>
  ·
  <a href="#development">Development</a>
</p>

<p align="center">
  <img alt="Windows 10+" src="https://img.shields.io/badge/Windows-10%2B-0078D4">
  <img alt="Xbox controller" src="https://img.shields.io/badge/Xbox-controller-107C10">
  <img alt="Offline" src="https://img.shields.io/badge/Mode-offline-8B5CF6">
</p>

## The Job

Scout a generated location, pack four tool slots, find four vault keys, secure
the target, and decide how much optional loot and sabotage is worth the risk
before returning to the getaway van.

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

**Download and run the `.exe` to play.**

1. Open the [latest release](../../releases/latest).
2. Under **Assets**, download `PixelThief-*-Windows-x64.exe`.
3. Move the `.exe` to a writable folder and double-click it.

The Windows download is the complete portable game. It needs no installer,
server, Node.js, or npm. It is currently unsigned, so Windows SmartScreen may
warn on first launch.

### Standalone browser build

Developers can build the same game as a single HTML file:

```bash
npm ci
npm run build
```

Open `PixelThief.html` directly. The generated page includes its scripts,
styles, logo, and game art and does not need a server.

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
| Tab | Toggle debug overlays |
| N | Mission map |
| J | Objectives |
| M | Mute |
| Esc | Pause |

The listed keys and mouse buttons are the default bindings. Every action is
remappable in Settings.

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
- **RT:** Slow Time
- **LS:** run
- **RS:** whistle
- **View:** mission map
- **Menu:** pause
- **D-pad Up:** objectives
- **D-pad Left / Right:** cycle toolbelt slots

The listed buttons are the default bindings. Button bindings and HUD prompts
can be changed in Settings.

</details>

## Development

The source build requires Node.js 22.12+ and npm. Players using the downloaded
`.exe` do not need either one.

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
  <summary><b>Build the Windows executable locally</b></summary>

```bash
npm run electron:dir
npm run electron:portable
```

`electron:dir` writes the unpacked app to `release/win-unpacked/`.
`electron:portable` writes `PixelThief-*-Windows-x64.exe` to `release/`.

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

## Publishing a Downloadable Build

The downloadable executable is published as a GitHub Release asset rather than
run from the source tree. Build outputs such as `dist/` and `PixelThief.html`
are generated locally when needed.

For a public Windows release, update the version in `package.json`, create a
matching tag, and push the tag:

```bash
git tag v0.0.2
git push origin v0.0.2
```

The [Windows release workflow](.github/workflows/release-windows.yml) runs on
`v*` tags. It tests the game, builds the portable `.exe`, creates the matching
GitHub Release, and uploads `PixelThief-*-Windows-x64.exe` as its download
asset. A manual workflow run stores a temporary Actions artifact instead of
publishing the public download.

### Sign the Windows executable

Code signing reduces Windows SmartScreen warnings and lets players verify that
the published executable came from the configured publisher. A Windows
code-signing certificate must be issued by a public certificate authority to
you or your business; a self-signed certificate is useful only for local
testing and will not establish public trust.

After obtaining a password-protected PFX certificate:

1. Convert the PFX to Base64 on a secure workstation:

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes('C:\secure\pixel-thief.pfx')) |
     Set-Content pixel-thief.pfx.base64
   ```

2. In the GitHub repository, open **Settings > Secrets and variables >
   Actions > New repository secret** and add:
   - `WINDOWS_CODESIGN_CERT_BASE64`: the contents of
     `pixel-thief.pfx.base64`
   - `WINDOWS_CODESIGN_CERT_PASSWORD`: the PFX password

3. Delete the temporary `.base64` file from the workstation, and never commit
   the PFX or its password.

4. Run the tagged release workflow again. The workflow imports the certificate
   only for that build, signs the portable executable through `electron-builder`,
   verifies that its Authenticode status is `Valid`, and then publishes it.

For a local signed build, keep the PFX outside the repository and set the
electron-builder signing variables only for the current PowerShell session:

```powershell
$env:CSC_LINK = 'C:\secure\pixel-thief.pfx'
$env:CSC_KEY_PASSWORD = 'your-pfx-password'
npm run electron:portable
Remove-Item Env:CSC_LINK
Remove-Item Env:CSC_KEY_PASSWORD
```

Verify the resulting executable with:

```powershell
Get-AuthenticodeSignature .\release\PixelThief-*-Windows-x64.exe
```

Signing helps establish publisher identity, but Microsoft SmartScreen may still
build reputation for a new certificate over time.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please include tests and a screenshot or
short recording for visible UI or world-art changes.
