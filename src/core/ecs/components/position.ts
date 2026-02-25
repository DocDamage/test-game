/**
 * Position Component
 * 
 * Stores the world position of an entity.
 * Uses floating-point values for smooth movement.
 */

import { defineComponent, Types } from 'bitecs';

export const Position = defineComponent({
  x: Types.f32,
  y: Types.f32,
  z: Types.f32, // For layering/depth sorting
});

/**
 * Helper functions for Position component
 */
export function setPosition(
  eid: number,
  x: number,
  y: number,
  z: number = 0
) {
  Position.x[eid] = x;
  Position.y[eid] = y;
  Position.z[eid] = z;
}

export function getPosition(eid: number) {
  return {
    x: Position.x[eid],
    y: Position.y[eid],
    z: Position.z[eid],
  };
}

export function translatePosition(
  eid: number,
  dx: number,
  dy: number,
  dz: number = 0
) {
  Position.x[eid] += dx;
  Position.y[eid] += dy;
  Position.z[eid] += dz;
}
