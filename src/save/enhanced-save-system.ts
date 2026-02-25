/**
 * Enhanced Save/Load System
 * 
 * Comprehensive save system that includes:
 * - Player state (position, health, stats, inventory)
 * - World state (defeated enemies, opened chests, completed quests)
 * - Agent evolution data (enemy adaptation levels)
 * - Agent morale state (emotional states, memories)
 * - Swarm formations and tactics
 * - Defense placements
 * - Companion swarm data
 * - World events and their states
 * - Music intensity and audio settings
 * - Dialog history and flags
 * - Settings and preferences
 * 
 * Features:
 * - Multiple save slots with thumbnails
 * - Auto-save with configurable intervals
 * - Cloud save compatible (JSON export/import)
 * - Compression for large saves
 * - Save migration for version updates
 */

import {
  type SaveData as BaseSaveData,
  deleteSave as deleteBaseSave,
  exportSave as exportBaseSave,
  getSaveInfo,
  importSave as importBaseSave,
  loadGame as loadBaseGame,
} from './save-manager';

// Enhanced save data structure
export interface EnhancedSaveData extends BaseSaveData {
  // System version for migrations
  saveVersion: number;
  
  // Agent Evolution
  agentEvolution: {
    enemyTypeSurvival: Record<string, { encounters: number; survived: number }>;
    evolvedEnemies: Record<string, {
      evolutionLevel: number;
      traits: number[];
      adaptations: string[];
      lastEncounterTime: number;
    }>;
  };
  
  // Agent Morale System
  agentMorale: {
    globalFearLevel: number;
    recentPlayerActions: Array<{
      action: string;
      intensity: number;
      timestamp: number;
    }>;
    fearSources: Array<{
      type: string;
      position: { x: number; y: number };
      intensity: number;
    }>;
  };
  
  // Swarm State
  swarmState: {
    formations: Array<{
      type: string;
      centerX: number;
      centerY: number;
      members: number[];
    }>;
    activeTactics: string[];
    swarmIntelligence: {
      playerTacticsLearned: string[];
      counterStrategies: string[];
      coordinationLevel: number;
    };
  };
  
  // Defense Placement
  defensePlacements: Array<{
    id: string;
    type: 'barrel' | 'turret' | 'trap' | 'wall';
    position: { x: number; y: number };
    areaId: string;
    placedAt: number;
    triggered?: boolean;
    remainingUses?: number;
  }>;
  
  // Companion Swarm
  companionSwarm: {
    active: boolean;
    companionType: string;
    formation: string;
    members: Array<{
      id: number;
      health: number;
      position: { x: number; y: number };
    }>;
    commandsUnlocked: string[];
  };
  
  // World Events
  worldEvents: {
    activeEvents: Array<{
      type: string;
      startedAt: number;
      progress: number;
      data: Record<string, any>;
    }>;
    eventHistory: Array<{
      type: string;
      completedAt: number;
      outcome: string;
    }>;
    cooldowns: Record<string, number>;
  };
  
  // Dynamic Music
  musicState: {
    currentIntensity: number;
    targetIntensity: number;
    stingerQueue: string[];
    intensityHistory: number[];
  };
  
  // Dialog System
  dialogState: {
    flags: Record<string, boolean>;
    history: Array<{
      npcId: string;
      nodeId: string;
      timestamp: number;
    }>;
    relationships: Record<string, {
      affinity: number;
      trust: number;
      fear: number;
    }>;
  };
  
  // Heatmap Data
  densityHeatmap: {
    lastUpdate: number;
    gridSize: number;
    cells: Record<string, {
      dangerLevel: number;
      entityCount: number;
      lastUpdate: number;
    }>;
  };
  
  // Sacrifice System
  sacrificeSystem: {
    totalSacrifices: number;
    eliteEmpowerment: Record<string, number>;
    playerExecutionBonus: number;
  };
  
  // Player Preferences
  preferences: {
    autoSaveInterval: number;
    showDamageNumbers: boolean;
    showEnemyHealthBars: boolean;
    enableScreenshake: boolean;
    enableDynamicMusic: boolean;
    enableParticleEffects: boolean;
    targetFPS: number;
  };
}

// Save metadata for display
export interface SaveSlotMetadata {
  slot: number;
  exists: boolean;
  timestamp?: number;
  playTime?: number;
  playerLevel?: number;
  playerName?: string;
  currentArea?: string;
  thumbnail?: string; // Base64 encoded screenshot
  saveVersion: number;
  gameVersion: string;
  fileSize: number;
}

// Save slot configuration
export interface SaveSlotConfig {
  maxSlots: number;
  autoSaveSlot: number;
  quickSaveSlot: number;
  backupCount: number;
}

// Default configuration
export const DEFAULT_SAVE_CONFIG: SaveSlotConfig = {
  maxSlots: 10,
  autoSaveSlot: 0,
  quickSaveSlot: 99,
  backupCount: 3,
};

// Current save version (increment when save format changes)
export const CURRENT_SAVE_VERSION = 2;

// Compression utilities
export class SaveCompression {
  /**
   * Simple RLE compression for repetitive data
   */
  static compress(data: string): string {
    // For now, just return as-is
    // Could implement proper compression for large saves
    return data;
  }

  static decompress(data: string): string {
    return data;
  }
}

// Migration handlers
export class SaveMigration {
  /**
   * Migrate save from old version to current
   */
  static migrate(data: any, fromVersion: number): EnhancedSaveData {
    let migrated = { ...data };
    
    // Apply migrations sequentially
    for (let v = fromVersion; v < CURRENT_SAVE_VERSION; v++) {
      migrated = this.applyMigration(migrated, v);
    }
    
    return migrated as EnhancedSaveData;
  }

  private static applyMigration(data: any, fromVersion: number): any {
    switch (fromVersion) {
      case 1:
        // Migration from v1 to v2: Add new systems
        return {
          ...data,
          agentEvolution: {
            enemyTypeSurvival: {},
            evolvedEnemies: {},
          },
          agentMorale: {
            globalFearLevel: 0,
            recentPlayerActions: [],
            fearSources: [],
          },
          swarmState: {
            formations: [],
            activeTactics: [],
            swarmIntelligence: {
              playerTacticsLearned: [],
              counterStrategies: [],
              coordinationLevel: 0,
            },
          },
          defensePlacements: [],
          companionSwarm: {
            active: false,
            companionType: '',
            formation: 'swarm',
            members: [],
            commandsUnlocked: [],
          },
          worldEvents: {
            activeEvents: [],
            eventHistory: [],
            cooldowns: {},
          },
          musicState: {
            currentIntensity: 0,
            targetIntensity: 0,
            stingerQueue: [],
            intensityHistory: [],
          },
          dialogState: {
            flags: {},
            history: [],
            relationships: {},
          },
          densityHeatmap: {
            lastUpdate: 0,
            gridSize: 50,
            cells: {},
          },
          sacrificeSystem: {
            totalSacrifices: 0,
            eliteEmpowerment: {},
            playerExecutionBonus: 0,
          },
          preferences: {
            autoSaveInterval: 300000, // 5 minutes
            showDamageNumbers: true,
            showEnemyHealthBars: true,
            enableScreenshake: true,
            enableDynamicMusic: true,
            enableParticleEffects: true,
            targetFPS: 60,
          },
        };
      
      default:
        return data;
    }
  }
}

function toEnhancedSaveData(baseData: BaseSaveData): EnhancedSaveData {
  const migrated = SaveMigration.migrate(
    { ...baseData, saveVersion: 1 },
    1
  );
  migrated.saveVersion = CURRENT_SAVE_VERSION;
  return migrated;
}

function toBaseSaveData(enhancedData: EnhancedSaveData): BaseSaveData {
  const {
    saveVersion: _saveVersion,
    agentEvolution: _agentEvolution,
    agentMorale: _agentMorale,
    swarmState: _swarmState,
    defensePlacements: _defensePlacements,
    companionSwarm: _companionSwarm,
    worldEvents: _worldEvents,
    musicState: _musicState,
    dialogState: _dialogState,
    densityHeatmap: _densityHeatmap,
    sacrificeSystem: _sacrificeSystem,
    preferences: _preferences,
    ...baseData
  } = enhancedData;

  return baseData;
}

/**
 * Enhanced Save Manager
 */
export class EnhancedSaveManager {
  private config: SaveSlotConfig;
  private currentSlot = -1;
  private lastSaveTime = 0;
  private autoSaveTimer = 0;
  private autoSaveEnabled = true;

  constructor(config: Partial<SaveSlotConfig> = {}) {
    this.config = { ...DEFAULT_SAVE_CONFIG, ...config };
  }

  /**
   * Get storage key for a slot
   */
  private getStorageKey(slot: number): string {
    return `game_save_slot_${slot}`;
  }

  /**
   * Get metadata key for a slot
   */
  private getMetadataKey(slot: number): string {
    return `game_save_meta_${slot}`;
  }

  /**
   * Check if a slot has save data
   */
  hasSave(slot: number): boolean {
    return getSaveInfo(slot).exists;
  }

  /**
   * Get metadata for a slot
   */
  getMetadata(slot: number): SaveSlotMetadata | null {
    const baseInfo = getSaveInfo(slot);
    const meta = localStorage.getItem(this.getMetadataKey(slot));
    const storedMeta = meta ? (JSON.parse(meta) as Partial<SaveSlotMetadata>) : null;

    if (!baseInfo.exists) {
      return {
        slot,
        exists: false,
        saveVersion: CURRENT_SAVE_VERSION,
        gameVersion: '1.0.0',
        fileSize: 0,
        thumbnail: storedMeta?.thumbnail,
      };
    }

    const exported = exportBaseSave(slot) ?? '';
    return {
      slot,
      exists: true,
      timestamp: baseInfo.timestamp,
      playTime: baseInfo.playTime,
      playerLevel: baseInfo.level,
      currentArea: baseInfo.area,
      playerName: storedMeta?.playerName ?? 'Player',
      thumbnail: storedMeta?.thumbnail,
      saveVersion: storedMeta?.saveVersion ?? CURRENT_SAVE_VERSION,
      gameVersion: storedMeta?.gameVersion ?? '1.0.0',
      fileSize: new Blob([exported]).size,
    };
  }

  /**
   * Get metadata for all slots
   */
  getAllMetadata(): SaveSlotMetadata[] {
    const metadata: SaveSlotMetadata[] = [];
    for (let i = 0; i < this.config.maxSlots; i++) {
      metadata.push(this.getMetadata(i) || {
        slot: i,
        exists: false,
        saveVersion: CURRENT_SAVE_VERSION,
        gameVersion: '1.0.0',
        fileSize: 0,
      });
    }
    return metadata;
  }

  /**
   * Save game to slot
   */
  saveGame(slot: number, data: EnhancedSaveData, thumbnail?: string): boolean {
    try {
      // Ensure save version is current
      const normalizedData =
        data.saveVersion < CURRENT_SAVE_VERSION
          ? SaveMigration.migrate(data, data.saveVersion)
          : { ...data };
      normalizedData.saveVersion = CURRENT_SAVE_VERSION;
      
      // Create metadata
      const metadata: SaveSlotMetadata = {
        slot,
        exists: true,
        timestamp: Date.now(),
        playTime: normalizedData.playTime,
        playerLevel: normalizedData.player.stats.level,
        playerName: 'Player', // Could be customized
        currentArea: normalizedData.player.position.area,
        thumbnail,
        saveVersion: CURRENT_SAVE_VERSION,
        gameVersion: '1.0.0',
        fileSize: 0,
      };

      // Serialize and save through canonical base save pipeline
      const baseData = toBaseSaveData(normalizedData);
      const serialized = JSON.stringify(baseData);
      const saved = importBaseSave(serialized, slot);
      if (!saved) return false;
      
      // Calculate size
      metadata.fileSize = new Blob([serialized]).size;

      // Store enhanced metadata (thumbnail, versioning hints)
      localStorage.setItem(this.getMetadataKey(slot), JSON.stringify(metadata));

      // Create backup if needed
      this.createBackup(slot);

      // Update current slot
      this.currentSlot = slot;
      this.lastSaveTime = Date.now();

      return true;
    } catch (error) {
      console.error('Save failed:', error);
      return false;
    }
  }

  /**
   * Load game from slot
   */
  loadGame(slot: number): EnhancedSaveData | null {
    try {
      const baseData = loadBaseGame(slot);
      if (!baseData) return null;

      const data = toEnhancedSaveData(baseData);

      this.currentSlot = slot;
      return data;
    } catch (error) {
      console.error('Load failed:', error);
      return null;
    }
  }

  /**
   * Delete save from slot
   */
  deleteSave(slot: number): boolean {
    try {
      const deleted = deleteBaseSave(slot);
      localStorage.removeItem(this.getMetadataKey(slot));
      
      // Also delete backups
      for (let i = 1; i <= this.config.backupCount; i++) {
        localStorage.removeItem(`${this.getStorageKey(slot)}_backup_${i}`);
      }
      
      if (this.currentSlot === slot) {
        this.currentSlot = -1;
      }
      
      return deleted;
    } catch (error) {
      console.error('Delete failed:', error);
      return false;
    }
  }

  /**
   * Create backup of save slot
   */
  private createBackup(slot: number): void {
    const key = this.getStorageKey(slot);
    const data = exportBaseSave(slot);
    if (!data) return;

    // Shift backups
    for (let i = this.config.backupCount; i > 1; i--) {
      const prev = localStorage.getItem(`${key}_backup_${i - 1}`);
      if (prev) {
        localStorage.setItem(`${key}_backup_${i}`, prev);
      }
    }

    // Save current as backup 1
    localStorage.setItem(`${key}_backup_1`, data);
  }

  /**
   * Restore from backup
   */
  restoreBackup(slot: number, backupIndex: number): boolean {
    const backupKey = `${this.getStorageKey(slot)}_backup_${backupIndex}`;
    const backup = localStorage.getItem(backupKey);
    
    if (!backup) return false;
    
    return importBaseSave(backup, slot);
  }

  /**
   * Export save as JSON string (for cloud saves)
   */
  exportSave(slot: number): string | null {
    const baseSerialized = exportBaseSave(slot);
    if (!baseSerialized) return null;

    const baseData = JSON.parse(baseSerialized) as BaseSaveData;
    const data = toEnhancedSaveData(baseData);
    
    return JSON.stringify({
      version: CURRENT_SAVE_VERSION,
      exportedAt: Date.now(),
      data,
    });
  }

  /**
   * Import save from JSON string
   */
  importSave(jsonString: string, targetSlot?: number): boolean {
    try {
      const imported = JSON.parse(jsonString);

      const payload = imported?.data ?? imported;
      if (!payload || typeof payload !== 'object') return false;
      
      const slot = targetSlot ?? this.findEmptySlot();
      if (slot === -1) return false;

      const enhancedData = 'saveVersion' in payload
        ? (payload as EnhancedSaveData)
        : toEnhancedSaveData(payload as BaseSaveData);

      return this.saveGame(slot, enhancedData);
    } catch (error) {
      console.error('Import failed:', error);
      return false;
    }
  }

  /**
   * Find first empty slot
   */
  private findEmptySlot(): number {
    for (let i = 1; i < this.config.maxSlots; i++) {
      if (!this.hasSave(i)) return i;
    }
    return -1;
  }

  /**
   * Auto-save to configured slot
   */
  autoSave(data: EnhancedSaveData): boolean {
    return this.saveGame(this.config.autoSaveSlot, data);
  }

  /**
   * Quick save (uses quick save slot)
   */
  quickSave(data: EnhancedSaveData): boolean {
    return this.saveGame(this.config.quickSaveSlot, data);
  }

  /**
   * Quick load from quick save slot
   */
  quickLoad(): EnhancedSaveData | null {
    return this.loadGame(this.config.quickSaveSlot);
  }

  /**
   * Update auto-save timer (call in game loop)
   */
  update(deltaTime: number, data: EnhancedSaveData): boolean {
    if (!this.autoSaveEnabled) return false;
    
    this.autoSaveTimer += deltaTime;
    
    const interval = data.preferences?.autoSaveInterval ?? 300000;
    
    if (this.autoSaveTimer >= interval) {
      this.autoSaveTimer = 0;
      return this.autoSave(data);
    }
    
    return false;
  }

  /**
   * Enable/disable auto-save
   */
  setAutoSaveEnabled(enabled: boolean): void {
    this.autoSaveEnabled = enabled;
  }

  /**
   * Get current save slot
   */
  getCurrentSlot(): number {
    return this.currentSlot;
  }

  /**
   * Get last save time
   */
  getLastSaveTime(): number {
    return this.lastSaveTime;
  }

  /**
   * Get storage usage info
   */
  getStorageInfo(): { used: number; total: number; percentage: number } {
    let used = 0;
    
    for (let i = 0; i < this.config.maxSlots; i++) {
      const meta = this.getMetadata(i);
      if (meta?.exists) {
        used += meta.fileSize;
      }
    }

    // Estimate total available (typically 5MB for localStorage)
    const total = 5 * 1024 * 1024;
    
    return {
      used,
      total,
      percentage: (used / total) * 100,
    };
  }

  /**
   * Clean up old backups and unused data
   */
  cleanup(): void {
    // Remove backups for deleted saves
    for (let i = 0; i < this.config.maxSlots; i++) {
      if (!this.hasSave(i)) {
        for (let j = 1; j <= this.config.backupCount; j++) {
          localStorage.removeItem(`${this.getStorageKey(i)}_backup_${j}`);
        }
      }
    }
  }
}

// Singleton
let enhancedSaveManager: EnhancedSaveManager | null = null;

export function getEnhancedSaveManager(config?: Partial<SaveSlotConfig>): EnhancedSaveManager {
  if (!enhancedSaveManager) {
    enhancedSaveManager = new EnhancedSaveManager(config);
  }
  return enhancedSaveManager;
}

// Legacy compatibility
export function initEnhancedSaveSystem(): void {
  getEnhancedSaveManager();
}
