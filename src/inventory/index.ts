/**
 * Inventory Module
 * 
 * Central export for all inventory-related functionality.
 */

export {
  giveItem,
  takeItem,
  playerHasItem,
  getPlayerItemCount,
  getInventoryItems,
  getItemsByType,
  equipFromInventory,
  unequipToInventory,
  getEquippedItems,
  getSlotName,
  useConsumable,
  dropItem,
  moveItem,
  getInventorySummary,
} from './inventory-manager';

export type {
  InventoryItem,
  EquippedItem,
} from './inventory-manager';
