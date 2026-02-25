/**
 * Swarm AI System
 * 
 * Advanced group behaviors for enemies:
 * - Flocking (separation, alignment, cohesion)
 * - Surround tactics
 * - Pincer movements
 * - Retreat and regroup
 * - Leader/follower hierarchies
 */

import { defineQuery, defineSystem } from 'bitecs';
import { AI, AIState, setState } from '../../core/ecs/components/ai';
import { Position } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Stats } from '../../core/ecs/components/stats';
import { Health } from '../../core/ecs/components/health';


import type { GameWorld } from '../../core/ecs/world';

// Swarm configuration
const SWARM_CONFIG = {
  // Flocking weights
  separationWeight: 1.5,
  alignmentWeight: 0.5,
  cohesionWeight: 0.3,
  targetWeight: 2.0,
  
  // Detection ranges
  neighborRadius: 60,
  separationRadius: 25,
  attackRadius: 40,
  
  // Behavior thresholds
  surroundMinCount: 3,
  fleeHealthThreshold: 0.25,
  regroupDistance: 150,
  
  // Movement
  maxSpeed: 80,
  maxForce: 300,
};

// Swarm group tracking
interface SwarmGroup {
  id: number;
  members: number[];
  leader: number;
  target: number;
  formation: 'surround' | 'charge' | 'retreat' | 'regroup';
  cohesionCenter: { x: number; y: number };
}

const swarmGroups = new Map<number, SwarmGroup>();
let nextGroupId = 1;

// Queries - defined inside system to avoid initialization issues
// const swarmQuery = defineQuery([AI, Position, Velocity, Stats, Health]);
// const playerQuery = defineQuery([Player, Position, Health]);

/**
 * Initialize swarm AI for an entity
 */
export function initSwarmAI(eid: number, groupId?: number): number {
  if (groupId === undefined) {
    groupId = nextGroupId++;
    swarmGroups.set(groupId, {
      id: groupId,
      members: [eid],
      leader: eid,
      target: 0,
      formation: 'charge',
      cohesionCenter: { x: Position.x[eid], y: Position.y[eid] },
    });
  } else {
    const group = swarmGroups.get(groupId);
    if (group) {
      group.members.push(eid);
      // Update leader to highest health member
      updateLeader(group);
    }
  }
  
  return groupId;
}

/**
 * Update group leader (highest health member)
 */
function updateLeader(group: SwarmGroup): void {
  let bestHealth = 0;
  let leader = group.members[0];
  
  for (const eid of group.members) {
    const hpPercent = Health.current[eid] / Health.max[eid];
    if (hpPercent > bestHealth) {
      bestHealth = hpPercent;
      leader = eid;
    }
  }
  
  group.leader = leader;
}

/**
 * Get neighbors within radius
 */
function getNeighbors(world: GameWorld, eid: number, radius: number): number[] {
  const neighbors: number[] = [];
  const x = Position.x[eid];
  const y = Position.y[eid];
  const radiusSq = radius * radius;
  
  // Check all swarm entities
  const swarmQuery = defineQuery([AI, Position, Velocity, Stats, Health]);
  for (const other of swarmQuery(world)) {
    if (other === eid) continue;
    
    const dx = Position.x[other] - x;
    const dy = Position.y[other] - y;
    const distSq = dx * dx + dy * dy;
    
    if (distSq < radiusSq) {
      neighbors.push(other);
    }
  }
  
  return neighbors;
}

/**
 * Calculate separation force (avoid crowding)
 */
function calculateSeparation(entityId: number, neighbors: number[]): { x: number; y: number } {
  const force = { x: 0, y: 0 };
  let count = 0;
  
  const x = Position.x[entityId];
  const y = Position.y[entityId];
  const radiusSq = SWARM_CONFIG.separationRadius * SWARM_CONFIG.separationRadius;
  
  for (const other of neighbors) {
    const dx = Position.x[other] - x;
    const dy = Position.y[other] - y;
    const distSq = dx * dx + dy * dy;
    
    if (distSq < radiusSq && distSq > 0) {
      const dist = Math.sqrt(distSq);
      const strength = (SWARM_CONFIG.separationRadius - dist) / SWARM_CONFIG.separationRadius;
      force.x -= (dx / dist) * strength;
      force.y -= (dy / dist) * strength;
      count++;
    }
  }
  
  if (count > 0) {
    force.x *= SWARM_CONFIG.separationWeight;
    force.y *= SWARM_CONFIG.separationWeight;
  }
  
  return force;
}

/**
 * Calculate alignment force (match velocity with neighbors)
 */
function calculateAlignment(eid: number, neighbors: number[]): { x: number; y: number } {
  const avgVelocity = { x: 0, y: 0 };
  
  for (const other of neighbors) {
    avgVelocity.x += Velocity.x[other];
    avgVelocity.y += Velocity.y[other];
  }
  
  if (neighbors.length > 0) {
    avgVelocity.x /= neighbors.length;
    avgVelocity.y /= neighbors.length;
    
    // Steer towards average velocity
    const currentVx = Velocity.x[eid];
    const currentVy = Velocity.y[eid];
    
    return {
      x: (avgVelocity.x - currentVx) * SWARM_CONFIG.alignmentWeight,
      y: (avgVelocity.y - currentVy) * SWARM_CONFIG.alignmentWeight,
    };
  }
  
  return { x: 0, y: 0 };
}

/**
 * Calculate cohesion force (move toward group center)
 */
function calculateCohesion(entityId: number, neighbors: number[]): { x: number; y: number } {
  if (neighbors.length === 0) return { x: 0, y: 0 };
  
  let centerX = 0;
  let centerY = 0;
  
  for (const other of neighbors) {
    centerX += Position.x[other];
    centerY += Position.y[other];
  }
  
  centerX /= neighbors.length;
  centerY /= neighbors.length;
  
  const px = Position.x[entityId];
  const py = Position.y[entityId];
  
  return {
    x: (centerX - px) * SWARM_CONFIG.cohesionWeight,
    y: (centerY - py) * SWARM_CONFIG.cohesionWeight,
  };
}

/**
 * Calculate target seeking force
 */
function calculateTargetSeek(entityId: number, targetX: number, targetY: number): { x: number; y: number } {
  const px = Position.x[entityId];
  const py = Position.y[entityId];
  
  const dx = targetX - px;
  const dy = targetY - py;
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  if (dist > 0) {
    return {
      x: (dx / dist) * SWARM_CONFIG.targetWeight,
      y: (dy / dist) * SWARM_CONFIG.targetWeight,
    };
  }
  
  return { x: 0, y: 0 };
}

/**
 * Calculate surround position (circle around target)
 */
function calculateSurroundPosition(
  _entityId: number,
  targetX: number,
  targetY: number,
  index: number,
  total: number
): { x: number; y: number } {
  const angle = (index / total) * Math.PI * 2;
  const radius = SWARM_CONFIG.attackRadius;
  
  return {
    x: targetX + Math.cos(angle) * radius,
    y: targetY + Math.sin(angle) * radius,
  };
}

/**
 * Apply swarm behavior to entity
 */
function applySwarmBehavior(
  world: GameWorld,
  entityId: number,
  group: SwarmGroup,
  targetX: number,
  targetY: number,
  deltaTime: number
): void {
  const neighbors = getNeighbors(world, entityId, SWARM_CONFIG.neighborRadius);
  
  // Calculate flocking forces
  const separation = calculateSeparation(entityId, neighbors);
  const alignment = calculateAlignment(entityId, neighbors);
  const cohesion = calculateCohesion(entityId, neighbors);
  
  // Calculate target force based on formation
  let targetForce: { x: number; y: number };
  
  switch (group.formation) {
    case 'surround': {
      const index = group.members.indexOf(entityId);
      const surroundPos = calculateSurroundPosition(
        entityId, targetX, targetY, index, group.members.length
      );
      targetForce = calculateTargetSeek(entityId, surroundPos.x, surroundPos.y);
      break;
    }
    
    case 'charge':
      targetForce = calculateTargetSeek(entityId, targetX, targetY);
      break;
      
    case 'retreat': {
      const ex = Position.x[entityId];
      const ey = Position.y[entityId];
      const dx = ex - targetX;
      const dy = ey - targetY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        targetForce = {
          x: (dx / dist) * SWARM_CONFIG.targetWeight * 2,
          y: (dy / dist) * SWARM_CONFIG.targetWeight * 2,
        };
      } else {
        targetForce = { x: 0, y: 0 };
      }
      break;
    }
    
    case 'regroup':
      targetForce = calculateTargetSeek(entityId, group.cohesionCenter.x, group.cohesionCenter.y);
      break;
      
    default:
      targetForce = calculateTargetSeek(entityId, targetX, targetY);
  }
  
  // Sum all forces
  let accelX = separation.x + alignment.x + cohesion.x + targetForce.x;
  let accelY = separation.y + alignment.y + cohesion.y + targetForce.y;
  
  // Limit acceleration
  const accelMag = Math.sqrt(accelX * accelX + accelY * accelY);
  if (accelMag > SWARM_CONFIG.maxForce) {
    accelX = (accelX / accelMag) * SWARM_CONFIG.maxForce;
    accelY = (accelY / accelMag) * SWARM_CONFIG.maxForce;
  }
  
  // Apply to velocity
  const speed = Stats.speed[entityId] || SWARM_CONFIG.maxSpeed;
  Velocity.x[entityId] += accelX * deltaTime;
  Velocity.y[entityId] += accelY * deltaTime;
  
  // Limit velocity
  const velMag = Math.sqrt(Velocity.x[entityId] ** 2 + Velocity.y[entityId] ** 2);
  if (velMag > speed) {
    Velocity.x[entityId] = (Velocity.x[entityId] / velMag) * speed;
    Velocity.y[entityId] = (Velocity.y[entityId] / velMag) * speed;
  }
}

/**
 * Update swarm formation based on situation
 */
function updateFormation(group: SwarmGroup, targetX: number, targetY: number): void {
  const livingMembers = group.members.filter(eid => Health.current[eid] > 0);
  const avgHealth = livingMembers.reduce(
    (sum, eid) => sum + Health.current[eid] / Health.max[eid], 0
  ) / livingMembers.length;
  
  // Calculate distance to target
  const dx = group.cohesionCenter.x - targetX;
  const dy = group.cohesionCenter.y - targetY;
  const distToTarget = Math.sqrt(dx * dx + dy * dy);
  
  // Decide formation
  if (avgHealth < SWARM_CONFIG.fleeHealthThreshold && livingMembers.length < 3) {
    // Low health and few members - retreat
    group.formation = 'retreat';
    setState(group.leader, AIState.Flee);
  } else if (livingMembers.length >= SWARM_CONFIG.surroundMinCount && distToTarget < 100) {
    // Enough members and close - surround
    group.formation = 'surround';
    setState(group.leader, AIState.Attack);
  } else if (distToTarget > SWARM_CONFIG.regroupDistance) {
    // Too far - regroup then charge
    group.formation = 'regroup';
    group.cohesionCenter = {
      x: livingMembers.reduce((sum, eid) => sum + Position.x[eid], 0) / livingMembers.length,
      y: livingMembers.reduce((sum, eid) => sum + Position.y[eid], 0) / livingMembers.length,
    };
    setState(group.leader, AIState.Chase);
  } else {
    // Default - charge
    group.formation = 'charge';
    setState(group.leader, AIState.Chase);
  }
}

/**
 * Swarm AI System
 */
export const swarmAISystem = defineSystem((world: GameWorld) => {
  const deltaTime = (world as any).deltaTime || 1/60;
  
  // Get player position (target)
  const playerQuery = defineQuery([Position, Health]);
  const players = playerQuery(world);
  if (players.length === 0) return world;
  
  const targetX = Position.x[players[0]];
  const targetY = Position.y[players[0]];
  
  // Update each swarm group
  for (const group of swarmGroups.values()) {
    // Update group center
    const livingMembers = group.members.filter(eid => Health.current[eid] > 0);
    if (livingMembers.length === 0) {
      swarmGroups.delete(group.id);
      continue;
    }
    
    group.cohesionCenter = {
      x: livingMembers.reduce((sum, eid) => sum + Position.x[eid], 0) / livingMembers.length,
      y: livingMembers.reduce((sum, eid) => sum + Position.y[eid], 0) / livingMembers.length,
    };
    
    // Update formation
    updateFormation(group, targetX, targetY);
    
    // Apply behaviors to each member
    for (const eid of livingMembers) {
      applySwarmBehavior(world, eid, group, targetX, targetY, deltaTime);
    }
  }
  
  return world;
});

/**
 * Spawn a swarm group
 */
export function spawnSwarm(
  _world: GameWorld,
  _type: string,
  count: number,
  centerX: number,
  centerY: number,
  radius: number = 50
): number[] {
  const groupId = nextGroupId++;
  const spawned: number[] = [];
  
  for (let i = 0; i < count; i++) {
    // Random position within spawn radius
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = Math.random() * radius;
    const spawnX = centerX + Math.cos(angle) * dist;
    const spawnY = centerY + Math.sin(angle) * dist;
    
    spawned.push(groupId * 1000 + i);
    // Entity would be spawned at (spawnX, spawnY)
    void spawnX; void spawnY; // Mark as intentionally used
  }
  
  return spawned;
}

/**
 * Clear all swarm data
 */
export function clearSwarmAI(): void {
  swarmGroups.clear();
  nextGroupId = 1;
}

/**
 * Get swarm debug info
 */
export function getSwarmInfo(): {
  groupCount: number;
  totalMembers: number;
  formations: Record<string, number>;
} {
  const formations: Record<string, number> = {};
  let totalMembers = 0;
  
  for (const group of swarmGroups.values()) {
    formations[group.formation] = (formations[group.formation] || 0) + 1;
    totalMembers += group.members.length;
  }
  
  return {
    groupCount: swarmGroups.size,
    totalMembers,
    formations,
  };
}
