/**
 * Environmental Hazards System
 * 
 * Interactive world elements for swarm combat:
 * - Explosive barrels (chain reactions against groups)
 * - Spike traps (area denial)
 * - Poison gas clouds (damage over time to groups)
 * - Pressure plates (trigger swarm ambushes)
 * - Flame vents (crowd control)
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Health } from '../../core/ecs/components/health';
import { Sprite } from '../../core/ecs/components/sprite';
import { defineQuery } from 'bitecs';
import { showDamageNumber, triggerScreenShake, createHitSpark } from '../combat/combat-feedback';
import { playUISound } from '../../audio';
import { StatusType, applyStatusEffect } from '../../core/ecs/components/status-effects';

export const enum HazardType {
  SpikeTrap = 0,
  PoisonGas = 1,
  FlameVent = 2,
  ExplosiveBarrel = 3,
  FallingRocks = 4,
  IcePatch = 5,
  ElectricField = 6,
  PressurePlate = 7,
}

interface Hazard {
  id: number;
  type: HazardType;
  x: number;
  y: number;
  width: number;
  height: number;
  active: boolean;
  armed: boolean;
  triggerRadius: number;
  cooldown: number;
  cooldownTimer: number;
  damage: number;
  damageRadius: number;
  duration: number;
  knockback: number;
  statusEffect?: StatusType;
  statusDuration?: number;
  elementType: number;
  chainRadius: number;
  chainedHazards: number[];
  triggerCount: number;
  maxTriggers: number;
  playerOnly: boolean;
}

const hazards = new Map<number, Hazard>();
let nextHazardId = 1;
const entityQuery = defineQuery([Position, Health, Sprite]);

const HAZARD_CONFIG: Record<HazardType, {
  damage: number;
  radius: number;
  triggerRadius: number;
  cooldown: number;
  knockback: number;
  element: number;
  statusEffect?: StatusType;
  statusDuration?: number;
  chainRadius?: number;
}> = {
  [HazardType.SpikeTrap]: { damage: 30, radius: 20, triggerRadius: 15, cooldown: 3, knockback: 0, element: 0 },
  [HazardType.PoisonGas]: { damage: 5, radius: 60, triggerRadius: 30, cooldown: 0.5, knockback: 0, element: 4, statusEffect: StatusType.Poison, statusDuration: 5 },
  [HazardType.FlameVent]: { damage: 40, radius: 30, triggerRadius: 25, cooldown: 4, knockback: 50, element: 1, statusEffect: StatusType.Burn, statusDuration: 3 },
  [HazardType.ExplosiveBarrel]: { damage: 80, radius: 80, triggerRadius: 40, cooldown: 0, knockback: 150, element: 1, chainRadius: 100 },
  [HazardType.FallingRocks]: { damage: 60, radius: 50, triggerRadius: 40, cooldown: 5, knockback: 100, element: 0 },
  [HazardType.IcePatch]: { damage: 0, radius: 40, triggerRadius: 40, cooldown: 0, knockback: 0, element: 2, statusEffect: StatusType.Slow, statusDuration: 3 },
  [HazardType.ElectricField]: { damage: 15, radius: 45, triggerRadius: 45, cooldown: 0.3, knockback: 0, element: 3, statusEffect: StatusType.Stun, statusDuration: 0.5 },
  [HazardType.PressurePlate]: { damage: 0, radius: 0, triggerRadius: 20, cooldown: 1, knockback: 0, element: 0 },
};

export function createHazard(type: HazardType, x: number, y: number, options: Partial<Hazard> = {}): number {
  const config = HAZARD_CONFIG[type];
  const id = nextHazardId++;
  
  hazards.set(id, {
    id,
    type,
    x,
    y,
    width: options.width || 32,
    height: options.height || 32,
    active: true,
    armed: true,
    triggerRadius: options.triggerRadius || config.triggerRadius,
    cooldown: options.cooldown || config.cooldown,
    cooldownTimer: 0,
    damage: options.damage !== undefined ? options.damage : config.damage,
    damageRadius: options.damageRadius || config.radius,
    duration: options.duration || 0.5,
    knockback: options.knockback !== undefined ? options.knockback : config.knockback,
    statusEffect: options.statusEffect || config.statusEffect,
    statusDuration: options.statusDuration || config.statusDuration,
    elementType: options.elementType !== undefined ? options.elementType : config.element,
    chainRadius: options.chainRadius || config.chainRadius || 0,
    chainedHazards: options.chainedHazards || [],
    triggerCount: 0,
    maxTriggers: options.maxTriggers || Infinity,
    playerOnly: options.playerOnly || false,
  });
  
  return id;
}

export function createExplosiveBarrel(x: number, y: number, chainRadius: number = 100): number {
  return createHazard(HazardType.ExplosiveBarrel, x, y, { chainRadius });
}

export function createSpikeTrap(x: number, y: number): number {
  return createHazard(HazardType.SpikeTrap, x, y);
}

export function createPoisonGas(x: number, y: number, radius: number = 60): number {
  return createHazard(HazardType.PoisonGas, x, y, { damageRadius: radius });
}

export function createPressurePlate(x: number, y: number, chainedHazardIds: number[]): number {
  return createHazard(HazardType.PressurePlate, x, y, { chainedHazards: chainedHazardIds });
}

export function linkHazards(hazardId: number, ...targetIds: number[]): void {
  const hazard = hazards.get(hazardId);
  if (hazard) hazard.chainedHazards.push(...targetIds);
}

export function triggerHazard(world: GameWorld, hazardId: number, _triggeredBy?: number): void {
  const hazard = hazards.get(hazardId);
  if (!hazard || !hazard.armed || hazard.cooldownTimer > 0) return;
  
  activateHazard(world, hazard);
  
  if (hazard.chainRadius > 0) triggerChainReaction(world, hazard);
  
  for (const linkedId of hazard.chainedHazards) {
    setTimeout(() => triggerHazard(world, linkedId), 200);
  }
}

function activateHazard(world: GameWorld, hazard: Hazard): void {
  hazard.triggerCount++;
  createHitSpark(hazard.x, hazard.y, hazard.elementType);
  
  if (hazard.type === HazardType.ExplosiveBarrel) {
    triggerScreenShake(0.4, 0.5);
    playUISound('open');
  }
  
  applyHazardEffects(world, hazard);
  hazard.cooldownTimer = hazard.cooldown;
  
  if (hazard.triggerCount >= hazard.maxTriggers) {
    hazard.armed = false;
    hazard.active = false;
  }
}

function applyHazardEffects(world: GameWorld, hazard: Hazard): void {
  const radiusSq = hazard.damageRadius * hazard.damageRadius;
  const entities = entityQuery(world);
  let hitCount = 0;
  
  for (const eid of entities) {
    if (hazard.playerOnly) continue;
    
    const dx = Position.x[eid] - hazard.x;
    const dy = Position.y[eid] - hazard.y;
    const distSq = dx * dx + dy * dy;
    
    if (distSq <= radiusSq) {
      hitCount++;
      
      if (hazard.damage > 0) {
        const falloff = 1 - (distSq / radiusSq) * 0.5;
        const actualDamage = Math.floor(hazard.damage * Math.max(0.5, falloff));
        Health.current[eid] -= actualDamage;
        showDamageNumber(Position.x[eid], Position.y[eid], actualDamage, false);
      }
      
      if (hazard.statusEffect !== undefined && hazard.statusDuration) {
        applyStatusEffect(eid, hazard.statusEffect, 1, hazard.statusDuration, 0, hazard.elementType);
      }
    }
  }
  
  // Bonus damage for hitting many enemies (swarm buster mechanic)
  if (hitCount >= 3 && hazard.type === HazardType.ExplosiveBarrel) {
    triggerScreenShake(0.6, 0.3);
  }
}

function triggerChainReaction(world: GameWorld, sourceHazard: Hazard): void {
  const chainRadiusSq = sourceHazard.chainRadius * sourceHazard.chainRadius;
  
  for (const [id, hazard] of hazards.entries()) {
    if (id === sourceHazard.id || !hazard.armed || hazard.type !== HazardType.ExplosiveBarrel) continue;
    
    const dx = hazard.x - sourceHazard.x;
    const dy = hazard.y - sourceHazard.y;
    
    if (dx * dx + dy * dy <= chainRadiusSq) {
      const delay = Math.sqrt(dx * dx + dy * dy) / 500 * 1000;
      setTimeout(() => triggerHazard(world, id), delay);
    }
  }
}

export function updateHazards(world: GameWorld, deltaTime: number): void {
  for (const hazard of hazards.values()) {
    if (hazard.cooldownTimer > 0) hazard.cooldownTimer -= deltaTime;
    if (!hazard.armed || hazard.cooldownTimer > 0) continue;
    
    checkHazardTriggers(world, hazard);
    
    if ((hazard.type === HazardType.PoisonGas || hazard.type === HazardType.ElectricField) && hazard.cooldownTimer <= 0) {
      activateHazard(world, hazard);
    }
  }
}

function checkHazardTriggers(world: GameWorld, hazard: Hazard): void {
  const triggerRadiusSq = hazard.triggerRadius * hazard.triggerRadius;
  const entities = entityQuery(world);
  
  for (const eid of entities) {
    const dx = Position.x[eid] - hazard.x;
    const dy = Position.y[eid] - hazard.y;
    
    if (dx * dx + dy * dy <= triggerRadiusSq) {
      triggerHazard(world, hazard.id, eid);
      return;
    }
  }
}

export function spawnTrapRoom(centerX: number, centerY: number, width: number, height: number, difficulty: number = 1): number[] {
  const spawned: number[] = [];
  
  // Explosive barrels for swarm clearing
  const barrelCount = Math.floor(3 + difficulty * 2);
  for (let i = 0; i < barrelCount; i++) {
    const angle = (i / barrelCount) * Math.PI * 2;
    const dist = 40 + Math.random() * 30;
    const x = centerX + Math.cos(angle) * dist;
    const y = centerY + Math.sin(angle) * dist;
    spawned.push(createExplosiveBarrel(x, y, 120));
  }
  
  // Link all barrels for massive chain reactions
  for (let i = 0; i < spawned.length; i++) {
    for (let j = i + 1; j < spawned.length; j++) {
      linkHazards(spawned[i], spawned[j]);
    }
  }
  
  // Spike traps for area denial
  for (let i = 0; i < 4; i++) {
    const x = centerX + (Math.random() - 0.5) * width * 0.6;
    const y = centerY + (Math.random() - 0.5) * height * 0.6;
    spawned.push(createSpikeTrap(x, y));
  }
  
  // Central gas cloud for sustained swarm damage
  spawned.push(createPoisonGas(centerX, centerY, 70));
  
  return spawned;
}

export function clearHazards(): void {
  hazards.clear();
  nextHazardId = 1;
}

export function getHazardCount(): number {
  return hazards.size;
}
