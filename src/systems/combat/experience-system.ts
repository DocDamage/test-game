/**
 * Experience & Leveling System
 * 
 * Handles XP gain, level progression, stat allocation, and rewards.
 */

import { GameWorld } from '../../core/ecs/world';
import { Player } from '../../core/ecs/components/player';
import { Stats } from '../../core/ecs/components/stats';
import { Health } from '../../core/ecs/components/health';
import { Mana } from '../../core/ecs/components/mana';
import { Position } from '../../core/ecs/components/position';
import { playUISound } from '../../audio';
import { createParticleEmitter } from '../render/particles';

// Experience table (cumulative XP needed for each level)
export const EXPERIENCE_TABLE: number[] = [
  0,      // Level 1 (starting)
  100,    // Level 2
  250,    // Level 3
  450,    // Level 4
  700,    // Level 5
  1000,   // Level 6
  1350,   // Level 7
  1750,   // Level 8
  2200,   // Level 9
  2700,   // Level 10
  3250,   // Level 11
  3850,   // Level 12
  4500,   // Level 13
  5200,   // Level 14
  5950,   // Level 15
  6750,   // Level 16
  7600,   // Level 17
  8500,   // Level 18
  9450,   // Level 19
  10450,  // Level 20
  11500,  // Level 21
  12600,  // Level 22
  13750,  // Level 23
  14950,  // Level 24
  16200,  // Level 25
  17500,  // Level 26
  18850,  // Level 27
  20250,  // Level 28
  21700,  // Level 29
  23200,  // Level 30
  24750,  // Level 31
  26350,  // Level 32
  28000,  // Level 33
  29700,  // Level 34
  31450,  // Level 35
  33250,  // Level 36
  35100,  // Level 37
  37000,  // Level 38
  38950,  // Level 39
  40950,  // Level 40
  43000,  // Level 41
  45100,  // Level 42
  47250,  // Level 43
  49450,  // Level 44
  51700,  // Level 45
  54000,  // Level 46
  56350,  // Level 47
  58750,  // Level 48
  61200,  // Level 49
  63700,  // Level 50
];

export const MAX_LEVEL = 50;

// Experience gain from enemy kills by enemy level
export function getEnemyExperienceReward(enemyLevel: number, playerLevel: number): number {
  // Base XP
  let xp = 20 + enemyLevel * 5;
  
  // Level difference modifier
  const levelDiff = enemyLevel - playerLevel;
  
  if (levelDiff >= 5) {
    xp *= 1.5; // Bonus for high-level enemies
  } else if (levelDiff >= 0) {
    xp *= 1.0; // Normal
  } else if (levelDiff >= -5) {
    xp *= 0.75; // Slightly reduced
  } else {
    xp *= 0.25; // Greatly reduced for low-level enemies
  }
  
  return Math.floor(xp);
}

// Experience gain from quests
export function getQuestExperienceReward(questLevel: number, playerLevel: number): number {
  let xp = 50 + questLevel * 20;
  
  // Level difference modifier (less penalty for quests)
  const levelDiff = questLevel - playerLevel;
  if (levelDiff < -5) {
    xp *= 0.5;
  }
  
  return Math.floor(xp);
}

// Entity experience data (stored outside ECS)
interface ExperienceData {
  currentXP: number;
  totalXP: number;
  availablePoints: number; // Stat points to allocate
}

const experienceData = new Map<number, ExperienceData>();

// Pending level ups (for UI notification)
const pendingLevelUps = new Set<number>();



/**
 * Initialize experience system for entity
 */
export function initExperience(eid: number): void {
  experienceData.set(eid, {
    currentXP: 0,
    totalXP: 0,
    availablePoints: 0,
  });
}

/**
 * Add experience to entity
 */
export function addExperience(eid: number, amount: number): boolean {
  const data = experienceData.get(eid);
  if (!data) return false;
  
  const oldLevel = getEntityLevel(eid);
  
  data.currentXP += amount;
  data.totalXP += amount;
  
  // Check for level up
  let newLevel = oldLevel;
  while (newLevel < MAX_LEVEL && data.currentXP >= getXPForLevel(newLevel + 1)) {
    newLevel++;
  }
  
  // Apply level ups
  if (newLevel > oldLevel) {
    for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
      levelUp(eid, lvl);
    }
  }
  
  // Show XP gain
  if (Player.isPlayer[eid] && amount > 0) {
    showXPGain(eid, amount);
  }
  
  return newLevel > oldLevel;
}

/**
 * Level up entity
 */
function levelUp(eid: number, newLevel: number): void {
  // Update stats
  Stats.level[eid] = newLevel;
  
  // Grant stat points
  const data = experienceData.get(eid);
  if (data) {
    data.availablePoints += 3; // 3 points per level
  }
  
  // Increase base stats
  Stats.strength[eid] += 1;
  Stats.vitality[eid] += 1;
  Stats.intelligence[eid] += 1;
  Stats.wisdom[eid] += 1;
  Stats.agility[eid] += 1;
  
  // Recalculate derived stats
  recalculateStats(eid);
  
  // Heal to full on level up
  Health.current[eid] = Health.max[eid];
  
  // Mark for notification
  pendingLevelUps.add(eid);
  
  // Visual effects
  if (Player.isPlayer[eid]) {
    playUISound('confirm');
    
    const x = Position.x[eid];
    const y = Position.y[eid];
    
    createParticleEmitter({
      x,
      y,
      type: 'levelup',
      color: 0xffd700,
      count: 20,
    });
    
    // Screen flash
    window.dispatchEvent(new CustomEvent('camera:flash', {
      detail: { color: '#ffd700', duration: 0.5 }
    }));
  }
  
  // Dispatch event
  window.dispatchEvent(new CustomEvent('player:levelup', {
    detail: { eid, newLevel, availablePoints: data?.availablePoints || 0 }
  }));
}

/**
 * Recalculate derived stats after level up
 */
function recalculateStats(eid: number): void {
  const level = Stats.level[eid];
  const vitality = Stats.vitality[eid];
  const wisdom = Stats.wisdom[eid];
  
  // HP = Base + Vitality bonus + Level bonus
  const newMaxHP = 50 + vitality * 5 + level * 3;
  const hpPercent = Health.current[eid] / Health.max[eid];
  Health.max[eid] = newMaxHP;
  Health.current[eid] = newMaxHP * hpPercent;
  
  // MP = Base + Wisdom bonus + Level bonus
  const newMaxMP = 20 + wisdom * 3 + level * 2;
  const mpPercent = Mana.current[eid] / Mana.max[eid];
  Mana.max[eid] = newMaxMP;
  Mana.current[eid] = newMaxMP * mpPercent;
  
  // Attack/Defense based on stats
  Stats.attack[eid] = Math.floor(Stats.strength[eid] * 1.5 + level);
  Stats.defense[eid] = Math.floor(Stats.vitality[eid] * 1.2 + level * 0.5);
  Stats.magicAttack[eid] = Math.floor(Stats.intelligence[eid] * 1.5 + level);
  Stats.magicDefense[eid] = Math.floor(Stats.wisdom[eid] * 1.2 + level * 0.5);
  Stats.speed[eid] = 100 + Math.floor(Stats.agility[eid] * 2);
}

/**
 * Allocate stat point
 */
export function allocateStatPoint(eid: number, stat: 'strength' | 'vitality' | 'intelligence' | 'wisdom' | 'agility' | 'luck'): boolean {
  const data = experienceData.get(eid);
  if (!data || data.availablePoints <= 0) return false;
  
  data.availablePoints--;
  
  switch (stat) {
    case 'strength':
      Stats.strength[eid]++;
      break;
    case 'vitality':
      Stats.vitality[eid]++;
      break;
    case 'intelligence':
      Stats.intelligence[eid]++;
      break;
    case 'wisdom':
      Stats.wisdom[eid]++;
      break;
    case 'agility':
      Stats.agility[eid]++;
      break;
    case 'luck':
      Stats.luck[eid]++;
      break;
  }
  
  recalculateStats(eid);
  
  playUISound('click');
  
  return true;
}

/**
 * Get XP required for next level
 */
export function getXPForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level > MAX_LEVEL) return EXPERIENCE_TABLE[MAX_LEVEL];
  return EXPERIENCE_TABLE[level - 1];
}

/**
 * Get XP needed to reach next level
 */
export function getXPToNextLevel(eid: number): number {
  const currentLevel = getEntityLevel(eid);
  if (currentLevel >= MAX_LEVEL) return 0;
  
  const nextLevelXP = getXPForLevel(currentLevel + 1);
  const data = experienceData.get(eid);
  if (!data) return nextLevelXP;
  
  return nextLevelXP - data.currentXP;
}

/**
 * Get current level progress (0-1)
 */
export function getLevelProgress(eid: number): number {
  const currentLevel = getEntityLevel(eid);
  if (currentLevel >= MAX_LEVEL) return 1;
  
  const currentLevelXP = getXPForLevel(currentLevel);
  const nextLevelXP = getXPForLevel(currentLevel + 1);
  const data = experienceData.get(eid);
  if (!data) return 0;
  
  const levelRange = nextLevelXP - currentLevelXP;
  const intoLevel = data.currentXP - currentLevelXP;
  
  return Math.min(1, intoLevel / levelRange);
}

/**
 * Get entity level
 */
export function getEntityLevel(eid: number): number {
  return Stats.level[eid] || 1;
}

/**
 * Get available stat points
 */
export function getAvailablePoints(eid: number): number {
  return experienceData.get(eid)?.availablePoints || 0;
}

/**
 * Get total XP earned
 */
export function getTotalXP(eid: number): number {
  return experienceData.get(eid)?.totalXP || 0;
}

/**
 * Show XP gain visual
 */
function showXPGain(eid: number, amount: number): void {
  const x = Position.x[eid];
  const y = Position.y[eid] - 25;
  
  // Dispatch XP display event
  window.dispatchEvent(new CustomEvent('ui:show_xp', {
    detail: { x, y, amount }
  }));
}

/**
 * Check and consume pending level up notification
 */
export function consumeLevelUp(eid: number): number | null {
  if (pendingLevelUps.has(eid)) {
    pendingLevelUps.delete(eid);
    return getEntityLevel(eid);
  }
  return null;
}

/**
 * Check if entity has pending level up
 */
export function hasPendingLevelUp(eid: number): boolean {
  return pendingLevelUps.has(eid);
}

/**
 * Experience system update (processes notifications)
 */
export function experienceSystem(_world: GameWorld, _deltaTime: number): void {
  // System runs passively - actual XP is added via addExperience()
}

/**
 * Clear entity experience data (on death/respawn)
 */
export function clearExperience(eid: number): void {
  experienceData.delete(eid);
  pendingLevelUps.delete(eid);
}

/**
 * Get experience data for save
 */
export function getExperienceSaveData(eid: number): { currentXP: number; totalXP: number; availablePoints: number } | null {
  return experienceData.get(eid) || null;
}

/**
 * Load experience data from save
 */
export function loadExperienceData(eid: number, data: { currentXP: number; totalXP: number; availablePoints: number }): void {
  experienceData.set(eid, { ...data });
  
  // Recalculate level
  let level = 1;
  while (level < MAX_LEVEL && data.currentXP >= getXPForLevel(level + 1)) {
    level++;
  }
  Stats.level[eid] = level;
  
  recalculateStats(eid);
}

/**
 * Experience system initialization
 */
export function initExperienceSystem(): void {
  experienceData.clear();
  pendingLevelUps.clear();
}
