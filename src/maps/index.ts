/**
 * Maps Module
 * 
 * Central export for all map-related functionality.
 */

// Tilemap
export {
  Tilemap,
  TilemapBuilder,
  loadTilemap,
  parseTilemap,
  createTilemap,
  worldToTile,
  tileToWorld,
  worldToTileWithMap,
  tileToWorldWithMap,
  type TilemapData,
  type TileLayer,
  type TileObject,
  type TilesetData,
} from './tilemap';

// Area Manager
export {
  // Types
  type Area,
  type AreaType,
  type AreaExit,
  type EnemySpawn,
  type NPCSpawn,
  type ChestSpawn,
  type LightingType,
  type ExitDirection,
  
  // Registration
  registerArea,
  registerAreas,
  getArea,
  isAreaRegistered,
  getRegisteredAreaIds,
  
  // Loading
  loadArea,
  unloadCurrentArea,
  getCurrentAreaId,
  getCurrentArea,
  getCurrentAreaState,
  isAreaLoaded,
  
  // Transitions
  transitionToArea,
  checkExitCollision,
  shouldTransition,
  isTransitioning,
  
  // Area Manager Spawning (delegates to entity-spawner)
  spawnPlayer as spawnPlayerInArea,
  spawnEnemies as spawnAreaEnemies,
  spawnNPCs as spawnAreaNPCs,
  spawnChests as spawnAreaChests,
  despawnAreaEntities,
  setPlayerEntity,
  getPlayerEntity,
  
  // State
  defeatEnemy,
  isEnemyDefeated,
  openChest as openAreaChest,
  isChestOpened as isAreaChestOpened,
  getAreaPersistentState,
  restoreAreaPersistentState,
  getGlobalState,
  loadGlobalState,
  
  // Updates
  updateArea,
  updateTransition,
  getCurrentTilemap,
  
  // Reset
  resetAreaManager,
  initAreaManager,
} from './area-manager';

// Map Loader
export {
  loadMapAsArea,
  createAreaFromTilemap,
  loadRegionMaps,
  loadAllGameMaps,
  type REGION_TILESETS,
} from './map-loader';

// Entity Spawner
export {
  // Spawning
  spawnEnemy,
  spawnEnemies,
  spawnNPC,
  spawnNPCs,
  spawnChest,
  spawnChests,
  spawnPlayerEntity,
  spawnBoss,
  
  // Chest interaction
  openChest,
  isChestOpened,
  
  // Despawning
  despawnEntity,
  despawnAllEntities,
  
  // Queries
  getEntitySpawnId,
  getSpawnedEntity,
  getAllSpawnedEntities,
  getSpawnedEntitiesByType,
  getInteractableEntity,
  getEnemyInRange,
} from './entity-spawner';
