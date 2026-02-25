/**
 * Area Manager
 * 
 * Handles loading and transitioning between game areas.
 * Manages tilemaps, spawns, and area persistence.
 */

import { addEntity, addComponent } from 'bitecs';
import { Position } from '../core/ecs/components/position';
import { Sprite } from '../core/ecs/components/sprite';
import { AI } from '../core/ecs/components/ai';
import { Health } from '../core/ecs/components/health';
import { Combat } from '../core/ecs/components/combat';
import { Collider } from '../core/ecs/components/collider';
import { getEngine } from '../core/engine';
import { Tilemap, loadTilemap, createTilemap } from './tilemap';
import { setCameraBounds } from '../systems/render/camera';
import { initEnemyAI } from '../systems/ai/enemy-ai';
import { getEnemyTemplate, calculateEnemyStats } from '../data/enemies';
import { autoSave } from '../save';
import { GameWorld } from '../core/ecs/world';

// Area types
export type AreaType = 'town' | 'dungeon' | 'field' | 'cave' | 'castle';

// Lighting types
export type LightingType = 'day' | 'night' | 'cave' | 'interior';

// Exit directions
export type ExitDirection = 'north' | 'south' | 'east' | 'west';

// Spawn definitions
export interface EnemySpawn {
  id: string;
  templateId: string;
  position: { x: number; y: number };
  level: number;
  respawnTime?: number;
  patrolPath?: { x: number; y: number }[];
}

export interface ChestSpawn {
  id: string;
  position: { x: number; y: number };
  items: string[];
  gold?: number;
  locked?: boolean;
  keyItem?: string;
}

export interface NPCSpawn {
  id: string;
  npcId: string;
  name: string;
  position: { x: number; y: number };
  dialogTreeId?: string;
  shopId?: string;
  questGiver?: boolean;
  sprite: string;
}

// Area exit
export interface AreaExit {
  id: string;
  trigger: { x: number; y: number; width: number; height: number };
  toArea: string;
  toSpawnPoint: string;
  direction: ExitDirection;
  locked?: boolean;
  requiredKey?: string;
}

// Area definition
export interface Area {
  id: string;
  name: string;
  type: AreaType;
  tilemapPath: string;
  tilesetBasePath: string;
  collisionLayer: string;
  
  // Spawns
  playerSpawn: { x: number; y: number };
  enemySpawns: EnemySpawn[];
  chestSpawns: ChestSpawn[];
  npcSpawns: NPCSpawn[];
  
  // Connections
  exits: AreaExit[];
  
  // Atmosphere
  bgm: string;
  ambientColor?: number;
  lighting?: LightingType;
}

// Area state
interface AreaState {
  area: Area;
  tilemap: Tilemap | null;
  defeatedEnemies: Set<string>;
  openedChests: Set<string>;
  spawnedEntities: number[];
}

// Current state
let currentArea: AreaState | null = null;
let currentWorld: GameWorld | null = null;
let playerEntity: number = 0;
let _isTransitioning = false;

// Area registry
const areaRegistry: Map<string, Area> = new Map();

// Persistent state across areas
const globalState = {
  defeatedEnemies: new Set<string>(),
  openedChests: new Set<string>(),
  visitedAreas: new Set<string>(),
};

// Event callbacks
let onTransitionStart: (() => void) | null = null;
let onTransitionComplete: (() => void) | null = null;

/**
 * Initialize area manager with callbacks
 */
export function initAreaManager(options: {
  onTransitionStart?: () => void;
  onTransitionComplete?: () => void;
}): void {
  onTransitionStart = options.onTransitionStart || null;
  onTransitionComplete = options.onTransitionComplete || null;
}

/**
 * Register an area definition
 */
export function registerArea(area: Area): void {
  areaRegistry.set(area.id, area);
}

/**
 * Register multiple areas
 */
export function registerAreas(areas: Area[]): void {
  areas.forEach(area => registerArea(area));
}

/**
 * Get area definition
 */
export function getArea(areaId: string): Area | undefined {
  return areaRegistry.get(areaId);
}

/**
 * Check if area is registered
 */
export function isAreaRegistered(areaId: string): boolean {
  return areaRegistry.has(areaId);
}

/**
 * Get all registered area IDs
 */
export function getRegisteredAreaIds(): string[] {
  return Array.from(areaRegistry.keys());
}

/**
 * Load an area
 */
export async function loadArea(
  world: GameWorld,
  areaId: string,
  fromExitId?: string
): Promise<boolean> {
  if (_isTransitioning) return false;
  
  const area = areaRegistry.get(areaId);
  if (!area) {
    console.error(`Area not found: ${areaId}`);
    return false;
  }

  // Unload current area
  if (currentArea) {
    saveAreaState();
    await unloadCurrentArea();
  }

  currentWorld = world;
  _isTransitioning = true;

  if (onTransitionStart) {
    onTransitionStart();
  }

  try {
    // Load tilemap
    const tilemapData = await loadTilemap(area.tilemapPath);
    const tilemap = await createTilemap(tilemapData, {
      basePath: area.tilesetBasePath,
      collisionLayer: area.collisionLayer,
    });

    // Create area state
    currentArea = {
      area,
      tilemap,
      defeatedEnemies: new Set(),
      openedChests: new Set(),
      spawnedEntities: [],
    };

    // Load persistent state
    loadAreaState();

    // Add tilemap to game
    const engine = getEngine();
    if (engine.gameContainer) {
      engine.gameContainer.addChild(tilemap.container);
    }

    // Set camera bounds
    const boundsX = (area.type === 'town') ? 0 : tilemap.data.width * tilemap.data.tileWidth / 2;
    const boundsY = (area.type === 'town') ? 0 : tilemap.data.height * tilemap.data.tileHeight / 2;
    const boundsWidth = tilemap.data.width * tilemap.data.tileWidth;
    const boundsHeight = tilemap.data.height * tilemap.data.tileHeight;
    setCameraBounds(boundsX - boundsWidth/2, boundsY - boundsHeight/2, boundsX + boundsWidth/2, boundsY + boundsHeight/2);

    // Spawn entities
    spawnPlayer(world, fromExitId);
    spawnEnemies(world);
    spawnChests(world);
    spawnNPCs(world);

    // Mark visited
    globalState.visitedAreas.add(areaId);

    // Show area name
    showAreaName(area.name);

    // Auto-save
    autoSave(world, areaId);

    _isTransitioning = false;
    
    if (onTransitionComplete) {
      onTransitionComplete();
    }
    
    return true;
  } catch (err) {
    console.error(`Failed to load area ${areaId}:`, err);
    _isTransitioning = false;
    return false;
  }
}

/**
 * Unload current area
 */
export async function unloadCurrentArea(): Promise<void> {
  if (!currentArea) return;

  // Remove tilemap
  if (currentArea.tilemap) {
    currentArea.tilemap.destroy();
  }

  // Despawn entities (except player)
  for (const eid of currentArea.spawnedEntities) {
    if (eid !== playerEntity && currentWorld) {
      // In a real implementation, we'd properly remove the entity
    }
  }

  currentArea = null;
}

/**
 * Get current area ID
 */
export function getCurrentAreaId(): string | null {
  return currentArea?.area.id || null;
}

/**
 * Get current area
 */
export function getCurrentArea(): Area | null {
  return currentArea?.area || null;
}

/**
 * Get current area state
 */
export function getCurrentAreaState(): {
  area: Area | null;
  defeatedEnemies: string[];
  openedChests: string[];
} {
  return {
    area: currentArea?.area || null,
    defeatedEnemies: currentArea ? Array.from(currentArea.defeatedEnemies) : [],
    openedChests: currentArea ? Array.from(currentArea.openedChests) : [],
  };
}

/**
 * Check if area is loaded
 */
export function isAreaLoaded(areaId: string): boolean {
  return currentArea?.area.id === areaId;
}

/**
 * Spawn player at correct position
 */
export function spawnPlayer(world: GameWorld, fromExitId?: string): void {
  void world; // Reserved for future use
  if (!currentArea) return;

  let spawnX = currentArea.area.playerSpawn.x;
  let spawnY = currentArea.area.playerSpawn.y;

  // If entering from an exit, spawn at appropriate position
  if (fromExitId) {
    const exit = currentArea.area.exits.find(e => e.id === fromExitId);
    if (exit) {
      // Offset based on direction
      switch (exit.direction) {
        case 'north': spawnY = exit.trigger.y + 50; break;
        case 'south': spawnY = exit.trigger.y - 50; break;
        case 'east': spawnX = exit.trigger.x - 50; break;
        case 'west': spawnX = exit.trigger.x + 50; break;
      }
    }
  }

  // Set player position
  if (playerEntity) {
    Position.x[playerEntity] = spawnX;
    Position.y[playerEntity] = spawnY;
  }
}

/**
 * Spawn enemies
 */
export function spawnEnemies(world: GameWorld): void {
  if (!currentArea) return;

  for (const spawn of currentArea.area.enemySpawns) {
    // Check if already defeated (for non-respawning enemies)
    const uniqueId = `${currentArea.area.id}_${spawn.id}`;
    if (globalState.defeatedEnemies.has(uniqueId)) continue;

    const template = getEnemyTemplate(spawn.templateId);
    if (!template) continue;

    const eid = addEntity(world);
    currentArea.spawnedEntities.push(eid);

    // Add components
    addComponent(world, Position, eid);
    addComponent(world, Sprite, eid);
    addComponent(world, Health, eid);
    addComponent(world, Combat, eid);
    addComponent(world, AI, eid);
    addComponent(world, Collider, eid);

    // Set position
    Position.x[eid] = spawn.position.x;
    Position.y[eid] = spawn.position.y;
    Position.z[eid] = 30;

    // Set stats
    const stats = calculateEnemyStats(template, spawn.level);
    Health.max[eid] = stats.health;
    Health.current[eid] = stats.health;

    // Initialize AI
    initEnemyAI(eid, template.behavior, {
      aggroRange: template.aggroRange,
      attackRange: template.attackRange,
    });

    // Set patrol path if provided
    if (spawn.patrolPath) {
      // Would need to implement patrol path assignment
    }
  }
}

/**
 * Spawn chests
 */
export function spawnChests(world: GameWorld): void {
  void world; // Reserved for future use
  if (!currentArea) return;

  for (const spawn of currentArea.area.chestSpawns) {
    // Check if already opened
    const uniqueId = `${currentArea.area.id}_${spawn.id}`;
    if (globalState.openedChests.has(uniqueId)) continue;

    // Would spawn chest entity here
  }
}

/**
 * Spawn NPCs
 */
export function spawnNPCs(world: GameWorld): void {
  if (!currentArea) return;

  for (const spawn of currentArea.area.npcSpawns) {
    const eid = addEntity(world);
    currentArea.spawnedEntities.push(eid);

    // Add components
    addComponent(world, Position, eid);
    addComponent(world, Sprite, eid);
    addComponent(world, Collider, eid);

    // Set position
    Position.x[eid] = spawn.position.x;
    Position.y[eid] = spawn.position.y;
    Position.z[eid] = 30;
  }
}

/**
 * Despawn all area entities
 */
export function despawnAreaEntities(): void {
  if (!currentArea) return;

  for (const eid of currentArea.spawnedEntities) {
    if (eid !== playerEntity && currentWorld) {
      // In a real implementation, we'd properly remove the entity
    }
  }
  currentArea.spawnedEntities = [];
}

/**
 * Check if player is at an exit
 */
export function checkExitCollision(playerPos: { x: number; y: number }): AreaExit | null {
  if (!currentArea) return null;

  for (const exit of currentArea.area.exits) {
    const trigger = exit.trigger;
    if (
      playerPos.x >= trigger.x &&
      playerPos.x <= trigger.x + trigger.width &&
      playerPos.y >= trigger.y &&
      playerPos.y <= trigger.y + trigger.height
    ) {
      return exit;
    }
  }

  return null;
}

/**
 * Check if should transition
 */
export function shouldTransition(): boolean {
  return _isTransitioning;
}

/**
 * Get area for position (simplified - uses current area)
 */
export function getAreaForPosition(x: number, y: number): Area | null {
  if (!currentArea) return null;
  
  // Check bounds
  const tilemap = currentArea.tilemap;
  if (tilemap) {
    const width = tilemap.data.width * tilemap.data.tileWidth;
    const height = tilemap.data.height * tilemap.data.tileHeight;
    const boundsX = (currentArea.area.type === 'town') ? 0 : width / 2;
    const boundsY = (currentArea.area.type === 'town') ? 0 : height / 2;
    
    if (x < boundsX - width/2 || x > boundsX + width/2 ||
        y < boundsY - height/2 || y > boundsY + height/2) {
      return null;
    }
  }
  
  return currentArea.area;
}

/**
 * Transition to another area
 */
export async function transitionToArea(
  world: GameWorld,
  exit: AreaExit
): Promise<boolean> {
  if (exit.locked) {
    console.log('This exit is locked.');
    if (exit.requiredKey) {
      console.log(`Requires: ${exit.requiredKey}`);
    }
    return false;
  }

  // Fade out
  await fadeTransition('out');

  // Load new area
  const success = await loadArea(world, exit.toArea, exit.toSpawnPoint);

  // Fade in
  await fadeTransition('in');

  return success;
}

/**
 * Update area (called each frame)
 */
export function updateArea(_deltaTime: number): void {
  // Update respawn timers, etc.
}

/**
 * Update transition
 */
export function updateTransition(_deltaTime: number): boolean {
  // Update transition state
  return _isTransitioning;
}

/**
 * Check if currently transitioning
 */
export function isTransitioning(): boolean {
  return _isTransitioning;
}

/**
 * Fade transition effect
 */
async function fadeTransition(direction: 'in' | 'out'): Promise<void> {
  // Suppress unused parameter warning
  void direction;
  return new Promise(resolve => {
    // Would implement actual fade effect here
    setTimeout(resolve, 500);
  });
}

/**
 * Show area name on screen
 */
function showAreaName(name: string): void {
  // Would implement area name display here
  console.log(`Entered: ${name}`);
}

/**
 * Save area state
 */
function saveAreaState(): void {
  if (!currentArea) return;

  // Save defeated enemies
  for (const enemyId of currentArea.defeatedEnemies) {
    globalState.defeatedEnemies.add(`${currentArea.area.id}_${enemyId}`);
  }

  // Save opened chests
  for (const chestId of currentArea.openedChests) {
    globalState.openedChests.add(`${currentArea.area.id}_${chestId}`);
  }
}

/**
 * Load area state
 */
function loadAreaState(): void {
  if (!currentArea) return;

  // Load defeated enemies for this area
  currentArea.defeatedEnemies = new Set(
    Array.from(globalState.defeatedEnemies)
      .filter(id => id.startsWith(`${currentArea!.area.id}_`))
      .map(id => id.replace(`${currentArea!.area.id}_`, ''))
  );

  // Load opened chests for this area
  currentArea.openedChests = new Set(
    Array.from(globalState.openedChests)
      .filter(id => id.startsWith(`${currentArea!.area.id}_`))
      .map(id => id.replace(`${currentArea!.area.id}_`, ''))
  );
}

/**
 * Mark enemy as defeated
 */
export function defeatEnemy(enemySpawnId: string): void {
  if (!currentArea) return;
  currentArea.defeatedEnemies.add(enemySpawnId);
}

/**
 * Check if enemy is defeated
 */
export function isEnemyDefeated(enemySpawnId: string): boolean {
  if (!currentArea) return false;
  return currentArea.defeatedEnemies.has(enemySpawnId);
}

/**
 * Mark chest as opened
 */
export function openChest(chestId: string): void {
  if (!currentArea) return;
  currentArea.openedChests.add(chestId);
}

/**
 * Check if chest is opened
 */
export function isChestOpened(chestId: string): boolean {
  if (!currentArea) return false;
  return currentArea.openedChests.has(chestId);
}

/**
 * Get persistent state for save
 */
export function getAreaPersistentState(): {
  defeatedEnemies: string[];
  openedChests: string[];
  visitedAreas: string[];
} {
  return {
    defeatedEnemies: Array.from(globalState.defeatedEnemies),
    openedChests: Array.from(globalState.openedChests),
    visitedAreas: Array.from(globalState.visitedAreas),
  };
}

/**
 * Load persistent state from save
 */
export function restoreAreaPersistentState(state: {
  defeatedEnemies: string[];
  openedChests: string[];
  visitedAreas: string[];
}): void {
  globalState.defeatedEnemies = new Set(state.defeatedEnemies);
  globalState.openedChests = new Set(state.openedChests);
  globalState.visitedAreas = new Set(state.visitedAreas);
}

/**
 * Get current tilemap
 */
export function getCurrentTilemap(): Tilemap | null {
  return currentArea?.tilemap || null;
}

/**
 * Set player entity
 */
export function setPlayerEntity(eid: number): void {
  playerEntity = eid;
}

/**
 * Get player entity
 */
export function getPlayerEntity(): number | null {
  return playerEntity;
}

/**
 * Get global state for save
 */
export function getGlobalState(): {
  defeatedEnemies: string[];
  openedChests: string[];
  visitedAreas: string[];
} {
  return {
    defeatedEnemies: Array.from(globalState.defeatedEnemies),
    openedChests: Array.from(globalState.openedChests),
    visitedAreas: Array.from(globalState.visitedAreas),
  };
}

/**
 * Load global state from save
 */
export function loadGlobalState(state: {
  defeatedEnemies: string[];
  openedChests: string[];
  visitedAreas: string[];
}): void {
  globalState.defeatedEnemies = new Set(state.defeatedEnemies);
  globalState.openedChests = new Set(state.openedChests);
  globalState.visitedAreas = new Set(state.visitedAreas);
}

/**
 * Reset area manager
 */
export function resetAreaManager(): void {
  unloadCurrentArea();
  currentArea = null;
  currentWorld = null;
  playerEntity = 0;
  _isTransitioning = false;
  globalState.defeatedEnemies.clear();
  globalState.openedChests.clear();
  globalState.visitedAreas.clear();
}
