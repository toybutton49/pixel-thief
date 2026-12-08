import fs from 'node:fs';
import path from 'node:path';

const releaseDir = path.resolve('release');
const unpackedDir = path.join(releaseDir, 'win-unpacked');
const builderConfig = path.join(releaseDir, 'builder-debug.yml');

fs.rmSync(unpackedDir, { recursive: true, force: true });
fs.rmSync(builderConfig, { force: true });

for (const entry of fs.readdirSync(releaseDir)) {
  if (entry.endsWith('.blockmap') || entry === 'latest.yml') {
    fs.rmSync(path.join(releaseDir, entry), { force: true });
  }
}
