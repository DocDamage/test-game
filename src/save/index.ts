/**
 * Save Module
 * 
 * Central export for all save/load functionality.
 */

export {
  // Save/Load
  saveGame,
  loadGame,
  deleteSave,
  hasSave,
  getSaveInfo,
  getAllSaveInfo,
  autoSave,
  hasAutoSave,
  
  // Import/Export
  exportSave,
  importSave,
  
  // Settings
  saveSettings,
  loadSettings,
  
  // Play time
  getTotalPlayTime,
  getFormattedPlayTime,
  resetPlayTime,
  
  // Utility
  applySaveData,
  clearAllSaves,
  runSaveLoadSmokeChecks,
  
  // Types
  type SaveData,
  type SaveInfo,
  type SaveSmokeCheck,
  type SaveSmokeCheckReport,
} from './save-manager';

export {
  type GameState,
} from './game-state-manager';

export { SaveLoadMenu } from './save-load-menu';
export { collectGameState, applyGameState } from './game-state-manager';
