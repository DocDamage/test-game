/**
 * Legendary Items System
 * 
 * Unique items with special AoE effects for swarm combat:
 * - Cleave weapons (hit multiple enemies)
 * - Proc effects (on-hit triggers)
 * - Set bonuses
 * - Visual aura effects
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Stats } from '../../core/ecs/components/stats';
import { Health } from '../../core/ecs/components/health';
import { defineQuery } from 'bitecs';
import { createHitbox } from './attack';
import { triggerScreenShake } from './combat-feedback';
import { playUISound } from '../../audio';
import { StatusType } from '../../core/ecs/components/status-effects';

export const enum ItemRarity {
  Common = 0,
  Uncommon = 1,
  Rare = 2,
  Epic = 3,
  Legendary = 4,
  Mythic = 5,
}

export const enum ProcTrigger {
  OnHit = 0,
  OnCrit = 1,
  OnKill = 2,
  OnDamaged = 3,
  OnAttack = 4,
  OnDodge = 5,
}

export interface LegendaryEffect {
  name: string;
  description: string;
  trigger: ProcTrigger;
  chance: number; // 0-1
  cooldown: number;
  
  // Effect parameters
  damage?: number;
  damageRadius?: number;
  statusEffect?: StatusType;
  statusDuration?: number;
  chainTargets?: number;
  lifeSteal?: number;
  explodeOnDeath?: boolean;
  summonCount?: number;
  auraRange?: number;
  auraDamage?: number;
}

export interface SetBonus {
  setName: string;
  piecesRequired: number;
  bonusStats: Partial<Record<keyof typeof Stats, number>>;
  bonusEffect?: LegendaryEffect;
}

export interface LegendaryItem {
  id: string;
  name: string;
  slot: 'weapon' | 'chest' | 'helm' | 'gloves' | 'boots' | 'ring' | 'amulet';
  rarity: ItemRarity;
  baseStats: Partial<Record<keyof typeof Stats, number>>;
  effects: LegendaryEffect[];
  setName?: string;
  visualAura?: string;
}

// Active legendary items on player
interface EquippedLegendary {
  item: LegendaryItem;
  cooldowns: Map<string, number>;
}

const equippedItems = new Map<number, EquippedLegendary[]>();
const activeSetCounts = new Map<number, Map<string, number>>();

// ============================================================================
// LEGENDARY ITEM DATABASE
// ============================================================================

export const LEGENDARY_ITEMS: LegendaryItem[] = [
  // Swarm-Busting Weapons
  {
    id: 'sword_cleave',
    name: 'Cleaveblade',
    slot: 'weapon',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 25, speed: 0.1 },
    effects: [{
      name: 'Cleave',
      description: 'Attacks hit all enemies in a 90° arc',
      trigger: ProcTrigger.OnAttack,
      chance: 1.0,
      cooldown: 0,
      damageRadius: 45,
    }],
  },
  {
    id: 'axe_whirlwind',
    name: 'Stormreaver',
    slot: 'weapon',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 35, critChance: 0.1 },
    effects: [{
      name: 'Whirlwind Proc',
      description: '20% chance on hit to trigger whirlwind attack',
      trigger: ProcTrigger.OnHit,
      chance: 0.2,
      cooldown: 3,
      damage: 50,
      damageRadius: 80,
    }],
  },
  {
    id: 'hammer_earthquake',
    name: 'Tremor',
    slot: 'weapon',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 40, defense: 10 },
    effects: [{
      name: 'Earthquake',
      description: 'Crits create shockwave stunning nearby enemies',
      trigger: ProcTrigger.OnCrit,
      chance: 1.0,
      cooldown: 2,
      damage: 30,
      damageRadius: 100,
      statusEffect: StatusType.Stun,
      statusDuration: 1.5,
    }],
  },
  {
    id: 'dagger_chain',
    name: 'Chainstriker',
    slot: 'weapon',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 20, speed: 0.3, critChance: 0.15 },
    effects: [{
      name: 'Chain Strike',
      description: 'Attacks chain to 3 nearby enemies',
      trigger: ProcTrigger.OnHit,
      chance: 0.5,
      cooldown: 0,
      chainTargets: 3,
    }],
  },
  
  // Explosive Effects
  {
    id: 'bow_explode',
    name: 'Detonator',
    slot: 'weapon',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 30 },
    effects: [{
      name: 'Explosive Arrows',
      description: 'Arrows explode on impact dealing AoE damage',
      trigger: ProcTrigger.OnHit,
      chance: 0.3,
      cooldown: 0,
      damage: 40,
      damageRadius: 60,
    }],
  },
  {
    id: 'staff_meteor',
    name: 'Starcaller',
    slot: 'weapon',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 35 },
    effects: [{
      name: 'Meteor Shower',
      description: '10% chance on kill to call down meteors',
      trigger: ProcTrigger.OnKill,
      chance: 0.1,
      cooldown: 5,
      damage: 100,
      damageRadius: 120,
    }],
  },
  
  // Life/Defense Swarm Items
  {
    id: 'armor_lifesteal_aura',
    name: 'Vampiric Plate',
    slot: 'chest',
    rarity: ItemRarity.Legendary,
    baseStats: { defense: 30, vitality: 10 },
    effects: [{
      name: 'Vampiric Aura',
      description: 'Deal 5 damage per second to nearby enemies, healing for damage dealt',
      trigger: ProcTrigger.OnAttack,
      chance: 1.0,
      cooldown: 0,
      auraRange: 60,
      auraDamage: 5,
      lifeSteal: 1.0,
    }],
  },
  {
    id: 'shield_reflect',
    name: 'Aegis of Thorns',
    slot: 'weapon',
    rarity: ItemRarity.Legendary,
    baseStats: { defense: 25, vitality: 5 },
    effects: [{
      name: 'Thorns Aura',
      description: 'Reflect 30% damage to attackers in melee range',
      trigger: ProcTrigger.OnDamaged,
      chance: 1.0,
      cooldown: 0,
      damageRadius: 40,
    }],
  },
  
  // Summoning Items
  {
    id: 'ring_summon',
    name: 'Ring of the Hive',
    slot: 'ring',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 10, speed: 0.1 },
    effects: [{
      name: 'Summon Swarm',
      description: 'On kill, summon 2 bees that fight for you for 10 seconds',
      trigger: ProcTrigger.OnKill,
      chance: 0.15,
      cooldown: 8,
      summonCount: 2,
    }],
  },
  
  // Chain Lightning
  {
    id: 'amulet_chain',
    name: 'Stormweaver\'s Amulet',
    slot: 'amulet',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 15, critChance: 0.1 },
    effects: [{
      name: 'Chain Lightning',
      description: 'Attacks arc lightning to 5 nearby enemies',
      trigger: ProcTrigger.OnHit,
      chance: 0.25,
      cooldown: 1,
      chainTargets: 5,
      damage: 25,
    }],
  },
  
  // Status Effect Procs
  {
    id: 'gloves_freeze',
    name: 'Frosttouch Gauntlets',
    slot: 'gloves',
    rarity: ItemRarity.Legendary,
    baseStats: { attack: 12, speed: 0.1 },
    effects: [{
      name: 'Freezing Touch',
      description: '25% chance to freeze enemies on hit',
      trigger: ProcTrigger.OnHit,
      chance: 0.25,
      cooldown: 0,
      statusEffect: StatusType.Freeze,
      statusDuration: 2,
    }],
  },
  {
    id: 'boots_fire',
    name: 'Inferno Striders',
    slot: 'boots',
    rarity: ItemRarity.Legendary,
    baseStats: { speed: 0.2, defense: 8 },
    effects: [{
      name: 'Fire Trail',
      description: 'Leave burning ground behind you',
      trigger: ProcTrigger.OnAttack,
      chance: 1.0,
      cooldown: 0,
      damageRadius: 30,
      auraDamage: 10,
    }],
  },
];

// Item Sets
export const ITEM_SETS: SetBonus[] = [
  {
    setName: 'Swarmbane',
    piecesRequired: 3,
    bonusStats: { attack: 20, speed: 0.15 },
    bonusEffect: {
      name: 'Swarm Killer',
      description: '+50% damage when surrounded by 5+ enemies',
      trigger: ProcTrigger.OnAttack,
      chance: 1.0,
      cooldown: 0,
    },
  },
  {
    setName: 'Stormborn',
    piecesRequired: 4,
    bonusStats: { attack: 15, critChance: 0.1 },
    bonusEffect: {
      name: 'Perfect Storm',
      description: 'Lightning damage chains to all nearby enemies',
      trigger: ProcTrigger.OnHit,
      chance: 1.0,
      cooldown: 0,
    },
  },
];

// ============================================================================
// EQUIPMENT MANAGEMENT
// ============================================================================

/**
 * Equip a legendary item
 */
export function equipLegendaryItem(eid: number, item: LegendaryItem): void {
  if (!equippedItems.has(eid)) {
    equippedItems.set(eid, []);
    activeSetCounts.set(eid, new Map());
  }
  
  const items = equippedItems.get(eid)!;
  const sets = activeSetCounts.get(eid)!;
  
  // Unequip existing item in slot
  const existingIndex = items.findIndex(i => i.item.slot === item.slot);
  if (existingIndex >= 0) {
    const old = items[existingIndex];
    if (old.item.setName) {
      sets.set(old.item.setName, (sets.get(old.item.setName) || 0) - 1);
    }
    items.splice(existingIndex, 1);
  }
  
  // Equip new item
  items.push({
    item,
    cooldowns: new Map(),
  });
  
  // Track set bonus
  if (item.setName) {
    sets.set(item.setName, (sets.get(item.setName) || 0) + 1);
  }
  
  // Apply base stats
  for (const [stat, value] of Object.entries(item.baseStats)) {
    if (stat in Stats) {
      (Stats as any)[stat][eid] += value;
    }
  }
}

/**
 * Unequip item from slot
 */
export function unequipLegendaryItem(eid: number, slot: string): void {
  const items = equippedItems.get(eid);
  if (!items) return;
  
  const index = items.findIndex(i => i.item.slot === slot);
  if (index >= 0) {
    const item = items[index].item;
    
    // Remove stats
    for (const [stat, value] of Object.entries(item.baseStats)) {
      if (stat in Stats) {
        (Stats as any)[stat][eid] -= value;
      }
    }
    
    // Update set count
    if (item.setName) {
      const sets = activeSetCounts.get(eid)!;
      sets.set(item.setName, (sets.get(item.setName) || 0) - 1);
    }
    
    items.splice(index, 1);
  }
}

/**
 * Get equipped items
 */
export function getEquippedLegendaries(eid: number): LegendaryItem[] {
  return equippedItems.get(eid)?.map(e => e.item) || [];
}

/**
 * Get active set bonuses
 */
export function getActiveSetBonuses(eid: number): SetBonus[] {
  const sets = activeSetCounts.get(eid);
  if (!sets) return [];
  
  const bonuses: SetBonus[] = [];
  for (const [setName, count] of sets.entries()) {
    const bonus = ITEM_SETS.find(s => s.setName === setName && s.piecesRequired <= count);
    if (bonus) bonuses.push(bonus);
  }
  
  return bonuses;
}

// ============================================================================
// PROC EFFECTS
// ============================================================================

/**
 * Trigger proc effects
 */
export function triggerProc(
  world: GameWorld,
  eid: number,
  trigger: ProcTrigger,
  targetX?: number,
  targetY?: number,
  damage?: number
): void {
  const items = equippedItems.get(eid);
  if (!items) return;
  
  for (const equipped of items) {
    for (const effect of equipped.item.effects) {
      if (effect.trigger !== trigger) continue;
      
      // Check cooldown
      const cooldownKey = effect.name;
      const currentCooldown = equipped.cooldowns.get(cooldownKey) || 0;
      if (currentCooldown > 0) continue;
      
      // Check chance
      if (Math.random() > effect.chance) continue;
      
      // Apply effect
      applyLegendaryEffect(world, eid, effect, targetX, targetY, damage);
      
      // Set cooldown
      equipped.cooldowns.set(cooldownKey, effect.cooldown);
    }
  }
}

function applyLegendaryEffect(
  world: GameWorld,
  eid: number,
  effect: LegendaryEffect,
  targetX?: number,
  targetY?: number,
  _baseDamage?: number
): void {
  const x = targetX || Position.x[eid];
  const y = targetY || Position.y[eid];
  
  // AoE Damage
  if (effect.damage && effect.damageRadius) {
    createHitbox(world, eid, {
      x: x - effect.damageRadius,
      y: y - effect.damageRadius,
      width: effect.damageRadius * 2,
      height: effect.damageRadius * 2,
      damage: effect.damage,
      lifetime: 0.2,
    });
    
    triggerScreenShake(0.3, 0.3);
  }
  
  // Chain Lightning
  if (effect.chainTargets && effect.chainTargets > 0) {
    applyChainLightning(world, eid, x, y, effect.damage || 25, effect.chainTargets);
  }
  
  // Status Effect
  if (effect.statusEffect && effect.statusDuration) {
    // Would apply to enemies in range
  }
  
  // Visual effect
  playUISound('open');
}

/**
 * Apply chain lightning effect
 */
function applyChainLightning(
  world: GameWorld,
  _eid: number,
  _sourceX: number,
  _sourceY: number,
  damage: number,
  maxJumps: number
): void {
  const entityQuery = defineQuery([Position, Health]);
  const entities = entityQuery(world);
  
  const hit = new Set<number>();
  let currentX = _sourceX;
  let currentY = _sourceY;
  
  for (let i = 0; i < maxJumps; i++) {
    let closest: number | null = null;
    let closestDist = 120;
    
    for (const targetId of entities) {
      if (hit.has(targetId)) continue;
      
      const dx = Position.x[targetId] - currentX;
      const dy = Position.y[targetId] - currentY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < closestDist) {
        closestDist = dist;
        closest = targetId;
      }
    }
    
    if (closest !== null) {
      hit.add(closest);
      const finalDamage = damage * (1 - i * 0.15);
      Health.current[closest] -= finalDamage;
      
      currentX = Position.x[closest];
      currentY = Position.y[closest];
    } else {
      break;
    }
  }
}

// ============================================================================
// UPDATE
// ============================================================================

/**
 * Update legendary item cooldowns and auras
 */
export function updateLegendaryItems(world: GameWorld, deltaTime: number): void {
  // Update cooldowns
  for (const items of equippedItems.values()) {
    for (const equipped of items) {
      for (const [key, cooldown] of equipped.cooldowns.entries()) {
        if (cooldown > 0) {
          equipped.cooldowns.set(key, Math.max(0, cooldown - deltaTime));
        }
      }
    }
  }
  
  // Apply aura effects
  for (const [eid, items] of equippedItems.entries()) {
    for (const equipped of items) {
      for (const effect of equipped.item.effects) {
        // Aura damage
        if (effect.auraRange && effect.auraDamage) {
          applyAuraDamage(world, eid, effect.auraRange, effect.auraDamage, effect.lifeSteal || 0);
        }
      }
    }
  }
}

function applyAuraDamage(
  world: GameWorld,
  sourceEid: number,
  range: number,
  damage: number,
  lifeSteal: number
): void {
  const entityQuery = defineQuery([Position, Health]);
  const entities = entityQuery(world);
  
  const sourceX = Position.x[sourceEid];
  const sourceY = Position.y[sourceEid];
  const rangeSq = range * range;
  
  let totalDamage = 0;
  let hitCount = 0;
  
  for (const eid of entities) {
    if (eid === sourceEid) continue;
    
    const dx = Position.x[eid] - sourceX;
    const dy = Position.y[eid] - sourceY;
    
    if (dx * dx + dy * dy <= rangeSq) {
      Health.current[eid] -= damage;
      totalDamage += damage;
      hitCount++;
    }
  }
  
  // Life steal healing
  if (lifeSteal > 0 && totalDamage > 0) {
    const heal = totalDamage * lifeSteal;
    const maxHealth = 100; // Would get from Stats component
    Health.current[sourceEid] = Math.min(maxHealth, Health.current[sourceEid] + heal);
  }
  
  // Swarm bonus - more damage when hitting many enemies
  if (hitCount >= 5) {
    triggerScreenShake(0.1, 0.1);
  }
}

/**
 * Get legendary item by ID
 */
export function getLegendaryItem(id: string): LegendaryItem | undefined {
  return LEGENDARY_ITEMS.find(i => i.id === id);
}

/**
 * Generate random legendary drop
 */
export function generateLegendaryDrop(rarity: ItemRarity = ItemRarity.Legendary): LegendaryItem | null {
  const pool = LEGENDARY_ITEMS.filter(i => i.rarity <= rarity);
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Clear all legendary item data
 */
export function clearLegendaryItems(): void {
  equippedItems.clear();
  activeSetCounts.clear();
}
