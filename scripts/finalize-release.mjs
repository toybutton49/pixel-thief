import fs from 'node:fs';
import path from 'node:path';

const releaseDir = path.resolve('release');
const unpackedDir = path.join(releaseDir, 'win-unpacked');
const builderConfig = path.join(releaseDir, 'builder-debug.yml');
const saveDir = path.join(releaseDir, 'saves');

fs.rmSync(unpackedDir, { recursive: true, force: true });
fs.rmSync(builderConfig, { force: true });
fs.rmSync(path.join(releaseDir, 'icon.ico'), { force: true });
fs.rmSync(path.join(releaseDir, '.icon-ico'), { recursive: true, force: true });

for (const entry of fs.readdirSync(releaseDir)) {
  if (entry.endsWith('.blockmap') || entry === 'latest.yml') {
    fs.rmSync(path.join(releaseDir, entry), { force: true });
  }
}

fs.mkdirSync(saveDir, { recursive: true });
fs.writeFileSync(
  path.join(saveDir, 'README.txt'),
  [
    'Pixel Thief saves are stored in this folder.',
    'Keep this folder beside the portable executable to preserve your progress.',
    '',
  ].join('\n')
);
