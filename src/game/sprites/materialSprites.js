import { TILE_SIZE } from '../data/gameData.js';

function makeTile(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = TILE_SIZE;
  canvas.height = TILE_SIZE;
  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = false;
  draw(context);
  return canvas;
}

export function createMaterialSprites(district) {
  const cool = district !== 'suburbs';
  const brickFace = cool ? '#66758A' : '#B46A43';
  const brickShade = cool ? '#46546A' : '#7D4329';
  const smooth = cool ? '#B8C3D0' : '#D8C8AA';

  const floorTile = makeTile((ctx) => {
    ctx.fillStyle = cool ? '#D7DFE7' : '#E5D8BF';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = cool ? '#EEF3F7' : '#F4EBD9';
    ctx.fillRect(1, 1, 13, 2);
    ctx.fillRect(17, 1, 13, 2);
    ctx.fillStyle = cool ? '#91A0B2' : '#A9977B';
    ctx.fillRect(0, 15, 32, 2);
    ctx.fillRect(15, 0, 2, 32);
    ctx.fillRect(0, 31, 32, 1);
    ctx.fillRect(31, 0, 1, 32);
    ctx.fillStyle = cool ? '#C2CCD8' : '#CDBA99';
    ctx.fillRect(4, 5, 6, 1);
    ctx.fillRect(21, 21, 7, 1);
  });

  const wallBrick = makeTile((ctx) => {
    ctx.fillStyle = brickFace;
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = brickShade;
    ctx.fillRect(0, 8, 32, 2);
    ctx.fillRect(0, 20, 32, 2);
    ctx.fillRect(10, 0, 2, 8);
    ctx.fillRect(24, 0, 2, 8);
    ctx.fillRect(4, 10, 2, 10);
    ctx.fillRect(18, 10, 2, 10);
    ctx.fillRect(12, 22, 2, 10);
    ctx.fillStyle = cool ? '#8493A8' : '#D78B5C';
    ctx.fillRect(2, 2, 7, 2);
    ctx.fillRect(14, 12, 10, 2);
    ctx.fillRect(20, 24, 8, 2);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 29, 32, 3);
  });

  const wallSmooth = makeTile((ctx) => {
    ctx.fillStyle = smooth;
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = cool ? '#D8E0E9' : '#EEE2CC';
    ctx.fillRect(0, 0, 32, 3);
    ctx.fillRect(0, 3, 3, 26);
    ctx.fillStyle = cool ? '#718094' : '#A99578';
    ctx.fillRect(0, 29, 32, 3);
    ctx.fillRect(29, 3, 3, 26);
    ctx.fillStyle = cool ? '#9CA9BA' : '#BDAA8A';
    ctx.fillRect(8, 6, 1, 18);
    ctx.fillRect(23, 7, 1, 18);
    ctx.fillRect(8, 14, 16, 1);
  });

  return {
    floor_tile: floorTile,
    wall_brick: wallBrick,
    wall_smooth: wallSmooth,
  };
}
