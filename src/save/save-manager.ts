/**
 * Save Manager
 * 
 * Handles saving and loading game state.
 * Supports multiple save slots with metadata.
 */

import { GameWorld } from '../core/ecs/world';
import { applyGameState, collectGameState, type GameState } from './game-state-manager';
import { QuestState, type QuestSaveData } from '../quests';

// Save data structure
export interface SaveData {
  version: number;
  timestamp: number;
  playTime: number;
  
  player: {
    position: { x: number; y: number; area: string };
    health: { current: number; max: number };
    mana: { current: number; max: number };
    stats: {
      level: number;
      experience: number;
      strength: number;
      vitality: number;
      intelligence: number;
      wisdom: number;
      agility: number;
      luck: number;
      availablePoints: number;
    };
    inventory: {
      items: Array<{
        id: string;
        quantity: number;
      }>;
      materials: Record<string, number>;
    };
    equipment: {
      weapon?: string;
      armor?: string;
      helmet?: string;
      accessory?: string;
      accessory2?: string;
      slotIds?: number[];
      upgradeLevels?: number[];
    };
    spellbook: {
      knownSpells: string[];
      equippedSpells?: number[];
      selectedSlot?: number;
      spellProgress: Record<string, { uses: number; level: number }>;
    };
    gold: number;
  };
  quests?: QuestSaveData[];
  
  world: {
    defeatedEnemies: string[];
    openedChests: string[];
    completedQuests: string[];
    triggeredEvents: string[];
    discoveredAreas: string[];
  };
  
  settings: {
    bgmVolume: number;
    sfxVolume: number;
  };
}

// Save metadata
export interface SaveInfo {
  slot: number;
  exists: boolean;
  timestamp?: number;
  playTime?: number;
  level?: number;
  area?: string;
}

// Constants
const SAVE_VERSION = 1;
const SAVE_KEY_PREFIX = 'arpg_save_';
const SETTINGS_KEY = 'arpg_settings';

// Session play time tracking
let sessionStartTime = Date.now();
let totalPlayTime = 0;

/**
 * Get save key for a slot
 */
function getSaveKey(slot: number): string {
  return `${SAVE_KEY_PREFIX}${slot}`;
}

function rollbackSlotValue(slot: number, previousValue: string | null): void {
  const key = getSaveKey(slot);
  if (previousValue === null) {
    localStorage.removeItem(key);
    return;
  }
  localStorage.setItem(key, previousValue);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validateSaveDataShape(data: unknown): string[] {
  if (!isRecord(data)) {
    return ['save payload is not an object'];
  }

  const issues: string[] = [];
  const player = data.player;
  const world = data.world;
  const settings = data.settings;

  if (typeof data.version !== 'number') issues.push('missing numeric version');
  if (typeof data.timestamp !== 'number') issues.push('missing numeric timestamp');
  if (typeof data.playTime !== 'number') issues.push('missing numeric playTime');
  if (!isRecord(player)) issues.push('missing player section');
  if (!isRecord(world)) issues.push('missing world section');
  if (!isRecord(settings)) issues.push('missing settings section');

  if (isRecord(player)) {
    const inventory = player.inventory;
    const equipment = player.equipment;
    const spellbook = player.spellbook;
    if (!isRecord(inventory) || !Array.isArray(inventory.items) || !isRecord(inventory.materials)) {
      issues.push('invalid player.inventory payload');
    }
    if (!isRecord(equipment)) {
      issues.push('invalid player.equipment payload');
    }
    if (!isRecord(spellbook) || !Array.isArray(spellbook.knownSpells) || !isRecord(spellbook.spellProgress)) {
      issues.push('invalid player.spellbook payload');
    }
  }

  if (isRecord(world)) {
    if (!Array.isArray(world.defeatedEnemies)) issues.push('invalid world.defeatedEnemies');
    if (!Array.isArray(world.openedChests)) issues.push('invalid world.openedChests');
    if (!Array.isArray(world.completedQuests)) issues.push('invalid world.completedQuests');
    if (!Array.isArray(world.triggeredEvents)) issues.push('invalid world.triggeredEvents');
    if (!Array.isArray(world.discoveredAreas)) issues.push('invalid world.discoveredAreas');
  }

  if (isRecord(settings)) {
    if (typeof settings.bgmVolume !== 'number' || typeof settings.sfxVolume !== 'number') {
      issues.push('invalid settings volume payload');
    }
  }

  return issues;
}

function deriveQuestSaveData(data: SaveData): QuestSaveData[] {
  if (data.quests && data.quests.length > 0) {
    return data.quests;
  }

  const turnedInQuestIds = [...new Set(data.world.completedQuests)];
  return turnedInQuestIds.map((questId) => ({
    questId,
    state: QuestState.TurnedIn,
    progress: 100,
    currentObjective: 0,
    objectives: [],
  }));
}

/**
 * Save game to a slot
 */
export function saveGame(slot: number, _world: GameWorld, currentArea: string): boolean {
  const previousValue = localStorage.getItem(getSaveKey(slot));
  let wroteValue = false;

  try {
    const saveData = collectSaveData(_world, currentArea);
    const shapeIssues = validateSaveDataShape(saveData);
    if (shapeIssues.length > 0) {
      console.error(`Save payload validation failed for slot ${slot}:`, shapeIssues);
      return false;
    }

    const mappingReport = validateSaveContractRoundtrip(saveData);
    if (!mappingReport.ok) {
      console.error(`Save mapping roundtrip mismatch for slot ${slot}:`, mappingReport.mismatches);
      return false;
    }

    const json = JSON.stringify(saveData);
    localStorage.setItem(getSaveKey(slot), json);
    wroteValue = true;

    const roundtrip = loadGame(slot);
    if (!roundtrip) {
      console.error(`Failed save roundtrip load for slot ${slot}`);
      rollbackSlotValue(slot, previousValue);
      return false;
    }

    const report = validateSaveRoundtrip(saveData, roundtrip);
    if (!report.ok) {
      console.error(`Save roundtrip mismatch for slot ${slot}:`, report.mismatches);
      rollbackSlotValue(slot, previousValue);
      return false;
    }

    return true;
  } catch (err) {
    if (wroteValue) {
      rollbackSlotValue(slot, previousValue);
    }
    console.error('Failed to save game:', err);
    return false;
  }
}

/**
 * Load game from a slot (alias for loadGame)
 */
export const loadSave = loadGame;

/**
 * Import save data (wrapper for importSave)
 */
export function importSaveData(slot: number, data: SaveData): boolean {
  try {
    const json = JSON.stringify(data);
    return importSave(json, slot);
  } catch (err) {
    console.error('Failed to import save data:', err);
    return false;
  }
}

/**
 * Get save metadata
 */
export function getSaveMetadata(slot: number): SaveInfo {
  return getSaveInfo(slot);
}

/**
 * Load game from a slot
 */
export function loadGame(slot: number): SaveData | null {
  try {
    const json = localStorage.getItem(getSaveKey(slot));
    if (!json) return null;
    
    const parsed = JSON.parse(json) as unknown;
    const shapeIssues = validateSaveDataShape(parsed);
    if (shapeIssues.length > 0) {
      console.error(`Invalid save data in slot ${slot}:`, shapeIssues);
      return null;
    }
    const data = parsed as SaveData;
    
    // Version check
    if (data.version !== SAVE_VERSION) {
      console.warn(`Save version mismatch: ${data.version} vs ${SAVE_VERSION}`);
      // Could implement migration here
    }
    
    return data;
  } catch (err) {
    console.error('Failed to load game:', err);
    return null;
  }
}

interface SaveDataToStateOptions {
  preserveQuestPayload?: boolean;
}

/**
 * Apply save data to the game world
 */
function saveDataToGameState(data: SaveData, options: SaveDataToStateOptions = {}): GameState {
  const quests = options.preserveQuestPayload ? (data.quests ?? []) : deriveQuestSaveData(data);

  return {
    player: {
      position: data.player.position,
      health: data.player.health,
      mana: data.player.mana,
      stats: {
        level: data.player.stats.level,
        experience: data.player.stats.experience,
        strength: data.player.stats.strength,
        dexterity: data.player.stats.agility,
        intelligence: data.player.stats.intelligence,
        vitality: data.player.stats.vitality,
        wisdom: data.player.stats.wisdom,
        availablePoints: data.player.stats.availablePoints,
      },
      inventory: {
        items: data.player.inventory.items,
        materials: data.player.inventory.materials,
        gold: data.player.gold,
      },
      equipment: {
        weapon: data.player.equipment.weapon,
        armor: data.player.equipment.armor,
        helmet: data.player.equipment.helmet,
        accessory: data.player.equipment.accessory,
        accessory2: data.player.equipment.accessory2,
        slotIds: data.player.equipment.slotIds ?? [],
        upgradeLevels: data.player.equipment.upgradeLevels ?? [],
      },
      spellbook: {
        knownSpells: data.player.spellbook.knownSpells,
        equippedSpells: data.player.spellbook.equippedSpells ?? [0, 0, 0, 0],
        selectedSlot: data.player.spellbook.selectedSlot ?? 0,
        spellProgress: data.player.spellbook.spellProgress,
      },
    },
    quests,
    world: {
      defeatedEnemies: data.world.defeatedEnemies,
      openedChests: data.world.openedChests,
      visitedAreas: data.world.discoveredAreas,
    },
    meta: {
      playTime: data.playTime,
      saveTimestamp: data.timestamp,
    },
  };
}

export function applySaveData(_world: GameWorld, data: SaveData): void {
  try {
    applyGameState(_world, saveDataToGameState(data));
  } catch (err) {
    console.error('Failed to apply save data:', err);
  }
}

/**
 * Collect save data from the game world
 */
function collectSaveData(_world: GameWorld, currentArea: string): SaveData {
  const state = collectGameState(_world, currentArea);
  return gameStateToSaveData(state);
}

interface SaveDataSerializationOptions {
  version?: number;
  timestamp?: number;
  playTime?: number;
  settings?: SaveData['settings'];
  completedQuests?: string[];
  triggeredEvents?: string[];
}

function gameStateToSaveData(state: GameState, options: SaveDataSerializationOptions = {}): SaveData {
  const settings = options.settings ?? loadSettings() ?? { bgmVolume: 0.7, sfxVolume: 0.8 };
  const completedQuests = state.quests
    .filter((quest) => quest.state === 'completed' || quest.state === 'turned_in')
    .map((quest) => quest.questId);

  return {
    version: options.version ?? SAVE_VERSION,
    timestamp: options.timestamp ?? (state.meta.saveTimestamp || Date.now()),
    playTime: options.playTime ?? Math.max(state.meta.playTime || 0, getTotalPlayTime()),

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
    quests: state.quests,

    world: {
      defeatedEnemies: state.world.defeatedEnemies,
      openedChests: state.world.openedChests,
      completedQuests: options.completedQuests ?? completedQuests,
      triggeredEvents: options.triggeredEvents ?? [],
      discoveredAreas: state.world.visitedAreas,
    },

    settings: {
      bgmVolume: settings.bgmVolume,
      sfxVolume: settings.sfxVolume,
    },
  };
}

export interface SaveRoundtripReport {
  ok: boolean;
  mismatches: string[];
}

export interface SaveSmokeCheck {
  name: string;
  ok: boolean;
  detail?: string;
}

export interface SaveSmokeCheckReport {
  ok: boolean;
  slot: number;
  checks: SaveSmokeCheck[];
  ranAt: number;
}

function createSmokeTestSaveData(): SaveData {
  return {
    version: SAVE_VERSION,
    timestamp: Date.now(),
    playTime: 1234,
    player: {
      position: { x: 10, y: 20, area: 'nexus_village' },
      health: { current: 80, max: 100 },
      mana: { current: 40, max: 60 },
      stats: {
        level: 7,
        experience: 3210,
        strength: 12,
        vitality: 11,
        intelligence: 9,
        wisdom: 8,
        agility: 10,
        luck: 0,
        availablePoints: 2,
      },
      inventory: {
        items: [
          { id: 'rusty_sword', quantity: 1 },
          { id: 'health_potion', quantity: 3 },
        ],
        materials: {
          iron_ore: 6,
          coal: 2,
        },
      },
      equipment: {
        weapon: 'rusty_sword',
        armor: 'cloth_tunic',
        helmet: 'leather_helm',
        accessory: 'health_ring',
        accessory2: 'mana_ring',
        slotIds: [1, 2, 3, 4, 5],
        upgradeLevels: [2, 1, 0, 0, 0],
      },
      spellbook: {
        knownSpells: ['1', '2'],
        equippedSpells: [1, 2, 0, 0],
        selectedSlot: 1,
        spellProgress: {
          fireball: { uses: 18, level: 2 },
          ice_shard: { uses: 7, level: 1 },
        },
      },
      gold: 250,
    },
    quests: [
      {
        questId: 'quest_smoke_active',
        state: QuestState.Active,
        progress: 35,
        currentObjective: 0,
        objectives: [
          { id: 'obj_1', current: 3, completed: false },
        ],
      },
      {
        questId: 'quest_smoke_turned_in',
        state: QuestState.TurnedIn,
        progress: 100,
        currentObjective: 1,
        objectives: [
          { id: 'obj_1', current: 1, completed: true },
        ],
      },
    ],
    world: {
      defeatedEnemies: ['wolf_001', 'slime_002'],
      openedChests: ['chest_nexus_01'],
      completedQuests: ['quest_smoke_turned_in'],
      triggeredEvents: ['event_nexus_intro'],
      discoveredAreas: ['nexus_village', 'nexus_outskirts'],
    },
    settings: {
      bgmVolume: 0.6,
      sfxVolume: 0.7,
    },
  };
}

function pushSmokeCheck(checks: SaveSmokeCheck[], name: string, ok: boolean, detail?: string): void {
  checks.push({ name, ok, detail });
}

function normalizeSaveDataForComparison(data: SaveData) {
  const materialEntries = Object.entries(data.player.inventory.materials)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => a.localeCompare(b));

  const sortedItems = [...data.player.inventory.items]
    .filter((item) => item.quantity > 0)
    .sort((a, b) => a.id.localeCompare(b.id) || a.quantity - b.quantity);

  const normalizedQuests = [...(data.quests ?? [])]
    .map((quest) => ({
      ...quest,
      objectives: [...quest.objectives].sort((a, b) => a.id.localeCompare(b.id)),
    }))
    .sort((a, b) => a.questId.localeCompare(b.questId));

  return {
    version: data.version,
    player: {
      position: data.player.position,
      health: data.player.health,
      mana: data.player.mana,
      stats: data.player.stats,
      inventory: {
        items: sortedItems,
        materials: materialEntries,
      },
      equipment: {
        weapon: data.player.equipment.weapon ?? null,
        armor: data.player.equipment.armor ?? null,
        helmet: data.player.equipment.helmet ?? null,
        accessory: data.player.equipment.accessory ?? null,
        accessory2: data.player.equipment.accessory2 ?? null,
        slotIds: [...(data.player.equipment.slotIds ?? [])],
        upgradeLevels: [...(data.player.equipment.upgradeLevels ?? [])],
      },
      spellbook: {
        knownSpells: [...data.player.spellbook.knownSpells].sort(),
        equippedSpells: [...(data.player.spellbook.equippedSpells ?? [])],
        selectedSlot: data.player.spellbook.selectedSlot ?? 0,
        spellProgress: Object.entries(data.player.spellbook.spellProgress)
          .sort(([a], [b]) => a.localeCompare(b)),
      },
      gold: data.player.gold,
    },
    quests: normalizedQuests,
    world: {
      defeatedEnemies: [...data.world.defeatedEnemies].sort(),
      openedChests: [...data.world.openedChests].sort(),
      completedQuests: [...data.world.completedQuests].sort(),
      triggeredEvents: [...data.world.triggeredEvents].sort(),
      discoveredAreas: [...data.world.discoveredAreas].sort(),
    },
    settings: data.settings,
  };
}

function validateSaveContractRoundtrip(data: SaveData): SaveRoundtripReport {
  const remapped = gameStateToSaveData(saveDataToGameState(data, { preserveQuestPayload: true }), {
    version: data.version,
    timestamp: data.timestamp,
    playTime: data.playTime,
    settings: data.settings,
    completedQuests: data.world.completedQuests,
    triggeredEvents: data.world.triggeredEvents,
  });

  return validateSaveRoundtrip(data, remapped);
}

export function validateSaveRoundtrip(original: SaveData, roundtripped: SaveData): SaveRoundtripReport {
  const mismatches: string[] = [];

  const originalNormalized = normalizeSaveDataForComparison(original);
  const roundtrippedNormalized = normalizeSaveDataForComparison(roundtripped);

  if (JSON.stringify(originalNormalized.player) !== JSON.stringify(roundtrippedNormalized.player)) {
    mismatches.push('player state mismatch');
  }
  if (JSON.stringify(originalNormalized.quests) !== JSON.stringify(roundtrippedNormalized.quests)) {
    mismatches.push('quest state mismatch');
  }
  if (JSON.stringify(originalNormalized.world) !== JSON.stringify(roundtrippedNormalized.world)) {
    mismatches.push('world state mismatch');
  }
  if (JSON.stringify(originalNormalized.settings) !== JSON.stringify(roundtrippedNormalized.settings)) {
    mismatches.push('settings mismatch');
  }
  if (originalNormalized.version !== roundtrippedNormalized.version) {
    mismatches.push('save version mismatch');
  }

  return {
    ok: mismatches.length === 0,
    mismatches,
  };
}

export function runSaveLoadSmokeChecks(slot: number = 98): SaveSmokeCheckReport {
  const checks: SaveSmokeCheck[] = [];
  const previousValue = localStorage.getItem(getSaveKey(slot));
  const fixture = createSmokeTestSaveData();

  try {
    const imported = importSave(JSON.stringify(fixture), slot);
    pushSmokeCheck(
      checks,
      'import valid payload',
      imported,
      imported ? undefined : 'importSave returned false'
    );

    const loaded = loadGame(slot);
    pushSmokeCheck(
      checks,
      'load imported payload',
      loaded !== null,
      loaded ? undefined : 'loadGame returned null'
    );

    const metadata = getSaveInfo(slot);
    const metadataOk =
      metadata.exists &&
      metadata.level === fixture.player.stats.level &&
      metadata.area === fixture.player.position.area;
    pushSmokeCheck(
      checks,
      'metadata reflects imported payload',
      metadataOk,
      metadataOk
        ? undefined
        : `exists=${metadata.exists}, level=${metadata.level}, area=${metadata.area}`
    );

    const exported = exportSave(slot);
    pushSmokeCheck(
      checks,
      'export imported payload',
      exported !== null,
      exported ? undefined : 'exportSave returned null'
    );

    if (exported) {
      try {
        const parsedExported = JSON.parse(exported) as SaveData;
        const exportReport = validateSaveRoundtrip(fixture, parsedExported);
        pushSmokeCheck(
          checks,
          'validate exported payload',
          exportReport.ok,
          exportReport.ok ? undefined : exportReport.mismatches.join(', ')
        );
      } catch (err) {
        pushSmokeCheck(
          checks,
          'validate exported payload',
          false,
          `failed to parse exported payload: ${err}`
        );
      }
    }

    if (loaded) {
      const roundtripReport = validateSaveRoundtrip(fixture, loaded);
      pushSmokeCheck(
        checks,
        'validate storage roundtrip',
        roundtripReport.ok,
        roundtripReport.ok ? undefined : roundtripReport.mismatches.join(', ')
      );
    }

    const mappingReport = validateSaveContractRoundtrip(fixture);
    pushSmokeCheck(
      checks,
      'validate save-contract roundtrip',
      mappingReport.ok,
      mappingReport.ok ? undefined : mappingReport.mismatches.join(', ')
    );

    const invalidImport = importSave(JSON.stringify({ version: 1, player: {} }), slot);
    pushSmokeCheck(
      checks,
      'reject invalid payload',
      !invalidImport,
      invalidImport ? 'invalid payload was accepted' : undefined
    );

    const afterInvalid = loadGame(slot);
    if (afterInvalid) {
      const rollbackReport = validateSaveRoundtrip(fixture, afterInvalid);
      pushSmokeCheck(
        checks,
        'preserve prior slot after invalid import',
        rollbackReport.ok,
        rollbackReport.ok ? undefined : rollbackReport.mismatches.join(', ')
      );
    } else {
      pushSmokeCheck(
        checks,
        'preserve prior slot after invalid import',
        false,
        'slot became unreadable after invalid import'
      );
    }

    const legacyLikeData: SaveData = {
      ...fixture,
      quests: undefined,
      world: {
        ...fixture.world,
        completedQuests: ['legacy_q1', 'legacy_q2'],
      },
    };
    const legacyState = saveDataToGameState(legacyLikeData);
    const legacyQuestIds = legacyState.quests.map((quest) => quest.questId).sort();
    const legacyQuestStatesOk = legacyState.quests.every((quest) => quest.state === QuestState.TurnedIn);
    const legacyQuestFallbackOk =
      legacyState.quests.length === 2 &&
      legacyQuestStatesOk &&
      legacyQuestIds[0] === 'legacy_q1' &&
      legacyQuestIds[1] === 'legacy_q2';
    pushSmokeCheck(
      checks,
      'reconstruct quests from completedQuests fallback',
      legacyQuestFallbackOk,
      legacyQuestFallbackOk ? undefined : `derived quests: ${legacyQuestIds.join(', ')}`
    );
  } finally {
    rollbackSlotValue(slot, previousValue);
  }

  return {
    ok: checks.every((check) => check.ok),
    slot,
    checks,
    ranAt: Date.now(),
  };
}

/**
 * Check if a save slot exists
 */
export function hasSave(slot: number): boolean {
  return localStorage.getItem(getSaveKey(slot)) !== null;
}

/**
 * Delete a save slot
 */
export function deleteSave(slot: number): boolean {
  try {
    localStorage.removeItem(getSaveKey(slot));
    return true;
  } catch (err) {
    console.error('Failed to delete save:', err);
    return false;
  }
}

/**
 * Get save info for a slot
 */
export function getSaveInfo(slot: number): SaveInfo {
  const json = localStorage.getItem(getSaveKey(slot));
  if (!json) {
    return { slot, exists: false };
  }
  
  try {
    const data = JSON.parse(json) as SaveData;
    return {
      slot,
      exists: true,
      timestamp: data.timestamp,
      playTime: data.playTime,
      level: data.player.stats.level,
      area: data.player.position.area,
    };
  } catch {
    return { slot, exists: false };
  }
}

/**
 * Get info for all save slots
 */
export function getAllSaveInfo(): SaveInfo[] {
  return [1, 2, 3].map(slot => getSaveInfo(slot));
}

/**
 * Auto-save to slot 0
 */
export function autoSave(world: GameWorld, currentArea: string): boolean {
  return saveGame(0, world, currentArea);
}

/**
 * Check if auto-save exists
 */
export function hasAutoSave(): boolean {
  return hasSave(0);
}

/**
 * Export save as JSON string
 */
export function exportSave(slot: number): string | null {
  return localStorage.getItem(getSaveKey(slot));
}

/**
 * Import save from JSON string
 */
export function importSave(json: string, slot: number): boolean {
  const previousValue = localStorage.getItem(getSaveKey(slot));
  let wroteValue = false;

  try {
    const parsed = JSON.parse(json) as unknown;
    const shapeIssues = validateSaveDataShape(parsed);
    if (shapeIssues.length > 0) {
      throw new Error(`Invalid save data: ${shapeIssues.join(', ')}`);
    }

    const data = parsed as SaveData;
    const mappingReport = validateSaveContractRoundtrip(data);
    if (!mappingReport.ok) {
      throw new Error(`Save mapping roundtrip mismatch: ${mappingReport.mismatches.join(', ')}`);
    }

    localStorage.setItem(getSaveKey(slot), JSON.stringify(data));
    wroteValue = true;

    const roundtrip = loadGame(slot);
    if (!roundtrip) {
      rollbackSlotValue(slot, previousValue);
      throw new Error('Failed to reload imported save');
    }
    const report = validateSaveRoundtrip(data, roundtrip);
    if (!report.ok) {
      rollbackSlotValue(slot, previousValue);
      throw new Error(`Imported save roundtrip mismatch: ${report.mismatches.join(', ')}`);
    }

    return true;
  } catch (err) {
    if (wroteValue) {
      rollbackSlotValue(slot, previousValue);
    }
    console.error('Failed to import save:', err);
    return false;
  }
}

/**
 * Save settings
 */
export function saveSettings(settings: { bgmVolume: number; sfxVolume: number }): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings:', err);
  }
}

/**
 * Load settings
 */
export function loadSettings(): { bgmVolume: number; sfxVolume: number } | null {
  try {
    const json = localStorage.getItem(SETTINGS_KEY);
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

/**
 * Get total play time in seconds
 */
export function getTotalPlayTime(): number {
  const sessionTime = Math.floor((Date.now() - sessionStartTime) / 1000);
  return totalPlayTime + sessionTime;
}

/**
 * Get formatted play time string (HH:MM:SS)
 */
export function getFormattedPlayTime(): string {
  const total = getTotalPlayTime();
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Reset play time tracking
 */
export function resetPlayTime(): void {
  sessionStartTime = Date.now();
  totalPlayTime = 0;
}

/**
 * Clear all saves
 */
export function clearAllSaves(): void {
  for (let i = 0; i <= 3; i++) {
    localStorage.removeItem(getSaveKey(i));
  }
}
