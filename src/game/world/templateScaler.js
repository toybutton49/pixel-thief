import { GAME_CONFIG } from '../data/gameConfig.js';

function scaledAxis(value, sourceSize, targetSize) {
  return Math.max(
    0,
    Math.min(targetSize - 1, Math.round((value * (targetSize - 1)) / (sourceSize - 1)))
  );
}

function scaleLayoutValue(value, source, target) {
  if (Array.isArray(value)) {
    return value.map((entry) => scaleLayoutValue(entry, source, target));
  }
  if (!value || typeof value !== 'object') return value;

  const output = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === 'tx') {
      output[key] = scaledAxis(entry, source.width, target.width);
    } else if (key === 'ty') {
      output[key] = scaledAxis(entry, source.height, target.height);
    } else if (key === 'x1' || key === 'x2') {
      output[key] = scaledAxis(entry, source.width, target.width);
    } else if (key === 'y1' || key === 'y2') {
      output[key] = scaledAxis(entry, source.height, target.height);
    } else {
      output[key] = scaleLayoutValue(entry, source, target);
    }
  }
  return output;
}

function collapseScaledDoorDuplicates(tiles) {
  const isDoor = (tile) =>
    tile === 'door_open' || tile === 'door_closed' || tile === 'door_locked';
  const isWall = (tile) =>
    tile === 'wall' || tile === 'wall_brick' || tile === 'wall_smooth';
  for (let ty = 0; ty < tiles.length; ty++) {
    for (let tx = 0; tx < (tiles[ty]?.length || 0); tx++) {
      if (!isDoor(tiles[ty][tx])) continue;
      if (isDoor(tiles[ty]?.[tx - 1])) {
        const followsWall = isWall(tiles[ty]?.[tx - 2]) ||
          isWall(tiles[ty]?.[tx + 1]);
        tiles[ty][tx] = followsWall ? 'wall' : 'floor_wood';
      } else if (isDoor(tiles[ty - 1]?.[tx])) {
        const followsWall = isWall(tiles[ty - 2]?.[tx]) ||
          isWall(tiles[ty + 1]?.[tx]);
        tiles[ty][tx] = followsWall ? 'wall' : 'floor_wood';
      }
    }
  }
}

export function scaleTemplateTilesAndLayout(sourceTiles, targetTiles, layout) {
  const source = {
    width: sourceTiles[0]?.length || GAME_CONFIG.map.legacyWidth,
    height: sourceTiles.length || GAME_CONFIG.map.legacyHeight,
  };
  const target = {
    width: targetTiles[0]?.length || source.width,
    height: targetTiles.length || source.height,
  };

  for (let ty = 0; ty < target.height; ty++) {
    const sourceY = Math.min(
      source.height - 1,
      Math.floor((ty * source.height) / target.height)
    );
    for (let tx = 0; tx < target.width; tx++) {
      const sourceX = Math.min(
        source.width - 1,
        Math.floor((tx * source.width) / target.width)
      );
      targetTiles[ty][tx] = sourceTiles[sourceY][sourceX];
    }
  }

  collapseScaledDoorDuplicates(targetTiles);
  return scaleLayoutValue(layout, source, target);
}
