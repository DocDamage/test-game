/**
 * Enemy AI System
 * 
 * Implements behavior trees and state machines for enemy entities.
 * Supports different behavior types: Passive, Aggressive, Territorial.
 */

import { defineQuery } from 'bitecs';
import { Position, getPosition } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Health } from '../../core/ecs/components/health';
import { Combat } from '../../core/ecs/components/combat';
import { AI } from '../../core/ecs/components/ai';
import { Player } from '../../core/ecs/components/player';

import { Sprite } from '../../core/ecs/components/sprite';

// Behavior types
export enum BehaviorType {
  Passive = 0,      // Only attacks when provoked
  Aggressive = 1,   // Attacks on sight
  Territorial = 2,  // Attacks within territory
  Support = 3,      // Heals/buffs allies
  Boss = 4,         // Complex multi-phase
}

// AI states
export enum AIState {
  Idle = 0,
  Patrol = 1,
  Chase = 2,
  Attack = 3,
  Flee = 4,         // Retreat when low health
  Return = 5,       // Return to spawn after losing target
}

// Patrol paths registry
interface PatrolPath {
  points: { x: number; y: number }[];
  loop: boolean;
}

const patrolPaths: PatrolPath[] = [];
const entityPatrolMap: Map<number, number> = new Map(); // eid -> patrol path index
const entitySpawnMap: Map<number, { x: number; y: number; z: number }> = new Map(); // eid -> spawn position

// AI queries
const aiQuery = defineQuery([AI, Position, Velocity, Health]);
const playerQuery = defineQuery([Player, Position]);

// Reaction delay timer (for imperfect AI)
const reactionDelays: Map<number, number> = new Map();

// Last known player position (for when line of sight is lost)
const lastKnownPositions: Map<number, { x: number; y: number; timestamp: number }> = new Map();

// Combat tracking
const wasDamagedBy: Map<number, number> = new Map(); // eid -> attacker eid

// Speed constants (pixels per second)
const SPEEDS = {
  idle: 30,
  patrol: 50,
  chase: 80,
  retreat: 100,
  return: 60,
};

// Distance constants
const DISTANCES = {
  attack: 24,       // Attack range
  aggro: 120,       // Detection range
  territorial: 80,  // Territory size
  leash: 200,       // Max distance from spawn before returning
  fleeThreshold: 0.25, // Flee when below 25% HP
};

/**
 * Main AI system
 */
export function enemyAISystem(world: any, deltaTime: number): void {
  const aiEntities = aiQuery(world);
  const players = Array.from(playerQuery(world));
  
  if (players.length === 0) return;
  
  const playerEid = players[0];
  const playerPos = getPosition(playerEid);
  
  for (const eid of aiEntities) {
    updateAI(eid, world, deltaTime, playerEid, playerPos);
  }
}

/**
 * Update a single AI entity
 */
function updateAI(
  eid: number,
  _world: any,
  deltaTime: number,
  _playerEid: number,
  playerPos: { x: number; y: number; z: number }
): void {
  const behavior = AI.behavior[eid];
  const state = AI.state[eid];
  const healthPercent = Health.current[eid] / Health.max[eid];
  
  // Store spawn position if not set
  if (!entitySpawnMap.has(eid)) {
    entitySpawnMap.set(eid, getPosition(eid));
  }
  const spawnPos = entitySpawnMap.get(eid)!;
  
  // Check if damaged recently (aggro trigger for passive)
  const wasDamaged = wasDamagedBy.has(eid);
  
  // Update state timer
  AI.stateTimer[eid] -= deltaTime;
  
  // State machine
  switch (state) {
    case AIState.Idle:
      handleIdleState(eid, deltaTime, behavior, wasDamaged, playerPos, spawnPos);
      break;
      
    case AIState.Patrol:
      handlePatrolState(eid, deltaTime, behavior, wasDamaged, playerPos, spawnPos);
      break;
      
    case AIState.Chase:
      handleChaseState(eid, deltaTime, playerPos, spawnPos);
      break;
      
    case AIState.Attack:
      handleAttackState(eid, deltaTime, playerPos);
      break;
      
    case AIState.Flee:
      handleFleeState(eid, deltaTime, playerPos, spawnPos);
      break;
      
    case AIState.Return:
      handleReturnState(eid, deltaTime, spawnPos);
      break;
  }
  
  // Check for low health flee
  if (healthPercent < DISTANCES.fleeThreshold && state !== AIState.Flee && state !== AIState.Return) {
    setAIState(eid, AIState.Flee);
  }
  
  // Update reaction delay
  if (reactionDelays.has(eid)) {
    const delay = reactionDelays.get(eid)! - deltaTime;
    if (delay <= 0) {
      reactionDelays.delete(eid);
    } else {
      reactionDelays.set(eid, delay);
    }
  }
  
  // Update facing based on velocity
  updateFacing(eid);
}

/**
 * Handle idle state
 */
function handleIdleState(
  eid: number,
  _deltaTime: number,
  behavior: BehaviorType,
  wasDamaged: boolean,
  playerPos: { x: number; y: number; z: number },
  spawnPos: { x: number; y: number; z: number }
): void {
  // Stop moving
  Velocity.x[eid] = 0;
  Velocity.y[eid] = 0;
  
  // Check for state transitions
  if (shouldAggro(eid, behavior, wasDamaged, playerPos, spawnPos)) {
    if (canSeePlayer(eid, playerPos)) {
      setAIState(eid, AIState.Chase);
      return;
    }
  }
  
  // Occasional random movement
  if (AI.stateTimer[eid] <= 0) {
    const wanderDelay = 1.5 + Math.random() * 2.5; // 1.5-4 seconds
    AI.stateTimer[eid] = wanderDelay;
    
    // Random wander
    const angle = Math.random() * Math.PI * 2;
    const dist = 20 + Math.random() * 30;
    const targetX = Position.x[eid] + Math.cos(angle) * dist;
    const targetY = Position.y[eid] + Math.sin(angle) * dist;
    
    moveToward(eid, targetX, targetY, SPEEDS.idle * 0.5);
    
    // Return to idle after brief movement
    setTimeout(() => {
      if (AI.state[eid] === AIState.Idle) {
        Velocity.x[eid] = 0;
        Velocity.y[eid] = 0;
      }
    }, 500);
  }
  
  // Transition to patrol if has patrol path
  if (entityPatrolMap.has(eid) && Math.random() < 0.3) {
    setAIState(eid, AIState.Patrol);
  }
}

/**
 * Handle patrol state
 */
function handlePatrolState(
  eid: number,
  _deltaTime: number,
  behavior: BehaviorType,
  wasDamaged: boolean,
  playerPos: { x: number; y: number; z: number },
  spawnPos: { x: number; y: number; z: number }
): void {
  // Check for aggro
  if (shouldAggro(eid, behavior, wasDamaged, playerPos, spawnPos)) {
    if (canSeePlayer(eid, playerPos)) {
      setAIState(eid, AIState.Chase);
      return;
    }
  }
  
  // Get patrol path
  const pathIndex = entityPatrolMap.get(eid);
  if (pathIndex === undefined) {
    // No patrol path, return to idle
    setAIState(eid, AIState.Idle);
    return;
  }
  
  const path = patrolPaths[pathIndex];
  if (!path || path.points.length === 0) {
    setAIState(eid, AIState.Idle);
    return;
  }
  
  // Get current target point
  let patrolIndex = AI.patrolIndex[eid];
  const targetPoint = path.points[patrolIndex];
  
  if (!targetPoint) {
    AI.patrolIndex[eid] = 0;
    return;
  }
  
  // Move toward patrol point
  const dist = moveToward(eid, targetPoint.x, targetPoint.y, SPEEDS.patrol);
  
  // Check if reached point
  if (dist < 5) {
    // Wait briefly at patrol point
    if (AI.stateTimer[eid] <= 0) {
      AI.stateTimer[eid] = 0.5 + Math.random(); // 0.5-1.5 second wait
      Velocity.x[eid] = 0;
      Velocity.y[eid] = 0;
    }
    
    // Advance to next point
    if (AI.stateTimer[eid] <= 0) {
      patrolIndex++;
      if (patrolIndex >= path.points.length) {
        patrolIndex = path.loop ? 0 : path.points.length - 1;
      }
      AI.patrolIndex[eid] = patrolIndex;
    }
  }
}

/**
 * Handle chase state
 */
function handleChaseState(
  eid: number,
  _deltaTime: number,
  playerPos: { x: number; y: number; z: number },
  spawnPos: { x: number; y: number; z: number }
): void {
  const currentPos = getPosition(eid);
  const distToPlayer = distance(currentPos.x, currentPos.y, playerPos.x, playerPos.y);
  const distToSpawn = distance(currentPos.x, currentPos.y, spawnPos.x, spawnPos.y);
  
  // Check if should leash (return to spawn)
  if (distToSpawn > DISTANCES.leash) {
    setAIState(eid, AIState.Return);
    return;
  }
  
  // Check if in attack range
  if (distToPlayer <= DISTANCES.attack) {
    setAIState(eid, AIState.Attack);
    return;
  }
  
  // Check if lost sight of player
  if (!canSeePlayer(eid, playerPos)) {
    // Check if we have a recent last known position
    const lastKnown = lastKnownPositions.get(eid);
    if (lastKnown && Date.now() - lastKnown.timestamp < 5000) {
      // Move to last known position
      const distToLast = moveToward(eid, lastKnown.x, lastKnown.y, SPEEDS.chase);
      if (distToLast < 5) {
        // Reached last known position but still don't see player
        setAIState(eid, AIState.Return);
      }
    } else {
      // Lost player completely
      setAIState(eid, AIState.Return);
    }
    return;
  }
  
  // Store last known position
  lastKnownPositions.set(eid, { x: playerPos.x, y: playerPos.y, timestamp: Date.now() });
  
  // Move toward player
  moveToward(eid, playerPos.x, playerPos.y, SPEEDS.chase);
}

/**
 * Handle attack state
 */
function handleAttackState(
  eid: number,
  _deltaTime: number,
  playerPos: { x: number; y: number; z: number }
): void {
  const currentPos = getPosition(eid);
  const distToPlayer = distance(currentPos.x, currentPos.y, playerPos.x, playerPos.y);
  
  // Stop moving
  Velocity.x[eid] = 0;
  Velocity.y[eid] = 0;
  
  // If player moved away, chase again
  if (distToPlayer > DISTANCES.attack + 5) {
    setAIState(eid, AIState.Chase);
    return;
  }
  
  // Face player
  faceToward(eid, playerPos.x, playerPos.y);
  
  // Attack if cooldown ready
  if (Combat.attackCooldown[eid] <= 0 && !Combat.isAttacking[eid]) {
    // Add slight random delay for more natural feel
    const delay = 0.1 + Math.random() * 0.2;
    setTimeout(() => {
      if (AI.state[eid] === AIState.Attack) {
        startAttack(eid);
      }
    }, delay * 1000);
  }
}

/**
 * Handle flee state
 */
function handleFleeState(
  eid: number,
  deltaTime: number,
  playerPos: { x: number; y: number; z: number },
  spawnPos: { x: number; y: number; z: number }
): void {
  // Move away from player, but toward spawn if far away
  const currentPos = getPosition(eid);
  const distToSpawn = distance(currentPos.x, currentPos.y, spawnPos.x, spawnPos.y);
  
  if (distToSpawn > DISTANCES.leash * 0.5) {
    // Getting too far, return instead
    setAIState(eid, AIState.Return);
    return;
  }
  
  // Move away from player
  moveAway(eid, playerPos.x, playerPos.y, SPEEDS.retreat);
  
  // Recover health while fleeing (regeneration boost)
  if (Health.current[eid] < Health.max[eid]) {
    Health.current[eid] += deltaTime * 2; // Extra regen while fleeing
  }
  
  // Return to idle when healthy enough
  if (Health.current[eid] / Health.max[eid] > 0.5) {
    setAIState(eid, AIState.Idle);
  }
}

/**
 * Handle return state
 */
function handleReturnState(
  eid: number,
  deltaTime: number,
  spawnPos: { x: number; y: number; z: number }
): void {
  const dist = moveToward(eid, spawnPos.x, spawnPos.y, SPEEDS.return);
  
  // Heal while returning
  if (Health.current[eid] < Health.max[eid]) {
    Health.current[eid] += deltaTime * 5; // Fast heal when returning
  }
  
  // Return to idle when close to spawn
  if (dist < 10) {
    setAIState(eid, AIState.Idle);
    // Fully heal when returning
    Health.current[eid] = Health.max[eid];
  }
}

/**
 * Check if entity should aggro based on behavior
 */
function shouldAggro(
  eid: number,
  behavior: BehaviorType,
  wasDamaged: boolean,
  playerPos: { x: number; y: number; z: number },
  spawnPos: { x: number; y: number; z: number }
): boolean {
  const currentPos = getPosition(eid);
  const distToPlayer = distance(currentPos.x, currentPos.y, playerPos.x, playerPos.y);
  const distToSpawn = distance(currentPos.x, currentPos.y, spawnPos.x, spawnPos.y);
  
  switch (behavior) {
    case BehaviorType.Passive:
      // Only aggro if damaged
      return wasDamaged;
      
    case BehaviorType.Aggressive:
      // Aggro if in range
      return distToPlayer <= DISTANCES.aggro;
      
    case BehaviorType.Territorial:
      // Only aggro if player is in territory (near spawn)
      return distToPlayer <= DISTANCES.aggro && distToSpawn <= DISTANCES.territorial;
      
    case BehaviorType.Boss:
      // Boss always aggros in range
      return distToPlayer <= DISTANCES.aggro * 1.5;
      
    default:
      return false;
  }
}

/**
 * Check if entity can see player (simple distance check, could add line of sight)
 */
export function canSeePlayer(
  eid: number,
  playerPos: { x: number; y: number; z: number }
): boolean {
  const pos = getPosition(eid);
  const dist = distance(pos.x, pos.y, playerPos.x, playerPos.y);
  return dist <= DISTANCES.aggro;
}

/**
 * Get the player entity
 */
export function getPlayerEntity(world: any): number | undefined {
  const players = Array.from(playerQuery(world));
  return players[0];
}

/**
 * Set AI state with reset timer
 */
export function setAIState(eid: number, state: AIState): void {
  AI.state[eid] = state;
  AI.stateTimer[eid] = 0;
  
  // Clear velocity on state change
  Velocity.x[eid] = 0;
  Velocity.y[eid] = 0;
}

/**
 * Calculate distance between two points
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Move entity toward a position
 * Returns distance to target
 */
export function moveToward(eid: number, targetX: number, targetY: number, speed: number): number {
  const dx = targetX - Position.x[eid];
  const dy = targetY - Position.y[eid];
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  if (dist > 0) {
    Velocity.x[eid] = (dx / dist) * speed;
    Velocity.y[eid] = (dy / dist) * speed;
  }
  
  return dist;
}

/**
 * Move entity away from a position
 */
function moveAway(eid: number, fromX: number, fromY: number, speed: number): void {
  const dx = Position.x[eid] - fromX;
  const dy = Position.y[eid] - fromY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  if (dist > 0) {
    Velocity.x[eid] = (dx / dist) * speed;
    Velocity.y[eid] = (dy / dist) * speed;
  }
}

/**
 * Face toward a position
 */
function faceToward(eid: number, targetX: number, targetY: number): void {
  const dx = targetX - Position.x[eid];
  const dy = targetY - Position.y[eid];
  
  // Determine facing direction
  if (Math.abs(dx) > Math.abs(dy)) {
    Combat.facing[eid] = dx > 0 ? 1 : 3; // Right or Left
    Sprite.flipX[eid] = dx > 0 ? 0 : 1;
  } else {
    Combat.facing[eid] = dy > 0 ? 2 : 0; // Down or Up
  }
}

/**
 * Update facing based on velocity
 */
function updateFacing(eid: number): void {
  const vx = Velocity.x[eid];
  const vy = Velocity.y[eid];
  
  if (Math.abs(vx) > Math.abs(vy)) {
    if (vx > 0.1) {
      Combat.facing[eid] = 1;
      Sprite.flipX[eid] = 0;
    } else if (vx < -0.1) {
      Combat.facing[eid] = 3;
      Sprite.flipX[eid] = 1;
    }
  } else {
    if (vy > 0.1) {
      Combat.facing[eid] = 2;
    } else if (vy < -0.1) {
      Combat.facing[eid] = 0;
    }
  }
}

/**
 * Start an attack
 */
function startAttack(eid: number): void {
  Combat.isAttacking[eid] = 1;
  Combat.attackTimer[eid] = 0.3;
  Combat.attackCooldown[eid] = 0.8 + Math.random() * 0.4; // Randomize attack timing
}

/**
 * Register a patrol path
 */
export function registerPatrolPath(points: { x: number; y: number }[], loop: boolean = true): number {
  patrolPaths.push({ points, loop });
  return patrolPaths.length - 1;
}

/**
 * Set patrol path for an entity
 */
export function setPatrolPath(eid: number, pathIndex: number): void {
  entityPatrolMap.set(eid, pathIndex);
  AI.patrolIndex[eid] = 0;
}

/**
 * Initialize enemy AI
 */
export function initEnemyAI(
  eid: number,
  behavior: BehaviorType,
  options?: {
    aggroRange?: number;
    attackRange?: number;
    patrolPathIndex?: number;
  }
): void {
  AI.behavior[eid] = behavior;
  AI.state[eid] = AIState.Idle;
  AI.stateTimer[eid] = Math.random() * 2; // Random initial delay
  AI.aggroRange[eid] = options?.aggroRange || DISTANCES.aggro;
  AI.attackRange[eid] = options?.attackRange || DISTANCES.attack;
  AI.patrolIndex[eid] = 0;
  AI.target[eid] = 0;
  
  if (options?.patrolPathIndex !== undefined) {
    entityPatrolMap.set(eid, options.patrolPathIndex);
  }
  
  // Store spawn position
  entitySpawnMap.set(eid, getPosition(eid));
}

/**
 * Notify AI that entity was damaged (for aggro)
 */
export function notifyDamaged(eid: number, attackerEid: number): void {
  wasDamagedBy.set(eid, attackerEid);
  
  // If passive, switch to chase
  if (AI.behavior[eid] === BehaviorType.Passive && AI.state[eid] !== AIState.Chase) {
    setAIState(eid, AIState.Chase);
  }
}

/**
 * Clear AI data for an entity
 */
export function clearAI(eid: number): void {
  entityPatrolMap.delete(eid);
  entitySpawnMap.delete(eid);
  wasDamagedBy.delete(eid);
  lastKnownPositions.delete(eid);
  reactionDelays.delete(eid);
}

/**
 * Clear all AI data (for scene transitions)
 */
export function clearAllAI(): void {
  patrolPaths.length = 0;
  entityPatrolMap.clear();
  entitySpawnMap.clear();
  wasDamagedBy.clear();
  lastKnownPositions.clear();
  reactionDelays.clear();
}
