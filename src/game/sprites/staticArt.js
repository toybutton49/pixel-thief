import { TILE_SIZE } from '../data/gameData.js';

const STATIC_PROP_ART = {
  bookshelf: '/assets/pixel/props/bookshelf.svg',
  desk: '/assets/pixel/props/desk.svg',
  display_case: '/assets/pixel/props/display_case.svg',
  plant: '/assets/pixel/props/plant.svg',
  sofa: '/assets/pixel/props/sofa.svg',
  crate_stack: '/assets/pixel/props/crate_stack.svg',
  cabinet: '/assets/pixel/props/cabinet.svg',
};

const STATIC_INTERACTABLE_ART = {
  hiding_curtain: '/assets/pixel/props/curtain.svg',
};

const STATIC_TILE_ART = {
  wall: '/assets/pixel/tiles/wall.svg',
  floor_wood: '/assets/pixel/tiles/floor_wood.svg',
  floor_marble: '/assets/pixel/tiles/floor_marble.svg',
  floor_vault: '/assets/pixel/tiles/floor_vault.svg',
  sidewalk: '/assets/pixel/tiles/sidewalk.svg',
};

function paintAsset(url, onReady) {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = TILE_SIZE;
    canvas.height = TILE_SIZE;
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0, TILE_SIZE, TILE_SIZE);
    onReady(canvas);
  };
  image.src = url;
}

export function applyEmbeddedStaticArt(bank, onReady) {
  for (const [kind, url] of Object.entries(STATIC_PROP_ART)) {
    paintAsset(url, (canvas) => {
      bank.envProps[kind] = canvas;
      if (kind === 'desk') bank.props.hiding_desk = canvas;
      if (kind === 'cabinet') bank.props.hiding_cabinet = canvas;
      onReady?.();
    });
  }
  for (const [kind, url] of Object.entries(STATIC_INTERACTABLE_ART)) {
    paintAsset(url, (canvas) => {
      bank.props[kind] = canvas;
      onReady?.();
    });
  }
  for (const [kind, url] of Object.entries(STATIC_TILE_ART)) {
    paintAsset(url, (canvas) => {
      for (const district of Object.values(bank.tiles)) district[kind] = canvas;
      onReady?.();
    });
  }
}
