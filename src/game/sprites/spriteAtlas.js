import { createActorSprites } from './actorSprites.js';
import { applyDropInArtOverrides } from './assetManifest.js';
import {
  createExtraInteractiveSprites,
  createLandmarkDecorSprites,
  createVaultKeySprites,
} from './decorSprites.js';
import {
  createEnvPropSprites,
  createPickupAndVanSprites,
  createPropSprites,
} from './propSprites.js';
import { createDistrictTiles } from './tileSprites.js';
import { createMaterialSprites } from './materialSprites.js';
import { applyEmbeddedStaticArt } from './staticArt.js';

/**
 * Builds and caches the 32x32 16-bit procedural sprite bank with optional drop-in PNG overrides.
 */

let cachedBank = null;

export function getSpriteBank(onDropInLoaded) {
  if (!cachedBank) {
    const actors = createActorSprites();
    const pickups = createPickupAndVanSprites();
    const props = createPropSprites();
    const envProps = {
      ...createEnvPropSprites(),
      ...createLandmarkDecorSprites(),
      cabinet: props.hiding_cabinet,
    };
    props.hiding_desk = envProps.desk;
    cachedBank = {
      tiles: {
        suburbs: {
          ...createDistrictTiles('suburbs'),
          ...createMaterialSprites('suburbs'),
        },
        financial: {
          ...createDistrictTiles('financial'),
          ...createMaterialSprites('financial'),
        },
        citadel: {
          ...createDistrictTiles('citadel'),
          ...createMaterialSprites('citadel'),
        },
      },
      props: {
        ...props,
        ...createExtraInteractiveSprites(),
      },
      envProps,
      playerFrames: actors.playerFrames,
      enemyFrames: actors.enemyFrames,
      cashSprites: pickups.cashSprites,
      keycardSprite: pickups.keycardSprite,
      vaultKeySprites: createVaultKeySprites(),
      vanSprite: pickups.vanSprite,
    };
    void applyDropInArtOverrides(cachedBank, onDropInLoaded);
    applyEmbeddedStaticArt(cachedBank, onDropInLoaded);
  }
  return cachedBank;
}
