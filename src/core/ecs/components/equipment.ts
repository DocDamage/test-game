/**
 * Equipment Component
 * 
 * Stores equipped items for an entity.
 * Manages weapon, armor, and accessory slots.
 */

import { defineComponent, Types } from 'bitecs';

// Equipment slot indices
export const enum EquipmentSlot {
  Weapon = 0,
  Armor = 1,
  Helmet = 2,
  Accessory1 = 3,
  Accessory2 = 4,
  MAX_SLOTS = 5,
}

export const Equipment = defineComponent({
  // Equipped item IDs (index into item data)
  slots: [Types.ui32, EquipmentSlot.MAX_SLOTS],
  
  // Upgrade levels for each equipped item
  upgradeLevels: [Types.ui8, EquipmentSlot.MAX_SLOTS],
  
  // Calculated stat bonuses from equipment
  bonusAttack: Types.i32,
  bonusDefense: Types.i32,
  bonusMagicAttack: Types.i32,
  bonusMagicDefense: Types.i32,
  bonusMaxHp: Types.i32,
  bonusMaxMp: Types.i32,
  bonusSpeed: Types.f32,
  bonusCritChance: Types.f32,
  bonusCritDamage: Types.f32,
  
  // Elemental resistances (percent)
  fireResist: Types.i8,
  iceResist: Types.i8,
  lightningResist: Types.i8,
  waterResist: Types.i8,
  windResist: Types.i8,
  earthResist: Types.i8,
  lightResist: Types.i8,
  darkResist: Types.i8,
});

/**
 * Helper functions for Equipment component
 */
export function setEquipment(eid: number) {
  // Clear all slots
  for (let i = 0; i < EquipmentSlot.MAX_SLOTS; i++) {
    Equipment.slots[eid][i] = 0;
    Equipment.upgradeLevels[eid][i] = 0;
  }
  
  // Reset bonuses
  Equipment.bonusAttack[eid] = 0;
  Equipment.bonusDefense[eid] = 0;
  Equipment.bonusMagicAttack[eid] = 0;
  Equipment.bonusMagicDefense[eid] = 0;
  Equipment.bonusMaxHp[eid] = 0;
  Equipment.bonusMaxMp[eid] = 0;
  Equipment.bonusSpeed[eid] = 0;
  Equipment.bonusCritChance[eid] = 0;
  Equipment.bonusCritDamage[eid] = 0;
  
  // Reset resistances
  Equipment.fireResist[eid] = 0;
  Equipment.iceResist[eid] = 0;
  Equipment.lightningResist[eid] = 0;
  Equipment.waterResist[eid] = 0;
  Equipment.windResist[eid] = 0;
  Equipment.earthResist[eid] = 0;
  Equipment.lightResist[eid] = 0;
  Equipment.darkResist[eid] = 0;
}

export function equipItem(eid: number, slot: EquipmentSlot, itemId: number): number {
  if (slot < 0 || slot >= EquipmentSlot.MAX_SLOTS) {
    return 0;
  }
  
  // Return previously equipped item
  const previousItem = Equipment.slots[eid][slot];
  
  Equipment.slots[eid][slot] = itemId;
  Equipment.upgradeLevels[eid][slot] = 0; // Reset upgrade level for new item
  
  return previousItem;
}

export function unequipItem(eid: number, slot: EquipmentSlot): number {
  if (slot < 0 || slot >= EquipmentSlot.MAX_SLOTS) {
    return 0;
  }
  
  const previousItem = Equipment.slots[eid][slot];
  Equipment.slots[eid][slot] = 0;
  Equipment.upgradeLevels[eid][slot] = 0;
  
  return previousItem;
}

export function getEquippedItem(eid: number, slot: EquipmentSlot): number {
  if (slot < 0 || slot >= EquipmentSlot.MAX_SLOTS) {
    return 0;
  }
  return Equipment.slots[eid][slot];
}

export function hasEquippedItem(eid: number, slot: EquipmentSlot): boolean {
  return Equipment.slots[eid][slot] !== 0;
}

export function getUpgradeLevel(eid: number, slot: EquipmentSlot): number {
  if (slot < 0 || slot >= EquipmentSlot.MAX_SLOTS) {
    return 0;
  }
  return Equipment.upgradeLevels[eid][slot];
}

export function setUpgradeLevel(eid: number, slot: EquipmentSlot, level: number): boolean {
  if (slot < 0 || slot >= EquipmentSlot.MAX_SLOTS) {
    return false;
  }
  Equipment.upgradeLevels[eid][slot] = Math.min(10, level); // Max upgrade level 10
  return true;
}

export function upgradeItem(eid: number, slot: EquipmentSlot): boolean {
  if (slot < 0 || slot >= EquipmentSlot.MAX_SLOTS) {
    return false;
  }
  if (Equipment.slots[eid][slot] === 0) {
    return false; // No item equipped
  }
  if (Equipment.upgradeLevels[eid][slot] >= 10) {
    return false; // Already max level
  }
  
  Equipment.upgradeLevels[eid][slot]++;
  return true;
}

// Get weapon slot specifically (common operation)
export function getWeapon(eid: number): number {
  return Equipment.slots[eid][EquipmentSlot.Weapon];
}

// Get armor slots combined
export function getTotalArmorDefense(eid: number): number {
  // This would normally calculate based on equipped items
  // For now, return the bonus defense
  return Equipment.bonusDefense[eid];
}

// Check if any equipment has elemental properties
export function getEquippedElement(_eid: number): number {
  // This would check the weapon for elemental damage
  // Placeholder - would need item data integration
  return 0;
}
