/**
 * Inventory Manager
 * 
 * Central system for managing inventory operations.
 * Connects ECS components with item data.
 */

import { GameWorld } from '../core/ecs/world';
import { Inventory, addItem, removeItem, hasItem, getItemCount, isInventoryFull, MAX_INVENTORY_SLOTS } from '../core/ecs/components/inventory';
import { Equipment, EquipmentSlot, equipItem, unequipItem, getEquippedItem } from '../core/ecs/components/equipment';
import { getItem, ItemType, AnyItem } from '../data/items';
import { playItemPickupSound, playEquipSound } from '../audio';

// String ID to numeric ID mapping (for ECS storage)
const itemIdMap = new Map<string, number>();
let nextItemId = 1;

export function getNumericItemId(itemId: string): number {
  if (!itemIdMap.has(itemId)) {
    itemIdMap.set(itemId, nextItemId++);
  }
  return itemIdMap.get(itemId)!;
}

export function getStringItemId(numericId: number): string | null {
  for (const [strId, numId] of itemIdMap.entries()) {
    if (numId === numericId) return strId;
  }
  return null;
}

export interface InventoryItem {
  slot: number;
  itemId: string;
  count: number;
  item: AnyItem;
}

export interface EquippedItem {
  slot: EquipmentSlot;
  slotName: string;
  itemId: string;
  item: AnyItem;
  upgradeLevel: number;
}

/**
 * Add item to inventory by string ID
 */
export function giveItem(_world: GameWorld, eid: number, itemId: string, count: number = 1): boolean {
  const item = getItem(itemId);
  if (!item) {
    console.warn(`Item not found: ${itemId}`);
    return false;
  }

  const numericId = getNumericItemId(itemId);
  const success = addItem(eid, numericId, count);
  
  if (success) {
    playItemPickupSound();
    window.dispatchEvent(new CustomEvent('inventory:added', { 
      detail: { eid, itemId, count, item } 
    }));
  }
  
  return success;
}

/**
 * Remove item from inventory
 */
export function takeItem(_world: GameWorld, eid: number, itemId: string, count: number = 1): boolean {
  const numericId = getNumericItemId(itemId);
  const success = removeItem(eid, numericId, count);
  
  if (success) {
    window.dispatchEvent(new CustomEvent('inventory:removed', { 
      detail: { eid, itemId, count } 
    }));
  }
  
  return success;
}

/**
 * Check if entity has item
 */
export function playerHasItem(eid: number, itemId: string, count: number = 1): boolean {
  const numericId = getNumericItemId(itemId);
  return hasItem(eid, numericId, count);
}

/**
 * Get item count in inventory
 */
export function getPlayerItemCount(eid: number, itemId: string): number {
  const numericId = getNumericItemId(itemId);
  return getItemCount(eid, numericId);
}

/**
 * Get all inventory items
 */
export function getInventoryItems(eid: number): InventoryItem[] {
  const items: InventoryItem[] = [];
  const slotCount = Inventory.itemSlots[eid];
  
  for (let i = 0; i < slotCount; i++) {
    const numericId = Inventory.items[eid][i];
    const strId = getStringItemId(numericId);
    if (strId) {
      const item = getItem(strId);
      if (item) {
        items.push({
          slot: i,
          itemId: strId,
          count: Inventory.itemCounts[eid][i],
          item,
        });
      }
    }
  }
  
  return items;
}

/**
 * Get items by type
 */
export function getItemsByType(eid: number, type: ItemType): InventoryItem[] {
  return getInventoryItems(eid).filter(invItem => invItem.item.type === type);
}

/**
 * Equip an item from inventory
 */
export function equipFromInventory(_world: GameWorld, eid: number, inventorySlot: number): boolean {
  if (inventorySlot >= Inventory.itemSlots[eid]) {
    return false;
  }

  const numericId = Inventory.items[eid][inventorySlot];
  const strId = getStringItemId(numericId);
  if (!strId) return false;

  const item = getItem(strId);
  if (!item) return false;

  // Determine equipment slot
  let slot: EquipmentSlot | null = null;
  switch (item.type) {
    case ItemType.Weapon:
      slot = EquipmentSlot.Weapon;
      break;
    case ItemType.Armor:
      slot = EquipmentSlot.Armor;
      break;
    case ItemType.Helmet:
      slot = EquipmentSlot.Helmet;
      break;
    case ItemType.Accessory:
      // Use first empty accessory slot, or slot 1 if both full
      if (!getEquippedItem(eid, EquipmentSlot.Accessory1)) {
        slot = EquipmentSlot.Accessory1;
      } else {
        slot = EquipmentSlot.Accessory2;
      }
      break;
    default:
      return false; // Not equippable
  }

  // Unequip current item if any
  const currentEquipped = getEquippedItem(eid, slot);
  if (currentEquipped) {
    // Return to inventory
    const currentStrId = getStringItemId(currentEquipped);
    if (currentStrId) {
      addItem(eid, currentEquipped, 1);
    }
  }

  // Equip new item
  equipItem(eid, slot, numericId);
  
  // Remove from inventory
  removeItem(eid, numericId, 1);

  playEquipSound();
  window.dispatchEvent(new CustomEvent('equipment:equipped', { 
    detail: { eid, slot, itemId: strId, item } 
  }));

  return true;
}

/**
 * Unequip item to inventory
 */
export function unequipToInventory(_world: GameWorld, eid: number, slot: EquipmentSlot): boolean {
  const numericId = getEquippedItem(eid, slot);
  if (!numericId) return false;

  // Try to add to inventory
  if (isInventoryFull(eid)) {
    return false; // Inventory full
  }

  addItem(eid, numericId, 1);
  unequipItem(eid, slot);

  const strId = getStringItemId(numericId);
  window.dispatchEvent(new CustomEvent('equipment:unequipped', { 
    detail: { eid, slot, itemId: strId } 
  }));

  return true;
}

/**
 * Get all equipped items
 */
export function getEquippedItems(eid: number): EquippedItem[] {
  const items: EquippedItem[] = [];
  const slots = [
    { slot: EquipmentSlot.Weapon, name: 'Weapon' },
    { slot: EquipmentSlot.Armor, name: 'Armor' },
    { slot: EquipmentSlot.Helmet, name: 'Helmet' },
    { slot: EquipmentSlot.Accessory1, name: 'Accessory 1' },
    { slot: EquipmentSlot.Accessory2, name: 'Accessory 2' },
  ];

  for (const { slot, name } of slots) {
    const numericId = getEquippedItem(eid, slot);
    if (numericId) {
      const strId = getStringItemId(numericId);
      if (strId) {
        const item = getItem(strId);
        if (item) {
          items.push({
            slot,
            slotName: name,
            itemId: strId,
            item,
            upgradeLevel: Equipment.upgradeLevels[eid][slot],
          });
        }
      }
    }
  }

  return items;
}

/**
 * Get equipment slot name
 */
export function getSlotName(slot: EquipmentSlot): string {
  const names: Record<number, string> = {
    [EquipmentSlot.Weapon]: 'Weapon',
    [EquipmentSlot.Armor]: 'Armor',
    [EquipmentSlot.Helmet]: 'Helmet',
    [EquipmentSlot.Accessory1]: 'Accessory 1',
    [EquipmentSlot.Accessory2]: 'Accessory 2',
  };
  return names[slot] || 'Unknown';
}

/**
 * Use a consumable item
 */
export function useConsumable(_world: GameWorld, eid: number, inventorySlot: number): boolean {
  if (inventorySlot >= Inventory.itemSlots[eid]) {
    return false;
  }

  const numericId = Inventory.items[eid][inventorySlot];
  const strId = getStringItemId(numericId);
  if (!strId) return false;

  const item = getItem(strId);
  if (!item || item.type !== ItemType.Consumable) {
    return false;
  }

  // Apply effect (would integrate with health/mana systems)
  // For now, just remove the item
  removeItem(eid, numericId, 1);

  window.dispatchEvent(new CustomEvent('inventory:used', { 
    detail: { eid, itemId: strId, item } 
  }));

  return true;
}

/**
 * Drop an item (remove from inventory)
 */
export function dropItem(_world: GameWorld, eid: number, inventorySlot: number, count: number = 1): boolean {
  if (inventorySlot >= Inventory.itemSlots[eid]) {
    return false;
  }

  const numericId = Inventory.items[eid][inventorySlot];
  const strId = getStringItemId(numericId);
  
  const success = removeItem(eid, numericId, count);
  
  if (success && strId) {
    window.dispatchEvent(new CustomEvent('inventory:dropped', { 
      detail: { eid, itemId: strId, count } 
    }));
  }

  return success;
}

/**
 * Move item between slots (for inventory organization)
 */
export function moveItem(eid: number, fromSlot: number, toSlot: number): boolean {
  const slotCount = Inventory.itemSlots[eid];
  
  if (fromSlot >= slotCount || toSlot >= MAX_INVENTORY_SLOTS) {
    return false;
  }

  // Get item at fromSlot
  const fromItemId = Inventory.items[eid][fromSlot];
  const fromCount = Inventory.itemCounts[eid][fromSlot];

  // Get item at toSlot (if any)
  const toItemId = toSlot < slotCount ? Inventory.items[eid][toSlot] : 0;
  const toCount = toSlot < slotCount ? Inventory.itemCounts[eid][toSlot] : 0;

  // If same item type, stack them
  if (toItemId === fromItemId && fromItemId !== 0) {
    Inventory.itemCounts[eid][toSlot] += fromCount;
    // Remove from slot
    removeItem(eid, fromItemId, fromCount);
    return true;
  }

  // Swap items
  Inventory.items[eid][fromSlot] = toItemId;
  Inventory.itemCounts[eid][fromSlot] = toCount;
  
  if (toSlot >= slotCount && toItemId !== 0) {
    // Expanding inventory
    Inventory.items[eid][toSlot] = fromItemId;
    Inventory.itemCounts[eid][toSlot] = fromCount;
  } else {
    Inventory.items[eid][toSlot] = fromItemId;
    Inventory.itemCounts[eid][toSlot] = fromCount;
  }

  return true;
}

/**
 * Get inventory summary
 */
export function getInventorySummary(eid: number): {
  usedSlots: number;
  maxSlots: number;
  totalItems: number;
  itemsByType: Record<string, number>;
} {
  const items = getInventoryItems(eid);
  const byType: Record<string, number> = {};
  
  let totalItems = 0;
  for (const item of items) {
    byType[item.item.type] = (byType[item.item.type] || 0) + item.count;
    totalItems += item.count;
  }

  return {
    usedSlots: Inventory.itemSlots[eid],
    maxSlots: Inventory.maxSlots[eid],
    totalItems,
    itemsByType: byType,
  };
}
