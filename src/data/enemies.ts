/**
 * Enemy Templates and Variety System
 * 
 * Defines all enemy types, their stats, behaviors, and loot tables.
 * Used for spawning enemies from templates with level scaling.
 */

import { addEntity, addComponent, IWorld } from 'bitecs';
import { 
  Position, 
  Velocity, 
  Sprite, 
  Collider, 
  COLLISION_LAYER,
  Health, 
  setHealth,
  Stats, 

  Combat,
  AI,
} from '../core/ecs/components';
import { ElementType } from '../core/ecs/components/hitbox';
import { BehaviorType, initEnemyAI } from '../systems/ai/enemy-ai';

// ============================================================================
// ENUMS
// ============================================================================

/**
 * Enemy rank determines difficulty tier and rewards
 */
export enum EnemyRank {
  Minion = 'minion',       // Weak, groups
  Regular = 'regular',     // Standard enemy
  Elite = 'elite',         // Stronger, special abilities
  Boss = 'boss',           // Boss fight
  WorldBoss = 'worldBoss', // Epic encounter
}

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Enemy ability definition
 */
export interface EnemyAbility {
  name: string;
  cooldown: number;
  range: number;
  damage?: number;
  effect?: string;
  element?: ElementType;
  duration?: number;
  description: string;
}

/**
 * Loot drop entry
 */
export interface LootDrop {
  itemId: string;
  chance: number; // 0-1
  minQuantity?: number;
  maxQuantity?: number;
}

/**
 * Enemy template - base definition for spawning enemies
 */
export interface EnemyTemplate {
  id: string;
  name: string;
  description: string;
  rank: EnemyRank;
  
  // Visual
  sprite: string;
  portrait?: string;
  colorTint?: number;
  size: { width: number; height: number };
  
  // Stats (base values, scaled by level)
  baseStats: {
    health: number;
    mana?: number;
    strength: number;
    vitality: number;
    intelligence: number;
    agility: number;
    luck: number;
    speed: number;
  };
  
  // Combat
  attackDamage: number;
  attackSpeed: number;
  attackRange: number;
  aggroRange: number;
  
  // AI
  behavior: BehaviorType;
  abilities?: EnemyAbility[];
  patrolPath?: { x: number; y: number }[];
  
  // Loot
  drops: LootDrop[];
  experienceReward: number;
  goldReward: { min: number; max: number };
  
  // Special
  resistances?: Partial<Record<ElementType, number>>;
  weaknesses?: Partial<Record<ElementType, number>>;
  immunities?: string[];
  
  // Spawning
  minLevel: number;
  maxLevel: number;
  spawnAreas: string[];
  spawnTime?: number; // Respawn timer in seconds
}

/**
 * Enemy group for spawning waves/packs
 */
export interface EnemyGroup {
  id: string;
  name: string;
  description?: string;
  enemies: Array<{
    templateId: string;
    count: number;
    level: number;
  }>;
  spawnPattern: 'cluster' | 'line' | 'circle' | 'random' | 'formation';
  formationSpacing?: number;
}

/**
 * Calculated enemy stats after level scaling
 */
export interface CalculatedStats {
  health: number;
  mana: number;
  strength: number;
  vitality: number;
  intelligence: number;
  agility: number;
  luck: number;
  speed: number;
  attackDamage: number;
}

// ============================================================================
// ENEMY TEMPLATES - SLIME FAMILY
// ============================================================================

const slimeEnemies: EnemyTemplate[] = [
  {
    id: 'green_slime',
    name: 'Green Slime',
    description: 'A small gelatinous creature. Barely a threat on its own, but they tend to gather in groups.',
    rank: EnemyRank.Minion,
    sprite: 'enemy_slime_green',
    colorTint: 0x00ff44,
    size: { width: 16, height: 12 },
    baseStats: {
      health: 15,
      strength: 3,
      vitality: 2,
      intelligence: 1,
      agility: 2,
      luck: 1,
      speed: 25,
    },
    attackDamage: 3,
    attackSpeed: 1.0,
    attackRange: 20,
    aggroRange: 60,
    behavior: BehaviorType.Passive,
    drops: [
      { itemId: 'slime_gel', chance: 0.5, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'small_coin', chance: 0.3, minQuantity: 1, maxQuantity: 1 },
    ],
    experienceReward: 5,
    goldReward: { min: 1, max: 3 },
    minLevel: 1,
    maxLevel: 10,
    spawnAreas: ['forest_path', 'slime_cave', 'meadows'],
    spawnTime: 30,
  },
  {
    id: 'blue_slime',
    name: 'Blue Slime',
    description: 'A water-infused slime that moves slightly faster and hits harder.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_slime_blue',
    colorTint: 0x4488ff,
    size: { width: 20, height: 16 },
    baseStats: {
      health: 35,
      mana: 10,
      strength: 5,
      vitality: 4,
      intelligence: 4,
      agility: 4,
      luck: 2,
      speed: 35,
    },
    attackDamage: 6,
    attackSpeed: 1.1,
    attackRange: 22,
    aggroRange: 80,
    behavior: BehaviorType.Aggressive,
    resistances: { [ElementType.Water]: 0.5 },
    weaknesses: { [ElementType.Lightning]: 1.5 },
    drops: [
      { itemId: 'slime_gel', chance: 0.7, minQuantity: 1, maxQuantity: 3 },
      { itemId: 'water_shard', chance: 0.2, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'coin', chance: 0.5, minQuantity: 1, maxQuantity: 3 },
    ],
    experienceReward: 12,
    goldReward: { min: 3, max: 6 },
    minLevel: 3,
    maxLevel: 15,
    spawnAreas: ['forest_path', 'slime_cave', 'water_cave'],
    spawnTime: 45,
  },
  {
    id: 'red_slime',
    name: 'Red Slime',
    description: 'A fire-infused slime that burns on contact.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_slime_red',
    colorTint: 0xff4444,
    size: { width: 20, height: 16 },
    baseStats: {
      health: 40,
      mana: 10,
      strength: 7,
      vitality: 5,
      intelligence: 3,
      agility: 3,
      luck: 2,
      speed: 30,
    },
    attackDamage: 8,
    attackSpeed: 1.0,
    attackRange: 22,
    aggroRange: 80,
    behavior: BehaviorType.Aggressive,
    resistances: { [ElementType.Fire]: 0.5 },
    weaknesses: { [ElementType.Water]: 1.5 },
    drops: [
      { itemId: 'slime_gel', chance: 0.7, minQuantity: 1, maxQuantity: 3 },
      { itemId: 'fire_shard', chance: 0.2, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'coin', chance: 0.5, minQuantity: 1, maxQuantity: 3 },
    ],
    experienceReward: 14,
    goldReward: { min: 3, max: 7 },
    minLevel: 4,
    maxLevel: 18,
    spawnAreas: ['volcano_foot', 'fire_cave', 'slime_cave'],
    spawnTime: 45,
  },
  {
    id: 'king_slime',
    name: 'King Slime',
    description: 'A massive slime that rules over its lesser kin. Splits into smaller slimes when damaged.',
    rank: EnemyRank.Boss,
    sprite: 'enemy_slime_king',
    portrait: 'portrait_slime_king',
    colorTint: 0x88ff44,
    size: { width: 48, height: 40 },
    baseStats: {
      health: 300,
      mana: 50,
      strength: 15,
      vitality: 20,
      intelligence: 8,
      agility: 6,
      luck: 5,
      speed: 20,
    },
    attackDamage: 20,
    attackSpeed: 0.8,
    attackRange: 35,
    aggroRange: 150,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Slime Drop',
        cooldown: 8,
        range: 100,
        damage: 15,
        effect: 'spawn_minion',
        description: 'Drops smaller slimes from above',
      },
      {
        name: 'Body Slam',
        cooldown: 5,
        range: 40,
        damage: 30,
        effect: 'knockback',
        description: 'Leaps and slams down heavily',
      },
    ],
    resistances: { [ElementType.Physical]: 0.8, [ElementType.Water]: 0.5 },
    weaknesses: { [ElementType.Fire]: 1.3 },
    drops: [
      { itemId: 'royal_slime_gel', chance: 1.0, minQuantity: 3, maxQuantity: 5 },
      { itemId: 'slime_crown', chance: 0.3, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 5, maxQuantity: 15 },
      { itemId: 'slime_scepter', chance: 0.15, minQuantity: 1, maxQuantity: 1 },
    ],
    experienceReward: 150,
    goldReward: { min: 50, max: 100 },
    minLevel: 8,
    maxLevel: 25,
    spawnAreas: ['slime_throne_room'],
    spawnTime: 300,
  },
];

// ============================================================================
// ENEMY TEMPLATES - GOBLIN FAMILY
// ============================================================================

const goblinEnemies: EnemyTemplate[] = [
  {
    id: 'goblin_scout',
    name: 'Goblin Scout',
    description: 'A small, quick goblin that runs at the first sign of trouble.',
    rank: EnemyRank.Minion,
    sprite: 'enemy_goblin_scout',
    colorTint: 0x88cc66,
    size: { width: 14, height: 18 },
    baseStats: {
      health: 20,
      strength: 4,
      vitality: 2,
      intelligence: 2,
      agility: 8,
      luck: 3,
      speed: 55,
    },
    attackDamage: 4,
    attackSpeed: 1.2,
    attackRange: 18,
    aggroRange: 70,
    behavior: BehaviorType.Passive,
    drops: [
      { itemId: 'goblin_ear', chance: 0.4, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'small_coin', chance: 0.4, minQuantity: 1, maxQuantity: 2 },
    ],
    experienceReward: 6,
    goldReward: { min: 1, max: 4 },
    minLevel: 1,
    maxLevel: 10,
    spawnAreas: ['forest_path', 'goblin_camp', 'highlands'],
    spawnTime: 25,
  },
  {
    id: 'goblin_warrior',
    name: 'Goblin Warrior',
    description: 'A goblin armed with crude weapons and armor. More aggressive than scouts.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_goblin_warrior',
    colorTint: 0x66aa44,
    size: { width: 16, height: 20 },
    baseStats: {
      health: 50,
      strength: 10,
      vitality: 6,
      intelligence: 3,
      agility: 6,
      luck: 3,
      speed: 40,
    },
    attackDamage: 10,
    attackSpeed: 1.0,
    attackRange: 24,
    aggroRange: 100,
    behavior: BehaviorType.Aggressive,
    drops: [
      { itemId: 'goblin_ear', chance: 0.5, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'crude_sword', chance: 0.15, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'leather_scrap', chance: 0.3, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'coin', chance: 0.6, minQuantity: 1, maxQuantity: 4 },
    ],
    experienceReward: 18,
    goldReward: { min: 4, max: 8 },
    minLevel: 3,
    maxLevel: 15,
    spawnAreas: ['forest_path', 'goblin_camp', 'mountain_pass'],
    spawnTime: 35,
  },
  {
    id: 'goblin_archer',
    name: 'Goblin Archer',
    description: 'A goblin wielding a bow. Keeps its distance and attacks from range.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_goblin_archer',
    colorTint: 0x779955,
    size: { width: 15, height: 19 },
    baseStats: {
      health: 40,
      strength: 6,
      vitality: 4,
      intelligence: 4,
      agility: 10,
      luck: 4,
      speed: 35,
    },
    attackDamage: 12,
    attackSpeed: 1.3,
    attackRange: 120,
    aggroRange: 140,
    behavior: BehaviorType.Aggressive,
    drops: [
      { itemId: 'goblin_ear', chance: 0.5, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'crude_bow', chance: 0.12, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'arrow_bundle', chance: 0.4, minQuantity: 3, maxQuantity: 8 },
      { itemId: 'coin', chance: 0.6, minQuantity: 2, maxQuantity: 5 },
    ],
    experienceReward: 20,
    goldReward: { min: 5, max: 10 },
    minLevel: 4,
    maxLevel: 16,
    spawnAreas: ['forest_path', 'goblin_camp', 'highlands'],
    spawnTime: 35,
  },
  {
    id: 'goblin_shaman',
    name: 'Goblin Shaman',
    description: 'A goblin spellcaster that heals allies and casts magic bolts.',
    rank: EnemyRank.Elite,
    sprite: 'enemy_goblin_shaman',
    colorTint: 0xaa66cc,
    size: { width: 16, height: 20 },
    baseStats: {
      health: 70,
      mana: 80,
      strength: 4,
      vitality: 5,
      intelligence: 15,
      agility: 5,
      luck: 5,
      speed: 30,
    },
    attackDamage: 15,
    attackSpeed: 1.1,
    attackRange: 100,
    aggroRange: 130,
    behavior: BehaviorType.Support,
    abilities: [
      {
        name: 'Heal Ally',
        cooldown: 6,
        range: 80,
        effect: 'heal',
        description: 'Heals a nearby goblin ally',
      },
      {
        name: 'Magic Bolt',
        cooldown: 3,
        range: 100,
        damage: 20,
        element: ElementType.Dark,
        description: 'Fires a bolt of dark magic',
      },
    ],
    resistances: { [ElementType.Dark]: 0.7 },
    weaknesses: { [ElementType.Light]: 1.4 },
    drops: [
      { itemId: 'goblin_ear', chance: 0.6, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'shaman_staff', chance: 0.2, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'magic_dust', chance: 0.5, minQuantity: 2, maxQuantity: 4 },
      { itemId: 'silver_coin', chance: 0.7, minQuantity: 2, maxQuantity: 6 },
    ],
    experienceReward: 45,
    goldReward: { min: 10, max: 20 },
    minLevel: 8,
    maxLevel: 25,
    spawnAreas: ['goblin_camp', 'shaman_hut', 'dark_forest'],
    spawnTime: 60,
  },
  {
    id: 'goblin_king',
    name: 'Goblin King',
    description: 'The chieftain of goblins. Wields a massive club and commands its minions.',
    rank: EnemyRank.Boss,
    sprite: 'enemy_goblin_king',
    portrait: 'portrait_goblin_king',
    colorTint: 0x448822,
    size: { width: 32, height: 36 },
    baseStats: {
      health: 500,
      mana: 30,
      strength: 25,
      vitality: 20,
      intelligence: 8,
      agility: 10,
      luck: 8,
      speed: 35,
    },
    attackDamage: 35,
    attackSpeed: 0.9,
    attackRange: 35,
    aggroRange: 180,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Summon Minions',
        cooldown: 10,
        range: 100,
        effect: 'summon',
        description: 'Calls goblin warriors to fight',
      },
      {
        name: 'War Cry',
        cooldown: 15,
        range: 150,
        effect: 'buff_allies',
        description: 'Buffs all nearby goblins',
      },
      {
        name: 'Crushing Blow',
        cooldown: 6,
        range: 35,
        damage: 50,
        effect: 'stun',
        description: 'A devastating club strike',
      },
    ],
    drops: [
      { itemId: 'king_club', chance: 0.25, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'goblin_crown', chance: 0.4, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 10, maxQuantity: 25 },
      { itemId: 'royal_armor', chance: 0.15, minQuantity: 1, maxQuantity: 1 },
    ],
    experienceReward: 300,
    goldReward: { min: 100, max: 200 },
    minLevel: 12,
    maxLevel: 30,
    spawnAreas: ['goblin_stronghold'],
    spawnTime: 600,
  },
];

// ============================================================================
// ENEMY TEMPLATES - UNDEAD FAMILY
// ============================================================================

const undeadEnemies: EnemyTemplate[] = [
  {
    id: 'skeleton',
    name: 'Skeleton',
    description: 'An animated skeleton warrior. Mindlessly attacks any living thing.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_skeleton',
    size: { width: 16, height: 24 },
    baseStats: {
      health: 45,
      strength: 9,
      vitality: 4,
      intelligence: 2,
      agility: 6,
      luck: 2,
      speed: 35,
    },
    attackDamage: 9,
    attackSpeed: 1.0,
    attackRange: 24,
    aggroRange: 90,
    behavior: BehaviorType.Territorial,
    immunities: ['poison', 'bleed'],
    resistances: { [ElementType.Physical]: 0.8, [ElementType.Dark]: 0.6 },
    weaknesses: { [ElementType.Light]: 1.5, [ElementType.Fire]: 1.3 },
    drops: [
      { itemId: 'bone', chance: 0.6, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'rusty_sword', chance: 0.1, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'coin', chance: 0.4, minQuantity: 1, maxQuantity: 3 },
    ],
    experienceReward: 16,
    goldReward: { min: 3, max: 7 },
    minLevel: 4,
    maxLevel: 20,
    spawnAreas: ['hidden_cave', 'graveyard', 'crypt', 'dungeon'],
    spawnTime: 40,
  },
  {
    id: 'skeleton_archer',
    name: 'Skeleton Archer',
    description: 'A skeletal archer that rains arrows from afar.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_skeleton_archer',
    size: { width: 16, height: 24 },
    baseStats: {
      health: 35,
      strength: 6,
      vitality: 3,
      intelligence: 3,
      agility: 10,
      luck: 3,
      speed: 32,
    },
    attackDamage: 11,
    attackSpeed: 1.2,
    attackRange: 130,
    aggroRange: 150,
    behavior: BehaviorType.Territorial,
    immunities: ['poison', 'bleed'],
    resistances: { [ElementType.Physical]: 0.8, [ElementType.Dark]: 0.6 },
    weaknesses: { [ElementType.Light]: 1.5, [ElementType.Fire]: 1.3 },
    drops: [
      { itemId: 'bone', chance: 0.5, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'old_bow', chance: 0.12, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'arrow', chance: 0.5, minQuantity: 3, maxQuantity: 8 },
      { itemId: 'coin', chance: 0.4, minQuantity: 1, maxQuantity: 4 },
    ],
    experienceReward: 18,
    goldReward: { min: 4, max: 8 },
    minLevel: 5,
    maxLevel: 22,
    spawnAreas: ['hidden_cave', 'graveyard', 'crypt'],
    spawnTime: 40,
  },
  {
    id: 'zombie',
    name: 'Zombie',
    description: 'A slow-moving corpse with high durability.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_zombie',
    size: { width: 18, height: 24 },
    baseStats: {
      health: 80,
      strength: 12,
      vitality: 12,
      intelligence: 1,
      agility: 2,
      luck: 1,
      speed: 18,
    },
    attackDamage: 14,
    attackSpeed: 0.7,
    attackRange: 22,
    aggroRange: 80,
    behavior: BehaviorType.Aggressive,
    immunities: ['poison'],
    resistances: { [ElementType.Dark]: 0.7 },
    weaknesses: { [ElementType.Fire]: 1.5, [ElementType.Light]: 1.4 },
    drops: [
      { itemId: 'rotting_flesh', chance: 0.5, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'torn_cloth', chance: 0.3, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'coin', chance: 0.3, minQuantity: 1, maxQuantity: 3 },
    ],
    experienceReward: 22,
    goldReward: { min: 4, max: 9 },
    minLevel: 5,
    maxLevel: 25,
    spawnAreas: ['graveyard', 'plains', 'abandoned_village'],
    spawnTime: 45,
  },
  {
    id: 'ghost',
    name: 'Ghost',
    description: 'An ethereal spirit that phases through attacks and slows enemies.',
    rank: EnemyRank.Elite,
    sprite: 'enemy_ghost',
    colorTint: 0xaaaaff,
    size: { width: 20, height: 28 },
    baseStats: {
      health: 60,
      mana: 50,
      strength: 4,
      vitality: 5,
      intelligence: 14,
      agility: 15,
      luck: 6,
      speed: 50,
    },
    attackDamage: 12,
    attackSpeed: 1.1,
    attackRange: 30,
    aggroRange: 120,
    behavior: BehaviorType.Aggressive,
    abilities: [
      {
        name: 'Ethereal Phase',
        cooldown: 8,
        range: 0,
        effect: 'intangible',
        duration: 3,
        description: 'Becomes immune to physical damage',
      },
      {
        name: 'Chilling Touch',
        cooldown: 4,
        range: 30,
        damage: 15,
        element: ElementType.Ice,
        effect: 'slow',
        description: 'Slows the target on hit',
      },
    ],
    immunities: ['poison', 'bleed', 'stun'],
    resistances: { [ElementType.Physical]: 0.5, [ElementType.Ice]: 0.3 },
    weaknesses: { [ElementType.Light]: 1.8, [ElementType.Fire]: 1.3 },
    drops: [
      { itemId: 'ectoplasm', chance: 0.7, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'ghost_essence', chance: 0.3, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'silver_coin', chance: 0.6, minQuantity: 2, maxQuantity: 6 },
    ],
    experienceReward: 55,
    goldReward: { min: 12, max: 25 },
    minLevel: 12,
    maxLevel: 30,
    spawnAreas: ['hidden_cave', 'haunted_manor', 'graveyard'],
    spawnTime: 60,
  },
  {
    id: 'lich',
    name: 'Lich',
    description: 'A powerful undead sorcerer. Commands death magic and raises skeletons.',
    rank: EnemyRank.Boss,
    sprite: 'enemy_lich',
    portrait: 'portrait_lich',
    colorTint: 0x8844ff,
    size: { width: 24, height: 32 },
    baseStats: {
      health: 400,
      mana: 200,
      strength: 6,
      vitality: 12,
      intelligence: 30,
      agility: 8,
      luck: 10,
      speed: 25,
    },
    attackDamage: 25,
    attackSpeed: 1.0,
    attackRange: 150,
    aggroRange: 200,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Raise Dead',
        cooldown: 12,
        range: 100,
        effect: 'summon',
        description: 'Raises skeleton warriors from corpses',
      },
      {
        name: 'Death Bolt',
        cooldown: 4,
        range: 150,
        damage: 40,
        element: ElementType.Dark,
        description: 'Fires a bolt of death magic',
      },
      {
        name: 'Soul Drain',
        cooldown: 10,
        range: 80,
        damage: 30,
        effect: 'life_drain',
        description: 'Drains health from target',
      },
      {
        name: 'Dark Nova',
        cooldown: 15,
        range: 60,
        damage: 50,
        element: ElementType.Dark,
        effect: 'aoe',
        description: 'Explosion of dark energy around the lich',
      },
    ],
    immunities: ['poison', 'bleed', 'charm'],
    resistances: { [ElementType.Dark]: 0.3, [ElementType.Ice]: 0.5 },
    weaknesses: { [ElementType.Light]: 1.6, [ElementType.Fire]: 1.3 },
    drops: [
      { itemId: 'lich_phylactery', chance: 0.4, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'staff_of_death', chance: 0.2, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'necromancer_robe', chance: 0.15, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 15, maxQuantity: 35 },
      { itemId: 'death_rune', chance: 0.5, minQuantity: 2, maxQuantity: 5 },
    ],
    experienceReward: 500,
    goldReward: { min: 150, max: 300 },
    minLevel: 20,
    maxLevel: 40,
    spawnAreas: ['lich_crypt', 'hidden_cave', 'dark_cathedral'],
    spawnTime: 900,
  },
];

// ============================================================================
// ENEMY TEMPLATES - BEAST FAMILY
// ============================================================================

const beastEnemies: EnemyTemplate[] = [
  {
    id: 'wolf',
    name: 'Wolf',
    description: 'A wild wolf that hunts in packs. Fast and aggressive.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_wolf',
    colorTint: 0x888888,
    size: { width: 22, height: 16 },
    baseStats: {
      health: 40,
      strength: 10,
      vitality: 5,
      intelligence: 3,
      agility: 12,
      luck: 4,
      speed: 65,
    },
    attackDamage: 10,
    attackSpeed: 1.2,
    attackRange: 22,
    aggroRange: 120,
    behavior: BehaviorType.Aggressive,
    drops: [
      { itemId: 'wolf_pelt', chance: 0.5, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'wolf_fang', chance: 0.3, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'meat', chance: 0.4, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'coin', chance: 0.3, minQuantity: 1, maxQuantity: 3 },
    ],
    experienceReward: 15,
    goldReward: { min: 2, max: 6 },
    minLevel: 2,
    maxLevel: 15,
    spawnAreas: ['forest_path', 'highlands', 'mountain_pass', 'plains'],
    spawnTime: 30,
  },
  {
    id: 'dire_wolf',
    name: 'Dire Wolf',
    description: 'A massive, ferocious wolf. Alpha of its pack.',
    rank: EnemyRank.Elite,
    sprite: 'enemy_dire_wolf',
    colorTint: 0x444444,
    size: { width: 28, height: 22 },
    baseStats: {
      health: 120,
      strength: 20,
      vitality: 12,
      intelligence: 5,
      agility: 18,
      luck: 6,
      speed: 70,
    },
    attackDamage: 22,
    attackSpeed: 1.3,
    attackRange: 26,
    aggroRange: 150,
    behavior: BehaviorType.Aggressive,
    abilities: [
      {
        name: 'Pack Howl',
        cooldown: 15,
        range: 200,
        effect: 'summon',
        description: 'Howls to call nearby wolves',
      },
      {
        name: 'Savage Bite',
        cooldown: 6,
        range: 26,
        damage: 35,
        effect: 'bleed',
        description: 'A vicious bite that causes bleeding',
      },
    ],
    drops: [
      { itemId: 'dire_wolf_pelt', chance: 0.7, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'sharp_fang', chance: 0.5, minQuantity: 1, maxQuantity: 3 },
      { itemId: 'quality_meat', chance: 0.6, minQuantity: 2, maxQuantity: 4 },
      { itemId: 'silver_coin', chance: 0.7, minQuantity: 3, maxQuantity: 8 },
    ],
    experienceReward: 65,
    goldReward: { min: 15, max: 30 },
    minLevel: 10,
    maxLevel: 28,
    spawnAreas: ['highlands', 'deep_forest', 'wolf_den'],
    spawnTime: 90,
  },
  {
    id: 'bear',
    name: 'Bear',
    description: 'A large bear with thick hide. High defense but slower movement.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_bear',
    colorTint: 0x8b4513,
    size: { width: 32, height: 24 },
    baseStats: {
      health: 100,
      strength: 18,
      vitality: 15,
      intelligence: 2,
      agility: 4,
      luck: 2,
      speed: 25,
    },
    attackDamage: 18,
    attackSpeed: 0.8,
    attackRange: 30,
    aggroRange: 100,
    behavior: BehaviorType.Territorial,
    abilities: [
      {
        name: 'Maul',
        cooldown: 8,
        range: 30,
        damage: 30,
        effect: 'knockback',
        description: 'A powerful claw swipe',
      },
    ],
    resistances: { [ElementType.Physical]: 0.7 },
    drops: [
      { itemId: 'bear_hide', chance: 0.6, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'bear_claw', chance: 0.4, minQuantity: 1, maxQuantity: 4 },
      { itemId: 'quality_meat', chance: 0.7, minQuantity: 2, maxQuantity: 5 },
      { itemId: 'coin', chance: 0.5, minQuantity: 3, maxQuantity: 8 },
    ],
    experienceReward: 35,
    goldReward: { min: 8, max: 18 },
    minLevel: 6,
    maxLevel: 22,
    spawnAreas: ['forest_path', 'highlands', 'cave', 'mountain_pass'],
    spawnTime: 60,
  },
  {
    id: 'giant_spider',
    name: 'Giant Spider',
    description: 'An oversized spider that inflicts poison with its bite.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_spider',
    colorTint: 0x440044,
    size: { width: 26, height: 20 },
    baseStats: {
      health: 55,
      strength: 8,
      vitality: 6,
      intelligence: 3,
      agility: 14,
      luck: 5,
      speed: 45,
    },
    attackDamage: 12,
    attackSpeed: 1.1,
    attackRange: 24,
    aggroRange: 110,
    behavior: BehaviorType.Aggressive,
    abilities: [
      {
        name: 'Venomous Bite',
        cooldown: 5,
        range: 24,
        damage: 15,
        effect: 'poison',
        description: 'Bites and poisons the target',
      },
      {
        name: 'Web Shot',
        cooldown: 8,
        range: 100,
        effect: 'root',
        description: 'Shoots a web that immobilizes',
      },
    ],
    resistances: { [ElementType.Dark]: 0.8 },
    drops: [
      { itemId: 'spider_silk', chance: 0.6, minQuantity: 1, maxQuantity: 3 },
      { itemId: 'venom_sac', chance: 0.4, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'spider_eye', chance: 0.2, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'coin', chance: 0.4, minQuantity: 2, maxQuantity: 5 },
    ],
    experienceReward: 28,
    goldReward: { min: 6, max: 12 },
    minLevel: 5,
    maxLevel: 20,
    spawnAreas: ['spider_nest', 'cave', 'dark_forest', 'hidden_cave'],
    spawnTime: 40,
  },
  {
    id: 'dragon_whelp',
    name: 'Dragon Whelp',
    description: 'A young dragon with developing fire breath. Dangerous despite its size.',
    rank: EnemyRank.Elite,
    sprite: 'enemy_dragon_whelp',
    colorTint: 0xff6600,
    size: { width: 28, height: 24 },
    baseStats: {
      health: 150,
      mana: 40,
      strength: 18,
      vitality: 12,
      intelligence: 12,
      agility: 10,
      luck: 6,
      speed: 40,
    },
    attackDamage: 25,
    attackSpeed: 1.0,
    attackRange: 35,
    aggroRange: 160,
    behavior: BehaviorType.Aggressive,
    abilities: [
      {
        name: 'Fire Breath',
        cooldown: 6,
        range: 80,
        damage: 35,
        element: ElementType.Fire,
        effect: 'burn',
        description: 'Breathes a cone of fire',
      },
      {
        name: 'Wing Gust',
        cooldown: 10,
        range: 50,
        effect: 'knockback',
        description: 'Beats wings to push enemies back',
      },
    ],
    resistances: { [ElementType.Fire]: 0.3, [ElementType.Physical]: 0.8 },
    weaknesses: { [ElementType.Ice]: 1.5, [ElementType.Water]: 1.3 },
    drops: [
      { itemId: 'dragon_scale', chance: 0.5, minQuantity: 1, maxQuantity: 3 },
      { itemId: 'whelp_claw', chance: 0.3, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'fire_gland', chance: 0.25, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'silver_coin', chance: 0.8, minQuantity: 5, maxQuantity: 12 },
    ],
    experienceReward: 90,
    goldReward: { min: 25, max: 50 },
    minLevel: 15,
    maxLevel: 35,
    spawnAreas: ['dragon_nest', 'volcano_foot', 'high_peaks'],
    spawnTime: 120,
  },
];

// ============================================================================
// ENEMY TEMPLATES - ELEMENTALS
// ============================================================================

const elementalEnemies: EnemyTemplate[] = [
  {
    id: 'fire_spirit',
    name: 'Fire Spirit',
    description: 'A dancing flame given form. Burns everything it touches.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_fire_spirit',
    colorTint: 0xff4400,
    size: { width: 16, height: 20 },
    baseStats: {
      health: 35,
      mana: 30,
      strength: 8,
      vitality: 3,
      intelligence: 10,
      agility: 12,
      luck: 4,
      speed: 50,
    },
    attackDamage: 14,
    attackSpeed: 1.1,
    attackRange: 40,
    aggroRange: 100,
    behavior: BehaviorType.Aggressive,
    abilities: [
      {
        name: 'Fire Touch',
        cooldown: 3,
        range: 40,
        damage: 18,
        element: ElementType.Fire,
        effect: 'burn',
        description: 'Burns the target on contact',
      },
    ],
    immunities: ['burn'],
    resistances: { [ElementType.Fire]: 0.0, [ElementType.Physical]: 0.6 },
    weaknesses: { [ElementType.Water]: 2.0, [ElementType.Ice]: 1.5 },
    drops: [
      { itemId: 'fire_essence', chance: 0.7, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'ember', chance: 0.5, minQuantity: 1, maxQuantity: 3 },
      { itemId: 'coin', chance: 0.4, minQuantity: 2, maxQuantity: 4 },
    ],
    experienceReward: 20,
    goldReward: { min: 5, max: 10 },
    minLevel: 6,
    maxLevel: 20,
    spawnAreas: ['fire_cave', 'volcano_foot', 'burning_ruins'],
    spawnTime: 40,
  },
  {
    id: 'ice_elemental',
    name: 'Ice Elemental',
    description: 'A crystalline being of pure ice. Freezes enemies in place.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_ice_elemental',
    colorTint: 0xaaddff,
    size: { width: 22, height: 26 },
    baseStats: {
      health: 60,
      mana: 50,
      strength: 12,
      vitality: 8,
      intelligence: 12,
      agility: 5,
      luck: 3,
      speed: 25,
    },
    attackDamage: 15,
    attackSpeed: 0.9,
    attackRange: 50,
    aggroRange: 110,
    behavior: BehaviorType.Territorial,
    abilities: [
      {
        name: 'Ice Shard',
        cooldown: 4,
        range: 80,
        damage: 20,
        element: ElementType.Ice,
        effect: 'slow',
        description: 'Fires a shard of ice',
      },
      {
        name: 'Freezing Aura',
        cooldown: 10,
        range: 60,
        effect: 'slow_aura',
        duration: 5,
        description: 'Slows nearby enemies',
      },
    ],
    immunities: ['freeze', 'chill'],
    resistances: { [ElementType.Ice]: 0.0, [ElementType.Water]: 0.5 },
    weaknesses: { [ElementType.Fire]: 2.0 },
    drops: [
      { itemId: 'ice_essence', chance: 0.7, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'frost_crystal', chance: 0.4, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'coin', chance: 0.5, minQuantity: 3, maxQuantity: 6 },
    ],
    experienceReward: 30,
    goldReward: { min: 8, max: 15 },
    minLevel: 10,
    maxLevel: 25,
    spawnAreas: ['ice_cave', 'frozen_peaks', 'glacier'],
    spawnTime: 50,
  },
  {
    id: 'lightning_wisp',
    name: 'Lightning Wisp',
    description: 'A ball of crackling electricity. Moves incredibly fast and stuns targets.',
    rank: EnemyRank.Regular,
    sprite: 'enemy_lightning_wisp',
    colorTint: 0xffff44,
    size: { width: 14, height: 14 },
    baseStats: {
      health: 30,
      mana: 40,
      strength: 6,
      vitality: 2,
      intelligence: 14,
      agility: 20,
      luck: 6,
      speed: 90,
    },
    attackDamage: 12,
    attackSpeed: 1.5,
    attackRange: 60,
    aggroRange: 130,
    behavior: BehaviorType.Aggressive,
    abilities: [
      {
        name: 'Electric Zap',
        cooldown: 2,
        range: 60,
        damage: 16,
        element: ElementType.Lightning,
        effect: 'stun',
        description: 'Stuns the target briefly',
      },
    ],
    immunities: ['stun', 'paralyze'],
    resistances: { [ElementType.Lightning]: 0.0 },
    weaknesses: { [ElementType.Earth]: 1.8 },
    drops: [
      { itemId: 'lightning_essence', chance: 0.6, minQuantity: 1, maxQuantity: 2 },
      { itemId: 'spark_dust', chance: 0.5, minQuantity: 1, maxQuantity: 3 },
      { itemId: 'coin', chance: 0.4, minQuantity: 3, maxQuantity: 7 },
    ],
    experienceReward: 25,
    goldReward: { min: 6, max: 12 },
    minLevel: 8,
    maxLevel: 22,
    spawnAreas: ['storm_peak', 'thunder_plains', 'ancient_ruins'],
    spawnTime: 45,
  },
];

// ============================================================================
// ENEMY TEMPLATES - BOSSES
// ============================================================================

const bossEnemies: EnemyTemplate[] = [
  {
    id: 'forest_guardian',
    name: 'Forest Guardian',
    description: 'An ancient tree spirit that protects the forest. Uses nature magic and summons roots.',
    rank: EnemyRank.Boss,
    sprite: 'enemy_forest_guardian',
    portrait: 'portrait_forest_guardian',
    colorTint: 0x228822,
    size: { width: 40, height: 48 },
    baseStats: {
      health: 600,
      mana: 150,
      strength: 20,
      vitality: 25,
      intelligence: 18,
      agility: 4,
      luck: 8,
      speed: 15,
    },
    attackDamage: 30,
    attackSpeed: 0.8,
    attackRange: 45,
    aggroRange: 180,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Root Bind',
        cooldown: 8,
        range: 100,
        damage: 20,
        element: ElementType.Earth,
        effect: 'root',
        description: 'Roots erupt from ground to immobilize',
      },
      {
        name: 'Nature\'s Wrath',
        cooldown: 12,
        range: 120,
        damage: 40,
        element: ElementType.Earth,
        effect: 'aoe',
        description: 'Summons thorny vines in an area',
      },
      {
        name: 'Summon Saplings',
        cooldown: 15,
        range: 80,
        effect: 'summon',
        description: 'Summons small tree minions',
      },
      {
        name: 'Regrowth',
        cooldown: 20,
        range: 0,
        effect: 'heal_self',
        description: 'Heals itself over time',
      },
    ],
    resistances: { [ElementType.Earth]: 0.3, [ElementType.Water]: 0.5, [ElementType.Physical]: 0.7 },
    weaknesses: { [ElementType.Fire]: 1.6, [ElementType.Ice]: 1.3 },
    drops: [
      { itemId: 'guardian_bark', chance: 0.8, minQuantity: 3, maxQuantity: 6 },
      { itemId: 'nature_crown', chance: 0.3, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'staff_of_growth', chance: 0.2, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 20, maxQuantity: 40 },
    ],
    experienceReward: 600,
    goldReward: { min: 200, max: 400 },
    minLevel: 18,
    maxLevel: 35,
    spawnAreas: ['sacred_grove', 'ancient_forest'],
    spawnTime: 900,
  },
  {
    id: 'dark_knight',
    name: 'Dark Knight',
    description: 'A fallen paladin clad in cursed armor. Wields dark magic and a massive blade.',
    rank: EnemyRank.Boss,
    sprite: 'enemy_dark_knight',
    portrait: 'portrait_dark_knight',
    colorTint: 0x333355,
    size: { width: 28, height: 40 },
    baseStats: {
      health: 800,
      mana: 80,
      strength: 35,
      vitality: 30,
      intelligence: 12,
      agility: 12,
      luck: 10,
      speed: 30,
    },
    attackDamage: 45,
    attackSpeed: 0.9,
    attackRange: 40,
    aggroRange: 200,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Dark Slash',
        cooldown: 5,
        range: 40,
        damage: 60,
        element: ElementType.Dark,
        effect: 'life_drain',
        description: 'A blade strike that heals the knight',
      },
      {
        name: 'Armor of Darkness',
        cooldown: 20,
        range: 0,
        effect: 'defense_buff',
        duration: 10,
        description: 'Greatly increases defense',
      },
      {
        name: 'Cursed Ground',
        cooldown: 12,
        range: 100,
        damage: 25,
        element: ElementType.Dark,
        effect: 'damage_over_time',
        duration: 8,
        description: 'Corrupts the ground beneath enemies',
      },
      {
        name: 'Shadow Charge',
        cooldown: 8,
        range: 150,
        damage: 40,
        effect: 'charge',
        description: 'Charges at target with dark energy',
      },
    ],
    immunities: ['fear', 'charm'],
    resistances: { [ElementType.Dark]: 0.2, [ElementType.Physical]: 0.6 },
    weaknesses: { [ElementType.Light]: 1.8, [ElementType.Fire]: 1.2 },
    drops: [
      { itemId: 'cursed_plate', chance: 0.3, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'dark_blade', chance: 0.25, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'knight_helmet', chance: 0.35, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 25, maxQuantity: 50 },
      { itemId: 'dark_rune', chance: 0.6, minQuantity: 3, maxQuantity: 6 },
    ],
    experienceReward: 800,
    goldReward: { min: 250, max: 500 },
    minLevel: 25,
    maxLevel: 45,
    spawnAreas: ['dark_castle', 'cursed_battlefield', 'fallen_temple'],
    spawnTime: 1200,
  },
  {
    id: 'demon_lord',
    name: 'Demon Lord',
    description: 'A powerful demon from the abyss. The ultimate challenge for any hero.',
    rank: EnemyRank.WorldBoss,
    sprite: 'enemy_demon_lord',
    portrait: 'portrait_demon_lord',
    colorTint: 0x880000,
    size: { width: 48, height: 56 },
    baseStats: {
      health: 2000,
      mana: 300,
      strength: 50,
      vitality: 45,
      intelligence: 40,
      agility: 20,
      luck: 15,
      speed: 35,
    },
    attackDamage: 70,
    attackSpeed: 1.0,
    attackRange: 50,
    aggroRange: 250,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Hellfire',
        cooldown: 6,
        range: 150,
        damage: 80,
        element: ElementType.Fire,
        effect: 'burn',
        description: 'Rains fire from above',
      },
      {
        name: 'Demon Portal',
        cooldown: 15,
        range: 100,
        effect: 'summon',
        description: 'Summons lesser demons',
      },
      {
        name: 'Soul Steal',
        cooldown: 20,
        range: 80,
        damage: 50,
        element: ElementType.Dark,
        effect: 'life_drain_heavy',
        description: 'Drains health from all nearby enemies',
      },
      {
        name: 'Infernal Rage',
        cooldown: 25,
        range: 0,
        effect: 'damage_buff',
        duration: 15,
        description: 'Greatly increases attack power',
      },
      {
        name: 'Abyssal Nova',
        cooldown: 30,
        range: 200,
        damage: 100,
        element: ElementType.Dark,
        effect: 'massive_aoe',
        description: 'Devastating explosion of dark energy',
      },
    ],
    immunities: ['burn', 'poison', 'fear', 'charm'],
    resistances: { [ElementType.Fire]: 0.0, [ElementType.Dark]: 0.2, [ElementType.Physical]: 0.5 },
    weaknesses: { [ElementType.Light]: 1.5, [ElementType.Water]: 1.3 },
    drops: [
      { itemId: 'demon_horn', chance: 0.9, minQuantity: 2, maxQuantity: 4 },
      { itemId: 'hellfire_core', chance: 0.5, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'demon_lord_armor', chance: 0.2, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'sword_of_damnation', chance: 0.15, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 50, maxQuantity: 100 },
      { itemId: 'abyssal_fragment', chance: 0.4, minQuantity: 1, maxQuantity: 2 },
    ],
    experienceReward: 2000,
    goldReward: { min: 500, max: 1000 },
    minLevel: 40,
    maxLevel: 60,
    spawnAreas: ['abyssal_gate', 'demon_realm'],
    spawnTime: 3600,
  },
];

// ============================================================================
// ENEMY TEMPLATES - SECRET BOSSES (End-Game Content)
// ============================================================================
// These are hidden superbosses that require exploration to find.
// Each is tucked away in obscure locations and drops overpowered loot.

const secretBossEnemies: EnemyTemplate[] = [
  {
    id: 'omega_slime',
    name: 'The Omega Slime',
    description: 'The ultimate evolution of slimes, hidden deep within a secret cave. Its gelatinous form pulses with ancient power and condensed slime essence. Only the most dedicated explorers will find this hidden master of all slimes.',
    rank: EnemyRank.WorldBoss,
    sprite: 'enemy_omega_slime',
    portrait: 'portrait_omega_slime',
    colorTint: 0x9b30ff,
    size: { width: 64, height: 56 },
    baseStats: {
      health: 3500,
      mana: 200,
      strength: 60,
      vitality: 80,
      intelligence: 40,
      agility: 25,
      luck: 20,
      speed: 30,
    },
    attackDamage: 90,
    attackSpeed: 0.9,
    attackRange: 45,
    aggroRange: 200,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Slime Apocalypse',
        cooldown: 12,
        range: 150,
        damage: 70,
        effect: 'spawn_elite_minions',
        description: 'Spawns elite slimes of all colors',
      },
      {
        name: 'Omega Slam',
        cooldown: 6,
        range: 50,
        damage: 120,
        effect: 'knockback_stun',
        description: 'Devastating body slam that stuns',
      },
      {
        name: 'Acid Rain',
        cooldown: 10,
        range: 180,
        damage: 50,
        element: ElementType.Water,
        effect: 'corrosion',
        description: 'Rains corrosive slime from above',
      },
    ],
    resistances: { [ElementType.Physical]: 0.5, [ElementType.Water]: 0.2, [ElementType.Ice]: 0.5 },
    weaknesses: { [ElementType.Fire]: 1.4 },
    drops: [
      { itemId: 'omega_slime_core', chance: 1.0, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'royal_slime_gel', chance: 1.0, minQuantity: 5, maxQuantity: 10 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 100, maxQuantity: 200 },
    ],
    experienceReward: 5000,
    goldReward: { min: 800, max: 1500 },
    minLevel: 45,
    maxLevel: 99,
    spawnAreas: ['secret_slime_cave'],
    spawnTime: 7200,
  },
  {
    id: 'ancient_dragon_wyrm',
    name: 'Ancient Dragon Wyrm',
    description: 'A colossal primordial dragon hidden in the deepest dungeon. This ancient wyrm has slumbered for millennia, and its awakening spells doom for the unprepared. Its scales are harder than diamond and its flames burn with the heat of the earth\'s core.',
    rank: EnemyRank.WorldBoss,
    sprite: 'enemy_ancient_dragon',
    portrait: 'portrait_ancient_dragon',
    colorTint: 0xff3300,
    size: { width: 80, height: 64 },
    baseStats: {
      health: 5000,
      mana: 300,
      strength: 90,
      vitality: 100,
      intelligence: 60,
      agility: 30,
      luck: 25,
      speed: 25,
    },
    attackDamage: 130,
    attackSpeed: 0.7,
    attackRange: 70,
    aggroRange: 250,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Dragon God\'s Breath',
        cooldown: 10,
        range: 200,
        damage: 150,
        element: ElementType.Fire,
        effect: 'burn_melting',
        description: 'Devastating fire breath that melts armor',
      },
      {
        name: 'Wing Storm',
        cooldown: 15,
        range: 180,
        damage: 80,
        effect: 'massive_knockback',
        description: 'Creates hurricane-force winds',
      },
      {
        name: 'Ancient Roar',
        cooldown: 20,
        range: 250,
        effect: 'fear_aura',
        description: 'Inflicts fear on all enemies',
      },
      {
        name: 'Dragon\'s Judgment',
        cooldown: 25,
        range: 150,
        damage: 200,
        element: ElementType.Fire,
        effect: 'meteor_strike',
        description: 'Calls down meteors from above',
      },
    ],
    immunities: ['burn', 'fear'],
    resistances: { [ElementType.Fire]: 0.0, [ElementType.Physical]: 0.4, [ElementType.Earth]: 0.3 },
    weaknesses: { [ElementType.Ice]: 1.3, [ElementType.Water]: 1.2 },
    drops: [
      { itemId: 'dragon_god_scale', chance: 1.0, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'dragon_gods_wrath', chance: 0.5, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'dragon_god_scales', chance: 0.4, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 150, maxQuantity: 300 },
    ],
    experienceReward: 8000,
    goldReward: { min: 1200, max: 2500 },
    minLevel: 55,
    maxLevel: 99,
    spawnAreas: ['deepest_dungeon'],
    spawnTime: 10800,
  },
  {
    id: 'void_behemoth',
    name: 'Void Behemoth',
    description: 'A reality-warping monstrosity hidden within a void dimension. This entity exists partially outside of reality, making it difficult to perceive and even harder to wound. It consumes matter and magic alike, growing stronger with each victim.',
    rank: EnemyRank.WorldBoss,
    sprite: 'enemy_void_behemoth',
    portrait: 'portrait_void_behemoth',
    colorTint: 0x4b0082,
    size: { width: 72, height: 60 },
    baseStats: {
      health: 4200,
      mana: 400,
      strength: 75,
      vitality: 90,
      intelligence: 85,
      agility: 20,
      luck: 30,
      speed: 20,
    },
    attackDamage: 100,
    attackSpeed: 0.8,
    attackRange: 55,
    aggroRange: 220,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Reality Tear',
        cooldown: 12,
        range: 160,
        damage: 120,
        element: ElementType.Dark,
        effect: 'teleport_damage',
        description: 'Tears reality, damaging across dimensions',
      },
      {
        name: 'Void Consumption',
        cooldown: 15,
        range: 100,
        damage: 80,
        effect: 'life_drain_heavy',
        description: 'Consumes enemy life force',
      },
      {
        name: 'Dimensional Shift',
        cooldown: 18,
        range: 0,
        effect: 'intangible_buff',
        duration: 5,
        description: 'Becomes immune to damage briefly',
      },
      {
        name: 'Void Collapse',
        cooldown: 30,
        range: 200,
        damage: 180,
        element: ElementType.Dark,
        effect: 'black_hole',
        description: 'Creates a void vortex that pulls enemies in',
      },
    ],
    immunities: ['charm', 'fear', 'bleed'],
    resistances: { [ElementType.Dark]: 0.0, [ElementType.Physical]: 0.5, [ElementType.Lightning]: 0.3 },
    weaknesses: { [ElementType.Light]: 1.8 },
    drops: [
      { itemId: 'void_heart', chance: 1.0, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'blade_of_infinity', chance: 0.45, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'void_emperor_plate', chance: 0.35, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'void_crystal', chance: 0.8, minQuantity: 3, maxQuantity: 6 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 120, maxQuantity: 240 },
    ],
    experienceReward: 6500,
    goldReward: { min: 1000, max: 2000 },
    minLevel: 50,
    maxLevel: 99,
    spawnAreas: ['void_dimension'],
    spawnTime: 9000,
  },
  {
    id: 'primordial_titan',
    name: 'Primordial Titan',
    description: 'An earth-shattering giant of immense proportions, hidden within ancient ruins predating recorded history. The strongest of all secret bosses, this titan wields the raw power of creation itself. Its footsteps cause earthquakes and its fists can shatter mountains.',
    rank: EnemyRank.WorldBoss,
    sprite: 'enemy_primordial_titan',
    portrait: 'portrait_primordial_titan',
    colorTint: 0x8b4513,
    size: { width: 96, height: 80 },
    baseStats: {
      health: 6000,
      mana: 150,
      strength: 120,
      vitality: 120,
      intelligence: 30,
      agility: 15,
      luck: 20,
      speed: 15,
    },
    attackDamage: 160,
    attackSpeed: 0.6,
    attackRange: 80,
    aggroRange: 280,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Earth Shatter',
        cooldown: 10,
        range: 200,
        damage: 180,
        element: ElementType.Earth,
        effect: 'earthquake_stun',
        description: 'Slams the ground, causing massive shockwave',
      },
      {
        name: 'Mountain Crusher',
        cooldown: 15,
        range: 80,
        damage: 250,
        effect: 'armor_break',
        description: 'Devastating punch that breaks armor',
      },
      {
        name: 'Titan\'s Stomp',
        cooldown: 8,
        range: 120,
        damage: 100,
        effect: 'knockback_aoe',
        description: 'Stomps creating radial shockwave',
      },
      {
        name: 'Primordial Rage',
        cooldown: 30,
        range: 0,
        effect: 'damage_buff_massive',
        duration: 20,
        description: 'Increases attack power drastically',
      },
    ],
    immunities: ['stun', 'knockback', 'bleed'],
    resistances: { [ElementType.Earth]: 0.0, [ElementType.Physical]: 0.3, [ElementType.Fire]: 0.5 },
    weaknesses: { [ElementType.Wind]: 1.5, [ElementType.Water]: 1.3 },
    drops: [
      { itemId: 'titans_core', chance: 1.0, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'titan_crusher', chance: 0.4, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'titans_eternal_bulwark', chance: 0.35, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 200, maxQuantity: 400 },
    ],
    experienceReward: 10000,
    goldReward: { min: 1500, max: 3000 },
    minLevel: 60,
    maxLevel: 99,
    spawnAreas: ['ancient_ruins_secret'],
    spawnTime: 14400,
  },
  {
    id: 'ethereal_phoenix',
    name: 'Ethereal Phoenix',
    description: 'A majestic phoenix hidden high in a sky temple, embodying the cycle of rebirth. This divine creature cannot be truly killed through normal means - it will resurrect itself mid-battle, requiring hunters to defeat it multiple times in a single encounter.',
    rank: EnemyRank.WorldBoss,
    sprite: 'enemy_ethereal_phoenix',
    portrait: 'portrait_ethereal_phoenix',
    colorTint: 0xffd700,
    size: { width: 56, height: 48 },
    baseStats: {
      health: 2800,
      mana: 350,
      strength: 35,
      vitality: 50,
      intelligence: 90,
      agility: 50,
      luck: 40,
      speed: 60,
    },
    attackDamage: 70,
    attackSpeed: 1.1,
    attackRange: 60,
    aggroRange: 180,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Rebirth Flames',
        cooldown: 60,
        range: 0,
        effect: 'full_heal_resurrect',
        description: 'When defeated, resurrects with full health once',
      },
      {
        name: 'Eternal Flame',
        cooldown: 8,
        range: 140,
        damage: 100,
        element: ElementType.Fire,
        effect: 'burn_eternal',
        description: 'Sacred flames that burn eternally',
      },
      {
        name: 'Solar Beam',
        cooldown: 12,
        range: 200,
        damage: 140,
        element: ElementType.Light,
        effect: 'pierce',
        description: 'Beam of concentrated solar energy',
      },
      {
        name: 'Phoenix Dive',
        cooldown: 10,
        range: 180,
        damage: 90,
        effect: 'dive_bomb',
        description: 'Dives from above with burning impact',
      },
    ],
    immunities: ['burn', 'fear'],
    resistances: { [ElementType.Fire]: 0.0, [ElementType.Light]: 0.2, [ElementType.Wind]: 0.5 },
    weaknesses: { [ElementType.Water]: 1.5, [ElementType.Ice]: 1.4 },
    drops: [
      { itemId: 'eternal_flame', chance: 1.0, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'phoenix_rebirth_staff', chance: 0.5, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'phoenix_rebirth_robes', chance: 0.4, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'phoenix_feather', chance: 0.9, minQuantity: 3, maxQuantity: 6 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 80, maxQuantity: 160 },
    ],
    experienceReward: 4000,
    goldReward: { min: 600, max: 1200 },
    minLevel: 40,
    maxLevel: 99,
    spawnAreas: ['sky_temple_hidden'],
    spawnTime: 6000,
  },
  {
    id: 'abyssal_leviathan',
    name: 'Abyssal Leviathan',
    description: 'A massive sea monster lurking in the deepest ocean trench, where light has never reached. This ancient creature has devoured countless sailors and ships over the millennia. Its gaze can paralyze with fear and its tentacles can crush even the mightiest vessels.',
    rank: EnemyRank.WorldBoss,
    sprite: 'enemy_abyssal_leviathan',
    portrait: 'portrait_abyssal_leviathan',
    colorTint: 0x191970,
    size: { width: 88, height: 56 },
    baseStats: {
      health: 3800,
      mana: 250,
      strength: 85,
      vitality: 75,
      intelligence: 50,
      agility: 35,
      luck: 25,
      speed: 28,
    },
    attackDamage: 95,
    attackSpeed: 0.85,
    attackRange: 70,
    aggroRange: 240,
    behavior: BehaviorType.Boss,
    abilities: [
      {
        name: 'Tentacle Crush',
        cooldown: 8,
        range: 90,
        damage: 130,
        effect: 'constrict',
        description: 'Crushes enemy with massive tentacle',
      },
      {
        name: 'Abyssal Gaze',
        cooldown: 15,
        range: 150,
        damage: 60,
        effect: 'paralyze_fear',
        description: 'Paralyzing gaze that instills terror',
      },
      {
        name: 'Whirlpool',
        cooldown: 18,
        range: 200,
        damage: 80,
        element: ElementType.Water,
        effect: 'pull_drown',
        description: 'Creates whirlpool that pulls enemies in',
      },
      {
        name: 'Ink Cloud',
        cooldown: 12,
        range: 180,
        damage: 40,
        effect: 'blind_poison',
        description: 'Obscures vision and poisons',
      },
    ],
    immunities: ['poison', 'bleed'],
    resistances: { [ElementType.Water]: 0.0, [ElementType.Dark]: 0.3, [ElementType.Ice]: 0.5 },
    weaknesses: { [ElementType.Lightning]: 1.5, [ElementType.Light]: 1.3 },
    drops: [
      { itemId: 'leviathans_eye', chance: 1.0, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'abyssal_trident', chance: 0.45, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'abyssal_depths_armor', chance: 0.35, minQuantity: 1, maxQuantity: 1 },
      { itemId: 'kraken_tentacle', chance: 0.8, minQuantity: 2, maxQuantity: 5 },
      { itemId: 'gold_pile', chance: 1.0, minQuantity: 100, maxQuantity: 220 },
    ],
    experienceReward: 5500,
    goldReward: { min: 900, max: 1800 },
    minLevel: 45,
    maxLevel: 99,
    spawnAreas: ['deepest_ocean_trench'],
    spawnTime: 8100,
  },
];

// ============================================================================
// ENEMY REGISTRY
// ============================================================================

/**
 * All enemy templates indexed by ID
 */
export const ENEMY_TEMPLATES: Record<string, EnemyTemplate> = {
  // Slimes
  ...Object.fromEntries(slimeEnemies.map(e => [e.id, e])),
  // Goblins
  ...Object.fromEntries(goblinEnemies.map(e => [e.id, e])),
  // Undead
  ...Object.fromEntries(undeadEnemies.map(e => [e.id, e])),
  // Beasts
  ...Object.fromEntries(beastEnemies.map(e => [e.id, e])),
  // Elementals
  ...Object.fromEntries(elementalEnemies.map(e => [e.id, e])),
  // Bosses
  ...Object.fromEntries(bossEnemies.map(e => [e.id, e])),
  // Secret Bosses
  ...Object.fromEntries(secretBossEnemies.map(e => [e.id, e])),
};

/**
 * All enemy templates as an array
 */
export const ALL_ENEMIES: EnemyTemplate[] = [
  ...slimeEnemies,
  ...goblinEnemies,
  ...undeadEnemies,
  ...beastEnemies,
  ...elementalEnemies,
  ...bossEnemies,
  ...secretBossEnemies,
];

// ============================================================================
// ENEMY GROUPS
// ============================================================================

export const ENEMY_GROUPS: Record<string, EnemyGroup> = {
  slime_pack: {
    id: 'slime_pack',
    name: 'Slime Pack',
    description: 'A group of slimes bouncing together',
    enemies: [
      { templateId: 'green_slime', count: 4, level: 1 },
      { templateId: 'blue_slime', count: 2, level: 2 },
    ],
    spawnPattern: 'cluster',
  },
  goblin_patrol: {
    id: 'goblin_patrol',
    name: 'Goblin Patrol',
    description: 'A small goblin scouting party',
    enemies: [
      { templateId: 'goblin_scout', count: 2, level: 2 },
      { templateId: 'goblin_warrior', count: 1, level: 3 },
    ],
    spawnPattern: 'line',
  },
  goblin_raiding_party: {
    id: 'goblin_raiding_party',
    name: 'Goblin Raiding Party',
    description: 'A dangerous group of goblins',
    enemies: [
      { templateId: 'goblin_warrior', count: 3, level: 5 },
      { templateId: 'goblin_archer', count: 2, level: 5 },
      { templateId: 'goblin_shaman', count: 1, level: 6 },
    ],
    spawnPattern: 'formation',
    formationSpacing: 30,
  },
  wolf_pack: {
    id: 'wolf_pack',
    name: 'Wolf Pack',
    description: 'A pack of hunting wolves',
    enemies: [
      { templateId: 'wolf', count: 4, level: 3 },
      { templateId: 'dire_wolf', count: 1, level: 5 },
    ],
    spawnPattern: 'cluster',
  },
  skeleton_squad: {
    id: 'skeleton_squad',
    name: 'Skeleton Squad',
    description: 'Undead soldiers rising together',
    enemies: [
      { templateId: 'skeleton', count: 3, level: 5 },
      { templateId: 'skeleton_archer', count: 2, level: 5 },
    ],
    spawnPattern: 'formation',
    formationSpacing: 25,
  },
  lich_entourage: {
    id: 'lich_entourage',
    name: 'Lich\'s Entourage',
    description: 'The Lich and its skeletal servants',
    enemies: [
      { templateId: 'lich', count: 1, level: 25 },
      { templateId: 'skeleton', count: 4, level: 20 },
      { templateId: 'ghost', count: 2, level: 22 },
    ],
    spawnPattern: 'circle',
  },
  elemental_trio: {
    id: 'elemental_trio',
    name: 'Elemental Trio',
    description: 'Fire, Ice, and Lightning elementals',
    enemies: [
      { itemId: 'fire_spirit' as any, count: 1, level: 10 },
      { templateId: 'ice_elemental', count: 1, level: 12 },
      { templateId: 'lightning_wisp', count: 1, level: 11 },
    ],
    spawnPattern: 'triangle',
  } as unknown as EnemyGroup,
  spider_nest: {
    id: 'spider_nest',
    name: 'Spider Nest',
    description: 'A nest of giant spiders',
    enemies: [
      { templateId: 'giant_spider', count: 5, level: 6 },
    ],
    spawnPattern: 'random',
  },
  forest_defenders: {
    id: 'forest_defenders',
    name: 'Forest Defenders',
    description: 'Creatures protecting their territory',
    enemies: [
      { templateId: 'bear', count: 2, level: 8 },
      { templateId: 'wolf', count: 3, level: 6 },
    ],
    spawnPattern: 'cluster',
  },
};

// Fix the elemental_trio entry
ENEMY_GROUPS.elemental_trio = {
  id: 'elemental_trio',
  name: 'Elemental Trio',
  description: 'Fire, Ice, and Lightning elementals',
  enemies: [
    { templateId: 'fire_spirit', count: 1, level: 10 },
    { templateId: 'ice_elemental', count: 1, level: 12 },
    { templateId: 'lightning_wisp', count: 1, level: 11 },
  ],
  spawnPattern: 'circle',
};

// ============================================================================
// SPAWN AREAS CONFIGURATION
// ============================================================================

export const SPAWN_AREAS: Record<string, {
  name: string;
  description: string;
  minLevel: number;
  maxLevel: number;
  enemyIds: string[];
  maxEnemies: number;
  respawnRate: number;
}> = {
  forest_path: {
    name: 'Forest Path',
    description: 'A path through the forest with moderate danger',
    minLevel: 1,
    maxLevel: 10,
    enemyIds: ['green_slime', 'goblin_scout', 'wolf', 'goblin_warrior', 'bear'],
    maxEnemies: 8,
    respawnRate: 30,
  },
  hidden_cave: {
    name: 'Hidden Cave',
    description: 'A dark cave filled with undead',
    minLevel: 10,
    maxLevel: 30,
    enemyIds: ['skeleton', 'skeleton_archer', 'zombie', 'ghost', 'giant_spider', 'lich'],
    maxEnemies: 12,
    respawnRate: 45,
  },
  town_outside: {
    name: 'Town Outskirts',
    description: 'Peaceful area with no enemies',
    minLevel: 1,
    maxLevel: 1,
    enemyIds: [],
    maxEnemies: 0,
    respawnRate: 0,
  },
  goblin_camp: {
    name: 'Goblin Camp',
    description: 'A goblin encampment',
    minLevel: 3,
    maxLevel: 15,
    enemyIds: ['goblin_scout', 'goblin_warrior', 'goblin_archer', 'goblin_shaman'],
    maxEnemies: 10,
    respawnRate: 35,
  },
  graveyard: {
    name: 'Graveyard',
    description: 'Haunted burial grounds',
    minLevel: 5,
    maxLevel: 20,
    enemyIds: ['skeleton', 'skeleton_archer', 'zombie', 'ghost'],
    maxEnemies: 10,
    respawnRate: 40,
  },
  volcano_foot: {
    name: 'Volcano Foot',
    description: 'Hot area with fire creatures',
    minLevel: 15,
    maxLevel: 35,
    enemyIds: ['red_slime', 'fire_spirit', 'dragon_whelp'],
    maxEnemies: 8,
    respawnRate: 50,
  },
  frozen_peaks: {
    name: 'Frozen Peaks',
    description: 'Cold mountain area',
    minLevel: 18,
    maxLevel: 38,
    enemyIds: ['ice_elemental', 'dire_wolf'],
    maxEnemies: 6,
    respawnRate: 55,
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get an enemy template by ID
 */
export function getEnemyTemplate(id: string): EnemyTemplate | undefined {
  return ENEMY_TEMPLATES[id];
}

/**
 * Get all enemies matching a specific rank
 */
export function getEnemiesByRank(rank: EnemyRank): EnemyTemplate[] {
  return ALL_ENEMIES.filter(enemy => enemy.rank === rank);
}

/**
 * Get all enemies that can spawn in a specific area
 */
export function getEnemiesByArea(areaId: string): EnemyTemplate[] {
  return ALL_ENEMIES.filter(enemy => enemy.spawnAreas.includes(areaId));
}

/**
 * Get enemies filtered by minimum and maximum level
 */
export function getEnemiesByLevelRange(minLevel: number, maxLevel: number): EnemyTemplate[] {
  return ALL_ENEMIES.filter(enemy => 
    enemy.minLevel <= maxLevel && enemy.maxLevel >= minLevel
  );
}

/**
 * Get a random enemy template for a specific area and level
 */
export function getRandomEnemyForArea(areaId: string, level: number): EnemyTemplate | undefined {
  const area = SPAWN_AREAS[areaId];
  if (!area || area.enemyIds.length === 0) return undefined;
  
  const eligibleEnemies = area.enemyIds
    .map(id => ENEMY_TEMPLATES[id])
    .filter(e => e && level >= e.minLevel && level <= e.maxLevel);
  
  if (eligibleEnemies.length === 0) return undefined;
  
  return eligibleEnemies[Math.floor(Math.random() * eligibleEnemies.length)];
}

/**
 * Calculate enemy stats scaled to a specific level
 */
export function calculateEnemyStats(template: EnemyTemplate, level: number): CalculatedStats {
  // Calculate level multiplier (exponential scaling)
  const levelMult = 1 + (level - 1) * 0.15 + Math.pow(level - 1, 1.8) * 0.02;
  
  // Rank multipliers for stat scaling
  const rankMult: Record<EnemyRank, number> = {
    [EnemyRank.Minion]: 0.7,
    [EnemyRank.Regular]: 1.0,
    [EnemyRank.Elite]: 1.5,
    [EnemyRank.Boss]: 2.5,
    [EnemyRank.WorldBoss]: 4.0,
  };
  
  const mult = levelMult * (rankMult[template.rank] || 1.0);
  
  return {
    health: Math.floor(template.baseStats.health * mult),
    mana: Math.floor((template.baseStats.mana || 0) * mult),
    strength: Math.floor(template.baseStats.strength * mult),
    vitality: Math.floor(template.baseStats.vitality * mult),
    intelligence: Math.floor(template.baseStats.intelligence * mult),
    agility: Math.floor(template.baseStats.agility * mult),
    luck: Math.floor(template.baseStats.luck * mult),
    speed: template.baseStats.speed * (1 + (level - 1) * 0.02),
    attackDamage: Math.floor(template.attackDamage * mult),
  };
}

/**
 * Get random drops from an enemy template
 */
export function getRandomDrops(template: EnemyTemplate): Array<{ itemId: string; quantity: number }> {
  const drops: Array<{ itemId: string; quantity: number }> = [];
  
  for (const drop of template.drops) {
    if (Math.random() < drop.chance) {
      const minQty = drop.minQuantity ?? 1;
      const maxQty = drop.maxQuantity ?? minQty;
      const quantity = Math.floor(Math.random() * (maxQty - minQty + 1)) + minQty;
      drops.push({ itemId: drop.itemId, quantity });
    }
  }
  
  return drops;
}

/**
 * Calculate experience reward scaled by level difference
 */
export function calculateExperienceReward(
  template: EnemyTemplate, 
  enemyLevel: number, 
  playerLevel: number
): number {
  let exp = template.experienceReward;
  
  // Scale by enemy level
  const levelMult = 1 + (enemyLevel - 1) * 0.1;
  exp = Math.floor(exp * levelMult);
  
  // Reduce if player is higher level
  const levelDiff = playerLevel - enemyLevel;
  if (levelDiff > 5) {
    exp = Math.floor(exp * Math.max(0.1, 1 - (levelDiff - 5) * 0.1));
  }
  
  return Math.max(1, exp);
}

/**
 * Calculate gold reward
 */
export function calculateGoldReward(template: EnemyTemplate): number {
  const { min, max } = template.goldReward;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Create an enemy entity from a template
 */
export function createEnemyFromTemplate(
  world: IWorld,
  templateId: string,
  level: number,
  position: { x: number; y: number; z?: number }
): number | undefined {
  const template = getEnemyTemplate(templateId);
  if (!template) {
    console.warn(`Enemy template not found: ${templateId}`);
    return undefined;
  }
  
  // Clamp level to template range
  const clampedLevel = Math.max(template.minLevel, Math.min(template.maxLevel, level));
  
  // Calculate scaled stats
  const stats = calculateEnemyStats(template, clampedLevel);
  
  // Create entity
  const eid = addEntity(world);
  
  // Add Position component
  addComponent(world, Position, eid);
  Position.x[eid] = position.x;
  Position.y[eid] = position.y;
  Position.z[eid] = position.z ?? 0;
  
  // Add Velocity component
  addComponent(world, Velocity, eid);
  Velocity.x[eid] = 0;
  Velocity.y[eid] = 0;
  
  // Add Sprite component
  addComponent(world, Sprite, eid);
  Sprite.textureId[eid] = 0; // Template sprite ID would be resolved here
  Sprite.width[eid] = template.size.width;
  Sprite.height[eid] = template.size.height;
  Sprite.tint[eid] = template.colorTint ?? 0xffffff;
  Sprite.layer[eid] = 3; // Enemy layer
  Sprite.anchorX[eid] = 0.5; // Center anchor
  Sprite.anchorY[eid] = 0.5;
  
  // Add Collider component
  addComponent(world, Collider, eid);
  Collider.type[eid] = 1; // Box collider
  Collider.width[eid] = template.size.width * 0.8;
  Collider.height[eid] = template.size.height * 0.8;
  Collider.layer[eid] = COLLISION_LAYER.ENEMY;
  Collider.mask[eid] = COLLISION_LAYER.PLAYER | COLLISION_LAYER.OBSTACLE;
  
  // Add Health component
  addComponent(world, Health, eid);
  setHealth(eid, stats.health, stats.health);
  
  // Add Stats component
  addComponent(world, Stats, eid);
  Stats.level[eid] = clampedLevel;
  Stats.strength[eid] = stats.strength;
  Stats.vitality[eid] = stats.vitality;
  Stats.intelligence[eid] = stats.intelligence;
  Stats.agility[eid] = stats.agility;
  Stats.luck[eid] = stats.luck;
  Stats.speed[eid] = stats.speed;
  Stats.attack[eid] = stats.strength * 2;
  Stats.defense[eid] = stats.vitality;
  Stats.magicAttack[eid] = stats.intelligence * 2;
  Stats.magicDefense[eid] = stats.intelligence;
  
  // Add Combat component
  addComponent(world, Combat, eid);
  Combat.attackDamage[eid] = stats.attackDamage;
  // Attack speed is used by AI system, stored in Combat for reference
  Combat.attackCooldown[eid] = 1 / template.attackSpeed;
  Combat.attackRange[eid] = template.attackRange;
  Combat.attackCooldown[eid] = 0;
  Combat.isAttacking[eid] = 0;
  Combat.facing[eid] = 2; // Face down by default
  
  // Add AI component
  addComponent(world, AI, eid);
  initEnemyAI(eid, template.behavior, {
    aggroRange: template.aggroRange,
    attackRange: template.attackRange,
  });
  
  return eid;
}

/**
 * Spawn an enemy group
 */
export function spawnEnemyGroup(
  world: IWorld,
  groupId: string,
  centerPosition: { x: number; y: number }
): number[] {
  const group = ENEMY_GROUPS[groupId];
  if (!group) {
    console.warn(`Enemy group not found: ${groupId}`);
    return [];
  }
  
  const spawnedIds: number[] = [];
  let spawnIndex = 0;
  
  for (const entry of group.enemies) {
    for (let i = 0; i < entry.count; i++) {
      const position = calculateSpawnPosition(
        centerPosition,
        group.spawnPattern,
        spawnIndex,
        entry.count,
        group.formationSpacing ?? 30
      );
      
      const eid = createEnemyFromTemplate(world, entry.templateId, entry.level, position);
      if (eid !== undefined) {
        spawnedIds.push(eid);
      }
      spawnIndex++;
    }
  }
  
  return spawnedIds;
}

/**
 * Calculate spawn position based on pattern
 */
function calculateSpawnPosition(
  center: { x: number; y: number },
  pattern: string,
  index: number,
  total: number,
  spacing: number
): { x: number; y: number; z: number } {
  switch (pattern) {
    case 'cluster':
      // Random positions near center
      const clusterAngle = Math.random() * Math.PI * 2;
      const clusterDist = Math.random() * spacing;
      return {
        x: center.x + Math.cos(clusterAngle) * clusterDist,
        y: center.y + Math.sin(clusterAngle) * clusterDist,
        z: 0,
      };
      
    case 'line':
      // Line formation
      const lineOffset = (index - (total - 1) / 2) * spacing;
      return {
        x: center.x + lineOffset,
        y: center.y,
        z: 0,
      };
      
    case 'circle':
      // Circle around center
      const circleAngle = (index / total) * Math.PI * 2;
      return {
        x: center.x + Math.cos(circleAngle) * spacing,
        y: center.y + Math.sin(circleAngle) * spacing,
        z: 0,
      };
      
    case 'formation':
      // Grid formation
      const cols = Math.ceil(Math.sqrt(total));
      const col = index % cols;
      const row = Math.floor(index / cols);
      const formOffsetX = (col - (cols - 1) / 2) * spacing;
      const formOffsetY = (row - (Math.ceil(total / cols) - 1) / 2) * spacing;
      return {
        x: center.x + formOffsetX,
        y: center.y + formOffsetY,
        z: 0,
      };
      
    case 'random':
    default:
      // Random position in area
      const randomAngle = Math.random() * Math.PI * 2;
      const randomDist = Math.random() * spacing * 2;
      return {
        x: center.x + Math.cos(randomAngle) * randomDist,
        y: center.y + Math.sin(randomAngle) * randomDist,
        z: 0,
      };
  }
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validate all enemy templates have required fields
 */
export function validateEnemyTemplates(): string[] {
  const errors: string[] = [];
  
  for (const enemy of ALL_ENEMIES) {
    if (!enemy.id) errors.push(`Enemy missing id`);
    if (!enemy.name) errors.push(`${enemy.id}: missing name`);
    if (!enemy.sprite) errors.push(`${enemy.id}: missing sprite`);
    if (enemy.size.width <= 0 || enemy.size.height <= 0) {
      errors.push(`${enemy.id}: invalid size`);
    }
    if (enemy.drops.some(d => d.chance < 0 || d.chance > 1)) {
      errors.push(`${enemy.id}: invalid drop chance`);
    }
  }
  
  return errors;
}

// Run validation on module load (dev only)
if (typeof window !== 'undefined' && process?.env?.NODE_ENV === 'development') {
  const errors = validateEnemyTemplates();
  if (errors.length > 0) {
    console.warn('Enemy template validation errors:', errors);
  }
}
