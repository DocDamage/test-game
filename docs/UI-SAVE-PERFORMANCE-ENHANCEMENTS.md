# UI, Save System & Performance Enhancements

This document summarizes the comprehensive enhancements made to the dialogue system, UI notifications, save/load system, and performance optimization.

## Summary

Four major areas have been enhanced to support the game's swarm systems and improve player experience:

1. **Enhanced Dialog System** - Advanced branching dialog with conditions and rich text
2. **Notification System** - Context-aware game notifications with animations
3. **Enhanced Save System** - Comprehensive save data including all swarm/agent states
4. **Performance Manager** - Spatial partitioning and LOD for handling large enemy counts

---

## 1. Enhanced Dialog System

**File:** `game/src/ui/enhanced-dialog.ts`

### Features

- **Rich Text Formatting**: Colors, bold, typing speed variations, animated text effects
- **Branching Dialog with Conditions**: Quest state, inventory, stats, flags
- **Animated Text**: Character-by-character typing with skip support
- **Emote System**: Visual indicators for NPC emotions (happy, angry, sad, surprised, thinking)
- **Dialog History**: Complete conversation log for reference
- **Choice Variants**: Dynamic text based on conditions
- **Quest Integration**: Direct quest give/complete actions from dialog

### Usage

```typescript
import { getEnhancedDialogSystem } from './ui';

const dialog = getEnhancedDialogSystem();

// Start a dialog
dialog.startDialog('npc_merchant', 'merchant_greeting', () => {
  console.log('Dialog ended');
});

// Handle input
dialog.handleInput('confirm'); // confirm, cancel, up, down

// Set dialog flags
dialog.setFlag('met_merchant', true);
```

### Dialog Conditions

```typescript
conditions: [
  { type: 'questActive', questId: 'find_sword' },
  { type: 'hasItem', itemId: 'golden_key', count: 1 },
  { type: 'statCheck', stat: 'strength', value: 15, operator: '>=' },
  { type: 'and', conditions: [...] },
]
```

---

## 2. Notification System

**File:** `game/src/ui/notification-system.ts`

### Features

- **Multiple Notification Types**: info, success, warning, danger, achievement, loot, quest
- **Stacking Notifications**: Up to 5 notifications displayed simultaneously
- **Auto-Dismiss**: Configurable duration with progress indicator
- **Smooth Animations**: Slide-in/out with alpha transitions
- **Priority System**: Higher priority notifications shown first
- **Sound Integration**: Different sounds for each notification type

### Usage

```typescript
import { getNotificationSystem } from './ui';

const notifications = getNotificationSystem();

// Show different notification types
notifications.info('Welcome to the game!');
notifications.success('Quest completed!', 'Victory');
notifications.danger('Low health!', 'Warning');
notifications.achievement('Dragon Slayer', 'Defeated the Ancient Dragon');
notifications.loot('Legendary Sword', 1);
notifications.questUpdate('The Lost Artifact', 'completed');

// Custom notification
notifications.notify({
  type: 'warning',
  title: 'Caution',
  message: 'Strong enemies ahead',
  duration: 5000,
  sound: true,
});

// Update in game loop
notifications.update(deltaTime);
```

---

## 3. Enhanced Save System

**File:** `game/src/save/enhanced-save-system.ts`

### Features

- **Comprehensive Save Data** including:
  - Player state (position, health, stats, inventory)
  - World state (defeated enemies, opened chests, quests)
  - Agent evolution data (enemy adaptation levels)
  - Agent morale state (emotional states, memories)
  - Swarm formations and tactics
  - Defense placements
  - Companion swarm data
  - World events and their states
  - Music intensity and audio settings
  - Dialog history and flags
  - Player preferences

- **Multiple Save Slots**: Up to 10 configurable slots
- **Auto-Save**: Configurable interval (default 5 minutes)
- **Quick Save/Load**: Dedicated slot for quick saves
- **Save Backups**: Automatic backup creation (3 levels)
- **Cloud Save Compatible**: JSON export/import for sharing
- **Save Migration**: Automatic upgrade when save version changes
- **Storage Management**: Storage usage tracking and cleanup

### Usage

```typescript
import { getEnhancedSaveManager, EnhancedSaveData } from './save';

const saveManager = getEnhancedSaveManager();

// Save game
const saveData: EnhancedSaveData = {
  // ... comprehensive game state
};
saveManager.saveGame(1, saveData);

// Load game
const loaded = saveManager.loadGame(1);

// Auto-save
saveManager.autoSave(saveData);

// Export for cloud save
const jsonString = saveManager.exportSave(1);

// Import from cloud
saveManager.importSave(jsonString, 2);

// Get metadata for all slots
const metadata = saveManager.getAllMetadata();

// Get storage info
const storage = saveManager.getStorageInfo();
console.log(`Using ${storage.percentage.toFixed(1)}% of storage`);
```

### Save Data Structure

```typescript
interface EnhancedSaveData {
  saveVersion: number;
  timestamp: number;
  playTime: number;
  
  // Player, world, settings (base save data)
  player: { ... };
  world: { ... };
  settings: { ... };
  
  // New systems
  agentEvolution: {
    enemyTypeSurvival: Record<string, { encounters, survived }>;
    evolvedEnemies: Record<string, EvolutionData>;
  };
  
  agentMorale: {
    globalFearLevel: number;
    recentPlayerActions: Action[];
    fearSources: FearSource[];
  };
  
  swarmState: {
    formations: Formation[];
    activeTactics: string[];
    swarmIntelligence: IntelligenceData;
  };
  
  defensePlacements: Defense[];
  companionSwarm: CompanionData;
  worldEvents: EventData;
  musicState: MusicData;
  dialogState: DialogData;
  densityHeatmap: HeatmapData;
  sacrificeSystem: SacrificeData;
  preferences: Preferences;
}
```

---

## 4. Performance Manager

**File:** `game/src/systems/performance/performance-manager.ts`

### Features

- **Spatial Grid**: Efficient spatial partitioning for collision and AI queries
- **LOD (Level of Detail)**: 4 quality levels based on distance from camera
  - Ultra: Full AI and rendering (within 150px)
  - High: Normal processing (150-300px)
  - Medium: Reduced AI (300-500px)
  - Low: Minimal processing (500px+)

- **Viewport Culling**: Skip entities outside camera view
- **Adaptive Quality**: Automatic quality adjustment based on FPS
- **Performance Metrics**: Real-time FPS, entity counts, LOD distribution

### Usage

```typescript
import { getPerformanceManager, QualityLevel } from './systems';

const perf = getPerformanceManager();

// In game loop
perf.beginFrame();

// Update camera viewport
perf.updateViewport(cameraX, cameraY, width, height);

// Update entity spatial data
for (const entity of entities) {
  perf.updateEntitySpatial(eid, x, y);
}

// Query nearby entities
const nearby = perf.getNearbyEntities(playerX, playerY, 100);

// Check if entity should use reduced AI
if (perf.useReducedAI(eid)) {
  // Run simplified AI
} else {
  // Run full AI
}

// Check visibility
if (perf.isVisible(x, y)) {
  renderEntity();
}

// End frame
perf.endFrame();

// Get metrics
const metrics = perf.getMetrics();
console.log(`FPS: ${metrics.averageFPS.toFixed(1)}`);
console.log(`Entities: ${metrics.entityCount} (${metrics.visibleEntities} visible)`);
console.log(`LOD: Ultra:${metrics.lodDistribution[0]} High:${metrics.lodDistribution[1]}...`);

// Manual quality control
perf.setQualityLevel(QualityLevel.High);
```

### Configuration

```typescript
const perf = getPerformanceManager({
  targetFPS: 60,
  minFPS: 30,
  enableLOD: true,
  enableCulling: true,
  spatialGridSize: 64,
  cullMargin: 50,
});
```

---

## Integration Points

### Main Game Loop

```typescript
// In main.ts or game loop
import { getPerformanceManager } from './systems';
import { getNotificationSystem } from './ui';

const perf = getPerformanceManager();
const notifications = getNotificationSystem();

function gameLoop(deltaTime: number) {
  // Performance tracking
  perf.beginFrame();
  perf.updateViewport(camera.x, camera.y, 400, 240);
  
  // Update entities with spatial tracking
  updateEntities(world, deltaTime, perf);
  
  // Update notifications
  notifications.update(deltaTime);
  
  // Render
  render(world);
  
  perf.endFrame();
}
```

### Save Game Integration

```typescript
// In save game collection
import { getEnhancedSaveManager } from './save';

function collectSaveData(world: GameWorld): EnhancedSaveData {
  return {
    // Base data
    ...collectBaseSaveData(world),
    
    // Agent systems
    agentEvolution: createEvolutionSaveData(),
    agentMorale: createMoraleSaveData(),
    swarmState: createSwarmSaveData(),
    
    // Other systems
    worldEvents: createEventsSaveData(),
    musicState: createMusicSaveData(),
    dialogState: createDialogSaveData(),
  };
}
```

---

## Files Created

1. `game/src/ui/enhanced-dialog.ts` - Advanced dialog system
2. `game/src/ui/notification-system.ts` - Game notifications
3. `game/src/save/enhanced-save-system.ts` - Comprehensive save/load
4. `game/src/systems/performance/performance-manager.ts` - Performance optimization

## Files Modified

1. `game/src/ui/index.ts` - Export new UI systems
2. `game/src/save/index.ts` - Export enhanced save system
3. `game/src/systems/index.ts` - Export performance manager

---

## Notes

- All new systems follow the existing architecture patterns
- TypeScript strict mode compatible
- No breaking changes to existing functionality
- Ready for integration with existing swarm/agent systems
- Performance manager is opt-in - existing code continues to work
