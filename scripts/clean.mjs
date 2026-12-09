import fs from 'node:fs';
import path from 'node:path';

for (const target of ['dist', 'release', 'build', 'PixelThief.html']) {
  fs.rmSync(path.resolve(target), { recursive: true, force: true });
}
