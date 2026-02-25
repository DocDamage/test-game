/**
 * Item Definitions
 * 
 * Contains all item data for the Action RPG including weapons, armor,
 * accessories, consumables, materials, and key items.
 */

import { ElementType } from '../core/ecs/components/hitbox';

// ============================================================================
// Enums
// ============================================================================

export enum ItemType {
  Weapon = 'weapon',
  Armor = 'armor',
  Helmet = 'helmet',
  Accessory = 'accessory',
  Consumable = 'consumable',
  Material = 'material',
  KeyItem = 'keyItem',
  SpellTome = 'spellTome',
}

export enum ItemRarity {
  Common = 'common',
  Uncommon = 'uncommon',
  Rare = 'rare',
  Epic = 'epic',
  Legendary = 'legendary',
}

export enum WeaponType {
  Sword = 'sword',
  Axe = 'axe',
  Spear = 'spear',
  Staff = 'staff',
  Bow = 'bow',
  Dagger = 'dagger',
}

export enum ArmorWeight {
  Light = 'light',
  Medium = 'medium',
  Heavy = 'heavy',
}

export enum MaterialCategory {
  Metal = 'metal',
  Wood = 'wood',
  Cloth = 'cloth',
  Gem = 'gem',
  Herb = 'herb',
  Monster = 'monster',
}

// Stat types for accessories and effects
export enum StatType {
  Strength = 'strength',
  Vitality = 'vitality',
  Intelligence = 'intelligence',
  Wisdom = 'wisdom',
  Agility = 'agility',
  Luck = 'luck',
  MaxHp = 'maxHp',
  MaxMp = 'maxMp',
  Attack = 'attack',
  Defense = 'defense',
  MagicAttack = 'magicAttack',
  MagicDefense = 'magicDefense',
  Speed = 'speed',
  CritChance = 'critChance',
  CritDamage = 'critDamage',
  FireResist = 'fireResist',
  IceResist = 'iceResist',
  LightningResist = 'lightningResist',
}

// ============================================================================
// Base Interfaces
// ============================================================================

export interface Item {
  id: string;
  name: string;
  description: string;
  type: ItemType;
  rarity: ItemRarity;
  icon: string;
  stackable: boolean;
  maxStack: number;
  value: number; // Sell price
  levelRequirement?: number;
}

// ============================================================================
// Equipment Interfaces
// ============================================================================

export interface Weapon extends Item {
  type: ItemType.Weapon;
  weaponType: WeaponType;
  damage: number;
  attackSpeed: number;
  range: number;
  element?: ElementType;
  specialEffect?: string;
}

export interface Armor extends Item {
  type: ItemType.Armor | ItemType.Helmet;
  defense: number;
  magicDefense: number;
  weight: ArmorWeight;
}

export interface Accessory extends Item {
  type: ItemType.Accessory;
  statBonuses: Partial<Record<StatType, number>>;
  specialEffect?: string;
}

// ============================================================================
// Other Item Interfaces
// ============================================================================

export interface Consumable extends Item {
  type: ItemType.Consumable;
  effect: {
    type: 'heal' | 'mana' | 'buff' | 'cure';
    value: number;
    duration?: number;
    stat?: StatType;
  };
  specialEffect?: string;
}

export interface Material extends Item {
  type: ItemType.Material;
  category: MaterialCategory;
}

export interface KeyItem extends Item {
  type: ItemType.KeyItem;
  questRelated?: string;
}

export interface SpellTome extends Item {
  type: ItemType.SpellTome;
  spellId: string;
  mpCost: number;
}

// Union type for all items
export type AnyItem = Weapon | Armor | Accessory | Consumable | Material | KeyItem | SpellTome;

// ============================================================================
// WEAPONS
// ============================================================================

export const WEAPONS: Weapon[] = [
  // Common Weapons
  {
    id: 'rusty_sword',
    name: 'Rusty Sword',
    description: 'An old, worn sword. Better than nothing.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Common,
    icon: 'weapon/rusty_sword',
    stackable: false,
    maxStack: 1,
    value: 10,
    weaponType: WeaponType.Sword,
    damage: 8,
    attackSpeed: 1.0,
    range: 40,
  },
  {
    id: 'iron_sword',
    name: 'Iron Sword',
    description: 'A standard iron sword. Reliable and sturdy.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Common,
    icon: 'weapon/iron_sword',
    stackable: false,
    maxStack: 1,
    value: 50,
    levelRequirement: 3,
    weaponType: WeaponType.Sword,
    damage: 15,
    attackSpeed: 1.0,
    range: 42,
  },
  {
    id: 'wooden_staff',
    name: 'Wooden Staff',
    description: 'A simple wooden staff for novice mages.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Common,
    icon: 'weapon/wooden_staff',
    stackable: false,
    maxStack: 1,
    value: 25,
    weaponType: WeaponType.Staff,
    damage: 6,
    attackSpeed: 0.9,
    range: 60,
  },
  {
    id: 'short_bow',
    name: 'Short Bow',
    description: 'A compact bow suitable for hunting.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Common,
    icon: 'weapon/short_bow',
    stackable: false,
    maxStack: 1,
    value: 35,
    levelRequirement: 2,
    weaponType: WeaponType.Bow,
    damage: 12,
    attackSpeed: 0.8,
    range: 180,
  },
  {
    id: 'iron_dagger',
    name: 'Iron Dagger',
    description: 'A quick dagger for swift strikes.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Common,
    icon: 'weapon/iron_dagger',
    stackable: false,
    maxStack: 1,
    value: 30,
    weaponType: WeaponType.Dagger,
    damage: 10,
    attackSpeed: 1.5,
    range: 30,
  },

  // Uncommon Weapons
  {
    id: 'steel_longsword',
    name: 'Steel Longsword',
    description: 'A well-crafted steel blade with excellent balance.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Uncommon,
    icon: 'weapon/steel_longsword',
    stackable: false,
    maxStack: 1,
    value: 150,
    levelRequirement: 8,
    weaponType: WeaponType.Sword,
    damage: 28,
    attackSpeed: 1.0,
    range: 45,
  },
  {
    id: 'silver_rapier',
    name: 'Silver Rapier',
    description: 'An elegant blade made of silver. Effective against undead.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Uncommon,
    icon: 'weapon/silver_rapier',
    stackable: false,
    maxStack: 1,
    value: 200,
    levelRequirement: 10,
    weaponType: WeaponType.Sword,
    damage: 22,
    attackSpeed: 1.3,
    range: 48,
    specialEffect: 'Bonus damage to undead',
  },
  {
    id: 'longbow',
    name: 'Longbow',
    description: 'A powerful bow with excellent range.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Uncommon,
    icon: 'weapon/longbow',
    stackable: false,
    maxStack: 1,
    value: 120,
    levelRequirement: 6,
    weaponType: WeaponType.Bow,
    damage: 22,
    attackSpeed: 0.75,
    range: 220,
  },
  {
    id: 'battle_axe',
    name: 'Battle Axe',
    description: 'A heavy axe that deals devastating damage.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Uncommon,
    icon: 'weapon/battle_axe',
    stackable: false,
    maxStack: 1,
    value: 140,
    levelRequirement: 7,
    weaponType: WeaponType.Axe,
    damage: 35,
    attackSpeed: 0.7,
    range: 45,
  },

  // Rare Weapons
  {
    id: 'flame_blade',
    name: 'Flame Blade',
    description: 'A sword enchanted with eternal fire.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Rare,
    icon: 'weapon/flame_blade',
    stackable: false,
    maxStack: 1,
    value: 500,
    levelRequirement: 15,
    weaponType: WeaponType.Sword,
    damage: 35,
    attackSpeed: 1.0,
    range: 45,
    element: ElementType.Fire,
    specialEffect: 'Applies burn on hit',
  },
  {
    id: 'frost_axe',
    name: 'Frost Axe',
    description: 'An axe forged in the heart of a glacier.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Rare,
    icon: 'weapon/frost_axe',
    stackable: false,
    maxStack: 1,
    value: 550,
    levelRequirement: 16,
    weaponType: WeaponType.Axe,
    damage: 42,
    attackSpeed: 0.8,
    range: 48,
    element: ElementType.Ice,
    specialEffect: 'Slows enemies on hit',
  },
  {
    id: 'lightning_spear',
    name: 'Lightning Spear',
    description: 'A spear that crackles with electrical energy.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Rare,
    icon: 'weapon/lightning_spear',
    stackable: false,
    maxStack: 1,
    value: 520,
    levelRequirement: 15,
    weaponType: WeaponType.Spear,
    damage: 38,
    attackSpeed: 1.1,
    range: 55,
    element: ElementType.Lightning,
    specialEffect: 'Chance to stun on hit',
  },
  {
    id: 'crystal_staff',
    name: 'Crystal Staff',
    description: 'A staff made of pure magical crystal.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Rare,
    icon: 'weapon/crystal_staff',
    stackable: false,
    maxStack: 1,
    value: 480,
    levelRequirement: 14,
    weaponType: WeaponType.Staff,
    damage: 30,
    attackSpeed: 0.9,
    range: 70,
    specialEffect: 'Increases spell damage by 15%',
  },
  {
    id: 'eagle_eye',
    name: 'Eagle Eye',
    description: 'A legendary bow used by master archers.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Rare,
    icon: 'weapon/eagle_eye',
    stackable: false,
    maxStack: 1,
    value: 600,
    levelRequirement: 18,
    weaponType: WeaponType.Bow,
    damage: 35,
    attackSpeed: 0.9,
    range: 280,
    specialEffect: 'Increased critical chance',
  },

  // Epic Weapons
  {
    id: 'dragon_slayer',
    name: 'Dragon Slayer',
    description: 'A massive sword forged to defeat dragons.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Epic,
    icon: 'weapon/dragon_slayer',
    stackable: false,
    maxStack: 1,
    value: 2500,
    levelRequirement: 30,
    weaponType: WeaponType.Sword,
    damage: 75,
    attackSpeed: 0.9,
    range: 50,
    element: ElementType.Fire,
    specialEffect: 'Massive damage to dragons and large creatures',
  },
  {
    id: 'archmage_staff',
    name: 'Archmage Staff',
    description: 'The staff of a legendary archmage. Channels immense power.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Epic,
    icon: 'weapon/archmage_staff',
    stackable: false,
    maxStack: 1,
    value: 2400,
    levelRequirement: 30,
    weaponType: WeaponType.Staff,
    damage: 55,
    attackSpeed: 1.0,
    range: 80,
    element: ElementType.Light,
    specialEffect: 'Reduces spell MP cost by 25%',
  },

  // Legendary Weapons
  {
    id: 'excalibur',
    name: 'Excalibur',
    description: 'The legendary sword of kings. Only the worthy may wield it.',
    type: ItemType.Weapon,
    rarity: ItemRarity.Legendary,
    icon: 'weapon/excalibur',
    stackable: false,
    maxStack: 1,
    value: 10000,
    levelRequirement: 50,
    weaponType: WeaponType.Sword,
    damage: 120,
    attackSpeed: 1.2,
    range: 55,
    element: ElementType.Light,
    specialEffect: 'Holy damage, heals wielder on hit',
  },
];

// ============================================================================
// ARMOR
// ============================================================================

export const ARMORS: Armor[] = [
  // Light Armor (Body)
  {
    id: 'cloth_tunic',
    name: 'Cloth Tunic',
    description: 'Simple cloth armor offering minimal protection.',
    type: ItemType.Armor,
    rarity: ItemRarity.Common,
    icon: 'armor/cloth_tunic',
    stackable: false,
    maxStack: 1,
    value: 15,
    defense: 3,
    magicDefense: 5,
    weight: ArmorWeight.Light,
  },
  {
    id: 'leather_armor',
    name: 'Leather Armor',
    description: 'Armor made of hardened leather.',
    type: ItemType.Armor,
    rarity: ItemRarity.Common,
    icon: 'armor/leather_armor',
    stackable: false,
    maxStack: 1,
    value: 60,
    levelRequirement: 4,
    defense: 8,
    magicDefense: 6,
    weight: ArmorWeight.Light,
  },
  {
    id: 'studded_leather',
    name: 'Studded Leather',
    description: 'Leather armor reinforced with metal studs.',
    type: ItemType.Armor,
    rarity: ItemRarity.Uncommon,
    icon: 'armor/studded_leather',
    stackable: false,
    maxStack: 1,
    value: 180,
    levelRequirement: 10,
    defense: 15,
    magicDefense: 10,
    weight: ArmorWeight.Medium,
  },

  // Medium Armor
  {
    id: 'chain_mail',
    name: 'Chain Mail',
    description: 'Armor made of interlocking metal rings.',
    type: ItemType.Armor,
    rarity: ItemRarity.Uncommon,
    icon: 'armor/chain_mail',
    stackable: false,
    maxStack: 1,
    value: 220,
    levelRequirement: 12,
    defense: 22,
    magicDefense: 8,
    weight: ArmorWeight.Medium,
  },

  // Heavy Armor
  {
    id: 'iron_plate',
    name: 'Iron Plate',
    description: 'Heavy plate armor offering excellent protection.',
    type: ItemType.Armor,
    rarity: ItemRarity.Common,
    icon: 'armor/iron_plate',
    stackable: false,
    maxStack: 1,
    value: 120,
    levelRequirement: 8,
    defense: 28,
    magicDefense: 5,
    weight: ArmorWeight.Heavy,
  },
  {
    id: 'steel_armor',
    name: 'Steel Armor',
    description: 'High-quality steel plate armor.',
    type: ItemType.Armor,
    rarity: ItemRarity.Uncommon,
    icon: 'armor/steel_armor',
    stackable: false,
    maxStack: 1,
    value: 350,
    levelRequirement: 15,
    defense: 38,
    magicDefense: 10,
    weight: ArmorWeight.Heavy,
  },

  // Rare+ Armor
  {
    id: 'silver_armor',
    name: 'Silver Armor',
    description: 'Armor made of blessed silver. Protects against undead.',
    type: ItemType.Armor,
    rarity: ItemRarity.Rare,
    icon: 'armor/silver_armor',
    stackable: false,
    maxStack: 1,
    value: 800,
    levelRequirement: 20,
    defense: 45,
    magicDefense: 25,
    weight: ArmorWeight.Medium,
  },
  {
    id: 'dragon_scale',
    name: 'Dragon Scale Armor',
    description: 'Armor crafted from the scales of an ancient dragon.',
    type: ItemType.Armor,
    rarity: ItemRarity.Epic,
    icon: 'armor/dragon_scale',
    stackable: false,
    maxStack: 1,
    value: 3500,
    levelRequirement: 35,
    defense: 80,
    magicDefense: 50,
    weight: ArmorWeight.Medium,
  },

  // Helmets
  {
    id: 'cloth_cap',
    name: 'Cloth Cap',
    description: 'A simple cloth cap.',
    type: ItemType.Helmet,
    rarity: ItemRarity.Common,
    icon: 'armor/cloth_cap',
    stackable: false,
    maxStack: 1,
    value: 10,
    defense: 1,
    magicDefense: 2,
    weight: ArmorWeight.Light,
  },
  {
    id: 'leather_helm',
    name: 'Leather Helm',
    description: 'A helm made of hardened leather.',
    type: ItemType.Helmet,
    rarity: ItemRarity.Common,
    icon: 'armor/leather_helm',
    stackable: false,
    maxStack: 1,
    value: 40,
    levelRequirement: 3,
    defense: 4,
    magicDefense: 3,
    weight: ArmorWeight.Light,
  },
  {
    id: 'iron_helmet',
    name: 'Iron Helmet',
    description: 'A sturdy iron helmet.',
    type: ItemType.Helmet,
    rarity: ItemRarity.Common,
    icon: 'armor/iron_helmet',
    stackable: false,
    maxStack: 1,
    value: 80,
    levelRequirement: 6,
    defense: 8,
    magicDefense: 3,
    weight: ArmorWeight.Heavy,
  },
  {
    id: 'crown_of_wisdom',
    name: 'Crown of Wisdom',
    description: 'A magical crown that enhances mental faculties.',
    type: ItemType.Helmet,
    rarity: ItemRarity.Rare,
    icon: 'armor/crown_of_wisdom',
    stackable: false,
    maxStack: 1,
    value: 600,
    levelRequirement: 18,
    defense: 10,
    magicDefense: 30,
    weight: ArmorWeight.Light,
  },
  {
    id: 'dragon_helm',
    name: 'Dragon Helm',
    description: 'A fearsome helm made from dragon bones.',
    type: ItemType.Helmet,
    rarity: ItemRarity.Epic,
    icon: 'armor/dragon_helm',
    stackable: false,
    maxStack: 1,
    value: 2500,
    levelRequirement: 35,
    defense: 35,
    magicDefense: 20,
    weight: ArmorWeight.Heavy,
  },
];

// ============================================================================
// ACCESSORIES
// ============================================================================

export const ACCESSORIES: Accessory[] = [
  // Stat Rings
  {
    id: 'health_ring',
    name: 'Health Ring',
    description: 'A ring that enhances vitality.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Common,
    icon: 'accessory/health_ring',
    stackable: false,
    maxStack: 1,
    value: 100,
    levelRequirement: 5,
    statBonuses: { [StatType.MaxHp]: 20 },
  },
  {
    id: 'mana_ring',
    name: 'Mana Ring',
    description: 'A ring that enhances magical reserves.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Common,
    icon: 'accessory/mana_ring',
    stackable: false,
    maxStack: 1,
    value: 100,
    levelRequirement: 5,
    statBonuses: { [StatType.MaxMp]: 10 },
  },
  {
    id: 'strength_band',
    name: 'Strength Band',
    description: 'A band that enhances physical power.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Uncommon,
    icon: 'accessory/strength_band',
    stackable: false,
    maxStack: 1,
    value: 250,
    levelRequirement: 10,
    statBonuses: { [StatType.Strength]: 2 },
  },
  {
    id: 'agility_boots',
    name: 'Agility Boots',
    description: 'Lightweight boots that enhance movement.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Uncommon,
    icon: 'accessory/agility_boots',
    stackable: false,
    maxStack: 1,
    value: 250,
    levelRequirement: 10,
    statBonuses: { [StatType.Agility]: 2 },
  },
  {
    id: 'amulet_of_protection',
    name: 'Amulet of Protection',
    description: 'An amulet that increases defense.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Uncommon,
    icon: 'accessory/amulet_protection',
    stackable: false,
    maxStack: 1,
    value: 300,
    levelRequirement: 12,
    statBonuses: { [StatType.Defense]: 5 },
  },
  {
    id: 'lucky_coin',
    name: 'Lucky Coin',
    description: 'A coin that brings good fortune.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Uncommon,
    icon: 'accessory/lucky_coin',
    stackable: false,
    maxStack: 1,
    value: 200,
    levelRequirement: 8,
    statBonuses: { [StatType.Luck]: 2 },
  },

  // Resistance Rings
  {
    id: 'fire_resistance_ring',
    name: 'Fire Resistance Ring',
    description: 'A ring that protects against fire.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Uncommon,
    icon: 'accessory/fire_ring',
    stackable: false,
    maxStack: 1,
    value: 280,
    levelRequirement: 12,
    statBonuses: { [StatType.FireResist]: 20 },
    specialEffect: 'Reduces fire damage by 20%',
  },
  {
    id: 'ice_resistance_ring',
    name: 'Ice Resistance Ring',
    description: 'A ring that protects against ice and cold.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Uncommon,
    icon: 'accessory/ice_ring',
    stackable: false,
    maxStack: 1,
    value: 280,
    levelRequirement: 12,
    statBonuses: { [StatType.IceResist]: 20 },
    specialEffect: 'Reduces ice damage by 20%',
  },
  {
    id: 'lightning_resistance_ring',
    name: 'Lightning Resistance Ring',
    description: 'A ring that protects against lightning.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Uncommon,
    icon: 'accessory/lightning_ring',
    stackable: false,
    maxStack: 1,
    value: 280,
    levelRequirement: 12,
    statBonuses: { [StatType.LightningResist]: 20 },
    specialEffect: 'Reduces lightning damage by 20%',
  },

  // Rare+ Accessories
  {
    id: 'ring_of_power',
    name: 'Ring of Power',
    description: 'A powerful ring that enhances all stats.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Rare,
    icon: 'accessory/ring_power',
    stackable: false,
    maxStack: 1,
    value: 1000,
    levelRequirement: 25,
    statBonuses: {
      [StatType.Strength]: 3,
      [StatType.Vitality]: 3,
      [StatType.Intelligence]: 3,
      [StatType.Wisdom]: 3,
      [StatType.Agility]: 3,
    },
  },
  {
    id: 'mystic_amulet',
    name: 'Mystic Amulet',
    description: 'An ancient amulet of immense power.',
    type: ItemType.Accessory,
    rarity: ItemRarity.Epic,
    icon: 'accessory/mystic_amulet',
    stackable: false,
    maxStack: 1,
    value: 4000,
    levelRequirement: 40,
    statBonuses: {
      [StatType.MaxHp]: 50,
      [StatType.MaxMp]: 30,
      [StatType.MagicAttack]: 10,
      [StatType.MagicDefense]: 15,
    },
    specialEffect: 'Regenerates MP over time',
  },
];

// ============================================================================
// CONSUMABLES
// ============================================================================

export const CONSUMABLES: Consumable[] = [
  // Health Potions
  {
    id: 'small_health_potion',
    name: 'Small Health Potion',
    description: 'A small potion that restores health.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Common,
    icon: 'consumable/hp_small',
    stackable: true,
    maxStack: 99,
    value: 15,
    effect: { type: 'heal', value: 25 },
  },
  {
    id: 'health_potion',
    name: 'Health Potion',
    description: 'A standard potion that restores health.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Common,
    icon: 'consumable/hp_medium',
    stackable: true,
    maxStack: 99,
    value: 40,
    levelRequirement: 5,
    effect: { type: 'heal', value: 50 },
  },
  {
    id: 'large_health_potion',
    name: 'Large Health Potion',
    description: 'A large potion that restores significant health.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Uncommon,
    icon: 'consumable/hp_large',
    stackable: true,
    maxStack: 99,
    value: 100,
    levelRequirement: 15,
    effect: { type: 'heal', value: 100 },
  },

  // Mana Potions
  {
    id: 'small_mana_potion',
    name: 'Small Mana Potion',
    description: 'A small potion that restores mana.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Common,
    icon: 'consumable/mp_small',
    stackable: true,
    maxStack: 99,
    value: 20,
    effect: { type: 'mana', value: 20 },
  },
  {
    id: 'mana_potion',
    name: 'Mana Potion',
    description: 'A standard potion that restores mana.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Common,
    icon: 'consumable/mp_medium',
    stackable: true,
    maxStack: 99,
    value: 50,
    levelRequirement: 5,
    effect: { type: 'mana', value: 40 },
  },
  {
    id: 'large_mana_potion',
    name: 'Large Mana Potion',
    description: 'A large potion that restores significant mana.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Uncommon,
    icon: 'consumable/mp_large',
    stackable: true,
    maxStack: 99,
    value: 120,
    levelRequirement: 15,
    effect: { type: 'mana', value: 80 },
  },

  // Special Potions
  {
    id: 'elixir',
    name: 'Elixir',
    description: 'A powerful concoction that restores both health and mana.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Rare,
    icon: 'consumable/elixir',
    stackable: true,
    maxStack: 50,
    value: 300,
    levelRequirement: 20,
    effect: { type: 'heal', value: 100 }, // Combined effect handled by usage logic
    specialEffect: 'Also restores 50 MP',
  },
  {
    id: 'antidote',
    name: 'Antidote',
    description: 'Cures poison and other toxins.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Common,
    icon: 'consumable/antidote',
    stackable: true,
    maxStack: 50,
    value: 25,
    effect: { type: 'cure', value: 0 },
  },
  {
    id: 'phoenix_feather',
    name: 'Phoenix Feather',
    description: 'A mystical feather that can revive the fallen.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Epic,
    icon: 'consumable/phoenix_feather',
    stackable: true,
    maxStack: 10,
    value: 2000,
    levelRequirement: 30,
    effect: { type: 'heal', value: 50 },
    specialEffect: 'Revives with 50% HP',
  },

  // Buff Potions
  {
    id: 'strength_potion',
    name: 'Strength Potion',
    description: 'Temporarily increases strength.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Uncommon,
    icon: 'consumable/str_potion',
    stackable: true,
    maxStack: 50,
    value: 150,
    levelRequirement: 10,
    effect: { type: 'buff', value: 5, duration: 60, stat: StatType.Strength },
  },
  {
    id: 'speed_potion',
    name: 'Speed Potion',
    description: 'Temporarily increases movement speed.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Uncommon,
    icon: 'consumable/spd_potion',
    stackable: true,
    maxStack: 50,
    value: 150,
    levelRequirement: 10,
    effect: { type: 'buff', value: 20, duration: 60, stat: StatType.Speed },
  },
  {
    id: 'defense_potion',
    name: 'Defense Potion',
    description: 'Temporarily increases defense.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Uncommon,
    icon: 'consumable/def_potion',
    stackable: true,
    maxStack: 50,
    value: 150,
    levelRequirement: 10,
    effect: { type: 'buff', value: 10, duration: 60, stat: StatType.Defense },
  },
  {
    id: 'magic_potion',
    name: 'Magic Potion',
    description: 'Temporarily increases magic attack.',
    type: ItemType.Consumable,
    rarity: ItemRarity.Uncommon,
    icon: 'consumable/mag_potion',
    stackable: true,
    maxStack: 50,
    value: 150,
    levelRequirement: 10,
    effect: { type: 'buff', value: 10, duration: 60, stat: StatType.MagicAttack },
  },
];

// ============================================================================
// MATERIALS
// ============================================================================

export const MATERIALS: Material[] = [
  // Metals
  {
    id: 'iron_ore',
    name: 'Iron Ore',
    description: 'Raw iron ore. Can be smelted into ingots.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/iron_ore',
    stackable: true,
    maxStack: 99,
    value: 5,
    category: MaterialCategory.Metal,
  },
  {
    id: 'iron_ingot',
    name: 'Iron Ingot',
    description: 'A refined iron ingot. Used for crafting.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/iron_ingot',
    stackable: true,
    maxStack: 99,
    value: 20,
    category: MaterialCategory.Metal,
  },
  {
    id: 'steel_ingot',
    name: 'Steel Ingot',
    description: 'A strong steel ingot. Used for crafting better equipment.',
    type: ItemType.Material,
    rarity: ItemRarity.Uncommon,
    icon: 'material/steel_ingot',
    stackable: true,
    maxStack: 99,
    value: 50,
    category: MaterialCategory.Metal,
  },
  {
    id: 'silver_ore',
    name: 'Silver Ore',
    description: 'Raw silver ore. Valuable and useful for crafting.',
    type: ItemType.Material,
    rarity: ItemRarity.Uncommon,
    icon: 'material/silver_ore',
    stackable: true,
    maxStack: 99,
    value: 30,
    category: MaterialCategory.Metal,
  },
  {
    id: 'gold_ore',
    name: 'Gold Ore',
    description: 'Raw gold ore. Very valuable.',
    type: ItemType.Material,
    rarity: ItemRarity.Uncommon,
    icon: 'material/gold_ore',
    stackable: true,
    maxStack: 99,
    value: 50,
    category: MaterialCategory.Metal,
  },
  {
    id: 'mythril',
    name: 'Mythril',
    description: 'A legendary metal lighter than steel but stronger.',
    type: ItemType.Material,
    rarity: ItemRarity.Rare,
    icon: 'material/mythril',
    stackable: true,
    maxStack: 50,
    value: 200,
    category: MaterialCategory.Metal,
  },

  // Leather/Hide
  {
    id: 'leather_scrap',
    name: 'Leather Scrap',
    description: 'A small piece of leather.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/leather_scrap',
    stackable: true,
    maxStack: 99,
    value: 3,
    category: MaterialCategory.Cloth,
  },
  {
    id: 'tough_leather',
    name: 'Tough Leather',
    description: 'High-quality durable leather.',
    type: ItemType.Material,
    rarity: ItemRarity.Uncommon,
    icon: 'material/tough_leather',
    stackable: true,
    maxStack: 99,
    value: 25,
    category: MaterialCategory.Cloth,
  },
  {
    id: 'dragon_hide',
    name: 'Dragon Hide',
    description: 'The nearly indestructible hide of a dragon.',
    type: ItemType.Material,
    rarity: ItemRarity.Epic,
    icon: 'material/dragon_hide',
    stackable: true,
    maxStack: 10,
    value: 1500,
    category: MaterialCategory.Cloth,
  },

  // Cloth/Fabric
  {
    id: 'cloth',
    name: 'Cloth',
    description: 'Simple woven cloth.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/cloth',
    stackable: true,
    maxStack: 99,
    value: 2,
    category: MaterialCategory.Cloth,
  },
  {
    id: 'silk',
    name: 'Silk',
    description: 'Fine silk fabric.',
    type: ItemType.Material,
    rarity: ItemRarity.Uncommon,
    icon: 'material/silk',
    stackable: true,
    maxStack: 99,
    value: 40,
    category: MaterialCategory.Cloth,
  },
  {
    id: 'moonthread',
    name: 'Moonthread',
    description: 'Magical thread spun under the full moon.',
    type: ItemType.Material,
    rarity: ItemRarity.Rare,
    icon: 'material/moonthread',
    stackable: true,
    maxStack: 50,
    value: 150,
    category: MaterialCategory.Cloth,
  },

  // Wood
  {
    id: 'oak_wood',
    name: 'Oak Wood',
    description: 'Sturdy oak wood.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/oak_wood',
    stackable: true,
    maxStack: 99,
    value: 5,
    category: MaterialCategory.Wood,
  },
  {
    id: 'yew_wood',
    name: 'Yew Wood',
    description: 'Flexible wood perfect for bows.',
    type: ItemType.Material,
    rarity: ItemRarity.Uncommon,
    icon: 'material/yew_wood',
    stackable: true,
    maxStack: 99,
    value: 30,
    category: MaterialCategory.Wood,
  },

  // Gems
  {
    id: 'ruby',
    name: 'Ruby',
    description: 'A precious red gem.',
    type: ItemType.Material,
    rarity: ItemRarity.Rare,
    icon: 'material/ruby',
    stackable: true,
    maxStack: 50,
    value: 300,
    category: MaterialCategory.Gem,
  },
  {
    id: 'sapphire',
    name: 'Sapphire',
    description: 'A precious blue gem.',
    type: ItemType.Material,
    rarity: ItemRarity.Rare,
    icon: 'material/sapphire',
    stackable: true,
    maxStack: 50,
    value: 300,
    category: MaterialCategory.Gem,
  },
  {
    id: 'emerald',
    name: 'Emerald',
    description: 'A precious green gem.',
    type: ItemType.Material,
    rarity: ItemRarity.Rare,
    icon: 'material/emerald',
    stackable: true,
    maxStack: 50,
    value: 300,
    category: MaterialCategory.Gem,
  },
  {
    id: 'diamond',
    name: 'Diamond',
    description: 'An extremely valuable clear gem.',
    type: ItemType.Material,
    rarity: ItemRarity.Epic,
    icon: 'material/diamond',
    stackable: true,
    maxStack: 20,
    value: 1000,
    category: MaterialCategory.Gem,
  },

  // Herbs
  {
    id: 'red_herb',
    name: 'Red Herb',
    description: 'A medicinal herb with healing properties.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/red_herb',
    stackable: true,
    maxStack: 99,
    value: 5,
    category: MaterialCategory.Herb,
  },
  {
    id: 'blue_herb',
    name: 'Blue Herb',
    description: 'A magical herb that restores mana.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/blue_herb',
    stackable: true,
    maxStack: 99,
    value: 8,
    category: MaterialCategory.Herb,
  },
  {
    id: 'green_herb',
    name: 'Green Herb',
    description: 'A common herb used in many potions.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/green_herb',
    stackable: true,
    maxStack: 99,
    value: 3,
    category: MaterialCategory.Herb,
  },
  {
    id: 'moonflower',
    name: 'Moonflower',
    description: 'A rare flower that blooms only at night.',
    type: ItemType.Material,
    rarity: ItemRarity.Rare,
    icon: 'material/moonflower',
    stackable: true,
    maxStack: 50,
    value: 100,
    category: MaterialCategory.Herb,
  },

  // Monster Parts
  {
    id: 'goblin_tooth',
    name: 'Goblin Tooth',
    description: 'A tooth from a goblin. Used in crafting.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/goblin_tooth',
    stackable: true,
    maxStack: 99,
    value: 5,
    category: MaterialCategory.Monster,
  },
  {
    id: 'wolf_fang',
    name: 'Wolf Fang',
    description: 'A sharp fang from a wolf.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/wolf_fang',
    stackable: true,
    maxStack: 99,
    value: 8,
    category: MaterialCategory.Monster,
  },
  {
    id: 'slime_gel',
    name: 'Slime Gel',
    description: 'A glob of slime gel. Surprisingly useful.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/slime_gel',
    stackable: true,
    maxStack: 99,
    value: 3,
    category: MaterialCategory.Monster,
  },
  {
    id: 'bat_wing',
    name: 'Bat Wing',
    description: 'A wing from a giant bat.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/bat_wing',
    stackable: true,
    maxStack: 99,
    value: 6,
    category: MaterialCategory.Monster,
  },
  {
    id: 'bone_fragment',
    name: 'Bone Fragment',
    description: 'A piece of bone from an undead creature.',
    type: ItemType.Material,
    rarity: ItemRarity.Common,
    icon: 'material/bone_fragment',
    stackable: true,
    maxStack: 99,
    value: 4,
    category: MaterialCategory.Monster,
  },
  {
    id: 'dragon_scale_fragment',
    name: 'Dragon Scale Fragment',
    description: 'A small piece of a dragon scale.',
    type: ItemType.Material,
    rarity: ItemRarity.Epic,
    icon: 'material/dragon_scale_fragment',
    stackable: true,
    maxStack: 20,
    value: 800,
    category: MaterialCategory.Monster,
  },
];

// ============================================================================
// KEY ITEMS
// ============================================================================

export const KEY_ITEMS: KeyItem[] = [
  {
    id: 'village_key',
    name: 'Village Key',
    description: 'A key that opens doors in the village.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Common,
    icon: 'key/village_key',
    stackable: false,
    maxStack: 1,
    value: 0,
  },
  {
    id: 'dungeon_key',
    name: 'Dungeon Key',
    description: 'A rusty key found in the old dungeon.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Common,
    icon: 'key/dungeon_key',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'The Old Dungeon',
  },
  {
    id: 'boss_key',
    name: 'Boss Key',
    description: 'An ominous key that opens the boss chamber.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Uncommon,
    icon: 'key/boss_key',
    stackable: false,
    maxStack: 1,
    value: 0,
  },
  {
    id: 'ancient_tablet',
    name: 'Ancient Tablet',
    description: 'A stone tablet covered in mysterious runes.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Rare,
    icon: 'key/ancient_tablet',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'Secrets of the Ancients',
  },
  {
    id: 'royal_seal',
    name: 'Royal Seal',
    description: 'The official seal of the royal family.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Rare,
    icon: 'key/royal_seal',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'The Royal Mission',
  },
  {
    id: 'letter_to_elder',
    name: 'Letter to Elder',
    description: 'A sealed letter addressed to the village elder.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Common,
    icon: 'key/sealed_letter',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'Delivery Request',
  },
  {
    id: 'delivery_package',
    name: 'Delivery Package',
    description: 'A package that needs to be delivered.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Common,
    icon: 'key/package',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'Special Delivery',
  },
  {
    id: 'magic_crystal',
    name: 'Magic Crystal',
    description: 'A crystal pulsing with magical energy.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Epic,
    icon: 'key/magic_crystal',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'The Crystal Quest',
  },
  {
    id: 'treasure_map',
    name: 'Treasure Map',
    description: 'A map leading to hidden treasure.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Uncommon,
    icon: 'key/treasure_map',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'Treasure Hunt',
  },
  {
    id: 'broken_amulet',
    name: 'Broken Amulet',
    description: 'A damaged amulet that might be repairable.',
    type: ItemType.KeyItem,
    rarity: ItemRarity.Uncommon,
    icon: 'key/broken_amulet',
    stackable: false,
    maxStack: 1,
    value: 0,
    questRelated: 'The Lost Amulet',
  },
];

// ============================================================================
// ALL ITEMS COLLECTION
// ============================================================================

export const ALL_ITEMS: AnyItem[] = [
  ...WEAPONS,
  ...ARMORS,
  ...ACCESSORIES,
  ...CONSUMABLES,
  ...MATERIALS,
  ...KEY_ITEMS,
];

// Item lookup map for O(1) access
export const ITEM_BY_ID: Map<string, AnyItem> = new Map(
  ALL_ITEMS.map(item => [item.id, item])
);

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get an item by its ID
 */
export function getItem(id: string): AnyItem | undefined {
  return ITEM_BY_ID.get(id);
}

/**
 * Get all items of a specific type
 */
export function getItemsByType(type: ItemType): AnyItem[] {
  return ALL_ITEMS.filter(item => item.type === type);
}

/**
 * Get all items of a specific rarity
 */
export function getItemsByRarity(rarity: ItemRarity): AnyItem[] {
  return ALL_ITEMS.filter(item => item.rarity === rarity);
}

/**
 * Check if an item can be equipped by a character of given level
 */
export function canEquip(item: AnyItem, level: number): boolean {
  if (!item.levelRequirement) return true;
  return level >= item.levelRequirement;
}

/**
 * Calculate the power score of an item
 * Higher score = better item
 */
export function calculateItemPower(item: AnyItem): number {
  let power = 0;

  // Base power from rarity
  const rarityMultiplier: Record<ItemRarity, number> = {
    [ItemRarity.Common]: 1,
    [ItemRarity.Uncommon]: 1.5,
    [ItemRarity.Rare]: 2.5,
    [ItemRarity.Epic]: 5,
    [ItemRarity.Legendary]: 10,
  };
  power += rarityMultiplier[item.rarity] * 10;

  // Type-specific calculations
  switch (item.type) {
    case ItemType.Weapon: {
      const weapon = item as Weapon;
      power += weapon.damage * 2;
      power += weapon.attackSpeed * 10;
      power += weapon.range * 0.1;
      if (weapon.element !== undefined) power += 20;
      if (weapon.specialEffect) power += 30;
      break;
    }
    case ItemType.Armor:
    case ItemType.Helmet: {
      const armor = item as Armor;
      power += armor.defense * 1.5;
      power += armor.magicDefense;
      if (armor.weight === ArmorWeight.Heavy) power += 10;
      break;
    }
    case ItemType.Accessory: {
      const accessory = item as Accessory;
      const bonusValues = Object.values(accessory.statBonuses);
      power += bonusValues.reduce((sum, val) => sum + (val || 0), 0) * 2;
      if (accessory.specialEffect) power += 25;
      break;
    }
    case ItemType.Consumable: {
      const consumable = item as Consumable;
      power += consumable.effect.value * 0.5;
      if (consumable.effect.duration) power += consumable.effect.duration * 0.5;
      break;
    }
  }

  // Level requirement bonus
  if (item.levelRequirement) {
    power += item.levelRequirement * 2;
  }

  return Math.floor(power);
}

/**
 * Get starter equipment for new players
 */
export function getStarterEquipment(): { weapon: Weapon; armor: Armor; helmet: Armor } {
  const rustySword = WEAPONS.find(w => w.id === 'rusty_sword')!;
  const clothTunic = ARMORS.find(a => a.id === 'cloth_tunic')!;
  const clothCap = ARMORS.find(a => a.id === 'cloth_cap')!;
  
  return {
    weapon: rustySword,
    armor: clothTunic,
    helmet: clothCap,
  };
}

/**
 * Get starter consumables for new players
 */
export function getStarterConsumables(): Consumable[] {
  const smallHpPotion = CONSUMABLES.find(c => c.id === 'small_health_potion')!;
  return Array(3).fill(smallHpPotion);
}

/**
 * Check if an item is equipment (weapon, armor, helmet, or accessory)
 */
export function isEquipment(item: AnyItem): boolean {
  return [
    ItemType.Weapon,
    ItemType.Armor,
    ItemType.Helmet,
    ItemType.Accessory,
  ].includes(item.type);
}

/**
 * Get the display name with rarity color indicator (for UI)
 */
export function getItemDisplayName(item: AnyItem): string {
  return item.name;
}

/**
 * Get items suitable for a shop at a specific level range
 */
export function getShopItems(playerLevel: number, count: number = 10): AnyItem[] {
  const suitableItems = ALL_ITEMS.filter(item => {
    // Don't include key items in shops
    if (item.type === ItemType.KeyItem) return false;
    
    // Level range: +/- 5 levels from player
    const minLevel = Math.max(1, playerLevel - 5);
    const maxLevel = playerLevel + 5;
    const itemLevel = item.levelRequirement || 1;
    
    return itemLevel >= minLevel && itemLevel <= maxLevel;
  });

  // Shuffle and take requested count
  const shuffled = [...suitableItems].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/**
 * Get the sell value of an item (typically 25-50% of buy value)
 */
export function getSellValue(item: AnyItem): number {
  return Math.floor(item.value * 0.3);
}

/**
 * Get items that can be used for crafting
 */
export function getCraftingMaterials(): Material[] {
  return MATERIALS;
}

/**
 * Get materials by category
 */
export function getMaterialsByCategory(category: MaterialCategory): Material[] {
  return MATERIALS.filter(m => m.category === category);
}

/**
 * Get weapons by type
 */
export function getWeaponsByType(weaponType: WeaponType): Weapon[] {
  return WEAPONS.filter(w => w.weaponType === weaponType);
}

/**
 * Get armor by weight class
 */
export function getArmorByWeight(weight: ArmorWeight): Armor[] {
  return ARMORS.filter(a => a.weight === weight);
}
