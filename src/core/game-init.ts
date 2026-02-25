/**
 * Game Initialization
 * 
 * One-stop setup for initializing the entire game.
 * Call this when starting the game.
 */

import { createGameWorld, GameWorld } from './ecs/world';
import { initializeSprites } from './sprite-initializer';
import { 
  loadAllGameMaps, 
  registerArea,
  loadArea,
  setPlayerEntity,
  spawnPlayerEntity,
  initAreaManager
} from '../maps';
import { HeroId } from '../data/heroes';
import { initCamera } from '../systems/render/camera';

export interface GameInitOptions {
  startArea?: string;
  heroId?: HeroId;
}

export interface GameInstance {
  world: GameWorld;
  playerId: number;
  currentArea: string;
}

/**
 * Initialize the complete game
 */
export async function initializeGame(
  options: GameInitOptions = {}
): Promise<GameInstance | null> {
  const {
    startArea = 'nexus_village',
    heroId = HeroId.Kael,
  } = options;

  console.log('🎮 Initializing Legends of the Shattered Realms...');

  try {
    // Step 1: Create ECS world
    console.log('Creating game world...');
    const world = createGameWorld();

    // Step 2: Initialize sprites
    console.log('Loading sprites...');
    await initializeSprites();

    // Step 3: Load all maps
    console.log('Loading maps...');
    const areas = await loadAllGameMaps();
    areas.forEach(area => registerArea(area));
    console.log(`Loaded ${areas.length} areas`);

    // Step 4: Initialize area manager
    initAreaManager({
      onTransitionStart: () => console.log('Area transition starting...'),
      onTransitionComplete: () => console.log('Area transition complete!')
    });

    // Step 5: Initialize camera
    initCamera();

    // Step 6: Spawn player
    console.log('Spawning player...');
    const playerId = spawnPlayerEntity(world, heroId, 0, 0);
    setPlayerEntity(playerId);

    // Step 7: Load starting area
    console.log(`Loading starting area: ${startArea}...`);
    const success = await loadArea(world, startArea);
    if (!success) {
      throw new Error(`Failed to load starting area: ${startArea}`);
    }

    console.log('✅ Game initialized successfully!');

    return {
      world,
      playerId,
      currentArea: startArea
    };

  } catch (err) {
    console.error('❌ Game initialization failed:', err);
    return null;
  }
}

/**
 * Quick start for testing - loads minimal content
 */
export async function quickStart(
  heroId: HeroId = HeroId.Kael
): Promise<GameInstance | null> {
  console.log('🚀 Quick start...');

  try {
    // Create world
    const world = createGameWorld();

    // Initialize sprites
    await initializeSprites();

    // Load just the Nexus
    const { loadMapAsArea } = await import('../maps');
    const nexusArea = await loadMapAsArea('assets/maps/nexus/nexus_village.json');
    if (nexusArea) {
      registerArea(nexusArea);
    }

    // Spawn player and load area
    const playerId = spawnPlayerEntity(world, heroId, 320, 240);
    setPlayerEntity(playerId);

    const success = await loadArea(world, 'nexus_village');
    if (!success) return null;

    return {
      world,
      playerId,
      currentArea: 'nexus_village'
    };

  } catch (err) {
    console.error('Quick start failed:', err);
    return null;
  }
}

/**
 * Load a specific region (for testing)
 */
export async function loadRegion(
  regionId: string,
  heroId: HeroId = HeroId.Kael
): Promise<GameInstance | null> {
  console.log(`🌍 Loading region: ${regionId}...`);

  try {
    // Create world
    const world = createGameWorld();

    // Initialize sprites
    await initializeSprites();

    // Load region maps
    const { loadRegionMaps } = await import('../maps');
    const areas = await loadRegionMaps(regionId);
    areas.forEach(area => registerArea(area));

    // Get first area in region
    const startArea = areas[0];
    if (!startArea) {
      throw new Error(`No areas found in region: ${regionId}`);
    }

    // Spawn player and load area
    const playerId = spawnPlayerEntity(world, heroId, 0, 0);
    setPlayerEntity(playerId);

    const success = await loadArea(world, startArea.id);
    if (!success) return null;

    return {
      world,
      playerId,
      currentArea: startArea.id
    };

  } catch (err) {
    console.error(`Failed to load region ${regionId}:`, err);
    return null;
  }
}

/**
 * Transition player to a new area
 */
export async function transitionToNewArea(
  game: GameInstance,
  areaId: string
): Promise<boolean> {
  const { loadArea } = await import('../maps');
  
  console.log(`Transitioning to ${areaId}...`);
  const success = await loadArea(game.world, areaId);
  
  if (success) {
    game.currentArea = areaId;
    console.log(`✅ Now in: ${areaId}`);
  }
  
  return success;
}
