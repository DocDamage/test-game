/**
 * Defense Placement System
 * 
 * Pre-combat tactical placement:
 * - Explosive barrels, spike traps, turrets
 * - Create kill zones and choke points
 * - Limited resources, strategic decisions
 * - Blueprint system for quick placement
 */

import { GameWorld } from '../../core/ecs/world';
import { createHazard, triggerHazard, HazardType } from '../world/environmental-hazards';
import { triggerScreenShake } from './combat-feedback';
import { playUISound } from '../../audio';

export const enum DefenseType {
  ExplosiveBarrel = 0,
  SpikeTrap = 1,
  FlameTurret = 2,
  IceTrap = 3,
  PoisonMine = 4,
  BearTrap = 5,
  Decoy = 6,
  HealingTotem = 7,
}

export interface DefenseItem {
  type: DefenseType;
  count: number;
  maxCount: number;
}

export interface PlacedDefense {
  id: number;
  type: DefenseType;
  x: number;
  y: number;
  placedAt: number;
  isTriggered: boolean;
  hazardId?: number;
}

export interface DefenseBlueprint {
  name: string;
  defenses: { type: DefenseType; x: number; y: number; relative: boolean }[];
}

// Player inventory
const playerDefenses = new Map<number, Map<DefenseType, DefenseItem>>();
const placedDefenses = new Map<number, PlacedDefense[]>();
let nextDefenseId = 1;

// Blueprints
const BLUEPRINTS: DefenseBlueprint[] = [
  {
    name: "Kill Box",
    defenses: [
      { type: DefenseType.ExplosiveBarrel, x: -40, y: -40, relative: true },
      { type: DefenseType.ExplosiveBarrel, x: 40, y: -40, relative: true },
      { type: DefenseType.ExplosiveBarrel, x: -40, y: 40, relative: true },
      { type: DefenseType.ExplosiveBarrel, x: 40, y: 40, relative: true },
      { type: DefenseType.SpikeTrap, x: 0, y: 0, relative: true },
    ],
  },
  {
    name: "Choke Point",
    defenses: [
      { type: DefenseType.FlameTurret, x: -30, y: 0, relative: true },
      { type: DefenseType.FlameTurret, x: 30, y: 0, relative: true },
      { type: DefenseType.SpikeTrap, x: 0, y: -20, relative: true },
      { type: DefenseType.SpikeTrap, x: 0, y: 20, relative: true },
    ],
  },
  {
    name: "Mine Field",
    defenses: [
      { type: DefenseType.PoisonMine, x: -60, y: -60, relative: true },
      { type: DefenseType.PoisonMine, x: 0, y: -60, relative: true },
      { type: DefenseType.PoisonMine, x: 60, y: -60, relative: true },
      { type: DefenseType.PoisonMine, x: -60, y: 0, relative: true },
      { type: DefenseType.PoisonMine, x: 60, y: 0, relative: true },
      { type: DefenseType.PoisonMine, x: -60, y: 60, relative: true },
      { type: DefenseType.PoisonMine, x: 0, y: 60, relative: true },
      { type: DefenseType.PoisonMine, x: 60, y: 60, relative: true },
    ],
  },
];

// Configuration
const DEFENSE_CONFIG: Record<DefenseType, {
  name: string;
  cost: number;
  cooldown: number;
  maxPlacement: number;
  effect: string;
}> = {
  [DefenseType.ExplosiveBarrel]: {
    name: "Explosive Barrel",
    cost: 10,
    cooldown: 0,
    maxPlacement: 10,
    effect: "AOE explosion on trigger",
  },
  [DefenseType.SpikeTrap]: {
    name: "Spike Trap",
    cost: 5,
    cooldown: 2,
    maxPlacement: 15,
    effect: "Damage and bleed enemies",
  },
  [DefenseType.FlameTurret]: {
    name: "Flame Turret",
    cost: 25,
    cooldown: 30,
    maxPlacement: 5,
    effect: "Continuous fire in cone",
  },
  [DefenseType.IceTrap]: {
    name: "Ice Trap",
    cost: 15,
    cooldown: 5,
    maxPlacement: 8,
    effect: "Freeze enemies in area",
  },
  [DefenseType.PoisonMine]: {
    name: "Poison Mine",
    cost: 8,
    cooldown: 1,
    maxPlacement: 12,
    effect: "Gas cloud on trigger",
  },
  [DefenseType.BearTrap]: {
    name: "Bear Trap",
    cost: 12,
    cooldown: 3,
    maxPlacement: 10,
    effect: "Immobilize single target",
  },
  [DefenseType.Decoy]: {
    name: "Decoy",
    cost: 20,
    cooldown: 20,
    maxPlacement: 3,
    effect: "Attracts enemy attention",
  },
  [DefenseType.HealingTotem]: {
    name: "Healing Totem",
    cost: 30,
    cooldown: 45,
    maxPlacement: 2,
    effect: "Regenerates player health",
  },
};

/**
 * Initialize defense inventory for player
 */
export function initDefenseInventory(eid: number): void {
  const inventory = new Map<DefenseType, DefenseItem>();
  
  for (const type of Object.keys(DEFENSE_CONFIG).map(Number)) {
    inventory.set(type, {
      type,
      count: 3, // Starting amount
      maxCount: DEFENSE_CONFIG[type as DefenseType].maxPlacement,
    });
  }
  
  playerDefenses.set(eid, inventory);
  placedDefenses.set(eid, []);
}

/**
 * Place a defense
 */
export function placeDefense(
  world: GameWorld,
  playerEid: number,
  type: DefenseType,
  x: number,
  y: number
): boolean {
  const inventory = playerDefenses.get(playerEid);
  if (!inventory) return false;
  
  const item = inventory.get(type);
  if (!item || item.count <= 0) return false;
  
  // Create defense
  const defenseId = nextDefenseId++;
  const defense: PlacedDefense = {
    id: defenseId,
    type,
    x,
    y,
    placedAt: performance.now(),
    isTriggered: false,
  };
  
  // Create underlying hazard
  const hazardId = createHazardFromDefense(type, x, y, world);
  if (hazardId) {
    defense.hazardId = hazardId;
  }
  
  // Add to placed defenses
  const playerPlaced = placedDefenses.get(playerEid) || [];
  playerPlaced.push(defense);
  placedDefenses.set(playerEid, playerPlaced);
  
  // Decrement inventory
  item.count--;
  
  // Visual feedback
  playUISound('confirm');
  window.dispatchEvent(new CustomEvent('defense:placed', {
    detail: { defenseId, type, x, y }
  }));
  
  return true;
}

/**
 * Create hazard based on defense type
 */
function createHazardFromDefense(type: DefenseType, x: number, y: number, _world: GameWorld): number | null {
  switch (type) {
    case DefenseType.ExplosiveBarrel:
      return createHazard(HazardType.ExplosiveBarrel, x, y);
    case DefenseType.SpikeTrap:
      return createHazard(HazardType.SpikeTrap, x, y);
    case DefenseType.PoisonMine:
      return createHazard(HazardType.PoisonGas, x, y);
    case DefenseType.IceTrap:
      return createHazard(HazardType.IcePatch, x, y);
    case DefenseType.FlameTurret:
      return createHazard(HazardType.FlameVent, x, y);
    default:
      return null;
  }
}

/**
 * Place a blueprint pattern
 */
export function placeBlueprint(
  world: GameWorld,
  playerEid: number,
  blueprintIndex: number,
  centerX: number,
  centerY: number
): { placed: number; failed: number } {
  const blueprint = BLUEPRINTS[blueprintIndex];
  if (!blueprint) return { placed: 0, failed: 0 };
  
  let placed = 0;
  let failed = 0;
  
  for (const def of blueprint.defenses) {
    const x = centerX + (def.relative ? def.x : 0);
    const y = centerY + (def.relative ? def.y : 0);
    
    if (placeDefense(world, playerEid, def.type, x, y)) {
      placed++;
    } else {
      failed++;
    }
  }
  
  if (placed > 0) {
    triggerScreenShake(0.2, 0.2);
  }
  
  return { placed, failed };
}

/**
 * Trigger all defenses (emergency)
 */
export function triggerAllDefenses(world: GameWorld, playerEid: number): number {
  const playerPlaced = placedDefenses.get(playerEid);
  if (!playerPlaced) return 0;
  
  let triggered = 0;
  
  for (const defense of playerPlaced) {
    if (!defense.isTriggered && defense.hazardId) {
      triggerHazard(world, defense.hazardId);
      defense.isTriggered = true;
      triggered++;
    }
  }
  
  if (triggered > 0) {
    triggerScreenShake(0.5, 0.5);
    playUISound('open');
  }
  
  return triggered;
}

/**
 * Add defenses to inventory
 */
export function addDefenses(playerEid: number, type: DefenseType, count: number): void {
  const inventory = playerDefenses.get(playerEid);
  if (!inventory) return;
  
  const item = inventory.get(type);
  if (item) {
    item.count = Math.min(item.maxCount, item.count + count);
  }
}

/**
 * Get defense inventory
 */
export function getDefenseInventory(playerEid: number): DefenseItem[] {
  const inventory = playerDefenses.get(playerEid);
  if (!inventory) return [];
  return Array.from(inventory.values());
}

/**
 * Get placed defenses
 */
export function getPlacedDefenses(playerEid: number): PlacedDefense[] {
  return placedDefenses.get(playerEid) || [];
}

/**
 * Get available blueprints
 */
export function getBlueprints(): DefenseBlueprint[] {
  return BLUEPRINTS;
}

/**
 * Clear all placed defenses
 */
export function clearDefenses(): void {
  placedDefenses.clear();
}
