import { TILE_SIZE } from '../data/gameData.js';

/**
 * Swap-Ready 8-bit / 16-bit Pixel-Art Drop-In Pipeline.
 * Drop custom 16x16 or 32x32 PNG sprites into public/assets/pixel_thief/
 * with an optional manifest.json to override any procedural tile, prop, or character sprite.
 */

const ASSET_DROP_IN_ROOT = '/assets/pixel_thief';
const ASSET_MANIFEST_URL = `${ASSET_DROP_IN_ROOT}/manifest.json`;

function loadImageToCanvas(url, targetW = TILE_SIZE, targetH = TILE_SIZE) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(c);
    };
    img.onerror = () => resolve(null);
    img.src = url.startsWith('/') ? url : `${ASSET_DROP_IN_ROOT}/${url}`;
  });
}

let dropInLoaded = false;

export async function applyDropInArtOverrides(bank, onSpritesUpdated) {
  if (
    dropInLoaded ||
    typeof window === 'undefined' ||
    typeof fetch === 'undefined' ||
    window.location?.protocol === 'file:'
  ) {
    return false;
  }
  dropInLoaded = true;

  try {
    const res = await fetch(ASSET_MANIFEST_URL, { cache: 'no-store' });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;

    const manifest = await res.json();
    let swappedAny = false;

    if (manifest.sharedTiles) {
      for (const [tileKey, path] of Object.entries(manifest.sharedTiles)) {
        if (!path) continue;
        const canvas = await loadImageToCanvas(path);
        if (canvas) {
          for (const d of ['suburbs', 'financial', 'citadel']) {
            bank.tiles[d][tileKey] = canvas;
          }
          swappedAny = true;
        }
      }
    }

    if (manifest.tiles) {
      for (const [districtKey, tileMap] of Object.entries(manifest.tiles)) {
        if (!tileMap || !bank.tiles[districtKey]) continue;
        for (const [tileKey, path] of Object.entries(tileMap)) {
          if (!path) continue;
          const canvas = await loadImageToCanvas(path);
          if (canvas) {
            bank.tiles[districtKey][tileKey] = canvas;
            swappedAny = true;
          }
        }
      }
    }

    if (Array.isArray(manifest.playerFrames) && manifest.playerFrames.length > 0) {
      const frames = [];
      for (const path of manifest.playerFrames) {
        const c = await loadImageToCanvas(path);
        if (c) frames.push(c);
      }
      if (frames.length > 0) {
        bank.playerFrames = frames;
        swappedAny = true;
      }
    }

    if (manifest.enemyFrames) {
      for (const [arch, paths] of Object.entries(manifest.enemyFrames)) {
        if (!Array.isArray(paths) || paths.length === 0) continue;
        const frames = [];
        for (const path of paths) {
          const c = await loadImageToCanvas(path);
          if (c) frames.push(c);
        }
        if (frames.length > 0) {
          bank.enemyFrames[arch] = frames;
          swappedAny = true;
        }
      }
    }

    if (manifest.props) {
      for (const [kind, path] of Object.entries(manifest.props)) {
        if (!path) continue;
        const c = await loadImageToCanvas(path);
        if (c) {
          bank.props[kind] = c;
          swappedAny = true;
        }
      }
    }

    if (manifest.envProps) {
      for (const [kind, path] of Object.entries(manifest.envProps)) {
        if (!path) continue;
        const c = await loadImageToCanvas(path);
        if (c) {
          bank.envProps[kind] = c;
          swappedAny = true;
        }
      }
    }

    if (manifest.vanSprite) {
      const c = await loadImageToCanvas(manifest.vanSprite, 64, 40);
      if (c) {
        bank.vanSprite = c;
        swappedAny = true;
      }
    }

    if (swappedAny && onSpritesUpdated) {
      onSpritesUpdated();
    }
    return swappedAny;
  } catch {
    return false;
  }
}
