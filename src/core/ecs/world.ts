/**
 * ECS World Configuration
 * 
 * This module sets up the bitECS world with all registered components.
 * The world is the central hub for all ECS operations.
 */

import { createWorld } from 'bitecs';

// World metadata interface
interface WorldMeta {
  deltaTime: number;
  totalTime: number;
  frameCount: number;
  paused: boolean;
}

// World type for TypeScript
export type GameWorld = ReturnType<typeof createGameWorld>;

/**
 * Create and configure the game world with all components registered
 */
export function createGameWorld() {
  const world = createWorld();
  
  // Store metadata on world object
  (world as any).meta = {
    deltaTime: 0,
    totalTime: 0,
    frameCount: 0,
    paused: false,
  } as WorldMeta;
  
  return world;
}

/**
 * Reset the world state (useful for scene transitions)
 */
export function resetWorld(world: GameWorld) {
  // In bitECS, we would remove all entities
  // This is a placeholder for the actual removal logic
  const meta = getWorldMeta(world);
  meta.deltaTime = 0;
  meta.totalTime = 0;
  meta.frameCount = 0;
}

/**
 * Get world metadata
 */
export function getWorldMeta(world: GameWorld): WorldMeta {
  return (world as any).meta;
}
