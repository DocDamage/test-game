/**
 * Velocity Component
 * 
 * Stores the movement velocity of an entity.
 * Used by the movement system to update positions.
 */

import { defineComponent, Types } from 'bitecs';

export const Velocity = defineComponent({
  x: Types.f32,
  y: Types.f32,
  friction: Types.f32, // Deceleration factor (0-1)
  maxSpeed: Types.f32, // Maximum movement speed
});

// Default friction values
export const FRICTION_NONE = 1.0;
export const FRICTION_NORMAL = 0.85;
export const FRICTION_ICE = 0.98;
export const FRICTION_STICKY = 0.5;

/**
 * Helper functions for Velocity component
 */
export function setVelocity(
  eid: number,
  vx: number,
  vy: number
) {
  Velocity.x[eid] = vx;
  Velocity.y[eid] = vy;
}

export function getVelocity(eid: number) {
  return {
    x: Velocity.x[eid],
    y: Velocity.y[eid],
  };
}

export function getSpeed(eid: number): number {
  const vx = Velocity.x[eid];
  const vy = Velocity.y[eid];
  return Math.sqrt(vx * vx + vy * vy);
}

export function normalizeVelocity(eid: number, targetSpeed: number) {
  const vx = Velocity.x[eid];
  const vy = Velocity.y[eid];
  const currentSpeed = Math.sqrt(vx * vx + vy * vy);
  
  if (currentSpeed > 0) {
    const scale = targetSpeed / currentSpeed;
    Velocity.x[eid] = vx * scale;
    Velocity.y[eid] = vy * scale;
  }
}

export function limitVelocity(eid: number, maxSpeed: number) {
  const speed = getSpeed(eid);
  if (speed > maxSpeed && speed > 0) {
    normalizeVelocity(eid, maxSpeed);
  }
}
