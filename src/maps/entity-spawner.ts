/**
 * Entity Spawner
 * 
 * Spawns entities from map object layers.
 * Handles enemies, NPCs, chests, and bosses.
 */

import { addEntity, addComponent, IWorld } from 'bitecs';
import { Position, setPosition } from '../core/ecs/components/position';
import { Sprite, setSprite, LAYER, ANCHOR } from '../core/ecs/components/sprite';
import { Animation, playAnimation } from '../core/ecs/components/animation';
import { Health, setHealth } from '../core/ecs/components/health';
import { Combat } from '../core/ecs/components/combat';
import { AI } from '../core/ecs/components/ai';
import { Collider, COLLISION_LAYER, setBoxCollider } from '../core/ecs/components/collider';
import { Player } from '../core/ecs/components/player';
import { Stats } from '../core/ecs/components/stats';
import { Inventory } from '../core/ecs/components/inventory';

import { getEnemyTemplate, calculateEnemyStats, EnemyRank } from '../data/enemies';
// NPC data lookup (for future use)
// import { getNPC } from '../data/npcs';
import { HeroId } from '../data/heroes';

import {
  setupHeroSprite,
  setupEnemySprite,
  setupNPCSprite,
} from '../systems/render/entity-sprites';

import { initEnemyAI, BehaviorType } from '../systems/ai/enemy-ai';
import { addAnimation, createAnimation } from '../systems/render/animation';

import { EnemySpawn, NPCSpawn, ChestSpawn } from './area-manager';

// ============================================================================
// SPAWNED ENTITY TRACKING
// ============================================================================

interface SpawnedEntity {
  eid: number;
  spawnId: string;
  type: 'enemy' | 'npc' | 'chest' | 'boss';
  position: { x: number; y: number };
}

const spawnedEntities = new Map<string, SpawnedEntity>();

// ============================================================================
// ENEMY SPAWNING
// ============================================================================

/**
 * Spawn an enemy from map data
 */
export async function spawnEnemy(
  world: IWorld,
  spawn: EnemySpawn
): Promise<number | null> {
  const template = getEnemyTemplate(spawn.templateId);
  if (!template) {
    console.warn(`Enemy template not found: ${spawn.templateId}`);
    return null;
  }

  const eid = addEntity(world);
  const spawnKey = `enemy_${spawn.id}`;

  // Add components
  addComponent(world, Position, eid);
  addComponent(world, Sprite, eid);
  addComponent(world, Animation, eid);
  addComponent(world, Health, eid);
  addComponent(world, Combat, eid);
  addComponent(world, AI, eid);
  addComponent(world, Collider, eid);
  addComponent(world, Stats, eid);

  // Set position
  setPosition(eid, spawn.position.x, spawn.position.y);

  // Calculate stats based on level
  const stats = calculateEnemyStats(template, spawn.level);

  // Set health
  setHealth(eid, stats.health, stats.health);

  // Set up collider
  setBoxCollider(
    eid,
    template.size.width,
    template.size.height,
    COLLISION_LAYER.ENEMY,
    COLLISION_LAYER.PLAYER | COLLISION_LAYER.PLAYER_ATTACK
  );

  // Set up sprite and animations
  await setupEnemySprite(world, eid, spawn.templateId, {
    layer: LAYER.ENTITY,
  });

  // Initialize AI
  const behaviorType = template.behavior as BehaviorType;
  initEnemyAI(eid, behaviorType, {
    aggroRange: template.aggroRange,
    attackRange: template.attackRange,
  });

  // Store reference
  const isBoss = template.rank === EnemyRank.Boss || template.rank === EnemyRank.WorldBoss;
  spawnedEntities.set(spawnKey, {
    eid,
    spawnId: spawn.id,
    type: isBoss ? 'boss' : 'enemy',
    position: spawn.position,
  });

  console.log(`Spawned ${isBoss ? 'boss' : 'enemy'}: ${template.name} (ID: ${eid})`);
  return eid;
}

/**
 * Spawn multiple enemies
 */
export async function spawnEnemies(
  world: IWorld,
  spawns: EnemySpawn[]
): Promise<number[]> {
  const eids: number[] = [];

  for (const spawn of spawns) {
    const eid = await spawnEnemy(world, spawn);
    if (eid !== null) {
      eids.push(eid);
    }
  }

  return eids;
}

// ============================================================================
// NPC SPAWNING
// ============================================================================

/**
 * Spawn an NPC from map data
 */
export function spawnNPC(world: IWorld, spawn: NPCSpawn): number {
  const eid = addEntity(world);
  const spawnKey = `npc_${spawn.id}`;

  // Add components
  addComponent(world, Position, eid);
  addComponent(world, Sprite, eid);
  addComponent(world, Animation, eid);
  addComponent(world, Collider, eid);

  // Set position
  setPosition(eid, spawn.position.x, spawn.position.y);

  // Set up collider (NPCs don't block movement but can be interacted with)
  setBoxCollider(
    eid,
    24,
    24,
    COLLISION_LAYER.NPC,
    0 // NPCs don't block
  );

  // Set up sprite
  setupNPCSprite(world, eid, spawn.sprite, {
    layer: LAYER.ENTITY,
  });

  // Add idle animation
  addAnimation(eid, 'idle', createAnimation({
    name: 'idle',
    frames: [0, 1, 2],
    frameDuration: 0.3,
    loop: true,
  }));

  playAnimation(eid, 0, true);

  // Store reference
  spawnedEntities.set(spawnKey, {
    eid,
    spawnId: spawn.id,
    type: 'npc',
    position: spawn.position,
  });

  console.log(`Spawned NPC: ${spawn.name} (ID: ${eid})`);
  return eid;
}

/**
 * Spawn multiple NPCs
 */
export function spawnNPCs(world: IWorld, spawns: NPCSpawn[]): number[] {
  return spawns.map(spawn => spawnNPC(world, spawn));
}

// ============================================================================
// CHEST SPAWNING
// ============================================================================

interface ChestComponent {
  items: string[];
  gold: number;
  locked: boolean;
  opened: boolean;
}

// Store chest data (since we don't have a Chest ECS component yet)
const chestData = new Map<number, ChestComponent>();

/**
 * Spawn a chest from map data
 */
export function spawnChest(world: IWorld, spawn: ChestSpawn): number {
  const eid = addEntity(world);
  const spawnKey = `chest_${spawn.id}`;

  // Add components
  addComponent(world, Position, eid);
  addComponent(world, Sprite, eid);
  addComponent(world, Collider, eid);

  // Set position
  setPosition(eid, spawn.position.x, spawn.position.y);

  // Set up collider
  setBoxCollider(
    eid,
    24,
    24,
    COLLISION_LAYER.OBSTACLE,
    COLLISION_LAYER.PLAYER
  );

  // Set up sprite (use placeholder for now)
  setSprite(eid, {
    textureId: 100,
    width: 24,
    height: 24,
    anchorX: ANCHOR.CENTER.x,
    anchorY: ANCHOR.BOTTOM_CENTER.y,
    layer: LAYER.ENTITY_BOTTOM,
    visible: true,
  });

  // Store chest data
  chestData.set(eid, {
    items: spawn.items,
    gold: spawn.gold || 0,
    locked: spawn.locked || false,
    opened: false,
  });

  // Store reference
  spawnedEntities.set(spawnKey, {
    eid,
    spawnId: spawn.id,
    type: 'chest',
    position: spawn.position,
  });

  console.log(`Spawned chest: ${spawn.id} (ID: ${eid})`);
  return eid;
}

/**
 * Spawn multiple chests
 */
export function spawnChests(world: IWorld, spawns: ChestSpawn[]): number[] {
  return spawns.map(spawn => spawnChest(world, spawn));
}

/**
 * Open a chest
 */
export function openChest(eid: number): { items: string[]; gold: number } | null {
  const data = chestData.get(eid);
  if (!data || data.opened) return null;

  data.opened = true;

  // Change sprite to opened state
  Sprite.textureId[eid] = 101; // Opened chest texture

  return { items: data.items, gold: data.gold };
}

/**
 * Check if chest is opened
 */
export function isChestOpened(eid: number): boolean {
  return chestData.get(eid)?.opened || false;
}

// ============================================================================
// PLAYER SPAWNING
// ============================================================================

/**
 * Spawn the player hero
 */
export function spawnPlayerEntity(
  world: IWorld,
  heroId: HeroId,
  x: number,
  y: number
): number {
  const eid = addEntity(world);

  // Add components
  addComponent(world, Position, eid);
  addComponent(world, Sprite, eid);
  addComponent(world, Animation, eid);
  addComponent(world, Health, eid);
  addComponent(world, Combat, eid);
  addComponent(world, Stats, eid);
  addComponent(world, Collider, eid);
  addComponent(world, Inventory, eid);
  addComponent(world, Player, eid);

  // Set position
  setPosition(eid, x, y);

  // Set up collider
  setBoxCollider(
    eid,
    16,
    16,
    COLLISION_LAYER.PLAYER,
    COLLISION_LAYER.ENEMY | COLLISION_LAYER.OBSTACLE
  );

  // Set up hero sprite
  setupHeroSprite(world, eid, heroId);

  console.log(`Spawned player: ${heroId} (ID: ${eid})`);
  return eid;
}

// ============================================================================
// BOSS SPAWNING
// ============================================================================

/**
 * Spawn a boss enemy
 */
export async function spawnBoss(
  world: IWorld,
  spawn: EnemySpawn
): Promise<number | null> {
  // Bosses are just special enemies with boss flag
  const eid = await spawnEnemy(world, spawn);

  if (eid !== null) {
    // Mark as boss (update stored entity)
    const spawnKey = `enemy_${spawn.id}`;
    const entity = spawnedEntities.get(spawnKey);
    if (entity) {
      entity.type = 'boss';
    }

    console.log(`Spawned BOSS: ${spawn.templateId} (ID: ${eid})`);
  }

  return eid;
}

// ============================================================================
// SPAWNING UTILITIES
// ============================================================================

/**
 * Despawn an entity
 */
export function despawnEntity(_world: IWorld, eid: number): void {
  // Remove from tracking
  for (const [key, entity] of spawnedEntities.entries()) {
    if (entity.eid === eid) {
      spawnedEntities.delete(key);
      break;
    }
  }

  // Remove chest data if applicable
  chestData.delete(eid);

  // In a real implementation, we would properly remove the entity from the ECS world
  // This depends on the bitECS API for entity removal
}

/**
 * Despawn all entities
 */
export function despawnAllEntities(world: IWorld): void {
  for (const entity of spawnedEntities.values()) {
    despawnEntity(world, entity.eid);
  }
  spawnedEntities.clear();
  chestData.clear();
}

/**
 * Get entity spawn ID
 */
export function getEntitySpawnId(eid: number): string | null {
  for (const entity of spawnedEntities.values()) {
    if (entity.eid === eid) {
      return entity.spawnId;
    }
  }
  return null;
}

/**
 * Get spawned entity by spawn ID
 */
export function getSpawnedEntity(spawnId: string): SpawnedEntity | undefined {
  return spawnedEntities.get(spawnId);
}

/**
 * Get all spawned entities
 */
export function getAllSpawnedEntities(): SpawnedEntity[] {
  return Array.from(spawnedEntities.values());
}

/**
 * Get spawned entities by type
 */
export function getSpawnedEntitiesByType(type: SpawnedEntity['type']): SpawnedEntity[] {
  return Array.from(spawnedEntities.values()).filter(e => e.type === type);
}

// ============================================================================
// INTERACTION CHECKS
// ============================================================================

const INTERACTION_RADIUS = 40;

/**
 * Check if player is near an interactable entity
 */
export function getInteractableEntity(
  playerX: number,
  playerY: number
): SpawnedEntity | null {
  for (const entity of spawnedEntities.values()) {
    if (entity.type === 'enemy') continue; // Can't interact with enemies directly

    const dx = entity.position.x - playerX;
    const dy = entity.position.y - playerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= INTERACTION_RADIUS) {
      return entity;
    }
  }
  return null;
}

/**
 * Check if player is in combat range of an enemy
 */
export function getEnemyInRange(
  playerX: number,
  playerY: number,
  range: number = 60
): SpawnedEntity | null {
  for (const entity of spawnedEntities.values()) {
    if (entity.type !== 'enemy' && entity.type !== 'boss') continue;

    const dx = entity.position.x - playerX;
    const dy = entity.position.y - playerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= range) {
      return entity;
    }
  }
  return null;
}
