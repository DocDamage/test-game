/**
 * Stats Component
 * 
 * Stores character statistics for RPG mechanics.
 * Includes level, experience, and core/derived stats.
 */

import { defineComponent, Types } from 'bitecs';

export const Stats = defineComponent({
  // Level and experience
  level: Types.ui32,
  experience: Types.ui32,
  experienceToNext: Types.ui32,
  
  // Core stats
  strength: Types.ui32,     // Physical damage
  vitality: Types.ui32,     // HP bonus
  intelligence: Types.ui32, // Magic damage
  wisdom: Types.ui32,       // MP bonus
  agility: Types.ui32,      // Move speed, dodge
  luck: Types.ui32,         // Crit chance, drops
  
  // Derived stats (calculated from core stats + equipment)
  attack: Types.ui32,
  defense: Types.ui32,
  magicAttack: Types.ui32,
  magicDefense: Types.ui32,
  speed: Types.f32,
  critChance: Types.f32,
  critDamage: Types.f32,
  
  // Stat points available for allocation
  availablePoints: Types.ui32,
});

// Experience required for each level (index = level - 1)
export const EXPERIENCE_TABLE = [
  0,      // Level 1
  100,    // Level 2
  250,    // Level 3
  500,    // Level 4
  850,    // Level 5
  1300,   // Level 6
  1900,   // Level 7
  2700,   // Level 8
  3700,   // Level 9
  5000,   // Level 10
  6500,   // Level 11
  8300,   // Level 12
  10500,  // Level 13
  13000,  // Level 14
  16000,  // Level 15
  19500,  // Level 16
  23500,  // Level 17
  28000,  // Level 18
  33000,  // Level 19
  39000,  // Level 20
  // Scale exponentially after 20
];

// Base stat values
export const BASE_STATS = {
  strength: 5,
  vitality: 5,
  intelligence: 5,
  wisdom: 5,
  agility: 5,
  luck: 5,
};

// Stat gain per point
export const STAT_SCALING = {
  hpPerVitality: 10,
  mpPerWisdom: 5,
  attackPerStrength: 2,
  magicAttackPerIntelligence: 2,
  defensePerVitality: 1,
  magicDefensePerWisdom: 1,
  speedPerAgility: 0.02,
  critChancePerLuck: 0.005,
};

/**
 * Helper functions for Stats component
 */
export function setStats(eid: number, level: number = 1) {
  Stats.level[eid] = level;
  Stats.experience[eid] = 0;
  Stats.experienceToNext[eid] = getExperienceForLevel(level + 1);
  
  // Set base stats
  Stats.strength[eid] = BASE_STATS.strength;
  Stats.vitality[eid] = BASE_STATS.vitality;
  Stats.intelligence[eid] = BASE_STATS.intelligence;
  Stats.wisdom[eid] = BASE_STATS.wisdom;
  Stats.agility[eid] = BASE_STATS.agility;
  Stats.luck[eid] = BASE_STATS.luck;
  
  // Initialize derived stats
  recalculateDerivedStats(eid);
  
  Stats.availablePoints[eid] = 0;
}

export function getExperienceForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level - 2 < EXPERIENCE_TABLE.length) {
    return EXPERIENCE_TABLE[level - 2];
  }
  // Exponential scaling for levels beyond table
  const lastExp = EXPERIENCE_TABLE[EXPERIENCE_TABLE.length - 1];
  const levelsBeyond = level - EXPERIENCE_TABLE.length - 1;
  return Math.floor(lastExp * Math.pow(1.2, levelsBeyond));
}

export function addExperience(eid: number, amount: number): boolean {
  Stats.experience[eid] += amount;
  
  // Check for level up
  let leveledUp = false;
  while (Stats.experience[eid] >= Stats.experienceToNext[eid]) {
    Stats.experience[eid] -= Stats.experienceToNext[eid];
    Stats.level[eid]++;
    Stats.experienceToNext[eid] = getExperienceForLevel(Stats.level[eid] + 1);
    Stats.availablePoints[eid] += 3; // 3 stat points per level
    leveledUp = true;
  }
  
  return leveledUp;
}

export function recalculateDerivedStats(eid: number) {
  const str = Stats.strength[eid];
  const vit = Stats.vitality[eid];
  const int = Stats.intelligence[eid];
  const wis = Stats.wisdom[eid];
  const agi = Stats.agility[eid];
  const lck = Stats.luck[eid];
  
  Stats.attack[eid] = str * STAT_SCALING.attackPerStrength;
  Stats.defense[eid] = vit * STAT_SCALING.defensePerVitality;
  Stats.magicAttack[eid] = int * STAT_SCALING.magicAttackPerIntelligence;
  Stats.magicDefense[eid] = wis * STAT_SCALING.magicDefensePerWisdom;
  Stats.speed[eid] = 2.0 + agi * STAT_SCALING.speedPerAgility;
  Stats.critChance[eid] = lck * STAT_SCALING.critChancePerLuck;
  Stats.critDamage[eid] = 1.5; // 150% base crit damage
}

export function increaseStat(eid: number, stat: keyof typeof BASE_STATS): boolean {
  if (Stats.availablePoints[eid] <= 0) return false;
  
  Stats[stat][eid]++;
  Stats.availablePoints[eid]--;
  recalculateDerivedStats(eid);
  
  return true;
}

export function getLevel(eid: number): number {
  return Stats.level[eid];
}

export function getExperienceProgress(eid: number): number {
  const current = Stats.experience[eid];
  const needed = Stats.experienceToNext[eid];
  if (needed <= 0) return 1;
  return current / needed;
}
