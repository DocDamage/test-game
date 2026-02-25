/**
 * Game Balance Configuration
 * 
 * Central configuration for all game balance formulas and constants.
 * This file defines experience curves, stat scaling, damage formulas,
 * and balance constants for the Action RPG.
 */

import { ElementType } from '../core/ecs/components/hitbox';
import { ItemRarity } from './items';

// ============================================================================
// 1. EXPERIENCE CURVES
// ============================================================================

/**
 * Experience curve parameters for levels 1-99
 */
export const EXPERIENCE_CURVE = {
  base: 100,        // Base XP for level 2
  exponent: 1.5,    // Exponential growth factor
  linear: 50,       // Linear growth component
  softCap: 50,      // Level where scaling changes
  hardCap: 99,      // Maximum level
} as const;

/**
 * Pre-calculated experience table (levels 1-99)
 * EXPERIENCE_TABLE[level - 1] = XP needed to reach that level from previous
 */
export const EXPERIENCE_TABLE: number[] = (() => {
  const table: number[] = [0]; // Level 1 requires 0 XP
  
  for (let level = 2; level <= 99; level++) {
    let xp: number;
    
    if (level <= 20) {
      // Early game: quadratic growth for smooth onboarding
      xp = Math.floor(
        EXPERIENCE_CURVE.base * Math.pow(level - 1, 1.8) + 
        EXPERIENCE_CURVE.linear * (level - 1)
      );
    } else if (level <= 50) {
      // Mid game: increased exponential growth
      const base = EXPERIENCE_CURVE.base * Math.pow(20, 1.8);
      xp = Math.floor(base * Math.pow(1.15, level - 20));
    } else {
      // Late game: steeper curve for endgame grind
      const base50 = EXPERIENCE_CURVE.base * Math.pow(20, 1.8) * Math.pow(1.15, 30);
      xp = Math.floor(base50 * Math.pow(1.25, level - 50));
    }
    
    table.push(xp);
  }
  
  return table;
})();

/**
 * Calculate total XP needed to reach a specific level from level 1
 */
export function getTotalExperienceForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level > EXPERIENCE_CURVE.hardCap) {
    throw new Error(`Level ${level} exceeds maximum level ${EXPERIENCE_CURVE.hardCap}`);
  }
  
  return EXPERIENCE_TABLE.slice(0, level).reduce((sum, xp) => sum + xp, 0);
}

/**
 * Calculate XP needed to level up from current level
 */
export function getExperienceForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level > EXPERIENCE_CURVE.hardCap) return 0;
  return EXPERIENCE_TABLE[level - 1] || 0;
}

/**
 * Calculate XP reward from defeating an enemy
 * Applies level difference penalty to prevent grinding low-level enemies
 */
export function getEnemyExperienceReward(
  enemyLevel: number,
  playerLevel: number,
  baseExp: number = 10
): number {
  const levelDiff = enemyLevel - playerLevel;
  let multiplier = 1.0;
  
  // Level difference penalties/bonuses
  if (levelDiff >= 5) {
    // Fighting much higher level enemies: bonus XP
    multiplier = 1.5 + (levelDiff - 5) * 0.05;
  } else if (levelDiff >= -2) {
    // Fighting enemies around your level: full XP
    multiplier = 1.0 + levelDiff * 0.05;
  } else if (levelDiff >= -5) {
    // Fighting slightly lower level enemies: reduced XP
    multiplier = 0.7 + (levelDiff + 2) * 0.1;
  } else {
    // Fighting much lower level enemies: minimal XP
    multiplier = Math.max(0.1, 0.4 + (levelDiff + 5) * 0.05);
  }
  
  // Level scaling factor
  const levelScaling = 1 + (enemyLevel - 1) * 0.1;
  
  return Math.floor(baseExp * levelScaling * multiplier);
}

// ============================================================================
// 2. STAT PROGRESSION
// ============================================================================

/**
 * Base stat values for new characters
 */
export const BASE_STATS = {
  strength: 5,
  vitality: 5,
  intelligence: 5,
  wisdom: 5,
  agility: 5,
  luck: 5,
} as const;

/**
 * Stat scaling factors per point invested
 */
export const STAT_SCALING = {
  // HP/MP scaling
  hpPerVitality: 10,
  hpPerLevel: 20,
  mpPerWisdom: 5,
  mpPerLevel: 10,
  
  // Offensive scaling
  attackPerStrength: 2,
  magicAttackPerIntelligence: 2,
  
  // Defensive scaling
  defensePerVitality: 1,
  magicDefensePerWisdom: 1,
  
  // Utility scaling
  speedPerAgility: 0.02,
  critChancePerLuck: 0.005,     // 0.5% per luck point
  critDamagePerLuck: 0.01,       // 1% per luck point
  
  // Regeneration scaling
  hpRegenPerVitality: 0.05,      // HP per second
  mpRegenPerWisdom: 0.1,         // MP per second
} as const;

/**
 * Calculate maximum HP based on vitality and level
 */
export function calculateMaxHP(vitality: number, level: number): number {
  const baseHP = 100;
  const vitBonus = vitality * STAT_SCALING.hpPerVitality;
  const levelBonus = (level - 1) * STAT_SCALING.hpPerLevel;
  return Math.floor(baseHP + vitBonus + levelBonus);
}

/**
 * Calculate maximum MP based on wisdom and level
 */
export function calculateMaxMP(wisdom: number, level: number): number {
  const baseMP = 50;
  const wisBonus = wisdom * STAT_SCALING.mpPerWisdom;
  const levelBonus = (level - 1) * STAT_SCALING.mpPerLevel;
  return Math.floor(baseMP + wisBonus + levelBonus);
}

/**
 * Calculate HP regeneration rate (per second)
 */
export function calculateHPRegen(vitality: number): number {
  const baseRegen = 0.5;
  return baseRegen + vitality * STAT_SCALING.hpRegenPerVitality;
}

/**
 * Calculate MP regeneration rate (per second)
 */
export function calculateMPRegen(wisdom: number): number {
  const baseRegen = 0.2;
  return baseRegen + wisdom * STAT_SCALING.mpRegenPerWisdom;
}

/**
 * Calculate attack power (before weapon)
 */
export function calculateBaseAttack(strength: number): number {
  return Math.floor(strength * STAT_SCALING.attackPerStrength);
}

/**
 * Calculate total attack with weapon
 */
export function calculateAttack(strength: number, weaponDamage: number): number {
  const baseAttack = calculateBaseAttack(strength);
  // Weapon damage adds directly, with strength providing a small bonus
  const weaponBonus = weaponDamage * (1 + strength * 0.02);
  return Math.floor(baseAttack + weaponBonus);
}

/**
 * Calculate defense (before armor)
 */
export function calculateBaseDefense(vitality: number): number {
  return Math.floor(vitality * STAT_SCALING.defensePerVitality);
}

/**
 * Calculate total defense with armor
 */
export function calculateDefense(vitality: number, armorDefense: number): number {
  const baseDefense = calculateBaseDefense(vitality);
  // Armor defense adds directly
  return Math.floor(baseDefense + armorDefense);
}

/**
 * Calculate magic attack power
 */
export function calculateMagicAttack(intelligence: number): number {
  return Math.floor(intelligence * STAT_SCALING.magicAttackPerIntelligence);
}

/**
 * Calculate base magic defense
 */
export function calculateBaseMagicDefense(wisdom: number): number {
  return Math.floor(wisdom * STAT_SCALING.magicDefensePerWisdom);
}

/**
 * Calculate total magic defense with armor
 */
export function calculateMagicDefense(wisdom: number, armorMDef: number): number {
  const baseMDef = calculateBaseMagicDefense(wisdom);
  return Math.floor(baseMDef + armorMDef);
}

/**
 * Calculate movement speed
 * @param agility Agility stat
 * @param armorWeight Armor weight penalty (0-1, where 1 is heavy)
 * @returns Speed multiplier
 */
export function calculateSpeed(agility: number, armorWeight: number = 0): number {
  const baseSpeed = 2.0;
  const agilityBonus = agility * STAT_SCALING.speedPerAgility;
  const weightPenalty = Math.max(0, 1 - armorWeight * 0.5);
  return (baseSpeed + agilityBonus) * weightPenalty;
}

/**
 * Calculate critical hit chance (0-1)
 */
export function calculateCritChance(luck: number): number {
  const baseCrit = 0.05; // 5% base crit chance
  const luckBonus = luck * STAT_SCALING.critChancePerLuck;
  return Math.min(0.5, baseCrit + luckBonus); // Cap at 50%
}

/**
 * Calculate critical hit damage multiplier
 */
export function calculateCritDamage(luck: number): number {
  const baseCritDamage = 1.5; // 150% base crit damage
  const luckBonus = luck * STAT_SCALING.critDamagePerLuck;
  return baseCritDamage + luckBonus;
}

// ============================================================================
// 3. DAMAGE FORMULAS
// ============================================================================

/**
 * Damage calculation constants
 */
export const DAMAGE_CONSTANTS = {
  defenseEfficiency: 0.5,      // Defense effectiveness (50%)
  minDamagePercent: 0.1,        // Minimum 10% damage even vs high defense
  varianceRange: 0.1,           // ±10% damage variance
  physicalArmorMult: 1.0,       // Physical damage armor multiplier
  magicArmorMult: 0.8,          // Magic damage armor multiplier
} as const;

/**
 * Calculate physical damage dealt
 * Uses a formula that makes defense valuable but not overwhelming
 */
export function calculatePhysicalDamage(
  _attackerAttack: number,
  attackerStrength: number,
  targetDefense: number,
  weaponDamage: number,
  isCrit: boolean,
  critDamage: number
): number {
  // Calculate total attack
  const totalAttack = calculateAttack(attackerStrength, weaponDamage);
  
  // Defense mitigation: damage reduction = defense / (defense + 100)
  // This gives diminishing returns on high defense
  const defenseFactor = targetDefense / (targetDefense + 100);
  const damageReduction = defenseFactor * DAMAGE_CONSTANTS.defenseEfficiency;
  
  // Base damage with defense applied
  let damage = totalAttack * (1 - damageReduction);
  
  // Ensure minimum damage
  const minDamage = totalAttack * DAMAGE_CONSTANTS.minDamagePercent;
  damage = Math.max(minDamage, damage);
  
  // Apply crit multiplier if critical hit
  if (isCrit) {
    damage *= critDamage;
  }
  
  // Apply variance
  damage = applyDamageVariance(damage);
  
  return Math.max(1, Math.floor(damage));
}

/**
 * Calculate magical damage dealt
 */
export function calculateMagicalDamage(
  casterMagicAttack: number,
  casterIntelligence: number,
  targetMagicDefense: number,
  spellDamage: number,
  element: ElementType,
  targetResistances: Partial<Record<ElementType, number>> = {}
): number {
  // Calculate total magic attack
  const totalMagicAttack = calculateMagicAttack(casterIntelligence) + casterMagicAttack;
  
  // Magic defense mitigation (same formula as physical)
  const mdefFactor = targetMagicDefense / (targetMagicDefense + 100);
  const damageReduction = mdefFactor * DAMAGE_CONSTANTS.defenseEfficiency;
  
  // Base spell damage + magic attack scaling
  let damage = spellDamage + totalMagicAttack * 0.5;
  damage *= (1 - damageReduction);
  
  // Apply elemental resistance
  const resistance = targetResistances[element] || 0;
  damage *= (1 - resistance);
  
  // Apply variance
  damage = applyDamageVariance(damage);
  
  return Math.max(1, Math.floor(damage));
}

/**
 * Apply ±10% damage variance for organic feel
 */
export function applyDamageVariance(damage: number): number {
  const variance = (Math.random() - 0.5) * 2 * DAMAGE_CONSTANTS.varianceRange;
  return damage * (1 + variance);
}

/**
 * Calculate damage reduction percentage from defense
 * Useful for UI display
 */
export function getDamageReductionPercent(defense: number): number {
  const factor = defense / (defense + 100);
  return Math.floor(factor * DAMAGE_CONSTANTS.defenseEfficiency * 100);
}

// ============================================================================
// 4. COMBAT BALANCE
// ============================================================================

/**
 * Combat mechanic constants
 */
export const COMBAT_CONSTANTS = {
  baseHitChance: 1.0,           // 100% base hit chance (action RPG)
  dodgeCap: 0.3,                // Maximum 30% dodge chance
  blockCap: 0.25,               // Maximum 25% block chance
  knockbackResistCap: 0.5,      // Maximum 50% knockback reduction
  invulnerabilityTime: 0.5,     // Seconds of iframes after hit
} as const;

/**
 * Calculate hit chance
 * In action RPGs, this is typically 100% (avoidance is handled by movement)
 */
export function calculateHitChance(
  _attackerAgility: number,
  _targetAgility: number
): number {
  // Most action RPGs have 100% hit chance
  // Dodging is done by player skill (moving out of the way)
  return COMBAT_CONSTANTS.baseHitChance;
}

/**
 * Calculate dodge chance
 * Used for passive dodge mechanics (not primary avoidance method)
 */
export function calculateDodgeChance(agility: number): number {
  // Base 5% dodge, +0.5% per agility point
  const baseDodge = 0.05;
  const agiBonus = agility * 0.005;
  return Math.min(COMBAT_CONSTANTS.dodgeCap, baseDodge + agiBonus);
}

/**
 * Calculate block chance when using a shield
 */
export function calculateBlockChance(vitality: number): number {
  // Base 10% block with shield, +0.5% per vitality
  const baseBlock = 0.1;
  const vitBonus = vitality * 0.005;
  return Math.min(COMBAT_CONSTANTS.blockCap, baseBlock + vitBonus);
}

/**
 * Calculate knockback resistance (0-1 where 1 = no knockback)
 */
export function calculateKnockbackResistance(vitality: number): number {
  // 2% knockback reduction per vitality point
  const resistance = vitality * 0.02;
  return Math.min(COMBAT_CONSTANTS.knockbackResistCap, resistance);
}

// ============================================================================
// 5. EQUIPMENT BALANCE
// ============================================================================

/**
 * Item rarity multipliers for value and power
 */
export const RARITY_MULTIPLIERS: Record<ItemRarity, { value: number; power: number; upgradeMod: number }> = {
  [ItemRarity.Common]: { value: 1.0, power: 1.0, upgradeMod: 1.0 },
  [ItemRarity.Uncommon]: { value: 1.5, power: 1.2, upgradeMod: 1.1 },
  [ItemRarity.Rare]: { value: 2.5, power: 1.5, upgradeMod: 1.2 },
  [ItemRarity.Epic]: { value: 5.0, power: 2.0, upgradeMod: 1.4 },
  [ItemRarity.Legendary]: { value: 10.0, power: 3.0, upgradeMod: 1.8 },
};

/**
 * Item stats interface for value calculation
 */
export interface ItemStats {
  attack?: number;
  defense?: number;
  magicAttack?: number;
  magicDefense?: number;
  maxHp?: number;
  maxMp?: number;
  speed?: number;
  critChance?: number;
  critDamage?: number;
}

/**
 * Calculate item level requirement based on item power
 */
export function calculateItemLevelRequirement(itemPower: number): number {
  // Base level 1, increases every 5 power points
  const level = Math.floor(itemPower / 5) + 1;
  return Math.min(99, Math.max(1, level));
}

/**
 * Calculate item value/gold cost
 */
export function calculateItemValue(
  itemRarity: ItemRarity,
  itemLevel: number,
  stats: ItemStats
): number {
  const rarityMult = RARITY_MULTIPLIERS[itemRarity].value;
  const levelMult = 1 + (itemLevel - 1) * 0.1;
  
  // Calculate stats value
  const statValues = {
    attack: stats.attack || 0,
    defense: stats.defense || 0,
    magicAttack: stats.magicAttack || 0,
    magicDefense: stats.magicDefense || 0,
    maxHp: (stats.maxHp || 0) * 0.5,
    maxMp: (stats.maxMp || 0) * 0.3,
    speed: (stats.speed || 0) * 50,
    critChance: (stats.critChance || 0) * 200,
    critDamage: (stats.critDamage || 0) * 100,
  };
  
  const totalStatValue = Object.values(statValues).reduce((sum, val) => sum + val, 0);
  const baseValue = 10 + totalStatValue * 5;
  
  return Math.floor(baseValue * rarityMult * levelMult);
}

/**
 * Shop pricing constants
 */
export const SHOP_PRICING = {
  buyRatio: 1.0,       // Player buys at full price
  sellRatio: 0.5,      // Player sells at 50% value
  repairCost: 0.1,     // 10% of item value to fully repair
  identifyCost: 0.05,  // 5% of item value to identify
} as const;

/**
 * Calculate buy price for an item
 */
export function calculateBuyPrice(baseValue: number): number {
  return Math.floor(baseValue * SHOP_PRICING.buyRatio);
}

/**
 * Calculate sell price for an item
 */
export function calculateSellPrice(baseValue: number): number {
  return Math.floor(baseValue * SHOP_PRICING.sellRatio);
}

/**
 * Calculate repair cost for damaged item
 * @param baseValue Item base value
 * @param durabilityPercent Current durability (0-1)
 */
export function calculateRepairCost(baseValue: number, durabilityPercent: number): number {
  const damagePercent = 1 - durabilityPercent;
  return Math.floor(baseValue * SHOP_PRICING.repairCost * damagePercent);
}

// ============================================================================
// 6. SPELL BALANCE
// ============================================================================

/**
 * Spell scaling constants
 */
export const SPELL_CONSTANTS = {
  damagePerInt: 0.5,            // Spell damage bonus per intelligence
  costReductionPerInt: 0.01,    // 1% MP cost reduction per intelligence
  cdrPerInt: 0.005,             // 0.5% cooldown reduction per intelligence
  maxCostReduction: 0.5,        // Maximum 50% cost reduction
  maxCdr: 0.5,                  // Maximum 50% cooldown reduction
  levelDamageScale: 0.15,       // 15% damage increase per spell level
  levelCostScale: 0.08,         // 8% cost reduction per spell level
  levelCdrScale: 0.05,          // 5% cooldown reduction per spell level
} as const;

/**
 * Calculate spell MP cost with scaling
 */
export function calculateSpellMPCost(
  baseCost: number,
  spellLevel: number,
  casterIntelligence: number
): number {
  // Spell level reduces cost
  const levelReduction = 1 - (spellLevel - 1) * SPELL_CONSTANTS.levelCostScale;
  
  // Intelligence reduces cost
  const intReduction = 1 - Math.min(
    SPELL_CONSTANTS.maxCostReduction,
    casterIntelligence * SPELL_CONSTANTS.costReductionPerInt
  );
  
  return Math.max(1, Math.floor(baseCost * levelReduction * intReduction));
}

/**
 * Calculate spell damage with scaling
 */
export function calculateSpellDamage(
  baseDamage: number,
  spellLevel: number,
  casterIntelligence: number,
  casterMagicAttack: number
): number {
  // Spell level increases damage
  const levelMult = 1 + (spellLevel - 1) * SPELL_CONSTANTS.levelDamageScale;
  
  // Intelligence and magic attack increase damage
  const intBonus = 1 + casterIntelligence * SPELL_CONSTANTS.damagePerInt;
  const magicAttackBonus = casterMagicAttack * 0.5;
  
  return Math.floor((baseDamage * levelMult * intBonus) + magicAttackBonus);
}

/**
 * Calculate cooldown reduction from intelligence
 * Returns the multiplier (e.g., 0.8 = 20% CDR)
 */
export function calculateCooldownReduction(intelligence: number): number {
  const cdr = Math.min(
    SPELL_CONSTANTS.maxCdr,
    intelligence * SPELL_CONSTANTS.cdrPerInt
  );
  return 1 - cdr;
}

/**
 * Calculate effective cooldown for a spell
 */
export function calculateSpellCooldown(
  baseCooldown: number,
  spellLevel: number,
  casterIntelligence: number
): number {
  const levelCdr = 1 - (spellLevel - 1) * SPELL_CONSTANTS.levelCdrScale;
  const intCdr = calculateCooldownReduction(casterIntelligence);
  
  return Math.max(0.1, baseCooldown * levelCdr * intCdr);
}

// ============================================================================
// 7. ENEMY SCALING
// ============================================================================

/**
 * Enemy scaling constants
 */
export const ENEMY_SCALING = {
  healthPerLevel: 0.15,         // 15% HP increase per level
  damagePerLevel: 0.12,         // 12% damage increase per level
  expPerLevel: 0.1,             // 10% XP increase per level
  goldPerLevel: 0.1,            // 10% gold increase per level
  statPerLevel: 0.08,           // 8% stat increase per level
} as const;

/**
 * Scale enemy health by level
 */
export function scaleEnemyHealth(baseHealth: number, level: number): number {
  const scale = Math.pow(1 + ENEMY_SCALING.healthPerLevel, level - 1);
  return Math.floor(baseHealth * scale);
}

/**
 * Scale enemy damage by level
 */
export function scaleEnemyDamage(baseDamage: number, level: number): number {
  const scale = Math.pow(1 + ENEMY_SCALING.damagePerLevel, level - 1);
  return Math.floor(baseDamage * scale);
}

/**
 * Scale enemy experience reward by level
 */
export function scaleEnemyExperience(baseExp: number, level: number): number {
  const scale = Math.pow(1 + ENEMY_SCALING.expPerLevel, level - 1);
  return Math.floor(baseExp * scale);
}

/**
 * Scale enemy gold reward by level
 */
export function scaleEnemyGold(baseGold: number, level: number): number {
  const scale = Math.pow(1 + ENEMY_SCALING.goldPerLevel, level - 1);
  return Math.floor(baseGold * scale);
}

/**
 * Difficulty setting modifiers
 */
export const DIFFICULTY_SETTINGS = {
  easy: {
    enemyHealth: 0.8,
    enemyDamage: 0.7,
    xpGain: 1.2,
    goldGain: 1.2,
    dropRate: 1.3,
  },
  normal: {
    enemyHealth: 1.0,
    enemyDamage: 1.0,
    xpGain: 1.0,
    goldGain: 1.0,
    dropRate: 1.0,
  },
  hard: {
    enemyHealth: 1.3,
    enemyDamage: 1.4,
    xpGain: 0.9,
    goldGain: 1.1,
    dropRate: 1.1,
  },
  nightmare: {
    enemyHealth: 2.0,
    enemyDamage: 2.0,
    xpGain: 0.7,
    goldGain: 1.3,
    dropRate: 1.2,
  },
} as const;

export type Difficulty = keyof typeof DIFFICULTY_SETTINGS;

/**
 * Apply difficulty modifiers to enemy stats
 */
export function applyDifficultyModifiers(
  health: number,
  damage: number,
  difficulty: Difficulty
): { health: number; damage: number } {
  const settings = DIFFICULTY_SETTINGS[difficulty];
  return {
    health: Math.floor(health * settings.enemyHealth),
    damage: Math.floor(damage * settings.enemyDamage),
  };
}

// ============================================================================
// 8. DROP RATES
// ============================================================================

/**
 * Drop rate structure
 */
export interface DropRates {
  common: number;
  uncommon: number;
  rare: number;
  epic: number;
  legendary: number;
}

/**
 * Base drop rates by enemy rank
 */
export const DROP_RATES: Record<string, DropRates> = {
  minion: {
    common: 0.60,
    uncommon: 0.30,
    rare: 0.10,
    epic: 0,
    legendary: 0,
  },
  regular: {
    common: 0.40,
    uncommon: 0.40,
    rare: 0.15,
    epic: 0.05,
    legendary: 0,
  },
  elite: {
    common: 0.20,
    uncommon: 0.40,
    rare: 0.30,
    epic: 0.09,
    legendary: 0.01,
  },
  boss: {
    common: 0,
    uncommon: 0.30,
    rare: 0.40,
    epic: 0.25,
    legendary: 0.05,
  },
} as const;

/**
 * Luck effect on drop rates
 * Luck increases chance of higher rarity
 */
export function applyLuckToDropRates(baseRates: DropRates, luck: number): DropRates {
  // Luck increases chance to upgrade to higher rarity
  // Each 10 luck = 1% chance to upgrade rarity
  const upgradeChance = luck * 0.001;
  
  // Shift probabilities upward
  const upgradedRates: DropRates = {
    common: Math.max(0, baseRates.common - upgradeChance * 4),
    uncommon: baseRates.uncommon + upgradeChance,
    rare: baseRates.rare + upgradeChance,
    epic: baseRates.epic + upgradeChance,
    legendary: baseRates.legendary + upgradeChance,
  };
  
  // Normalize to ensure probabilities sum to 1
  const total = Object.values(upgradedRates).reduce((sum, rate) => sum + rate, 0);
  return {
    common: upgradedRates.common / total,
    uncommon: upgradedRates.uncommon / total,
    rare: upgradedRates.rare / total,
    epic: upgradedRates.epic / total,
    legendary: upgradedRates.legendary / total,
  };
}

/**
 * Roll for item rarity based on drop rates
 */
export function rollRarity(dropRates: DropRates, luck: number = 0): ItemRarity {
  const rates = applyLuckToDropRates(dropRates, luck);
  const roll = Math.random();
  
  let cumulative = 0;
  cumulative += rates.legendary;
  if (roll < cumulative) return ItemRarity.Legendary;
  
  cumulative += rates.epic;
  if (roll < cumulative) return ItemRarity.Epic;
  
  cumulative += rates.rare;
  if (roll < cumulative) return ItemRarity.Rare;
  
  cumulative += rates.uncommon;
  if (roll < cumulative) return ItemRarity.Uncommon;
  
  return ItemRarity.Common;
}

// ============================================================================
// 9. STATUS EFFECT BALANCE
// ============================================================================

/**
 * Status effect constants
 */
export const STATUS_EFFECT_CONSTANTS = {
  // Burn: Damage over time based on caster INT
  burnBaseDamage: 2,
  burnDamagePerInt: 0.3,
  burnDuration: 3,
  
  // Poison: Flat damage based on caster level
  poisonBaseDamage: 1,
  poisonDamagePerLevel: 0.5,
  poisonDuration: 5,
  
  // Slow: Movement speed reduction
  slowBasePercent: 0.3,
  slowResistPerVit: 0.02,
  
  // Stun: Duration reduction from vitality
  stunResistPerVit: 0.05,
  stunMinDuration: 0.5,
  
  // Freeze: Similar to stun
  freezeResistPerVit: 0.03,
  
  // Buff/Debuff strength
  buffPerInt: 0.01,
  debuffResistPerVit: 0.02,
} as const;

/**
 * Calculate burn damage per tick
 */
export function calculateBurnDamage(casterInt: number, _targetLevel: number): number {
  const base = STATUS_EFFECT_CONSTANTS.burnBaseDamage;
  const intBonus = casterInt * STATUS_EFFECT_CONSTANTS.burnDamagePerInt;
  return Math.max(1, base + intBonus);
}

/**
 * Calculate poison damage per tick
 */
export function calculatePoisonDamage(casterLevel: number): number {
  const base = STATUS_EFFECT_CONSTANTS.poisonBaseDamage;
  const levelBonus = (casterLevel - 1) * STATUS_EFFECT_CONSTANTS.poisonDamagePerLevel;
  return Math.max(1, base + levelBonus);
}

/**
 * Calculate slow effect percentage
 * Returns the actual slow multiplier (e.g., 0.7 = 30% slow)
 */
export function calculateSlowEffect(baseSlow: number, targetVitality: number): number {
  const resist = targetVitality * STATUS_EFFECT_CONSTANTS.slowResistPerVit;
  const effectiveSlow = Math.max(0, baseSlow - resist);
  return Math.max(0.1, 1 - effectiveSlow); // Minimum 10% movement speed
}

/**
 * Calculate stun duration after resistance
 */
export function calculateStunDuration(baseDuration: number, targetVitality: number): number {
  const resist = targetVitality * STATUS_EFFECT_CONSTANTS.stunResistPerVit;
  const duration = baseDuration * (1 - resist);
  return Math.max(STATUS_EFFECT_CONSTANTS.stunMinDuration, duration);
}

/**
 * Calculate freeze duration after resistance
 */
export function calculateFreezeDuration(baseDuration: number, targetVitality: number): number {
  const resist = targetVitality * STATUS_EFFECT_CONSTANTS.freezeResistPerVit;
  const duration = baseDuration * (1 - resist);
  return Math.max(STATUS_EFFECT_CONSTANTS.stunMinDuration, duration);
}

// ============================================================================
// 10. PROGRESSION MILESTONES
// ============================================================================

/**
 * Player power milestones for balance checking
 * Represents expected player power at each level with average gear
 */
export const LEVEL_MILESTONES: Record<number, { avgDamage: number; avgHealth: number; avgArmor: number; avgStats: number }> = {
  1: { avgDamage: 10, avgHealth: 100, avgArmor: 5, avgStats: 5 },
  5: { avgDamage: 25, avgHealth: 200, avgArmor: 15, avgStats: 12 },
  10: { avgDamage: 50, avgHealth: 400, avgArmor: 30, avgStats: 20 },
  20: { avgDamage: 120, avgHealth: 900, avgArmor: 70, avgStats: 35 },
  30: { avgDamage: 250, avgHealth: 1600, avgArmor: 140, avgStats: 50 },
  40: { avgDamage: 400, avgHealth: 2400, avgArmor: 220, avgStats: 65 },
  50: { avgDamage: 600, avgHealth: 3500, avgArmor: 320, avgStats: 80 },
  60: { avgDamage: 900, avgHealth: 5000, avgArmor: 450, avgStats: 100 },
  70: { avgDamage: 1300, avgHealth: 7000, avgArmor: 600, avgStats: 120 },
  80: { avgDamage: 1800, avgHealth: 9500, avgArmor: 800, avgStats: 140 },
  90: { avgDamage: 2400, avgHealth: 12000, avgArmor: 1000, avgStats: 160 },
  99: { avgDamage: 3000, avgHealth: 15000, avgArmor: 1200, avgStats: 180 },
};

/**
 * Player stats interface for power analysis
 */
export interface PlayerStats {
  strength: number;
  vitality: number;
  intelligence: number;
  wisdom: number;
  agility: number;
  luck: number;
  attack: number;
  defense: number;
  maxHp: number;
}

/**
 * Analyze if player is under or over powered for their level
 * Returns 'under', 'normal', or 'over'
 */
export function analyzePlayerPower(
  stats: PlayerStats,
  level: number
): 'under' | 'normal' | 'over' {
  // Find the closest milestone
  const milestoneLevels = Object.keys(LEVEL_MILESTONES).map(Number).sort((a, b) => a - b);
  let closestLevel = milestoneLevels[0];
  
  for (const ml of milestoneLevels) {
    if (Math.abs(ml - level) < Math.abs(closestLevel - level)) {
      closestLevel = ml;
    }
  }
  
  const milestone = LEVEL_MILESTONES[closestLevel];
  if (!milestone) return 'normal';
  
  // Calculate player's effective power
  const playerPower = stats.attack + stats.defense * 0.5 + stats.maxHp * 0.01;
  const expectedPower = milestone.avgDamage + milestone.avgArmor * 0.5 + milestone.avgHealth * 0.01;
  
  const ratio = playerPower / expectedPower;
  
  if (ratio < 0.7) return 'under';
  if (ratio > 1.3) return 'over';
  return 'normal';
}

/**
 * Get expected player power for a level
 */
export function getExpectedPowerForLevel(level: number): typeof LEVEL_MILESTONES[number] | null {
  const milestoneLevels = Object.keys(LEVEL_MILESTONES).map(Number).sort((a, b) => a - b);
  
  // Find surrounding milestones for interpolation
  let lower = milestoneLevels[0];
  let upper = milestoneLevels[milestoneLevels.length - 1];
  
  for (let i = 0; i < milestoneLevels.length - 1; i++) {
    if (level >= milestoneLevels[i] && level <= milestoneLevels[i + 1]) {
      lower = milestoneLevels[i];
      upper = milestoneLevels[i + 1];
      break;
    }
  }
  
  // If exact match, return it
  if (LEVEL_MILESTONES[level]) {
    return LEVEL_MILESTONES[level];
  }
  
  // Interpolate between milestones
  const lowerData = LEVEL_MILESTONES[lower];
  const upperData = LEVEL_MILESTONES[upper];
  
  if (!lowerData || !upperData) return null;
  
  const progress = (level - lower) / (upper - lower);
  
  return {
    avgDamage: Math.floor(lowerData.avgDamage + (upperData.avgDamage - lowerData.avgDamage) * progress),
    avgHealth: Math.floor(lowerData.avgHealth + (upperData.avgHealth - lowerData.avgHealth) * progress),
    avgArmor: Math.floor(lowerData.avgArmor + (upperData.avgArmor - lowerData.avgArmor) * progress),
    avgStats: Math.floor(lowerData.avgStats + (upperData.avgStats - lowerData.avgStats) * progress),
  };
}

// ============================================================================
// 11. GAME SPEED SETTINGS
// ============================================================================

/**
 * Game speed constants (pixels per second unless noted)
 */
export const GAME_SPEEDS = {
  // Player movement
  playerMovement: 120,
  playerDash: 300,
  
  // Enemy movement
  enemyMovementMin: 30,      // Slow enemies
  enemyMovementMax: 150,     // Fast enemies
  enemyMovementDefault: 60,
  
  // Projectiles
  projectileSpeed: 250,
  projectileSpeedFast: 400,
  projectileSpeedSlow: 150,
  
  // Combat timing
  attackCooldown: 0.3,       // Seconds between attacks
  attackDuration: 0.3,       // Seconds attack hitbox is active
  spellCastTime: 0.5,        // Base cast time
  invulnerabilityTime: 0.5,  // Seconds of iframes after hit
  knockbackDuration: 0.2,    // Seconds of knockback
  
  // Animation
  animationFrameRate: 8,     // Frames per second
  transitionDuration: 0.2,   // Screen transition seconds
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Clamp a value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation between two values
 */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * clamp(t, 0, 1);
}

/**
 * Round a number to specified decimal places
 */
export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Format a number as percentage string
 */
export function formatPercent(value: number, decimals: number = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate that damage value is within expected range
 */
export function isValidDamage(damage: number): boolean {
  return damage >= 1 && damage <= 100000;
}

/**
 * Validate that health value is within expected range
 */
export function isValidHealth(health: number): boolean {
  return health >= 1 && health <= 1000000;
}

/**
 * Validate that stat value is within expected range
 */
export function isValidStat(stat: number): boolean {
  return stat >= 1 && stat <= 9999;
}

/**
 * Validate that level is within game bounds
 */
export function isValidLevel(level: number): boolean {
  return level >= 1 && level <= EXPERIENCE_CURVE.hardCap;
}

/**
 * Validate item value is reasonable
 */
export function isValidItemValue(value: number): boolean {
  return value >= 0 && value <= 10000000;
}

/**
 * Validate drop rates sum to approximately 1
 */
export function isValidDropRates(rates: DropRates, tolerance: number = 0.01): boolean {
  const total = rates.common + rates.uncommon + rates.rare + rates.epic + rates.legendary;
  return Math.abs(total - 1) <= tolerance;
}

/**
 * Run balance validation and return any issues
 */
export function validateBalance(): string[] {
  const issues: string[] = [];
  
  // Check experience curve
  for (let level = 2; level <= 10; level++) {
    const xp = getExperienceForLevel(level);
    if (xp <= 0) {
      issues.push(`Invalid XP for level ${level}: ${xp}`);
    }
  }
  
  // Check stat formulas
  if (calculateMaxHP(5, 1) <= 0) {
    issues.push('Invalid HP calculation');
  }
  if (calculateMaxMP(5, 1) <= 0) {
    issues.push('Invalid MP calculation');
  }
  
  // Check damage formula
  const testDamage = calculatePhysicalDamage(10, 5, 5, 5, false, 1.5);
  if (!isValidDamage(testDamage)) {
    issues.push(`Invalid damage calculation result: ${testDamage}`);
  }
  
  // Check drop rates
  for (const [rank, rates] of Object.entries(DROP_RATES)) {
    if (!isValidDropRates(rates)) {
      issues.push(`Invalid drop rates for ${rank}`);
    }
  }
  
  // Check milestone continuity
  const levels = Object.keys(LEVEL_MILESTONES).map(Number).sort((a, b) => a - b);
  for (let i = 1; i < levels.length; i++) {
    const prev = LEVEL_MILESTONES[levels[i - 1]];
    const curr = LEVEL_MILESTONES[levels[i]];
    if (curr.avgDamage <= prev.avgDamage) {
      issues.push(`Damage milestone regression at level ${levels[i]}`);
    }
  }
  
  return issues;
}

/**
 * Get balance summary for debugging
 */
export function getBalanceSummary(): string {
  const lines: string[] = [];
  lines.push('=== GAME BALANCE SUMMARY ===');
  lines.push('');
  
  lines.push('Experience Curve (first 10 levels):');
  for (let i = 1; i <= 10; i++) {
    lines.push(`  Level ${i}: ${getExperienceForLevel(i)} XP needed`);
  }
  lines.push('');
  
  lines.push('Stat Scaling:');
  lines.push(`  HP per Vitality: ${STAT_SCALING.hpPerVitality}`);
  lines.push(`  MP per Wisdom: ${STAT_SCALING.mpPerWisdom}`);
  lines.push(`  Attack per Strength: ${STAT_SCALING.attackPerStrength}`);
  lines.push(`  Crit Chance per Luck: ${formatPercent(STAT_SCALING.critChancePerLuck)}`);
  lines.push('');
  
  lines.push('Sample Calculations (Level 10, All Stats = 20):');
  lines.push(`  Max HP: ${calculateMaxHP(20, 10)}`);
  lines.push(`  Max MP: ${calculateMaxMP(20, 10)}`);
  lines.push(`  Attack: ${calculateAttack(20, 20)}`);
  lines.push(`  Defense: ${calculateDefense(20, 20)}`);
  lines.push(`  Crit Chance: ${formatPercent(calculateCritChance(20))}`);
  lines.push('');
  
  const validationIssues = validateBalance();
  if (validationIssues.length === 0) {
    lines.push('Validation: PASSED');
  } else {
    lines.push('Validation Issues:');
    validationIssues.forEach(issue => lines.push(`  - ${issue}`));
  }
  
  return lines.join('\n');
}

// Run validation on module load (in development)
if (typeof window !== 'undefined' && process?.env?.NODE_ENV === 'development') {
  const issues = validateBalance();
  if (issues.length > 0) {
    console.warn('Balance validation issues:', issues);
  }
}
