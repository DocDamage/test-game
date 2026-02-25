/**
 * Inventory Component
 * 
 * Stores items and materials for an entity.
 * Uses a slot-based system with material stack tracking.
 */

import { defineComponent, Types } from 'bitecs';

// Maximum inventory slots
export const MAX_INVENTORY_SLOTS = 48;
export const MAX_MATERIAL_TYPES = 32;

export const Inventory = defineComponent({
  // Item slots (item IDs)
  items: [Types.ui32, MAX_INVENTORY_SLOTS],
  itemCounts: [Types.ui32, MAX_INVENTORY_SLOTS],
  itemSlots: Types.ui8, // Number of used slots
  
  // Material storage (separate from items)
  materialIds: [Types.ui32, MAX_MATERIAL_TYPES],
  materialCounts: [Types.ui32, MAX_MATERIAL_TYPES],
  materialTypes: Types.ui8, // Number of different materials
  
  // Gold is stored in Player component
  maxSlots: Types.ui8,
});

// Item slot data structure (for external use)
export interface ItemSlot {
  itemId: number;
  count: number;
}

/**
 * Helper functions for Inventory component
 */
export function setInventory(eid: number, maxSlots: number = MAX_INVENTORY_SLOTS) {
  // Clear item slots
  for (let i = 0; i < MAX_INVENTORY_SLOTS; i++) {
    Inventory.items[eid][i] = 0;
    Inventory.itemCounts[eid][i] = 0;
  }
  Inventory.itemSlots[eid] = 0;
  
  // Clear materials
  for (let i = 0; i < MAX_MATERIAL_TYPES; i++) {
    Inventory.materialIds[eid][i] = 0;
    Inventory.materialCounts[eid][i] = 0;
  }
  Inventory.materialTypes[eid] = 0;
  
  Inventory.maxSlots[eid] = maxSlots;
}

// Item management
export function addItem(eid: number, itemId: number, count: number = 1): boolean {
  // First, try to stack with existing items
  for (let i = 0; i < Inventory.itemSlots[eid]; i++) {
    if (Inventory.items[eid][i] === itemId) {
      Inventory.itemCounts[eid][i] += count;
      return true;
    }
  }
  
  // If not stackable or not found, add to new slot
  if (Inventory.itemSlots[eid] >= Inventory.maxSlots[eid]) {
    return false; // Inventory full
  }
  
  const slot = Inventory.itemSlots[eid];
  Inventory.items[eid][slot] = itemId;
  Inventory.itemCounts[eid][slot] = count;
  Inventory.itemSlots[eid]++;
  return true;
}

export function removeItem(eid: number, itemId: number, count: number = 1): boolean {
  for (let i = 0; i < Inventory.itemSlots[eid]; i++) {
    if (Inventory.items[eid][i] === itemId) {
      if (Inventory.itemCounts[eid][i] >= count) {
        Inventory.itemCounts[eid][i] -= count;
        
        // Remove slot if empty
        if (Inventory.itemCounts[eid][i] <= 0) {
          // Shift remaining items
          for (let j = i; j < Inventory.itemSlots[eid] - 1; j++) {
            Inventory.items[eid][j] = Inventory.items[eid][j + 1];
            Inventory.itemCounts[eid][j] = Inventory.itemCounts[eid][j + 1];
          }
          Inventory.items[eid][Inventory.itemSlots[eid] - 1] = 0;
          Inventory.itemCounts[eid][Inventory.itemSlots[eid] - 1] = 0;
          Inventory.itemSlots[eid]--;
        }
        return true;
      }
      return false; // Not enough items
    }
  }
  return false; // Item not found
}

export function hasItem(eid: number, itemId: number, count: number = 1): boolean {
  for (let i = 0; i < Inventory.itemSlots[eid]; i++) {
    if (Inventory.items[eid][i] === itemId) {
      return Inventory.itemCounts[eid][i] >= count;
    }
  }
  return false;
}

export function getItemCount(eid: number, itemId: number): number {
  for (let i = 0; i < Inventory.itemSlots[eid]; i++) {
    if (Inventory.items[eid][i] === itemId) {
      return Inventory.itemCounts[eid][i];
    }
  }
  return 0;
}

// Material management
export function addMaterial(eid: number, materialId: number, count: number = 1): boolean {
  // Find existing material slot
  for (let i = 0; i < Inventory.materialTypes[eid]; i++) {
    if (Inventory.materialIds[eid][i] === materialId) {
      Inventory.materialCounts[eid][i] += count;
      return true;
    }
  }
  
  // Add new material type
  if (Inventory.materialTypes[eid] >= MAX_MATERIAL_TYPES) {
    return false; // Too many material types
  }
  
  const slot = Inventory.materialTypes[eid];
  Inventory.materialIds[eid][slot] = materialId;
  Inventory.materialCounts[eid][slot] = count;
  Inventory.materialTypes[eid]++;
  return true;
}

export function removeMaterial(eid: number, materialId: number, count: number = 1): boolean {
  for (let i = 0; i < Inventory.materialTypes[eid]; i++) {
    if (Inventory.materialIds[eid][i] === materialId) {
      if (Inventory.materialCounts[eid][i] >= count) {
        Inventory.materialCounts[eid][i] -= count;
        
        // Remove if empty
        if (Inventory.materialCounts[eid][i] <= 0) {
          for (let j = i; j < Inventory.materialTypes[eid] - 1; j++) {
            Inventory.materialIds[eid][j] = Inventory.materialIds[eid][j + 1];
            Inventory.materialCounts[eid][j] = Inventory.materialCounts[eid][j + 1];
          }
          Inventory.materialIds[eid][Inventory.materialTypes[eid] - 1] = 0;
          Inventory.materialCounts[eid][Inventory.materialTypes[eid] - 1] = 0;
          Inventory.materialTypes[eid]--;
        }
        return true;
      }
      return false;
    }
  }
  return false;
}

export function hasMaterial(eid: number, materialId: number, count: number = 1): boolean {
  for (let i = 0; i < Inventory.materialTypes[eid]; i++) {
    if (Inventory.materialIds[eid][i] === materialId) {
      return Inventory.materialCounts[eid][i] >= count;
    }
  }
  return false;
}

export function getMaterialCount(eid: number, materialId: number): number {
  for (let i = 0; i < Inventory.materialTypes[eid]; i++) {
    if (Inventory.materialIds[eid][i] === materialId) {
      return Inventory.materialCounts[eid][i];
    }
  }
  return 0;
}

export function isInventoryFull(eid: number): boolean {
  return Inventory.itemSlots[eid] >= Inventory.maxSlots[eid];
}

export function getUsedSlots(eid: number): number {
  return Inventory.itemSlots[eid];
}
