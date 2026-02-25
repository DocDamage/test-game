/**
 * Sprite Initializer
 * 
 * Handles loading and initialization of all game sprites.
 * Call this during game startup before entering the game world.
 */

import { 
  loadAllSprites, 
  loadEnemySprite,
  getLoadingProgress,
} from '../systems/render/sprite-registry';
import { ENEMY_SPRITES } from '../data/enemy-sprites';

/**
 * Initialize all game sprites
 * Call this after PixiJS is initialized but before the game starts
 */
export async function initializeSprites(): Promise<void> {
  console.log('Initializing game sprites...');
  
  // Load hero and NPC sprite sheets
  await loadAllSprites();
  
  const progress = getLoadingProgress();
  console.log(`Loaded ${progress.sheetsLoaded}/${progress.sheetsTotal} sprite sheets`);
}

/**
 * Preload enemy sprites for a specific region
 * Call this when entering a new region
 */
export async function preloadRegionEnemies(regionId: string): Promise<void> {
  // Map regions to their enemy types
  const regionEnemies: Record<string, string[]> = {
    firepeaks: ['salamander', 'fire_spirit', 'lava_golem', 'magma_worm', 'ifrit'],
    abyssal_depths: ['giant_crab', 'merman', 'drowned_sailor', 'kraken_spawn', 'siren'],
    verdant_forests: ['wolf', 'thornling', 'forest_bear', 'thornbeast', 'corrupted_dryad'],
    forgotten_ruins: ['shadow_cultist', 'wraith', 'shadow_beast', 'void_touched'],
    storm_skies: ['harpy', 'storm_elemental', 'wind_serpent', 'thunder_bird'],
    stormforge: ['scrap_golem', 'lightning_spirit', 'security_drone', 'electro_golem'],
    crystal_spires: ['light_spirit', 'crystal_golem', 'light_guardian', 'crystal_warden'],
    ghostlands: ['wisp', 'ghost_soldier', 'banshee', 'wraith_knight'],
  };
  
  const enemies = regionEnemies[regionId] || [];
  
  // Load each enemy sprite
  const loadPromises = enemies.map(async (enemyId) => {
    const config = ENEMY_SPRITES[enemyId];
    if (config) {
      await loadEnemySprite(enemyId, config);
    }
  });
  
  await Promise.all(loadPromises);
  
  const progress = getLoadingProgress();
  console.log(`Preloaded ${progress.enemiesLoaded} enemy sprites for region: ${regionId}`);
}

/**
 * Preload a specific enemy sprite on demand
 */
export async function preloadEnemy(enemyId: string): Promise<void> {
  const config = ENEMY_SPRITES[enemyId];
  if (config) {
    await loadEnemySprite(enemyId, config);
  }
}

/**
 * Get sprite loading progress percentage
 */
export function getSpriteLoadProgress(): number {
  const progress = getLoadingProgress();
  const totalSheets = progress.sheetsTotal || 1;
  return Math.round((progress.sheetsLoaded / totalSheets) * 100);
}
