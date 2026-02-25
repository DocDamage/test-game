/**
 * Status Effects System
 * 
 * Processes status effects each frame:
 * - Ticks DoT/HoT effects
 * - Updates durations
 * - Applies modifiers
 * - Triggers visual effects
 */

import { defineQuery } from 'bitecs';
import { GameWorld } from '../../core/ecs/world';
import { StatusEffects, MAX_STATUS_EFFECTS, StatusType, EffectElement, removeStatusEffect, damageShield } from '../../core/ecs/components/status-effects';
import { Health } from '../../core/ecs/components/health';

import { Position } from '../../core/ecs/components/position';
import { Sprite } from '../../core/ecs/components/sprite';
import { Stats } from '../../core/ecs/components/stats';

import { Player } from '../../core/ecs/components/player';
import { createParticleEmitter } from '../render/particles';
import { showDamageNumber, showHealNumber } from './combat-feedback';
import { playUISound } from '../../audio';

// Query for entities with status effects
const statusEffectQuery = defineQuery([StatusEffects]);

// Accumulated time for DoT/HoT ticks
const dotAccumulators = new Map<number, number>();
const hotAccumulators = new Map<number, number>();
const effectIntervals = new Map<number, Map<number, number>>(); // eid -> slot -> accumulator

// Effect tick intervals (seconds)
const TICK_INTERVAL = 1.0; // DoT/HoT tick every second

/**
 * Main status effects system
 */
export function statusEffectsSystem(world: GameWorld, deltaTime: number): void {
  const entities = statusEffectQuery(world);
  
  for (const eid of entities) {
    // Skip dead entities
    if (Health.dead[eid]) {
      clearAllEffects(eid);
      continue;
    }
    
    // Update effect durations
    updateEffectDurations(eid, deltaTime);
    
    // Process DoT/HoT ticks
    processDamageOverTime(eid, deltaTime);
    processHealOverTime(eid, deltaTime);
    
    // Process special effect behaviors
    processSpecialEffects(eid, deltaTime, world);
    
    // Update visual effects
    updateVisualEffects(eid, deltaTime);
  }
}

/**
 * Update all effect durations and remove expired
 */
function updateEffectDurations(eid: number, deltaTime: number): void {
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === 0) continue;
    
    // Update duration
    StatusEffects.effectDurations[eid][i] -= deltaTime;
    
    // Remove expired effects
    if (StatusEffects.effectDurations[eid][i] <= 0) {
      // Trigger expire event
      triggerEffectExpired(eid, type);
      
      // Remove effect
      removeStatusEffect(eid, i);
    }
  }
}

/**
 * Process damage over time effects
 */
function processDamageOverTime(eid: number, deltaTime: number): void {
  let accumulator = dotAccumulators.get(eid) || 0;
  accumulator += deltaTime;
  
  if (accumulator >= TICK_INTERVAL) {
    accumulator -= TICK_INTERVAL;
    
    let totalDamage = 0;
    
    // Collect all DoT effects
    for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
      const type = StatusEffects.effectTypes[eid][i];
      if (type === StatusType.Poison || type === StatusType.Burn || type === StatusType.Bleed) {
        const power = StatusEffects.effectPowers[eid][i];
        const stacks = StatusEffects.effectStacks[eid][i];
        totalDamage += power * stacks;
      }
    }
    
    // Apply damage if any
    if (totalDamage > 0) {
      // Check for shield
      const remainingDamage = damageShield(eid, totalDamage);
      
      if (remainingDamage > 0) {
        Health.current[eid] = Math.max(0, Health.current[eid] - remainingDamage);
        Health.damageFlashTime[eid] = 0.1;
        
        // Show damage number
        const x = Position.x[eid];
        const y = Position.y[eid] - 20;
        showDamageNumber(x, y, Math.floor(remainingDamage), false);
      }
      
      // Check death
      if (Health.current[eid] <= 0 && !Health.dead[eid]) {
        Health.dead[eid] = 1;
      }
    }
  }
  
  dotAccumulators.set(eid, accumulator);
}

/**
 * Process heal over time effects
 */
function processHealOverTime(eid: number, deltaTime: number): void {
  let accumulator = hotAccumulators.get(eid) || 0;
  accumulator += deltaTime;
  
  if (accumulator >= TICK_INTERVAL) {
    accumulator -= TICK_INTERVAL;
    
    let totalHeal = 0;
    
    // Collect all HoT effects
    for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
      const type = StatusEffects.effectTypes[eid][i];
      if (type === StatusType.Regen) {
        const power = StatusEffects.effectPowers[eid][i];
        totalHeal += power;
      }
    }
    
    // Apply healing if any
    if (totalHeal > 0) {
      // Apply healing modifier
      const healMod = StatusEffects.healingModifier[eid];
      totalHeal *= healMod;
      
      Health.current[eid] = Math.min(Health.max[eid], Health.current[eid] + totalHeal);
      
      // Show heal number
      const x = Position.x[eid];
      const y = Position.y[eid] - 20;
      showHealNumber(x, y, Math.floor(totalHeal));
    }
  }
  
  hotAccumulators.set(eid, accumulator);
}

/**
 * Process special effect behaviors
 */
function processSpecialEffects(eid: number, _deltaTime: number, _world: GameWorld): void {
  // Fear - random movement
  if (StatusEffects.isStunned[eid] && hasStatusEffectType(eid, StatusType.Fear)) {
    // Change direction randomly
    if (Math.random() < 0.1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Stats.speed[eid] || 100;
      
      const velocity = require('../../core/ecs/components/velocity').Velocity;
      velocity.x[eid] = Math.cos(angle) * speed;
      velocity.y[eid] = Math.sin(angle) * speed;
    }
  }
  
  // Burn spread - chance to spread to nearby entities
  if (hasStatusEffectType(eid, StatusType.Burn)) {
    // This would require proximity checks to other entities
    // Simplified version: just visual effects
  }
}

/**
 * Update visual effects for status effects
 */
function updateVisualEffects(eid: number, _deltaTime: number): void {
  // Tint based on most significant effect
  let tint = 0xffffff;
  let priority = -1;
  
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === 0) continue;
    
    // Get element color priority
    const element = StatusEffects.effectElements[eid][i];
    const effectPriority = getEffectVisualPriority(type);
    
    if (effectPriority > priority) {
      priority = effectPriority;
      tint = getElementTint(element, type);
    }
  }
  
  // Apply tint with pulsing for active effects
  if (tint !== 0xffffff && Sprite.tint[eid] !== undefined) {
    // Pulsing effect
    const pulse = Math.sin(performance.now() / 200) * 0.3 + 0.7;
    Sprite.tint[eid] = blendColors(0xffffff, tint, pulse);
  }
}

/**
 * Get visual priority for effect type
 */
function getEffectVisualPriority(type: StatusType): number {
  // Higher = more visually dominant
  const priorities: Record<number, number> = {
    [StatusType.Stun]: 100,
    [StatusType.Freeze]: 95,
    [StatusType.Berserk]: 90,
    [StatusType.Burn]: 85,
    [StatusType.Poison]: 80,
    [StatusType.Invisible]: 75,
    [StatusType.Shield]: 70,
    [StatusType.Haste]: 60,
    [StatusType.Slow]: 50,
    [StatusType.Regen]: 40,
  };
  return priorities[type] || 10;
}

/**
 * Get tint color for element
 */
function getElementTint(element: EffectElement, type: StatusType): number {
  // Element colors
  const elementColors: Record<EffectElement, number> = {
    [EffectElement.Physical]: 0x888888,
    [EffectElement.Fire]: 0xff4400,
    [EffectElement.Ice]: 0x44aaff,
    [EffectElement.Lightning]: 0xffff44,
    [EffectElement.Poison]: 0x44ff44,
    [EffectElement.Magic]: 0xff44ff,
    [EffectElement.Dark]: 0x444444,
    [EffectElement.Light]: 0xffffff,
  };
  
  // Special case overrides
  if (type === StatusType.Stun) return 0xffff00;
  if (type === StatusType.Invisible) return 0x4444ff;
  if (type === StatusType.Berserk) return 0xff0000;
  
  return elementColors[element] || 0xffffff;
}

/**
 * Blend two colors
 */
function blendColors(color1: number, color2: number, ratio: number): number {
  const r1 = (color1 >> 16) & 0xff;
  const g1 = (color1 >> 8) & 0xff;
  const b1 = color1 & 0xff;
  
  const r2 = (color2 >> 16) & 0xff;
  const g2 = (color2 >> 8) & 0xff;
  const b2 = color2 & 0xff;
  
  const r = Math.round(r1 * (1 - ratio) + r2 * ratio);
  const g = Math.round(g1 * (1 - ratio) + g2 * ratio);
  const b = Math.round(b1 * (1 - ratio) + b2 * ratio);
  
  return (r << 16) | (g << 8) | b;
}

/**
 * Check if entity has specific status type
 */
function hasStatusEffectType(eid: number, type: StatusType): boolean {
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    if (StatusEffects.effectTypes[eid][i] === type) {
      return true;
    }
  }
  return false;
}

/**
 * Trigger effect expired event
 */
function triggerEffectExpired(eid: number, type: StatusType): void {
  window.dispatchEvent(new CustomEvent('statuseffect:expired', {
    detail: { eid, type }
  }));
}

/**
 * Clear all effects from entity (on death/cleanse)
 */
function clearAllEffects(eid: number): void {
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    StatusEffects.effectTypes[eid][i] = 0;
    StatusEffects.effectDurations[eid][i] = 0;
  }
  StatusEffects.activeEffectCount[eid] = 0;
  dotAccumulators.delete(eid);
  hotAccumulators.delete(eid);
}

/**
 * Apply status effect from combat hit
 */
export function applyEffectFromHit(
  targetEid: number,
  attackerEid: number,
  effectType: StatusType,
  power: number,
  duration: number,
  chance: number = 1.0,
  element: EffectElement = EffectElement.Physical
): boolean {
  // Roll for effect application
  if (Math.random() > chance) return false;
  
  // Check resistances (simplified)
  // In full implementation, check target's resistance stats
  
  // Apply the effect
  const { applyStatusEffect } = require('../../core/ecs/components/status-effects');
  const success = applyStatusEffect(targetEid, effectType, power, duration, attackerEid, element);
  
  if (success) {
    // Visual feedback
    const x = Position.x[targetEid];
    const y = Position.y[targetEid] - 30;
    
    // Show effect icon popup (effect name could be shown here)
    
    // Create particle effect
    createParticleEmitter({
      x,
      y,
      type: 'status_apply',
      color: getElementTint(element, effectType),
      count: 5,
    });
    
    // Sound
    if (Player.isPlayer[targetEid]) {
      playUISound('cancel'); // Bad sound for player
    } else {
      playUISound('confirm'); // Good sound for enemy
    }
    
    window.dispatchEvent(new CustomEvent('statuseffect:applied', {
      detail: {
        targetEid,
        attackerEid,
        type: effectType,
        power,
        duration,
      }
    }));
  }
  
  return success;
}

/**
 * Cleanse all effects (for healing spells/items)
 */
export function cleanseAllEffects(eid: number): void {
  const { removeAllDebuffs } = require('../../core/ecs/components/status-effects');
  removeAllDebuffs(eid);
  
  // Visual effect
  createParticleEmitter({
    x: Position.x[eid],
    y: Position.y[eid],
    type: 'cleanse',
    color: 0x44ff44,
    count: 10,
  });
}

/**
 * Check if entity can act (not stunned/frozen)
 */
export function canAct(eid: number): boolean {
  return StatusEffects.isStunned[eid] === 0 && StatusEffects.isFrozen[eid] === 0;
}

/**
 * Check if entity can move (not stunned/frozen/rooted)
 */
export function canMove(eid: number): boolean {
  return StatusEffects.isStunned[eid] === 0 && 
         StatusEffects.isFrozen[eid] === 0 && 
         StatusEffects.isRooted[eid] === 0;
}

/**
 * Check if entity can cast spells (not silenced)
 */
export function canCast(eid: number): boolean {
  return StatusEffects.isSilenced[eid] === 0;
}

/**
 * Get active status effects for display
 */
export function getActiveStatusEffects(eid: number): Array<{
  type: StatusType;
  name: string;
  duration: number;
  maxDuration: number;
  stacks: number;
  isDebuff: boolean;
  icon: string;
}> {
  const effects: Array<{
    type: StatusType;
    name: string;
    duration: number;
    maxDuration: number;
    stacks: number;
    isDebuff: boolean;
    icon: string;
  }> = [];
  
  const { STATUS_EFFECTS } = require('../../core/ecs/components/status-effects');
  
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === 0) continue;
    
    const def = STATUS_EFFECTS[type];
    if (!def) continue;
    
    effects.push({
      type,
      name: def.name,
      duration: StatusEffects.effectDurations[eid][i],
      maxDuration: StatusEffects.effectMaxDurations[eid][i],
      stacks: StatusEffects.effectStacks[eid][i],
      isDebuff: def.isDebuff,
      icon: def.icon,
    });
  }
  
  return effects;
}

/**
 * Clear system data (for scene transitions)
 */
export function clearStatusEffectSystem(): void {
  dotAccumulators.clear();
  hotAccumulators.clear();
  effectIntervals.clear();
}
