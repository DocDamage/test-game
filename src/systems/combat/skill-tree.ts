/**
 * Skill Tree System
 * 
 * Branching skill trees with:
 * - Active abilities (special attacks, crowd control)
 * - Passive bonuses
 * - AoE effects for swarm combat
 * - Synergies between skills
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Stats } from '../../core/ecs/components/stats';
import { Health } from '../../core/ecs/components/health';
import { Mana } from '../../core/ecs/components/mana';
import { createHitbox } from './attack';
import { showDamageNumber, triggerScreenShake } from './combat-feedback';
import { playUISound } from '../../audio';
import { StatusType, EffectElement } from '../../core/ecs/components/status-effects';

// Skill types
export const enum SkillType {
  Active = 0,
  Passive = 1,
  Toggle = 2,
}

// Skill categories
export const enum SkillCategory {
  Combat = 0,
  Magic = 1,
  Defense = 2,
  Utility = 3,
}

// Skill targeting
export const enum SkillTarget {
  Self = 0,
  Single = 1,
  Area = 2,
  Cone = 3,
  Line = 4,
  Circle = 5,
}

// Skill definition
export interface Skill {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: SkillCategory;
  type: SkillType;
  target: SkillTarget;
  maxRank: number;
  
  // Requirements
  requiredLevel: number;
  prerequisiteSkills: string[];
  
  // Costs
  manaCost: number;
  cooldown: number;
  
  // Effects (scale with rank)
  baseDamage: number;
  damagePerRank: number;
  areaRadius: number;
  duration: number;
  
  // Special effects
  element?: EffectElement;
  statusEffect?: StatusType;
  statusDuration?: number;
  knockback?: number;
  lifesteal?: number;
}

// Skill tree node
export interface SkillNode {
  skill: Skill;
  rank: number;
  unlocked: boolean;
  x: number; // Position in skill tree UI
  y: number;
}

// Player skill data
interface PlayerSkills {
  skillPoints: number;
  nodes: Map<string, SkillNode>;
  cooldowns: Map<string, number>;
  activeToggles: Set<string>;
}

const playerSkillData = new Map<number, PlayerSkills>();

// Combat skill tree
export const COMBAT_SKILLS: Skill[] = [
  // Tier 1 - Basic
  {
    id: 'whirlwind',
    name: 'Whirlwind',
    description: 'Spin attack hitting all nearby enemies',
    icon: 'skill_whirlwind',
    category: SkillCategory.Combat,
    type: SkillType.Active,
    target: SkillTarget.Circle,
    maxRank: 5,
    requiredLevel: 1,
    prerequisiteSkills: [],
    manaCost: 15,
    cooldown: 8,
    baseDamage: 20,
    damagePerRank: 10,
    areaRadius: 60,
    duration: 0,
    element: EffectElement.Physical,
  },
  {
    id: 'cleave',
    name: 'Cleave',
    description: 'Heavy strike that hits multiple enemies in front',
    icon: 'skill_cleave',
    category: SkillCategory.Combat,
    type: SkillType.Passive,
    target: SkillTarget.Cone,
    maxRank: 3,
    requiredLevel: 1,
    prerequisiteSkills: [],
    manaCost: 0,
    cooldown: 0,
    baseDamage: 15,
    damagePerRank: 10,
    areaRadius: 45,
    duration: 0,
  },
  
  // Tier 2 - Advanced
  {
    id: 'ground_slam',
    name: 'Ground Slam',
    description: 'Slam the ground, damaging and stunning nearby enemies',
    icon: 'skill_slam',
    category: SkillCategory.Combat,
    type: SkillType.Active,
    target: SkillTarget.Circle,
    maxRank: 5,
    requiredLevel: 5,
    prerequisiteSkills: ['whirlwind'],
    manaCost: 25,
    cooldown: 12,
    baseDamage: 40,
    damagePerRank: 20,
    areaRadius: 80,
    duration: 0,
    element: EffectElement.Physical,
    statusEffect: StatusType.Stun,
    statusDuration: 1.5,
    knockback: 100,
  },
  {
    id: 'berserk',
    name: 'Berserk',
    description: 'Enter rage mode: +30% damage, -20% defense',
    icon: 'skill_berserk',
    category: SkillCategory.Combat,
    type: SkillType.Toggle,
    target: SkillTarget.Self,
    maxRank: 3,
    requiredLevel: 8,
    prerequisiteSkills: ['cleave'],
    manaCost: 5,
    cooldown: 0,
    baseDamage: 0,
    damagePerRank: 10,
    areaRadius: 0,
    duration: 0,
  },
  
  // Tier 3 - Master
  {
    id: 'blade_storm',
    name: 'Blade Storm',
    description: 'Rapidly spin, hitting all nearby enemies multiple times',
    icon: 'skill_storm',
    category: SkillCategory.Combat,
    type: SkillType.Active,
    target: SkillTarget.Circle,
    maxRank: 5,
    requiredLevel: 15,
    prerequisiteSkills: ['ground_slam'],
    manaCost: 50,
    cooldown: 20,
    baseDamage: 60,
    damagePerRank: 25,
    areaRadius: 100,
    duration: 3,
    element: EffectElement.Physical,
    lifesteal: 0.15,
  },
  {
    id: 'execute',
    name: 'Execute',
    description: 'Instantly kill enemies below 20% health',
    icon: 'skill_execute',
    category: SkillCategory.Combat,
    type: SkillType.Active,
    target: SkillTarget.Single,
    maxRank: 3,
    requiredLevel: 12,
    prerequisiteSkills: ['ground_slam'],
    manaCost: 30,
    cooldown: 15,
    baseDamage: 100,
    damagePerRank: 50,
    areaRadius: 0,
    duration: 0,
    element: EffectElement.Physical,
  },
];

// Magic skill tree
export const MAGIC_SKILLS: Skill[] = [
  // Tier 1
  {
    id: 'fireball',
    name: 'Fireball',
    description: 'Launch a fireball that explodes on impact',
    icon: 'skill_fireball',
    category: SkillCategory.Magic,
    type: SkillType.Active,
    target: SkillTarget.Area,
    maxRank: 5,
    requiredLevel: 1,
    prerequisiteSkills: [],
    manaCost: 12,
    cooldown: 3,
    baseDamage: 25,
    damagePerRank: 12,
    areaRadius: 40,
    duration: 0,
    element: EffectElement.Fire,
    statusEffect: StatusType.Burn,
    statusDuration: 3,
  },
  {
    id: 'frost_nova',
    name: 'Frost Nova',
    description: 'Release a wave of frost, freezing nearby enemies',
    icon: 'skill_frost',
    category: SkillCategory.Magic,
    type: SkillType.Active,
    target: SkillTarget.Circle,
    maxRank: 5,
    requiredLevel: 3,
    prerequisiteSkills: ['fireball'],
    manaCost: 30,
    cooldown: 15,
    baseDamage: 30,
    damagePerRank: 15,
    areaRadius: 70,
    duration: 0,
    element: EffectElement.Ice,
    statusEffect: StatusType.Freeze,
    statusDuration: 2,
  },
  
  // Tier 2
  {
    id: 'chain_lightning',
    name: 'Chain Lightning',
    description: 'Lightning jumps between enemies',
    icon: 'skill_lightning',
    category: SkillCategory.Magic,
    type: SkillType.Active,
    target: SkillTarget.Single,
    maxRank: 5,
    requiredLevel: 8,
    prerequisiteSkills: ['frost_nova'],
    manaCost: 40,
    cooldown: 10,
    baseDamage: 45,
    damagePerRank: 20,
    areaRadius: 120, // Chain range
    duration: 0,
    element: EffectElement.Lightning,
  },
  {
    id: 'meteor',
    name: 'Meteor',
    description: 'Call down meteors in a large area',
    icon: 'skill_meteor',
    category: SkillCategory.Magic,
    type: SkillType.Active,
    target: SkillTarget.Circle,
    maxRank: 5,
    requiredLevel: 20,
    prerequisiteSkills: ['chain_lightning', 'frost_nova'],
    manaCost: 80,
    cooldown: 30,
    baseDamage: 150,
    damagePerRank: 50,
    areaRadius: 150,
    duration: 3,
    element: EffectElement.Fire,
    statusEffect: StatusType.Burn,
    statusDuration: 5,
    knockback: 150,
  },
];

// Defense skill tree
export const DEFENSE_SKILLS: Skill[] = [
  {
    id: 'iron_skin',
    name: 'Iron Skin',
    description: 'Passively increase defense',
    icon: 'skill_iron',
    category: SkillCategory.Defense,
    type: SkillType.Passive,
    target: SkillTarget.Self,
    maxRank: 5,
    requiredLevel: 1,
    prerequisiteSkills: [],
    manaCost: 0,
    cooldown: 0,
    baseDamage: 0,
    damagePerRank: 5, // +5% defense per rank
    areaRadius: 0,
    duration: 0,
  },
  {
    id: 'taunt',
    name: 'Taunt',
    description: 'Force nearby enemies to attack you',
    icon: 'skill_taunt',
    category: SkillCategory.Defense,
    type: SkillType.Active,
    target: SkillTarget.Circle,
    maxRank: 3,
    requiredLevel: 5,
    prerequisiteSkills: ['iron_skin'],
    manaCost: 20,
    cooldown: 10,
    baseDamage: 0,
    damagePerRank: 0,
    areaRadius: 100,
    duration: 3,
  },
  {
    id: 'shield_wall',
    name: 'Shield Wall',
    description: 'Reduce damage taken by 50% for duration',
    icon: 'skill_shield',
    category: SkillCategory.Defense,
    type: SkillType.Active,
    target: SkillTarget.Self,
    maxRank: 5,
    requiredLevel: 10,
    prerequisiteSkills: ['taunt'],
    manaCost: 35,
    cooldown: 20,
    baseDamage: 0,
    damagePerRank: 2, // +2s duration per rank
    areaRadius: 0,
    duration: 5,
  },
];

// Utility skill tree
export const UTILITY_SKILLS: Skill[] = [
  {
    id: 'dash',
    name: 'Dash',
    description: 'Quickly dash in movement direction',
    icon: 'skill_dash',
    category: SkillCategory.Utility,
    type: SkillType.Active,
    target: SkillTarget.Self,
    maxRank: 3,
    requiredLevel: 2,
    prerequisiteSkills: [],
    manaCost: 8,
    cooldown: 5,
    baseDamage: 0,
    damagePerRank: 20, // +20 distance per rank
    areaRadius: 80,
    duration: 0,
  },
  {
    id: 'heal',
    name: 'Heal',
    description: 'Restore health instantly',
    icon: 'skill_heal',
    category: SkillCategory.Utility,
    type: SkillType.Active,
    target: SkillTarget.Self,
    maxRank: 5,
    requiredLevel: 4,
    prerequisiteSkills: [],
    manaCost: 25,
    cooldown: 15,
    baseDamage: -50, // Negative = healing
    damagePerRank: -25,
    areaRadius: 0,
    duration: 0,
  },
];

// Combine all skills
export const ALL_SKILLS: Skill[] = [
  ...COMBAT_SKILLS,
  ...MAGIC_SKILLS,
  ...DEFENSE_SKILLS,
  ...UTILITY_SKILLS,
];

/**
 * Initialize skill system for player
 */
export function initSkills(eid: number): void {
  const data: PlayerSkills = {
    skillPoints: 0,
    nodes: new Map(),
    cooldowns: new Map(),
    activeToggles: new Set(),
  };
  
  // Create nodes for all skills
  for (const skill of ALL_SKILLS) {
    data.nodes.set(skill.id, {
      skill,
      rank: 0,
      unlocked: skill.requiredLevel === 1 && skill.prerequisiteSkills.length === 0,
      x: 0,
      y: 0,
    });
  }
  
  playerSkillData.set(eid, data);
}

/**
 * Award skill points on level up
 */
export function awardSkillPoints(eid: number, points: number = 1): void {
  const data = playerSkillData.get(eid);
  if (data) {
    data.skillPoints += points;
  }
}

/**
 * Get available skill points
 */
export function getAvailableSkillPoints(eid: number): number {
  return playerSkillData.get(eid)?.skillPoints || 0;
}

/**
 * Check if skill can be learned
 */
export function canLearnSkill(eid: number, skillId: string): boolean {
  const data = playerSkillData.get(eid);
  if (!data) return false;
  
  const node = data.nodes.get(skillId);
  if (!node) return false;
  
  // Already maxed
  if (node.rank >= node.skill.maxRank) return false;
  
  // Check skill points
  if (data.skillPoints < 1) return false;
  
  // Check level requirement
  const level = Stats.level[eid];
  if (level < node.skill.requiredLevel) return false;
  
  // Check prerequisites
  for (const prereq of node.skill.prerequisiteSkills) {
    const prereqNode = data.nodes.get(prereq);
    if (!prereqNode || prereqNode.rank === 0) return false;
  }
  
  return true;
}

/**
 * Learn/upgrade a skill
 */
export function learnSkill(eid: number, skillId: string): boolean {
  if (!canLearnSkill(eid, skillId)) return false;
  
  const data = playerSkillData.get(eid);
  if (!data) return false;
  
  const node = data.nodes.get(skillId)!;
  node.rank++;
  node.unlocked = true;
  data.skillPoints--;
  
  // Apply passive effects immediately
  if (node.skill.type === SkillType.Passive) {
    applyPassiveSkill(eid, node.skill, node.rank);
  }
  
  playUISound('confirm');
  return true;
}

/**
 * Apply passive skill effects
 */
function applyPassiveSkill(eid: number, skill: Skill, rank: number): void {
  switch (skill.id) {
    case 'cleave':
      // Cleave is applied during attack
      break;
    case 'iron_skin':
      // Increase defense
      const bonus = skill.damagePerRank * rank;
      Stats.defense[eid] += bonus;
      break;
  }
}

/**
 * Use an active skill
 */
export function useSkill(
  world: GameWorld,
  eid: number,
  skillId: string,
  targetX?: number,
  targetY?: number
): boolean {
  const data = playerSkillData.get(eid);
  if (!data) return false;
  
  const node = data.nodes.get(skillId);
  if (!node || node.rank === 0) return false;
  
  const skill = node.skill;
  
  // Check cooldown
  const currentCooldown = data.cooldowns.get(skillId) || 0;
  if (currentCooldown > 0) return false;
  
  // Check mana
  if (Mana.current[eid] < skill.manaCost) return false;
  
  // Spend mana
  Mana.current[eid] -= skill.manaCost;
  
  // Set cooldown
  data.cooldowns.set(skillId, skill.cooldown);
  
  // Execute skill
  executeSkill(world, eid, skill, node.rank, targetX, targetY);
  
  return true;
}

/**
 * Execute skill effects
 */
function executeSkill(
  world: GameWorld,
  eid: number,
  skill: Skill,
  rank: number,
  targetX?: number,
  targetY?: number
): void {
  const x = Position.x[eid];
  const y = Position.y[eid];
  const damage = skill.baseDamage + skill.damagePerRank * (rank - 1);
  
  switch (skill.id) {
    case 'whirlwind':
      executeWhirlwind(world, eid, x, y, damage, skill.areaRadius);
      break;
      
    case 'ground_slam':
      executeGroundSlam(world, eid, x, y, damage, skill.areaRadius, skill.knockback || 0);
      break;
      
    case 'blade_storm':
      executeBladeStorm(world, eid, x, y, damage, skill.areaRadius, skill.duration);
      break;
      
    case 'fireball':
      executeFireball(world, eid, targetX || x + 50, targetY || y, damage, skill.areaRadius);
      break;
      
    case 'frost_nova':
      executeFrostNova(world, eid, x, y, damage, skill.areaRadius);
      break;
      
    case 'meteor':
      executeMeteor(world, eid, targetX || x, targetY || y, damage, skill.areaRadius);
      break;
      
    case 'heal':
      executeHeal(eid, -damage); // Negative damage = healing
      break;
      
    case 'dash':
      executeDash();
      break;
  }
}

// Skill execution functions
function executeWhirlwind(
  world: GameWorld,
  eid: number,
  x: number,
  y: number,
  damage: number,
  radius: number
): void {
  // Create circular hitbox
  createHitbox(world, eid, {
    x: x - radius,
    y: y - radius,
    width: radius * 2,
    height: radius * 2,
    damage,
    lifetime: 0.3,
    knockback: 50,
  });
  
  // Visual effect
  triggerScreenShake(0.2, 0.3);
  playUISound('open');
}



function executeGroundSlam(
  world: GameWorld,
  eid: number,
  px: number,
  py: number,
  damage: number,
  radius: number,
  knockbackForce: number
): void {
  createHitbox(world, eid, {
    x: px - radius,
    y: py - radius,
    width: radius * 2,
    height: radius * 2,
    damage,
    lifetime: 0.2,
    knockback: knockbackForce,
  });
  
  triggerScreenShake(0.5, 0.5);
  playUISound('open');
}

function executeBladeStorm(
  world: GameWorld,
  eid: number,
  _px: number,
  _py: number,
  damage: number,
  radius: number,
  stormDuration: number
): void {
  // Multiple hits over duration
  const hits = Math.floor(stormDuration * 3); // 3 hits per second
  let hitCount = 0;
  
  const interval = setInterval(() => {
    createHitbox(world, eid, {
      x: Position.x[eid] - radius,
      y: Position.y[eid] - radius,
      width: radius * 2,
      height: radius * 2,
      damage: damage / hits,
      lifetime: 0.2,
    });
    
    hitCount++;
    if (hitCount >= hits) {
      clearInterval(interval);
    }
  }, 1000 / 3);
  
  triggerScreenShake(0.3, stormDuration);
}

function executeFireball(
  world: GameWorld,
  eid: number,
  targetX: number,
  targetY: number,
  damage: number,
  radius: number
): void {
  // Create projectile hitbox that explodes
  createHitbox(world, eid, {
    x: targetX - radius,
    y: targetY - radius,
    width: radius * 2,
    height: radius * 2,
    damage,
    lifetime: 0.2,
    knockback: 30,
  });
}

function executeFrostNova(
  world: GameWorld,
  eid: number,
  px: number,
  py: number,
  damage: number,
  radius: number
): void {
  createHitbox(world, eid, {
    x: px - radius,
    y: py - radius,
    width: radius * 2,
    height: radius * 2,
    damage,
    lifetime: 0.3,
  });
  
  playUISound('open');
}

function executeMeteor(
  world: GameWorld,
  eid: number,
  targetX: number,
  targetY: number,
  damage: number,
  radius: number
): void {
  setTimeout(() => {
    createHitbox(world, eid, {
      x: targetX - radius,
      y: targetY - radius,
      width: radius * 2,
      height: radius * 2,
      damage,
      lifetime: 0.5,
      knockback: 150,
    });
    
    triggerScreenShake(0.8, 1.0);
    playUISound('open');
  }, 1000);
}

function executeHeal(entityId: number, amount: number): void {
  const maxHealth = 100;
  Health.current[entityId] = Math.min(maxHealth, Health.current[entityId] + amount);
  showDamageNumber(Position.x[entityId], Position.y[entityId], amount, false);
  playUISound('open');
}

function executeDash(): void {
  playUISound('confirm');
}

/**
 * Update skill cooldowns
 */
export function updateSkills(_world: GameWorld, deltaTime: number): void {
  for (const data of playerSkillData.values()) {
    for (const [skillId, cooldown] of data.cooldowns.entries()) {
      if (cooldown > 0) {
        data.cooldowns.set(skillId, Math.max(0, cooldown - deltaTime));
      }
    }
  }
}

/**
 * Get skill node data
 */
export function getSkillNode(eid: number, skillId: string): SkillNode | undefined {
  return playerSkillData.get(eid)?.nodes.get(skillId);
}

/**
 * Get all skill data for player
 */
export function getPlayerSkills(eid: number): PlayerSkills | undefined {
  return playerSkillData.get(eid);
}

/**
 * Get skill cooldown
 */
export function getSkillCooldown(eid: number, skillId: string): number {
  return playerSkillData.get(eid)?.cooldowns.get(skillId) || 0;
}

/**
 * Check if skill is unlocked
 */
export function isSkillUnlocked(eid: number, skillId: string): boolean {
  return playerSkillData.get(eid)?.nodes.get(skillId)?.unlocked || false;
}

/**
 * Get skill rank
 */
export function getSkillRank(eid: number, skillId: string): number {
  return playerSkillData.get(eid)?.nodes.get(skillId)?.rank || 0;
}

/**
 * Clear all skill data
 */
export function clearSkills(): void {
  playerSkillData.clear();
}

/**
 * Get save data for skills
 */
export function getSkillSaveData(eid: number): object {
  const data = playerSkillData.get(eid);
  if (!data) return {};
  
  return {
    skillPoints: data.skillPoints,
    skills: Array.from(data.nodes.entries()).map(([id, node]) => ({
      id,
      rank: node.rank,
      unlocked: node.unlocked,
    })),
  };
}

/**
 * Load skill data
 */
export function loadSkillData(eid: number, data: { skillPoints: number; skills: Array<{ id: string; rank: number; unlocked: boolean }> }): void {
  initSkills(eid);
  const playerData = playerSkillData.get(eid)!;
  
  playerData.skillPoints = data.skillPoints;
  
  for (const skillData of data.skills) {
    const node = playerData.nodes.get(skillData.id);
    if (node) {
      node.rank = skillData.rank;
      node.unlocked = skillData.unlocked;
      
      // Re-apply passive effects
      if (node.skill.type === SkillType.Passive && node.rank > 0) {
        applyPassiveSkill(eid, node.skill, node.rank);
      }
    }
  }
}
