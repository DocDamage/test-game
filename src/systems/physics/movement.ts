/**
 * Movement System
 * 
 * Handles player movement based on input and applies velocity to position.
 * Also handles facing direction and animation state.
 */

import { defineQuery } from 'bitecs';
import { Position, Velocity, Player, Sprite, Stats, Combat } from '../../core/ecs/components';
import { getInput } from '../../core/input';

// Query for player entities with position and velocity
const playerQuery = defineQuery([Player, Position, Velocity, Stats, Combat]);

// Movement speed multiplier
const MOVE_SPEED_BASE = 80; // pixels per second

/**
 * Player movement system
 * Processes input and updates velocity
 */
export function playerMovementSystem(world: any, _deltaTime: number): void {
  const players = playerQuery(world);
  const input = getInput();
  
  for (const eid of players) {
    // Get movement speed from stats
    const speed = (Stats.speed?.[eid] || 10) * (MOVE_SPEED_BASE / 10);
    
    // Apply input to velocity
    Velocity.x[eid] = input.axisX * speed;
    Velocity.y[eid] = input.axisY * speed;
    
    // Update facing direction based on movement or attack direction
    if (input.axisX > 0.1) {
      Combat.facing[eid] = 1; // Right
      Sprite.flipX[eid] = 0;
    } else if (input.axisX < -0.1) {
      Combat.facing[eid] = 3; // Left
      Sprite.flipX[eid] = 1;
    }
    
    if (input.axisY > 0.1) {
      Combat.facing[eid] = 2; // Down
    } else if (input.axisY < -0.1) {
      Combat.facing[eid] = 0; // Up
    }
    
    // Handle attack input
    if (input.attackJustPressed && Combat.attackCooldown[eid] <= 0 && !Combat.isAttacking[eid]) {
      Combat.isAttacking[eid] = 1;
      Combat.attackTimer[eid] = 0.3; // 0.3 second attack duration
      
      // Increment combo
      Combat.comboCount[eid] = Math.min(3, Combat.comboCount[eid] + 1);
      Combat.comboTimer[eid] = 1.5; // Combo reset time
    }
    
    // Handle spell input (placeholder)
    if (input.spellJustPressed) {
      console.log('Spell cast!');
    }
    
    // Handle interact input (placeholder)
    if (input.interactJustPressed) {
      console.log('Interact!');
    }
    
    // Handle menu input (placeholder)
    if (input.menuJustPressed) {
      console.log('Open menu!');
    }
  }
}

/**
 * Generic movement system
 * Applies velocity to position for all entities with both components
 */
const movingQuery = defineQuery([Position, Velocity]);

export function movementSystem(world: any, deltaTime: number): void {
  const entities = movingQuery(world);
  
  for (const eid of entities) {
    // Skip if no velocity
    if (Velocity.x[eid] === 0 && Velocity.y[eid] === 0) {
      continue;
    }
    
    // Apply velocity to position
    Position.x[eid] += Velocity.x[eid] * deltaTime;
    Position.y[eid] += Velocity.y[eid] * deltaTime;
    
    // Apply friction
    const friction = Velocity.friction[eid] || 0.85;
    Velocity.x[eid] *= friction;
    Velocity.y[eid] *= friction;
    
    // Stop if very slow
    if (Math.abs(Velocity.x[eid]) < 0.1) Velocity.x[eid] = 0;
    if (Math.abs(Velocity.y[eid]) < 0.1) Velocity.y[eid] = 0;
  }
}
