/**
 * Equipment Upgrade System
 * 
 * Blacksmith enhancement system for weapons and armor.
 * Material costs, success rates, and stat improvements.
 */

import { GameWorld } from '../../core/ecs/world';
import { Equipment, EquipmentSlot, getEquippedItem, getUpgradeLevel, setUpgradeLevel } from '../../core/ecs/components/equipment';
import { Player } from '../../core/ecs/components/player';
import { Health } from '../../core/ecs/components/health';

import { getItem, AnyItem, ItemRarity } from '../../data/items';
import { playUISound } from '../../audio';
import { createParticleEmitter } from '../render/particles';

// Upgrade levels and their bonuses
export const MAX_UPGRADE_LEVEL = 10;

// Upgrade costs by rarity and level
export interface UpgradeCost {
  gold: number;
  materials: Array<{ materialId: string; count: number }>;
  successRate: number; // 0-1
  bonusStats: {
    attack?: number;
    defense?: number;
    magicAttack?: number;
    magicDefense?: number;
    hp?: number;
    mp?: number;
  };
}

// Base upgrade costs
const BASE_UPGRADE_COSTS: UpgradeCost[] = [
  { // +1
    gold: 100,
    materials: [{ materialId: 'iron_ore', count: 2 }],
    successRate: 1.0,
    bonusStats: { attack: 2, defense: 1 },
  },
  { // +2
    gold: 200,
    materials: [{ materialId: 'iron_ore', count: 3 }],
    successRate: 0.95,
    bonusStats: { attack: 3, defense: 2 },
  },
  { // +3
    gold: 350,
    materials: [
      { materialId: 'iron_ore', count: 3 },
      { materialId: 'coal', count: 1 },
    ],
    successRate: 0.90,
    bonusStats: { attack: 5, defense: 3 },
  },
  { // +4
    gold: 550,
    materials: [
      { materialId: 'steel_ingot', count: 2 },
      { materialId: 'coal', count: 2 },
    ],
    successRate: 0.85,
    bonusStats: { attack: 7, defense: 4, hp: 10 },
  },
  { // +5
    gold: 800,
    materials: [
      { materialId: 'steel_ingot', count: 3 },
      { materialId: 'mithril_shard', count: 1 },
    ],
    successRate: 0.80,
    bonusStats: { attack: 10, defense: 6, hp: 20 },
  },
  { // +6
    gold: 1100,
    materials: [
      { materialId: 'mithril_shard', count: 2 },
      { materialId: 'crystal_shard', count: 1 },
    ],
    successRate: 0.75,
    bonusStats: { attack: 13, defense: 8, hp: 30, mp: 10 },
  },
  { // +7
    gold: 1450,
    materials: [
      { materialId: 'mithril_shard', count: 3 },
      { materialId: 'crystal_shard', count: 2 },
      { materialId: 'mana_essence', count: 1 },
    ],
    successRate: 0.70,
    bonusStats: { attack: 17, defense: 11, hp: 45, mp: 20 },
  },
  { // +8
    gold: 1850,
    materials: [
      { materialId: 'crystal_shard', count: 3 },
      { materialId: 'dragon_scale', count: 1 },
      { materialId: 'mana_essence', count: 2 },
    ],
    successRate: 0.65,
    bonusStats: { attack: 22, defense: 15, hp: 65, mp: 35 },
  },
  { // +9
    gold: 2300,
    materials: [
      { materialId: 'dragon_scale', count: 2 },
      { materialId: 'phoenix_feather', count: 1 },
      { materialId: 'spirit_essence', count: 1 },
    ],
    successRate: 0.60,
    bonusStats: { attack: 28, defense: 20, hp: 90, mp: 55 },
  },
  { // +10 (Max)
    gold: 3000,
    materials: [
      { materialId: 'dragon_scale', count: 3 },
      { materialId: 'phoenix_feather', count: 2 },
      { materialId: 'spirit_essence', count: 2 },
      { materialId: 'prism_fragment', count: 1 },
    ],
    successRate: 0.55,
    bonusStats: { attack: 40, defense: 30, hp: 150, mp: 100 },
  },
];

// Rarity multipliers for cost
const RARITY_MULTIPLIERS: Record<ItemRarity, number> = {
  [ItemRarity.Common]: 1.0,
  [ItemRarity.Uncommon]: 1.2,
  [ItemRarity.Rare]: 1.5,
  [ItemRarity.Epic]: 2.0,
  [ItemRarity.Legendary]: 3.0,
};

// Equipment upgrade tracking (for save/load)
interface UpgradeData {
  slot: EquipmentSlot;
  itemId: string;
  level: number;
  totalBonuses: {
    attack: number;
    defense: number;
    magicAttack: number;
    magicDefense: number;
    hp: number;
    mp: number;
  };
}

const equipmentUpgrades = new Map<number, Map<EquipmentSlot, UpgradeData>>();

/**
 * Get upgrade cost for item
 */
export function getUpgradeCost(item: AnyItem, currentLevel: number): UpgradeCost | null {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return null;

  const baseCost = BASE_UPGRADE_COSTS[currentLevel];
  if (!baseCost) return null;

  const multiplier = RARITY_MULTIPLIERS[item.rarity] || 1.0;

  return {
    gold: Math.floor(baseCost.gold * multiplier),
    materials: baseCost.materials.map(m => ({
      materialId: m.materialId,
      count: Math.ceil(m.count * multiplier),
    })),
    successRate: baseCost.successRate,
    bonusStats: baseCost.bonusStats,
  };
}

/**
 * Attempt to upgrade equipment
 */
export function upgradeEquipment(
  _world: GameWorld,
  eid: number,
  slot: EquipmentSlot,
  hasMaterials: (materialId: string, count: number) => boolean,
  consumeMaterials: (materialId: string, count: number) => boolean
): { success: boolean; message: string; newLevel?: number } {
  const itemId = getEquippedItem(eid, slot);
  if (!itemId) {
    return { success: false, message: 'No item equipped in this slot' };
  }

  const item = getItem(itemId.toString());
  if (!item) {
    return { success: false, message: 'Item not found' };
  }

  const currentLevel = getUpgradeLevel(eid, slot);
  if (currentLevel >= MAX_UPGRADE_LEVEL) {
    return { success: false, message: 'Item already at maximum upgrade level' };
  }

  const cost = getUpgradeCost(item, currentLevel);
  if (!cost) {
    return { success: false, message: 'Upgrade not available' };
  }

  // Check gold
  const gold = Player.gold[eid];
  if (gold < cost.gold) {
    return { success: false, message: `Need ${cost.gold} gold` };
  }

  // Check materials
  for (const mat of cost.materials) {
    if (!hasMaterials(mat.materialId, mat.count)) {
      return { success: false, message: `Missing ${mat.materialId}` };
    }
  }

  // Consume resources
  Player.gold[eid] -= cost.gold;
  for (const mat of cost.materials) {
    consumeMaterials(mat.materialId, mat.count);
  }

  // Roll for success
  const roll = Math.random();
  if (roll > cost.successRate) {
    // Failure - resources lost, no upgrade
    playUISound('cancel');
    
    // Visual feedback for failure
    createParticleEmitter({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      type: 'smoke',
      color: 0x666666,
      count: 10,
    });

    return { success: false, message: 'Upgrade failed!' };
  }

  // Success!
  const newLevel = currentLevel + 1;
  setUpgradeLevel(eid, slot, newLevel);

  // Apply stat bonuses
  applyUpgradeBonuses(eid, slot, cost.bonusStats);

  // Store upgrade data
  storeUpgradeData(eid, slot, itemId.toString(), newLevel, cost.bonusStats);

  playUISound('confirm');

  // Visual feedback for success
  createParticleEmitter({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    type: 'sparkle',
    count: 20,
  });

  // Dispatch event
  window.dispatchEvent(new CustomEvent('equipment:upgraded', {
    detail: {
      eid,
      slot,
      itemId,
      newLevel,
      bonuses: cost.bonusStats,
    }
  }));

  return {
    success: true,
    message: `Success! ${item.name} +${newLevel}`,
    newLevel,
  };
}

/**
 * Apply upgrade bonuses to entity stats
 */
function applyUpgradeBonuses(
  eid: number,
  slot: EquipmentSlot,
  bonuses: UpgradeCost['bonusStats']
): void {
  // Store bonuses in Equipment component for calculation
  // Apply based on slot type
  switch (slot) {
    case EquipmentSlot.Weapon:
      if (bonuses.attack) Equipment.bonusAttack[eid] += bonuses.attack;
      if (bonuses.magicAttack) Equipment.bonusMagicAttack[eid] += bonuses.magicAttack;
      break;
    case EquipmentSlot.Armor:
    case EquipmentSlot.Helmet:
      if (bonuses.defense) Equipment.bonusDefense[eid] += bonuses.defense;
      if (bonuses.magicDefense) Equipment.bonusMagicDefense[eid] += bonuses.magicDefense;
      break;
    case EquipmentSlot.Accessory1:
    case EquipmentSlot.Accessory2:
      if (bonuses.hp) Equipment.bonusMaxHp[eid] += bonuses.hp;
      if (bonuses.mp) Equipment.bonusMaxMp[eid] += bonuses.mp;
      break;
  }

  // Apply HP/MP bonuses immediately
  if (bonuses.hp) {
    Health.max[eid] += bonuses.hp;
    Health.current[eid] += bonuses.hp;
  }
}

/**
 * Store upgrade data for save/load
 */
function storeUpgradeData(
  eid: number,
  slot: EquipmentSlot,
  itemId: string,
  level: number,
  bonuses: UpgradeCost['bonusStats']
): void {
  if (!equipmentUpgrades.has(eid)) {
    equipmentUpgrades.set(eid, new Map());
  }

  const entityUpgrades = equipmentUpgrades.get(eid)!;
  const existing = entityUpgrades.get(slot);

  const newBonuses = {
    attack: (existing?.totalBonuses.attack || 0) + (bonuses.attack || 0),
    defense: (existing?.totalBonuses.defense || 0) + (bonuses.defense || 0),
    magicAttack: (existing?.totalBonuses.magicAttack || 0) + (bonuses.magicAttack || 0),
    magicDefense: (existing?.totalBonuses.magicDefense || 0) + (bonuses.magicDefense || 0),
    hp: (existing?.totalBonuses.hp || 0) + (bonuses.hp || 0),
    mp: (existing?.totalBonuses.mp || 0) + (bonuses.mp || 0),
  };

  entityUpgrades.set(slot, {
    slot,
    itemId,
    level,
    totalBonuses: newBonuses,
  });
}

/**
 * Get upgrade info for display
 */
export function getUpgradeInfo(eid: number, slot: EquipmentSlot): {
  currentLevel: number;
  nextLevel: number | null;
  cost: UpgradeCost | null;
  totalBonuses: UpgradeCost['bonusStats'];
} | null {
  const itemId = getEquippedItem(eid, slot);
  if (!itemId) return null;

  const item = getItem(itemId.toString());
  if (!item) return null;

  const currentLevel = getUpgradeLevel(eid, slot);
  const cost = getUpgradeCost(item, currentLevel);

  const entityUpgrades = equipmentUpgrades.get(eid);
  const data = entityUpgrades?.get(slot);

  return {
    currentLevel,
    nextLevel: currentLevel < MAX_UPGRADE_LEVEL ? currentLevel + 1 : null,
    cost,
    totalBonuses: data?.totalBonuses || {
      attack: 0,
      defense: 0,
      magicAttack: 0,
      magicDefense: 0,
      hp: 0,
      mp: 0,
    },
  };
}

/**
 * Calculate total upgrade bonuses for entity
 */
export function getTotalUpgradeBonuses(eid: number): UpgradeCost['bonusStats'] {
  const entityUpgrades = equipmentUpgrades.get(eid);
  if (!entityUpgrades) return { attack: 0, defense: 0, magicAttack: 0, magicDefense: 0, hp: 0, mp: 0 };

  const totals = {
    attack: 0,
    defense: 0,
    magicAttack: 0,
    magicDefense: 0,
    hp: 0,
    mp: 0,
  };

  for (const data of entityUpgrades.values()) {
    totals.attack += data.totalBonuses.attack;
    totals.defense += data.totalBonuses.defense;
    totals.magicAttack += data.totalBonuses.magicAttack;
    totals.magicDefense += data.totalBonuses.magicDefense;
    totals.hp += data.totalBonuses.hp;
    totals.mp += data.totalBonuses.mp;
  }

  return totals;
}

/**
 * Get upgrade success rate display color
 */
export function getSuccessRateColor(rate: number): string {
  if (rate >= 0.9) return '#4aff4a'; // Green
  if (rate >= 0.75) return '#ffff4a'; // Yellow
  if (rate >= 0.6) return '#ffaa4a'; // Orange
  return '#ff4a4a'; // Red
}

/**
 * Save upgrade data
 */
export function getUpgradeSaveData(eid: number): UpgradeData[] {
  const entityUpgrades = equipmentUpgrades.get(eid);
  if (!entityUpgrades) return [];
  return Array.from(entityUpgrades.values());
}

/**
 * Load upgrade data
 */
export function loadUpgradeData(eid: number, data: UpgradeData[]): void {
  const map = new Map<EquipmentSlot, UpgradeData>();
  for (const upgrade of data) {
    map.set(upgrade.slot, upgrade);
    
    // Re-apply bonuses
    setUpgradeLevel(eid, upgrade.slot, upgrade.level);
    applyUpgradeBonuses(eid, upgrade.slot, upgrade.totalBonuses);
  }
  equipmentUpgrades.set(eid, map);
}

/**
 * Clear upgrade data (on death/respawn)
 */
export function clearUpgradeData(eid: number): void {
  equipmentUpgrades.delete(eid);
}

/**
 * Get upgrade level display suffix
 */
export function getUpgradeSuffix(level: number): string {
  if (level <= 0) return '';
  return ` +${level}`;
}
