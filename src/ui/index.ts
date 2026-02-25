/**
 * UI Index
 * 
 * Central export for all UI systems.
 */

// HUD
export { createHUD, updateHUD, destroyHUD, showDamageNumber, showHealNumber } from './hud';

// Inventory
export { createInventoryScreen, getInventoryScreen, destroyInventoryScreen } from './inventory-screen';

// Dialog
export { 
  createDialogBox, 
  getDialogBox, 
  destroyDialogBox,
  showDialog, 
  closeDialog, 
  isDialogOpen,
  updateDialog,
  handleDialogInput
} from './dialog-box';
export type { DialogTree, DialogNode, DialogChoice } from './dialog-box';

// Dialog System (Enhanced)
export {
  DialogSystem,
  getDialogSystem,
  type DialogContext,
  type InteractionResult,
} from './dialog-system';

// Quest Log
export { 
  QuestLogUI, 
  showQuestNotification 
} from './quest-log';

// Objective Markers
export { 
  ObjectiveMarkerSystem,
  MinimapMarkerSystem,
  getDistanceToNearestObjective
} from './objective-markers';

// Main Menu
export { MainMenu, showIntroSequence } from './main-menu';

// Pause Menu
export { PauseMenu, showQuickPauseOverlay } from './pause-menu';

// Loading Screen
export { LoadingScreen, showAreaTransition } from './loading-screen';

// Settings Menu
export { SettingsMenu, loadSettings, saveSettings, getSettings, updateSetting, applySettings } from './settings-menu';

// Shop UI
export { ShopUI } from './shop-ui';

// Inventory Screen (additional exports)
export { InventoryScreen } from './inventory-screen';

// Crafting UI
export { CraftingUI } from './crafting-ui';

// Minimap
export {
  MinimapUI,
  createMinimap,
  getMinimap,
  destroyMinimap,
} from './minimap';

// Enemy Health Bars
export {
  initEnemyHealthBars,
  updateEnemyHealthBars,
  updateHealthBarTimers,
  showHealthBar,
  setBossName,
  clearEnemyHealthBars,
  getHealthBarCount,
} from './enemy-health-bars';

// Key Binding Menu
export {
  KeyBindingMenu,
  getKeyBindingMenu,
  showKeyBindingMenu,
  hideKeyBindingMenu,
  destroyKeyBindingMenu,
} from './key-binding-menu';

// Density Heatmap
export {
  HeatmapIntensity,
  updateHeatmap,
  addScoutMarker,
  getCellsInRadius,
  getDangerLevel,
  findSafestPath,
  getHeatmapCells,
  getPredictedPaths,
  getScoutMarkers,
  clearHeatmap,
  HEATMAP_COLORS,
} from './density-heatmap';

// Enhanced Dialog System
export {
  EnhancedDialogSystem,
  getEnhancedDialogSystem,
  type EnhancedDialogNode,
  type EnhancedDialogChoice,
  type DialogCondition,
  type RichTextSegment,
  type DialogHistoryEntry,
} from './enhanced-dialog';

// Notification System
export {
  NotificationSystem,
  getNotificationSystem,
  type NotificationType,
  type NotificationOptions,
} from './notification-system';

// Save/Load Menu
export {
  SaveLoadMenu,
} from '../save/save-load-menu';
