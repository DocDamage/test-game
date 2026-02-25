/**
 * Corpse Explosion System
 * 
 * Agent-based corpse mechanics:
 * - Dead enemies leave corpses for limited time
 * - Corpses can be detonated for AOE damage
 * - Chain reactions: exploded corpses trigger nearby corpses
 * - Necromancer agents can revive corpses
 * - Strategic burning prevents revival
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Health } from '../../core/ecs/components/health';
import { createHitbox } from './attack';
import { showDamageNumber, triggerScreenShake, createHitSpark } from './combat-feedback';
import { playUISound } from '../../audio';

export interface Corpse {
  eid: number;
  x: number;
  y: number;
  createdAt: number;
  maxHealth: number; // Original max health affects explosion damage
  isBurning: boolean;
  burnTimer: number;
  isRevived: boolean;
  revivalAttempts: number;
  agentType: string;
}

export interface ExplosionChain {
  primary: number;    // Initial corpse
  chain: number[];    // Secondary explosions
  totalDamage: number;
  killCount: number;
}

const activeCorpses = new Map<number, Corpse>();
let corpseIdCounter = 1;

// Configuration
const CORPSE_CONFIG = {
  lifetime: 15,           // Seconds before decay
  burnTime: 5,            // How long burning lasts
  explosionBaseDamage: 40,
  explosionHealthMultiplier: 0.5, // % of max health as bonus damage
  chainRadius: 100,       // How far chain reaction spreads
  chainDelay: 150,        // ms between chain explosions
  maxChainDepth: 5,       // Maximum chain length
  revivalWindow: 8,       // Seconds during which revival is possible
  burnPreventsRevival: true,
};

/**
 * Create a corpse from dead entity
 */
export function createCorpse(eid: number, agentType: string = 'generic'): number {
  const corpseId = corpseIdCounter++;
  
  const corpse: Corpse = {
    eid: corpseId,
    x: Position.x[eid],
    y: Position.y[eid],
    createdAt: performance.now(),
    maxHealth: Health.max[eid],
    isBurning: false,
    burnTimer: 0,
    isRevived: false,
    revivalAttempts: 0,
    agentType,
  };

  activeCorpses.set(corpseId, corpse);
  
  // Visual: create corpse sprite/effect
  window.dispatchEvent(new CustomEvent('corpse:created', {
    detail: { corpseId, x: corpse.x, y: corpse.y, agentType }
  }));

  return corpseId;
}

/**
 * Update corpses (burn timers, decay)
 */
export function updateCorpses(_world: GameWorld, deltaTime: number): void {
  const now = performance.now();

  for (const [id, corpse] of activeCorpses.entries()) {
    // Update burn timer
    if (corpse.isBurning) {
      corpse.burnTimer -= deltaTime;
      if (corpse.burnTimer <= 0) {
        corpse.isBurning = false;
        // Burned corpses turn to ash
        if (CORPSE_CONFIG.burnPreventsRevival) {
          removeCorpse(id);
          continue;
        }
      }
    }

    // Decay old corpses
    const age = (now - corpse.createdAt) / 1000;
    if (age > CORPSE_CONFIG.lifetime) {
      removeCorpse(id);
    }
  }
}

/**
 * Detonate a corpse
 */
export function detonateCorpse(
  world: GameWorld,
  corpseId: number,
  triggeredBy: 'skill' | 'chain' | 'burn' = 'skill',
  chainDepth: number = 0
): ExplosionChain | null {
  const corpse = activeCorpses.get(corpseId);
  if (!corpse || corpse.isRevived) return null;

  // Calculate damage based on corpse's original health
  const damage = CORPSE_CONFIG.explosionBaseDamage + 
    (corpse.maxHealth * CORPSE_CONFIG.explosionHealthMultiplier);

  const radius = 60;

  // Visual effects
  triggerScreenShake(0.4, 0.3);
  createHitSpark(corpse.x, corpse.y, 1); // Fire element
  playUISound('open');

  // Create explosion hitbox
  createHitbox(world, 0, { // 0 = no specific attacker
    x: corpse.x - radius,
    y: corpse.y - radius,
    width: radius * 2,
    height: radius * 2,
    damage,
    lifetime: 0.2,
    knockback: 80,
  });

  // Damage display
  showDamageNumber(corpse.x, corpse.y, damage, true);

  // Dispatch visual event
  window.dispatchEvent(new CustomEvent('corpse:exploded', {
    detail: { 
      corpseId, 
      x: corpse.x, 
      y: corpse.y, 
      damage, 
      radius,
      triggeredBy 
    }
  }));

  // Remove the corpse
  activeCorpses.delete(corpseId);

  // Chain reaction - trigger nearby corpses
  const chain: number[] = [];
  if (chainDepth < CORPSE_CONFIG.maxChainDepth) {
    const nearbyCorpses = getCorpsesInRadius(corpse.x, corpse.y, CORPSE_CONFIG.chainRadius);
    
    for (const nearbyId of nearbyCorpses) {
      if (nearbyId !== corpseId) {
        chain.push(nearbyId);
        
        // Delayed chain explosion
        setTimeout(() => {
          detonateCorpse(world, nearbyId, 'chain', chainDepth + 1);
        }, CORPSE_CONFIG.chainDelay * (chain.length));
      }
    }
  }

  return {
    primary: corpseId,
    chain,
    totalDamage: damage * (1 + chain.length),
    killCount: 0, // Would track actual kills
  };
}

/**
 * Cast Corpse Explosion skill
 */
export function castCorpseExplosion(
  world: GameWorld,
  _casterEid: number,
  centerX: number,
  centerY: number,
  radius: number = 100
): { corpsesDetonated: number; totalDamage: number; chainLength: number } {
  const corpsesInRange = getCorpsesInRadius(centerX, centerY, radius);
  let totalDamage = 0;
  let maxChain = 0;

  // Sort by distance (closest first)
  corpsesInRange.sort((a, b) => {
    const corpseA = activeCorpses.get(a)!;
    const corpseB = activeCorpses.get(b)!;
    const distA = Math.hypot(corpseA.x - centerX, corpseA.y - centerY);
    const distB = Math.hypot(corpseB.x - centerX, corpseB.y - centerY);
    return distA - distB;
  });

  // Detonate primary corpses
  for (const corpseId of corpsesInRange) {
    const result = detonateCorpse(world, corpseId, 'skill');
    if (result) {
      totalDamage += result.totalDamage;
      maxChain = Math.max(maxChain, result.chain.length);
    }
  }

  // Skill effects
  triggerScreenShake(0.6, 0.5);
  playUISound('confirm');

  return {
    corpsesDetonated: corpsesInRange.length,
    totalDamage,
    chainLength: maxChain,
  };
}

/**
 * Burn a corpse (prevents revival)
 */
export function burnCorpse(corpseId: number): boolean {
  const corpse = activeCorpses.get(corpseId);
  if (!corpse || corpse.isBurning) return false;

  corpse.isBurning = true;
  corpse.burnTimer = CORPSE_CONFIG.burnTime;

  window.dispatchEvent(new CustomEvent('corpse:burning', {
    detail: { corpseId, x: corpse.x, y: corpse.y }
  }));

  return true;
}

/**
 * Attempt to revive a corpse (necromancer ability)
 */
export function attemptReviveCorpse(
  _world: GameWorld,
  corpseId: number,
  necromancerEid: number
): boolean {
  const corpse = activeCorpses.get(corpseId);
  if (!corpse) return false;

  // Check if burn prevents revival
  if (CORPSE_CONFIG.burnPreventsRevival && corpse.isBurning) {
    return false;
  }

  // Check revival window
  const age = (performance.now() - corpse.createdAt) / 1000;
  if (age > CORPSE_CONFIG.revivalWindow) {
    return false;
  }

  corpse.revivalAttempts++;
  corpse.isRevived = true;

  // Would spawn new entity here
  window.dispatchEvent(new CustomEvent('corpse:revived', {
    detail: { 
      corpseId, 
      x: corpse.x, 
      y: corpse.y, 
      agentType: corpse.agentType,
      necromancerEid 
    }
  }));

  // Remove from corpses
  activeCorpses.delete(corpseId);

  return true;
}

/**
 * Get corpses in radius
 */
function getCorpsesInRadius(x: number, y: number, radius: number): number[] {
  const result: number[] = [];
  const radiusSq = radius * radius;

  for (const [id, corpse] of activeCorpses.entries()) {
    const dx = corpse.x - x;
    const dy = corpse.y - y;
    if (dx * dx + dy * dy <= radiusSq) {
      result.push(id);
    }
  }

  return result;
}

/**
 * Remove a corpse
 */
function removeCorpse(corpseId: number): void {
  activeCorpses.delete(corpseId);
  window.dispatchEvent(new CustomEvent('corpse:decayed', {
    detail: { corpseId }
  }));
}

/**
 * Get all active corpses
 */
export function getActiveCorpses(): Corpse[] {
  return Array.from(activeCorpses.values());
}

/**
 * Get corpse count
 */
export function getCorpseCount(): number {
  return activeCorpses.size;
}

/**
 * Get nearest corpse
 */
export function getNearestCorpse(x: number, y: number): Corpse | null {
  let nearest: Corpse | null = null;
  let nearestDist = Infinity;

  for (const corpse of activeCorpses.values()) {
    const dx = corpse.x - x;
    const dy = corpse.y - y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = corpse;
    }
  }

  return nearest;
}

/**
 * Clear all corpses
 */
export function clearCorpses(): void {
  activeCorpses.clear();
}

/**
 * Auto-burn corpses (for passive skills)
 */
export function autoBurnCorpses(centerX: number, centerY: number, radius: number): number {
  const nearby = getCorpsesInRadius(centerX, centerY, radius);
  let burned = 0;

  for (const corpseId of nearby) {
    if (burnCorpse(corpseId)) {
      burned++;
    }
  }

  return burned;
}

/**
 * Get chain reaction preview (for UI)
 */
export function getChainPreview(corpseId: number): { count: number; totalDamage: number } {
  const corpse = activeCorpses.get(corpseId);
  if (!corpse) return { count: 0, totalDamage: 0 };

  const chain = calculateChain(corpseId, new Set());
  let totalDamage = 0;

  for (const id of chain) {
    const c = activeCorpses.get(id);
    if (c) {
      totalDamage += CORPSE_CONFIG.explosionBaseDamage + 
        (c.maxHealth * CORPSE_CONFIG.explosionHealthMultiplier);
    }
  }

  return { count: chain.size, totalDamage };
}

/**
 * Recursively calculate chain
 */
function calculateChain(corpseId: number, visited: Set<number>, depth: number = 0): Set<number> {
  if (depth >= CORPSE_CONFIG.maxChainDepth) return visited;
  
  const corpse = activeCorpses.get(corpseId);
  if (!corpse || visited.has(corpseId)) return visited;

  visited.add(corpseId);

  const nearby = getCorpsesInRadius(corpse.x, corpse.y, CORPSE_CONFIG.chainRadius);
  for (const id of nearby) {
    if (!visited.has(id)) {
      calculateChain(id, visited, depth + 1);
    }
  }

  return visited;
}
