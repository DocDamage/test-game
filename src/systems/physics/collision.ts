/**
 * Collision System
 * 
 * Handles collision detection and resolution between entities.
 * Uses AABB (Axis-Aligned Bounding Box) collision detection.
 */

import { defineQuery } from 'bitecs';
import { Position } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Collider } from '../../core/ecs/components/collider';

// Query for entities with colliders
const colliderQuery = defineQuery([Position, Collider]);

// Collision layers
export const COLLISION_LAYERS = {
  DEFAULT: 0,
  PLAYER: 1,
  ENEMY: 2,
  OBSTACLE: 3,
  ITEM: 4,
  TRIGGER: 5,
  HITBOX: 6,
} as const;

// Active collisions tracking (for enter/exit events)
interface CollisionPair {
  eid1: number;
  eid2: number;
  timestamp: number;
}

const activeCollisions: Map<string, CollisionPair> = new Map();
const collisionCallbacks: Array<(eid1: number, eid2: number, type: string) => void> = [];

/**
 * Get the collision rectangle for an entity in world space
 */
export function getCollisionRect(eid: number): { x: number; y: number; width: number; height: number } | null {
  Collider.type[eid];
  
  const width = Collider.width[eid];
  const height = Collider.height[eid];
  const offsetX = Collider.offsetX[eid];
  const offsetY = Collider.offsetY[eid];
  
  return {
    x: Position.x[eid] + offsetX - width / 2,
    y: Position.y[eid] + offsetY - height / 2,
    width,
    height,
  };
}

/**
 * Check if two AABB rectangles intersect
 */
function aabbIntersect(
  rect1: { x: number; y: number; width: number; height: number },
  rect2: { x: number; y: number; width: number; height: number }
): boolean {
  return (
    rect1.x < rect2.x + rect2.width &&
    rect1.x + rect1.width > rect2.x &&
    rect1.y < rect2.y + rect2.height &&
    rect1.y + rect1.height > rect2.y
  );
}

/**
 * Check if two entities collide
 */
export function checkCollision(eid1: number, eid2: number): boolean {
  // Skip if same entity
  if (eid1 === eid2) return false;
  
  // Check layer/mask compatibility
  if (!canLayersCollide(eid1, eid2)) return false;
  
  const rect1 = getCollisionRect(eid1);
  const rect2 = getCollisionRect(eid2);
  
  if (!rect1 || !rect2) return false;
  
  return aabbIntersect(rect1, rect2);
}

/**
 * Check if two layers can collide based on masks
 */
export function canLayersCollide(eid1: number, eid2: number): boolean {
  const layer1 = Collider.layer[eid1];
  const layer2 = Collider.layer[eid2];
  const mask1 = Collider.mask[eid1];
  const mask2 = Collider.mask[eid2];
  
  // Check if layer1 is in mask2 and layer2 is in mask1
  const layer1InMask2 = (mask2 & (1 << layer1)) !== 0;
  const layer2InMask1 = (mask1 & (1 << layer2)) !== 0;
  
  return layer1InMask2 && layer2InMask1;
}

/**
 * Calculate overlap between two rectangles
 */
function getOverlap(
  rect1: { x: number; y: number; width: number; height: number },
  rect2: { x: number; y: number; width: number; height: number }
): { x: number; y: number } {
  const overlapX = Math.min(rect1.x + rect1.width, rect2.x + rect2.width) - Math.max(rect1.x, rect2.x);
  const overlapY = Math.min(rect1.y + rect1.height, rect2.y + rect2.height) - Math.max(rect1.y, rect2.y);
  
  return { x: overlapX, y: overlapY };
}

/**
 * Resolve collision by pushing entities apart
 */
export function resolveCollision(
  eid1: number,
  eid2: number,
  overlapX: number,
  overlapY: number
): void {
  Collider.type[eid1];
  Collider.type[eid2];
  
  // Skip if either is a trigger (no physical response)
  // Check if either is a trigger layer
  const isTrigger1 = Collider.layer[eid1] === COLLISION_LAYERS.TRIGGER;
  const isTrigger2 = Collider.layer[eid2] === COLLISION_LAYERS.TRIGGER;
  if (isTrigger1 || isTrigger2) {
    return;
  }
  
  // Determine which axis has smaller overlap
  if (overlapX < overlapY) {
    // Resolve on X axis
    const dir = Position.x[eid1] < Position.x[eid2] ? -1 : 1;
    
    // Check if entities are obstacles (immovable)
    const isObstacle1 = Collider.layer[eid1] === COLLISION_LAYERS.OBSTACLE;
    const isObstacle2 = Collider.layer[eid2] === COLLISION_LAYERS.OBSTACLE;
    
    if (!isObstacle1 && !isObstacle2) {
      // Both movable - split the difference
      Position.x[eid1] += (overlapX / 2) * -dir;
      Position.x[eid2] += (overlapX / 2) * dir;
    } else if (!isObstacle1) {
      // Only eid1 is movable
      Position.x[eid1] += overlapX * -dir;
    } else if (!isObstacle2) {
      // Only eid2 is movable
      Position.x[eid2] += overlapX * dir;
    }
    // If both are obstacles, do nothing (they shouldn't move)
    
    // Stop velocity on X axis for the pushed entity
    if (!isObstacle1) Velocity.x[eid1] = 0;
    if (!isObstacle2) Velocity.x[eid2] = 0;
  } else {
    // Resolve on Y axis
    const dir = Position.y[eid1] < Position.y[eid2] ? -1 : 1;
    
    const isObstacle1 = Collider.layer[eid1] === COLLISION_LAYERS.OBSTACLE;
    const isObstacle2 = Collider.layer[eid2] === COLLISION_LAYERS.OBSTACLE;
    
    if (!isObstacle1 && !isObstacle2) {
      Position.y[eid1] += (overlapY / 2) * -dir;
      Position.y[eid2] += (overlapY / 2) * dir;
    } else if (!isObstacle1) {
      Position.y[eid1] += overlapY * -dir;
    } else if (!isObstacle2) {
      Position.y[eid2] += overlapY * dir;
    }
    
    // Stop velocity on Y axis
    if (!isObstacle1) Velocity.y[eid1] = 0;
    if (!isObstacle2) Velocity.y[eid2] = 0;
  }
}

/**
 * Register a collision callback
 */
export function onCollision(callback: (eid1: number, eid2: number, type: string) => void): void {
  collisionCallbacks.push(callback);
}

/**
 * Main collision detection system
 */
export function collisionDetectionSystem(world: any, _deltaTime: number): void {
  const entities = colliderQuery(world);
  const entityList = Array.from(entities);
  
  // Track collisions this frame
  const currentCollisions = new Set<string>();
  
  // Check all pairs
  for (let i = 0; i < entityList.length; i++) {
    for (let j = i + 1; j < entityList.length; j++) {
      const eid1 = entityList[i];
      const eid2 = entityList[j];
      
      if (checkCollision(eid1, eid2)) {
        const pairKey = eid1 < eid2 ? `${eid1}_${eid2}` : `${eid2}_${eid1}`;
        currentCollisions.add(pairKey);
        
        const rect1 = getCollisionRect(eid1)!;
        const rect2 = getCollisionRect(eid2)!;
        const overlap = getOverlap(rect1, rect2);
        
        // Check if this is a new collision
        if (!activeCollisions.has(pairKey)) {
          activeCollisions.set(pairKey, { eid1, eid2, timestamp: Date.now() });
          
          // Trigger enter callbacks
          const isTrigger = Collider.layer[eid1] === COLLISION_LAYERS.TRIGGER || Collider.layer[eid2] === COLLISION_LAYERS.TRIGGER;
          
          collisionCallbacks.forEach(cb => cb(eid1, eid2, isTrigger ? 'trigger_enter' : 'collision_enter'));
        }
        
        // Resolve physical collision
        resolveCollision(eid1, eid2, overlap.x, overlap.y);
        
        // Trigger stay callbacks
        const isTrigger = Collider.layer[eid1] === COLLISION_LAYERS.TRIGGER || Collider.layer[eid2] === COLLISION_LAYERS.TRIGGER;
        
        collisionCallbacks.forEach(cb => cb(eid1, eid2, isTrigger ? 'trigger_stay' : 'collision_stay'));
      }
    }
  }
  
  // Check for exited collisions
  for (const [pairKey, pair] of activeCollisions) {
    if (!currentCollisions.has(pairKey)) {
      // Trigger exit callbacks
      const isTrigger = Collider.layer[pair.eid1] === COLLISION_LAYERS.TRIGGER || Collider.layer[pair.eid2] === COLLISION_LAYERS.TRIGGER;
      
      collisionCallbacks.forEach(cb => cb(pair.eid1, pair.eid2, isTrigger ? 'trigger_exit' : 'collision_exit'));
      
      activeCollisions.delete(pairKey);
    }
  }
}

/**
 * Get all entities currently colliding with a given entity
 */
export function getCollidingEntities(eid: number, world: any): number[] {
  const entities = colliderQuery(world);
  const colliding: number[] = [];
  
  for (const otherEid of entities) {
    if (otherEid !== eid && checkCollision(eid, otherEid)) {
      colliding.push(otherEid);
    }
  }
  
  return colliding;
}

/**
 * Check if an entity is colliding with any entity on a specific layer
 */
export function isCollidingWithLayer(eid: number, layer: number, world: any): boolean {
  const colliding = getCollidingEntities(eid, world);
  return colliding.some(otherEid => Collider.layer[otherEid] === layer);
}

/**
 * Raycast from a point in a direction to find collisions
 */
export function raycast(
  world: any,
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  maxDistance: number,
  mask: number = 0xFFFFFFFF
): { eid: number; distance: number; point: { x: number; y: number } } | null {
  const entities = colliderQuery(world);
  let closestHit: { eid: number; distance: number; point: { x: number; y: number } } | null = null;
  
  // Normalize direction
  const length = Math.sqrt(dirX * dirX + dirY * dirY);
  if (length === 0) return null;
  dirX /= length;
  dirY /= length;
  
  for (const eid of entities) {
    // Check mask
    if ((mask & (1 << Collider.layer[eid])) === 0) continue;
    
    const rect = getCollisionRect(eid);
    if (!rect) continue;
    
    // Simple AABB raycast
    const hit = raycastAABB(startX, startY, dirX, dirY, rect);
    if (hit && hit.distance <= maxDistance) {
      if (!closestHit || hit.distance < closestHit.distance) {
        closestHit = { eid, ...hit };
      }
    }
  }
  
  return closestHit;
}

/**
 * Raycast against a single AABB
 */
function raycastAABB(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  rect: { x: number; y: number; width: number; height: number }
): { distance: number; point: { x: number; y: number } } | null {
  let tmin = -Infinity;
  let tmax = Infinity;
  
  // X axis
  if (dirX !== 0) {
    const tx1 = (rect.x - startX) / dirX;
    const tx2 = (rect.x + rect.width - startX) / dirX;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  } else if (startX < rect.x || startX > rect.x + rect.width) {
    return null;
  }
  
  // Y axis
  if (dirY !== 0) {
    const ty1 = (rect.y - startY) / dirY;
    const ty2 = (rect.y + rect.height - startY) / dirY;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  } else if (startY < rect.y || startY > rect.y + rect.height) {
    return null;
  }
  
  if (tmax >= tmin && tmax >= 0) {
    const distance = tmin >= 0 ? tmin : tmax;
    return {
      distance,
      point: {
        x: startX + dirX * distance,
        y: startY + dirY * distance,
      },
    };
  }
  
  return null;
}

/**
 * Clear all collision data (useful for scene transitions)
 */
export function clearCollisionData(): void {
  activeCollisions.clear();
  collisionCallbacks.length = 0;
}
