/**
 * Collider Component
 * 
 * Stores collision detection data for an entity.
 * Supports box and circle colliders with layer-based filtering.
 */

import { defineComponent, Types } from 'bitecs';

export const Collider = defineComponent({
  // Collider type: 0 = box, 1 = circle
  type: Types.ui8,
  
  // Dimensions (width/height for box, width = radius for circle)
  width: Types.f32,
  height: Types.f32,
  
  // Offset from entity position
  offsetX: Types.f32,
  offsetY: Types.f32,
  
  // Collision layers (bitmask)
  layer: Types.ui32, // What layer this collider is on
  mask: Types.ui32, // What layers this collider checks against
  
  // Collision state (set by collision system)
  colliding: Types.ui8,
  collisionCount: Types.ui32,
});

// Collision layer flags (use bitwise operations)
export const COLLISION_LAYER = {
  NONE: 0,
  PLAYER: 1 << 0,
  ENEMY: 1 << 1,
  PLAYER_ATTACK: 1 << 2,
  ENEMY_ATTACK: 1 << 3,
  NPC: 1 << 4,
  OBSTACLE: 1 << 5,
  TRIGGER: 1 << 6,
  ITEM: 1 << 7,
  PROJECTILE: 1 << 8,
  SPELL: 1 << 9,
  ALL: 0xFFFFFFFF,
} as const;

// Collider type enum
export const enum ColliderType {
  Box = 0,
  Circle = 1,
}

/**
 * Helper functions for Collider component
 */
export function setBoxCollider(
  eid: number,
  width: number,
  height: number,
  layer: number,
  mask: number,
  offsetX: number = 0,
  offsetY: number = 0
) {
  Collider.type[eid] = ColliderType.Box;
  Collider.width[eid] = width;
  Collider.height[eid] = height;
  Collider.layer[eid] = layer;
  Collider.mask[eid] = mask;
  Collider.offsetX[eid] = offsetX;
  Collider.offsetY[eid] = offsetY;
  Collider.colliding[eid] = 0;
  Collider.collisionCount[eid] = 0;
}

export function setCircleCollider(
  eid: number,
  radius: number,
  layer: number,
  mask: number,
  offsetX: number = 0,
  offsetY: number = 0
) {
  Collider.type[eid] = ColliderType.Circle;
  Collider.width[eid] = radius;
  Collider.height[eid] = radius;
  Collider.layer[eid] = layer;
  Collider.mask[eid] = mask;
  Collider.offsetX[eid] = offsetX;
  Collider.offsetY[eid] = offsetY;
  Collider.colliding[eid] = 0;
  Collider.collisionCount[eid] = 0;
}

export function getColliderBounds(eid: number) {
  const x = Collider.offsetX[eid];
  const y = Collider.offsetY[eid];
  const w = Collider.width[eid];
  const h = Collider.height[eid];
  
  return {
    left: x - w / 2,
    right: x + w / 2,
    top: y - h / 2,
    bottom: y + h / 2,
  };
}

export function canCollide(eid1: number, eid2: number): boolean {
  const layer1 = Collider.layer[eid1];
  const mask1 = Collider.mask[eid1];
  const layer2 = Collider.layer[eid2];
  const mask2 = Collider.mask[eid2];
  
  // Check if either collider's mask includes the other's layer
  return (mask1 & layer2) !== 0 || (mask2 & layer1) !== 0;
}

export function isColliding(eid: number): boolean {
  return Collider.colliding[eid] === 1;
}
