/**
 * Swarm Bestiary System
 * 
 * Enemy codex focused on group enemy types:
 * - Track swarms encountered
 * - Weaknesses/resistances discovered
 * - Kill counts and lore
 * - Completion rewards
 */

export const enum EnemyCategory {
  Insectoid = 0,
  Undead = 1,
  Demon = 2,
  Beast = 3,
  Humanoid = 4,
  Elemental = 5,
  Construct = 6,
  Boss = 7,
}

export interface SwarmEntry {
  id: string;
  name: string;
  category: EnemyCategory;
  description: string;
  lore: string;
  
  // Discovery state
  discovered: boolean;
  kills: number;
  weaknessDiscovered: boolean;
  resistanceDiscovered: boolean;
  
  // Stats
  typicalSwarmSize: { min: number; max: number };
  health: number;
  damage: number;
  speed: number;
  
  // Combat info
  weakness?: string;
  resistance?: string;
  specialAbilities: string[];
  
  // Rewards
  xpReward: number;
  dropTable: string[];
}

export interface BestiaryProgress {
  totalDiscovered: number;
  totalSwarmTypes: number;
  totalKills: number;
  categoryProgress: Record<EnemyCategory, number>;
  rewardsClaimed: string[];
}

// Swarm enemy database
const SWARM_DATABASE: SwarmEntry[] = [
  // Insectoid Swarms
  {
    id: 'swarm_bats',
    name: 'Dire Bats',
    category: EnemyCategory.Beast,
    description: 'Clouds of vampiric bats that descend upon prey.',
    lore: 'These bats have developed a taste for human blood. They hunt in colonies of hundreds, blanketing the sky in darkness.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 8, max: 20 },
    health: 30,
    damage: 8,
    speed: 1.5,
    weakness: 'fire',
    resistance: 'dark',
    specialAbilities: ['Echolocation', 'Life Drain'],
    xpReward: 15,
    dropTable: ['bat_wing', 'small_mana'],
  },
  {
    id: 'swarm_rats',
    name: 'Plague Rats',
    category: EnemyCategory.Beast,
    description: 'Disease-ridden rodents that attack in overwhelming numbers.',
    lore: 'Where one rat appears, a hundred follow. Their bites carry a wasting sickness that slowly drains the victim\'s strength.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 10, max: 25 },
    health: 25,
    damage: 6,
    speed: 1.2,
    weakness: 'fire',
    resistance: 'poison',
    specialAbilities: ['Disease', 'Nimble'],
    xpReward: 12,
    dropTable: ['rat_tail', 'diseased_flesh'],
  },
  {
    id: 'swarm_spiders',
    name: 'Brood Spiders',
    category: EnemyCategory.Insectoid,
    description: 'Venomous arachnids that swarm from their nests.',
    lore: 'The Brood Mothers lay hundreds of eggs. When disturbed, the swarm emerges hungry and relentless.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 6, max: 15 },
    health: 35,
    damage: 10,
    speed: 1.0,
    weakness: 'fire',
    resistance: 'ice',
    specialAbilities: ['Web', 'Poison'],
    xpReward: 18,
    dropTable: ['spider_silk', 'venom_sacs'],
  },
  
  // Undead Swarms
  {
    id: 'swarm_skeletons',
    name: 'Skeleton Legion',
    category: EnemyCategory.Undead,
    description: 'Animated bones of fallen soldiers, wielding rusted weapons.',
    lore: 'The dead do not rest easy in these lands. Necromancers raise them by the dozen to serve as eternal soldiers.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 5, max: 12 },
    health: 40,
    damage: 12,
    speed: 0.8,
    weakness: 'light',
    resistance: 'physical',
    specialAbilities: ['Undead', 'Reassemble'],
    xpReward: 20,
    dropTable: ['bone_fragments', 'rusty_weapon'],
  },
  {
    id: 'swarm_zombies',
    name: 'Shambling Horde',
    category: EnemyCategory.Undead,
    description: 'Slow but relentless corpses that overwhelm with numbers.',
    lore: 'The recently deceased rise again, driven by hunger. They feel no pain and know no fear.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 8, max: 18 },
    health: 60,
    damage: 15,
    speed: 0.5,
    weakness: 'fire',
    resistance: 'poison',
    specialAbilities: ['Undead', 'Infectious'],
    xpReward: 22,
    dropTable: ['rotting_flesh', 'tattered_cloth'],
  },
  {
    id: 'swarm_ghosts',
    name: 'Spectral Host',
    category: EnemyCategory.Undead,
    description: 'Ethereal spirits that pass through walls to attack.',
    lore: 'Souls trapped between worlds, their anguish drives them to drain the life from the living.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 4, max: 10 },
    health: 45,
    damage: 18,
    speed: 1.0,
    weakness: 'light',
    resistance: 'physical',
    specialAbilities: ['Ethereal', 'Life Drain', 'Fear'],
    xpReward: 35,
    dropTable: ['ectoplasm', 'soul_shard'],
  },
  
  // Demon Swarms
  {
    id: 'swarm_imps',
    name: 'Imp Swarm',
    category: EnemyCategory.Demon,
    description: 'Small demons that attack in screeching packs.',
    lore: 'The lowest caste of demonkind, but dangerous in numbers. They delight in chaos and destruction.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 10, max: 30 },
    health: 20,
    damage: 8,
    speed: 1.3,
    weakness: 'ice',
    resistance: 'fire',
    specialAbilities: ['Fire Bolt', 'Flight'],
    xpReward: 14,
    dropTable: ['imp_horn', 'demon_ash'],
  },
  {
    id: 'swarm_succubi',
    name: 'Succubi Coven',
    category: EnemyCategory.Demon,
    description: 'Seductive demons that drain life with their touch.',
    lore: 'They appear beautiful but their touch withers flesh. They hunt in covens, overwhelming prey with desire.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 3, max: 6 },
    health: 80,
    damage: 20,
    speed: 1.1,
    weakness: 'light',
    resistance: 'dark',
    specialAbilities: ['Charm', 'Life Drain', 'Teleport'],
    xpReward: 50,
    dropTable: ['succubi_essence', 'demon_wing'],
  },
  
  // Goblinoid Swarms
  {
    id: 'swarm_goblins',
    name: 'Goblin Pack',
    category: EnemyCategory.Humanoid,
    description: 'Cunning creatures that swarm with crude weapons.',
    lore: 'Goblins are individually weak but cunning. They swarm stronger foes, tripping and stabbing from all sides.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 6, max: 15 },
    health: 35,
    damage: 10,
    speed: 1.1,
    weakness: 'fire',
    resistance: 'none',
    specialAbilities: ['Trip', 'Backstab'],
    xpReward: 16,
    dropTable: ['goblin_ear', 'crude_weapon'],
  },
  {
    id: 'swarm_orcs',
    name: 'Orc Warband',
    category: EnemyCategory.Humanoid,
    description: 'Brutish warriors that charge in disorganized mobs.',
    lore: 'Orcs live for battle. When war drums sound, they gather in warbands, seeking glory through bloodshed.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 4, max: 8 },
    health: 80,
    damage: 22,
    speed: 0.9,
    weakness: 'none',
    resistance: 'none',
    specialAbilities: ['Berserk', 'Cleave'],
    xpReward: 35,
    dropTable: ['orc_tusk', 'war_trophy'],
  },
  
  // Elemental Swarms
  {
    id: 'swarm_slimes',
    name: 'Ooze Colony',
    category: EnemyCategory.Elemental,
    description: 'Acidic blobs that merge and split, consuming all.',
    lore: ' alchemical waste and magical runoff create these mindless creatures. They dissolve flesh and metal alike.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 8, max: 20 },
    health: 50,
    damage: 12,
    speed: 0.6,
    weakness: 'ice',
    resistance: 'physical',
    specialAbilities: ['Split', 'Acid', 'Merge'],
    xpReward: 18,
    dropTable: ['slime_gel', 'acid_sacs'],
  },
  
  // Boss Swarms
  {
    id: 'swarm_broodmother',
    name: 'Spider Broodmother',
    category: EnemyCategory.Boss,
    description: 'A massive spider that endlessly spawns offspring.',
    lore: 'The Broodmother has lived for centuries, her hunger insatiable. Her children protect her without question.',
    discovered: false,
    kills: 0,
    weaknessDiscovered: false,
    resistanceDiscovered: false,
    typicalSwarmSize: { min: 1, max: 1 }, // Boss + adds
    health: 2000,
    damage: 45,
    speed: 0.7,
    weakness: 'fire',
    resistance: 'poison',
    specialAbilities: ['Spawn Spiderlings', 'Web Trap', 'Poison Spray'],
    xpReward: 2000,
    dropTable: ['broodmother_fang', 'silk_sack', 'legendary_drop'],
  },
];

// Player bestiary data
const playerBestiary = new Map<number, Map<string, SwarmEntry>>();

/**
 * Initialize bestiary for player
 */
export function initBestiary(eid: number): void {
  // Clone database for player
  const entries = new Map<string, SwarmEntry>();
  for (const entry of SWARM_DATABASE) {
    entries.set(entry.id, { ...entry });
  }
  playerBestiary.set(eid, entries);
}

/**
 * Register enemy kill
 */
export function registerKill(eid: number, enemyId: string, swarmSize: number = 1): void {
  const entries = playerBestiary.get(eid);
  if (!entries) return;
  
  const entry = entries.get(enemyId);
  if (!entry) return;
  
  // Discover entry
  entry.discovered = true;
  entry.kills += swarmSize;
  
  // Milestone discoveries
  if (entry.kills >= 10 && !entry.weaknessDiscovered) {
    entry.weaknessDiscovered = true;
    // Could trigger notification
  }
  if (entry.kills >= 25 && !entry.resistanceDiscovered) {
    entry.resistanceDiscovered = true;
  }
}

/**
 * Discover enemy entry (on first encounter)
 */
export function discoverEnemy(eid: number, enemyId: string): void {
  const entries = playerBestiary.get(eid);
  if (!entries) return;
  
  const entry = entries.get(enemyId);
  if (entry && !entry.discovered) {
    entry.discovered = true;
  }
}

/**
 * Get bestiary entry
 */
export function getBestiaryEntry(eid: number, enemyId: string): SwarmEntry | undefined {
  return playerBestiary.get(eid)?.get(enemyId);
}

/**
 * Get all discovered entries
 */
export function getDiscoveredEntries(eid: number): SwarmEntry[] {
  const entries = playerBestiary.get(eid);
  if (!entries) return [];
  
  return Array.from(entries.values()).filter(e => e.discovered);
}

/**
 * Get entries by category
 */
export function getEntriesByCategory(eid: number, category: EnemyCategory): SwarmEntry[] {
  const entries = playerBestiary.get(eid);
  if (!entries) return [];
  
  return Array.from(entries.values()).filter(e => 
    e.category === category && e.discovered
  );
}

/**
 * Get bestiary progress
 */
export function getBestiaryProgress(eid: number): BestiaryProgress {
  const entries = playerBestiary.get(eid);
  if (!entries) {
    return {
      totalDiscovered: 0,
      totalSwarmTypes: SWARM_DATABASE.length,
      totalKills: 0,
      categoryProgress: {} as Record<EnemyCategory, number>,
      rewardsClaimed: [],
    };
  }
  
  let totalDiscovered = 0;
  let totalKills = 0;
  const categoryCount: Record<number, number> = {};
  const categoryTotal: Record<number, number> = {};
  
  for (const entry of entries.values()) {
    if (entry.discovered) totalDiscovered++;
    totalKills += entry.kills;
    
    categoryTotal[entry.category] = (categoryTotal[entry.category] || 0) + 1;
    if (entry.discovered) {
      categoryCount[entry.category] = (categoryCount[entry.category] || 0) + 1;
    }
  }
  
  const categoryProgress: Record<EnemyCategory, number> = {} as any;
  for (let i = 0; i < 8; i++) {
    const cat = i as EnemyCategory;
    const discovered = categoryCount[cat] || 0;
    const total = categoryTotal[cat] || 0;
    categoryProgress[cat] = total > 0 ? discovered / total : 0;
  }
  
  return {
    totalDiscovered,
    totalSwarmTypes: SWARM_DATABASE.length,
    totalKills,
    categoryProgress,
    rewardsClaimed: [], // Would track claimed rewards
  };
}

/**
 * Check for completion rewards
 */
export function checkCompletionRewards(eid: number): string[] {
  const progress = getBestiaryProgress(eid);
  const rewards: string[] = [];
  
  // Kill milestones
  if (progress.totalKills >= 100 && !progress.rewardsClaimed.includes('kills_100')) {
    rewards.push('Swarm Hunter Title');
  }
  if (progress.totalKills >= 500 && !progress.rewardsClaimed.includes('kills_500')) {
    rewards.push('Exterminator Badge');
  }
  if (progress.totalKills >= 1000 && !progress.rewardsClaimed.includes('kills_1000')) {
    rewards.push('Legend of the Swarm');
  }
  
  // Discovery milestones
  const discoveryPercent = progress.totalDiscovered / progress.totalSwarmTypes;
  if (discoveryPercent >= 0.5 && !progress.rewardsClaimed.includes('discover_half')) {
    rewards.push('Bestiary: 50% Complete');
  }
  if (discoveryPercent >= 1.0 && !progress.rewardsClaimed.includes('discover_all')) {
    rewards.push('Master Bestiary');
  }
  
  return rewards;
}

/**
 * Get swarm info for spawning
 */
export function getSwarmInfo(enemyId: string): SwarmEntry | undefined {
  return SWARM_DATABASE.find(e => e.id === enemyId);
}

/**
 * Get all swarm types
 */
export function getAllSwarmTypes(): SwarmEntry[] {
  return [...SWARM_DATABASE];
}

/**
 * Get swarm types for spawning (by category and difficulty)
 */
export function getSwarmsForSpawn(
  category: EnemyCategory,
  difficulty: number
): SwarmEntry[] {
  return SWARM_DATABASE.filter(e => 
    e.category === category &&
    e.xpReward <= difficulty * 50
  );
}

/**
 * Get weakness bonus against enemy
 */
export function getWeaknessBonus(eid: number, enemyId: string, damageType: string): number {
  const entry = getBestiaryEntry(eid, enemyId);
  if (!entry || !entry.weaknessDiscovered) return 1.0;
  
  if (entry.weakness === damageType) return 1.5;
  if (entry.resistance === damageType) return 0.5;
  return 1.0;
}

/**
 * Clear bestiary data
 */
export function clearBestiary(): void {
  playerBestiary.clear();
}

/**
 * Get save data
 */
export function getBestiarySaveData(eid: number): object {
  const entries = playerBestiary.get(eid);
  if (!entries) return {};
  
  return {
    entries: Array.from(entries.entries()).map(([id, entry]) => ({
      id,
      discovered: entry.discovered,
      kills: entry.kills,
      weaknessDiscovered: entry.weaknessDiscovered,
      resistanceDiscovered: entry.resistanceDiscovered,
    })),
  };
}

/**
 * Load save data
 */
export function loadBestiaryData(eid: number, data: { entries: Array<{ id: string; discovered: boolean; kills: number; weaknessDiscovered: boolean; resistanceDiscovered: boolean }> }): void {
  initBestiary(eid);
  const entries = playerBestiary.get(eid)!;
  
  for (const saved of data.entries) {
    const entry = entries.get(saved.id);
    if (entry) {
      entry.discovered = saved.discovered;
      entry.kills = saved.kills;
      entry.weaknessDiscovered = saved.weaknessDiscovered;
      entry.resistanceDiscovered = saved.resistanceDiscovered;
    }
  }
}
