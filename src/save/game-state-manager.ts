/**
 * Game State Manager
 * 
 * Manages complete game state for saving and loading.
 * Collects data from all systems and applies it back.
 */

import { hasComponent } from 'bitecs';
import { GameWorld } from '../core/ecs/world';
import { Position } from '../core/ecs/components/position';
import { Health } from '../core/ecs/components/health';
import { Mana } from '../core/ecs/components/mana';
import { Stats } from '../core/ecs/components/stats';
import { Player } from '../core/ecs/components/player';
import {
  Inventory,
  MAX_INVENTORY_SLOTS,
  addItem,
  addMaterial,
  setInventory,
} from '../core/ecs/components/inventory';
import {
  Equipment,
  EquipmentSlot,
  setEquipment,
} from '../core/ecs/components/equipment';
import {
  MAX_SPELL_SLOTS,
  Spellbook,
  equipSpell,
  learnSpell,
  selectSpellSlot,
  setSpellbook,
} from '../core/ecs/components/spellbook';
import { getNumericItemId, getStringItemId } from '../inventory/inventory-manager';
import { getQuestManager, QuestSaveData } from '../quests';
import {
  getAreaPersistentState,
  getCurrentAreaId,
  getPlayerEntity,
  restoreAreaPersistentState,
} from '../maps';
import { getSpellProgressSnapshot, setSpellProgressSnapshot } from '../systems/combat/spell-casting';
import type { SaveData } from './save-manager';

export interface GameState {
  player: {
    position: { x: number; y: number; area: string };
    health: { current: number; max: number };
    mana: { current: number; max: number };
    stats: {
      level: number;
      experience: number;
      strength: number;
      dexterity: number;
      intelligence: number;
      vitality: number;
      wisdom: number;
      availablePoints: number;
    };
    inventory: {
      items: Array<{ id: string; quantity: number }>;
      materials: Record<string, number>;
      gold: number;
    };
    equipment: {
      weapon?: string;
      armor?: string;
      helmet?: string;
      accessory?: string;
      accessory2?: string;
      slotIds: number[];
      upgradeLevels: number[];
    };
    spellbook: {
      knownSpells: string[];
      equippedSpells: number[];
      selectedSlot: number;
      spellProgress: Record<string, { uses: number; level: number }>;
    };
  };
  quests: QuestSaveData[];
  world: {
    defeatedEnemies: string[];
    openedChests: string[];
    visitedAreas: string[];
  };
  meta: {
    playTime: number;
    saveTimestamp: number;
  };
}

function parseLegacyNumericId(itemId: string | undefined): number {
  if (!itemId || !/^\d+$/.test(itemId)) return 0;
  const parsed = Number(itemId);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function resolveSavedItemId(itemId: string | undefined): number {
  const legacyNumeric = parseLegacyNumericId(itemId);
  if (legacyNumeric > 0) return legacyNumeric;
  if (!itemId) return 0;
  return getNumericItemId(itemId);
}

function toSavedItemId(numericId: number): string {
  const stringId = getStringItemId(numericId);
  return stringId ?? String(numericId);
}

export class SaveManager {
  private world: GameWorld | null = null;
  private playerId: number = 0;

  /**
   * Set the game world reference
   */
  setWorld(world: GameWorld): void {
    this.world = world;
  }

  /**
   * Set the player entity ID
   */
  setPlayerId(id: number): void {
    this.playerId = id;
  }

  /**
   * Collect complete game state
   */
  collectState(): GameState | null {
    if (!this.world || !this.playerId) {
      console.warn('SaveManager: World or player not set');
      return null;
    }

    const eid = this.playerId;
    const inventoryItems: Array<{ id: string; quantity: number }> = [];
    const inventoryMaterials: Record<string, number> = {};
    const equipmentSlotIds = Array(EquipmentSlot.MAX_SLOTS).fill(0);
    const equipmentUpgrades = Array(EquipmentSlot.MAX_SLOTS).fill(0);
    const knownSpells: string[] = [];
    const equippedSpells = Array(MAX_SPELL_SLOTS).fill(0);
    let selectedSpellSlot = 0;

    if (hasComponent(this.world, Inventory, eid)) {
      const slotCount = Math.min(Inventory.itemSlots[eid], MAX_INVENTORY_SLOTS);
      for (let i = 0; i < slotCount; i++) {
        const itemId = Inventory.items[eid][i];
        const quantity = Inventory.itemCounts[eid][i];
        if (itemId > 0 && quantity > 0) {
          inventoryItems.push({ id: toSavedItemId(itemId), quantity });
        }
      }

      for (let i = 0; i < Inventory.materialTypes[eid]; i++) {
        const materialId = Inventory.materialIds[eid][i];
        const count = Inventory.materialCounts[eid][i];
        if (materialId > 0 && count > 0) {
          const savedMaterialId = toSavedItemId(materialId);
          inventoryMaterials[savedMaterialId] = (inventoryMaterials[savedMaterialId] ?? 0) + count;
        }
      }
    }

    if (hasComponent(this.world, Equipment, eid)) {
      for (let i = 0; i < EquipmentSlot.MAX_SLOTS; i++) {
        equipmentSlotIds[i] = Equipment.slots[eid][i];
        equipmentUpgrades[i] = Equipment.upgradeLevels[eid][i];
      }
    }

    if (hasComponent(this.world, Spellbook, eid)) {
      for (let i = 0; i < Spellbook.knownSpellCount[eid]; i++) {
        const spellId = Spellbook.knownSpells[eid][i];
        if (spellId > 0) {
          knownSpells.push(String(spellId));
        }
      }
      for (let i = 0; i < MAX_SPELL_SLOTS; i++) {
        equippedSpells[i] = Spellbook.equippedSpells[eid][i];
      }
      selectedSpellSlot = Spellbook.selectedSlot[eid];
    }

    return {
      player: {
        position: {
          x: Position.x[eid],
          y: Position.y[eid],
          area: getCurrentAreaId() || 'nexus_village',
        },
        health: {
          current: Health.current[eid],
          max: Health.max[eid],
        },
        mana: {
          current: Mana.current[eid],
          max: Mana.max[eid],
        },
        stats: {
          level: Stats.level[eid],
          experience: Stats.experience[eid],
          strength: Stats.strength[eid],
          dexterity: Stats.agility[eid], // agility is dexterity
          intelligence: Stats.intelligence[eid],
          vitality: Stats.vitality[eid],
          wisdom: Stats.wisdom[eid],
          availablePoints: Stats.availablePoints[eid],
        },
        inventory: {
          items: inventoryItems,
          materials: inventoryMaterials,
          gold: hasComponent(this.world, Player, eid) ? Player.gold[eid] : 0,
        },
        equipment: {
          weapon: equipmentSlotIds[EquipmentSlot.Weapon] > 0 ? toSavedItemId(equipmentSlotIds[EquipmentSlot.Weapon]) : undefined,
          armor: equipmentSlotIds[EquipmentSlot.Armor] > 0 ? toSavedItemId(equipmentSlotIds[EquipmentSlot.Armor]) : undefined,
          helmet: equipmentSlotIds[EquipmentSlot.Helmet] > 0 ? toSavedItemId(equipmentSlotIds[EquipmentSlot.Helmet]) : undefined,
          accessory: equipmentSlotIds[EquipmentSlot.Accessory1] > 0 ? toSavedItemId(equipmentSlotIds[EquipmentSlot.Accessory1]) : undefined,
          accessory2: equipmentSlotIds[EquipmentSlot.Accessory2] > 0 ? toSavedItemId(equipmentSlotIds[EquipmentSlot.Accessory2]) : undefined,
          slotIds: equipmentSlotIds,
          upgradeLevels: equipmentUpgrades,
        },
        spellbook: {
          knownSpells,
          equippedSpells,
          selectedSlot: selectedSpellSlot,
          spellProgress: getSpellProgressSnapshot(eid),
        },
      },
      quests: getQuestManager().getSaveData(),
      world: getAreaPersistentState(),
      meta: {
        playTime: 0, // Would track actual play time
        saveTimestamp: Date.now(),
      },
    };
  }

  /**
   * Apply game state to world
   */
  applyState(state: GameState): boolean {
    if (!this.world || !this.playerId) {
      console.warn('SaveManager: World or player not set');
      return false;
    }

    try {
      const eid = this.playerId;

      // Restore position
      Position.x[eid] = state.player.position.x;
      Position.y[eid] = state.player.position.y;

      // Restore health
      Health.current[eid] = state.player.health.current;
      Health.max[eid] = state.player.health.max;

      // Restore mana
      if (hasComponent(this.world, Mana, eid)) {
        Mana.current[eid] = state.player.mana.current;
        Mana.max[eid] = state.player.mana.max;
      }

      // Restore stats
      Stats.level[eid] = state.player.stats.level;
      Stats.experience[eid] = state.player.stats.experience;
      Stats.strength[eid] = state.player.stats.strength;
      Stats.agility[eid] = state.player.stats.dexterity;
      Stats.intelligence[eid] = state.player.stats.intelligence;
      Stats.vitality[eid] = state.player.stats.vitality;
      Stats.wisdom[eid] = state.player.stats.wisdom;
      Stats.availablePoints[eid] = state.player.stats.availablePoints;

      // Restore inventory
      if (hasComponent(this.world, Inventory, eid)) {
        const maxSlots = Inventory.maxSlots[eid] > 0 ? Inventory.maxSlots[eid] : MAX_INVENTORY_SLOTS;
        setInventory(eid, maxSlots);
        for (const item of state.player.inventory.items) {
          const itemId = resolveSavedItemId(item.id);
          if (itemId > 0 && item.quantity > 0) {
            addItem(eid, itemId, item.quantity);
          }
        }
        for (const [materialId, count] of Object.entries(state.player.inventory.materials ?? {})) {
          const parsedId = resolveSavedItemId(materialId);
          if (parsedId > 0 && count > 0) {
            addMaterial(eid, parsedId, count);
          }
        }
      }

      // Restore equipment
      if (hasComponent(this.world, Equipment, eid)) {
        setEquipment(eid);
        const namedSlotIds = [
          resolveSavedItemId(state.player.equipment.weapon),
          resolveSavedItemId(state.player.equipment.armor),
          resolveSavedItemId(state.player.equipment.helmet),
          resolveSavedItemId(state.player.equipment.accessory),
          resolveSavedItemId(state.player.equipment.accessory2),
        ];
        const hasNamedEquipment = namedSlotIds.some((itemId) => itemId > 0);
        const slotIds = hasNamedEquipment
          ? namedSlotIds
          : state.player.equipment.slotIds;
        for (let i = 0; i < EquipmentSlot.MAX_SLOTS; i++) {
          const itemId = Math.floor(slotIds[i] ?? 0);
          if (Number.isFinite(itemId) && itemId > 0) {
            Equipment.slots[eid][i] = itemId;
          }
          const upgradeLevel = state.player.equipment.upgradeLevels[i] ?? 0;
          Equipment.upgradeLevels[eid][i] = Math.max(0, Math.min(10, upgradeLevel));
        }
      }

      // Restore spellbook
      if (hasComponent(this.world, Spellbook, eid)) {
        setSpellbook(eid);
        for (const spellId of state.player.spellbook.knownSpells) {
          const parsedSpellId = Number(spellId);
          if (Number.isFinite(parsedSpellId) && parsedSpellId > 0) {
            learnSpell(eid, parsedSpellId);
          }
        }
        for (let i = 0; i < MAX_SPELL_SLOTS; i++) {
          const equippedSpellId = state.player.spellbook.equippedSpells[i] ?? 0;
          if (Number.isFinite(equippedSpellId) && equippedSpellId > 0) {
            learnSpell(eid, equippedSpellId);
            equipSpell(eid, equippedSpellId, i);
          }
        }
        selectSpellSlot(eid, Math.max(0, Math.min(MAX_SPELL_SLOTS - 1, state.player.spellbook.selectedSlot)));
        setSpellProgressSnapshot(eid, state.player.spellbook.spellProgress ?? {});
      }

      // Restore gold
      if (hasComponent(this.world, Player, eid)) {
        Player.gold[eid] = state.player.inventory.gold;
      }

      // Restore quests
      getQuestManager().loadSaveData(state.quests);

      // Restore world persistence
      restoreAreaPersistentState({
        defeatedEnemies: state.world.defeatedEnemies,
        openedChests: state.world.openedChests,
        visitedAreas: state.world.visitedAreas,
      });

      return true;
    } catch (err) {
      console.error('Failed to apply game state:', err);
      return false;
    }
  }

  /**
   * Convert to SaveData format
   */
  toSaveData(): SaveData | null {
    const state = this.collectState();
    if (!state) return null;

    return {
      version: 1,
      timestamp: state.meta.saveTimestamp,
      playTime: state.meta.playTime,
      player: {
        position: state.player.position,
        health: state.player.health,
        mana: state.player.mana,
        stats: {
          level: state.player.stats.level,
          experience: state.player.stats.experience,
          strength: state.player.stats.strength,
          vitality: state.player.stats.vitality,
          intelligence: state.player.stats.intelligence,
          wisdom: state.player.stats.wisdom,
          agility: state.player.stats.dexterity,
          luck: 0,
          availablePoints: state.player.stats.availablePoints,
        },
        inventory: {
          items: state.player.inventory.items,
          materials: state.player.inventory.materials,
        },
        equipment: {
          weapon: state.player.equipment.weapon,
          armor: state.player.equipment.armor,
          helmet: state.player.equipment.helmet,
          accessory: state.player.equipment.accessory,
          accessory2: state.player.equipment.accessory2,
          slotIds: state.player.equipment.slotIds,
          upgradeLevels: state.player.equipment.upgradeLevels,
        },
        spellbook: {
          knownSpells: state.player.spellbook.knownSpells,
          equippedSpells: state.player.spellbook.equippedSpells,
          selectedSlot: state.player.spellbook.selectedSlot,
          spellProgress: state.player.spellbook.spellProgress,
        },
        gold: state.player.inventory.gold,
      },
      world: {
        defeatedEnemies: state.world.defeatedEnemies,
        openedChests: state.world.openedChests,
        completedQuests: state.quests
          .filter((quest) => quest.state === 'completed' || quest.state === 'turned_in')
          .map((quest) => quest.questId),
        triggeredEvents: [],
        discoveredAreas: state.world.visitedAreas,
      },
      quests: state.quests,
      settings: {
        bgmVolume: 0.7,
        sfxVolume: 0.8,
      },
    };
  }
}

// Singleton
let instance: SaveManager | null = null;

export function createSaveManager(): SaveManager {
  if (!instance) {
    instance = new SaveManager();
  }
  return instance;
}

/**
 * Collect game state (standalone function for SaveLoadMenu)
 */
export function collectGameState(world: GameWorld, currentArea: string): GameState {
  const manager = createSaveManager();
  const playerId = getPlayerEntity();
  if (!playerId) {
    console.warn('No player entity found');
    return createDefaultGameState(currentArea);
  }
  manager.setWorld(world);
  manager.setPlayerId(playerId);
  
  const state = manager.collectState();
  if (state) {
    state.player.position.area = currentArea;
  }
  return state || createDefaultGameState(currentArea);
}

/**
 * Apply game state (standalone function for SaveLoadMenu)
 */
export function applyGameState(world: GameWorld, state: GameState): void {
  const manager = createSaveManager();
  const playerId = getPlayerEntity();
  if (!playerId) {
    console.warn('No player entity found');
    return;
  }
  manager.setWorld(world);
  manager.setPlayerId(playerId);
  manager.applyState(state);
}

function createDefaultGameState(area: string): GameState {
  return {
    player: {
      position: { x: 0, y: 0, area },
      health: { current: 100, max: 100 },
      mana: { current: 50, max: 50 },
      stats: {
        level: 1,
        experience: 0,
        strength: 5,
        dexterity: 5,
        intelligence: 5,
        vitality: 5,
        wisdom: 5,
        availablePoints: 0,
      },
      inventory: {
        items: [],
        materials: {},
        gold: 100,
      },
      equipment: {
        slotIds: [0, 0, 0, 0, 0],
        upgradeLevels: [0, 0, 0, 0, 0],
      },
      spellbook: {
        knownSpells: [],
        equippedSpells: [0, 0, 0, 0],
        selectedSlot: 0,
        spellProgress: {},
      },
    },
    quests: [],
    world: {
      defeatedEnemies: [],
      openedChests: [],
      visitedAreas: [area],
    },
    meta: {
      playTime: 0,
      saveTimestamp: Date.now(),
    },
  };
}
