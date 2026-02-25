# Save/Load & Dialog Systems Documentation

## Save/Load System

### Overview
The save system provides:
- 3 save slots + auto-save slot
- Complete game state persistence
- Import/Export functionality
- Settings preservation

### Quick Start

```typescript
import { 
  SaveLoadMenu,
  showQuickSaveNotification 
} from './ui';
import { 
  saveGame, 
  loadGame, 
  autoSave,
  getSaveInfo 
} from './save';

// Create save/load menu
const saveMenu = new SaveLoadMenu({
  container: document.body,
  mode: 'save', // or 'load'
  world: game.world,
  currentArea: game.currentArea,
  onLoad: (saveData) => {
    // Handle loaded game
    loadGameState(saveData);
  }
});

// Show menu
saveMenu.show();

// Quick save
const success = saveGame(1, world, currentArea);
showQuickSaveNotification(success);

// Auto-save on area transition
autoSave(world, currentArea);
```

### Save Data Structure

```typescript
interface SaveData {
  version: number;
  timestamp: number;
  playTime: number;
  
  player: {
    position: { x, y, area };
    health: { current, max };
    mana: { current, max };
    stats: { level, experience, strength, ... };
    inventory: { items, materials };
    equipment: { weapon, armor, ... };
    spellbook: { knownSpells, spellProgress };
    gold: number;
  };
  
  world: {
    defeatedEnemies: string[];
    openedChests: string[];
    completedQuests: string[];
    discoveredAreas: string[];
  };
  
  settings: {
    bgmVolume: number;
    sfxVolume: number;
  };
}
```

### Save Slots

| Slot | Purpose |
|------|---------|
| 0 | Auto-save |
| 1-3 | Player saves |

### API Reference

```typescript
// Save/Load
saveGame(slot: number, world: GameWorld, area: string): boolean;
loadGame(slot: number): SaveData | null;
autoSave(world: GameWorld, area: string): boolean;

// Save Info
getSaveInfo(slot: number): SaveInfo;
getAllSaveInfo(): SaveInfo[];
hasSave(slot: number): boolean;
deleteSave(slot: number): boolean;

// Import/Export
exportSave(slot: number): string | null;
importSave(json: string, slot: number): boolean;

// Settings
saveSettings(settings): void;
loadSettings(): Settings | null;

// Play Time
getTotalPlayTime(): number; // seconds
getFormattedPlayTime(): string; // HH:MM:SS
```

### Save UI Features

- **Slot Display**: Shows level, area, play time, date
- **Auto-save**: Separate section, marked with 🔄
- **Overwrite Confirmation**: Prevents accidental overwrites
- **Delete**: With confirmation dialog
- **Import/Export**: JSON file support

## Dialog & Interaction System

### Overview
The dialog system provides:
- Dynamic NPC conversations
- Quest-integrated dialogs
- Choice-based interactions
- Typewriter text effect
- Shop integration

### Quick Start

```typescript
import { 
  getDialogSystem,
  initInteractionSystem,
  handleInteraction,
  canInteract,
  showInteractionPrompt,
  hideInteractionPrompt
} from './core/interaction-system';

// Initialize
initInteractionSystem({
  onInteractionStart: (type) => console.log('Starting:', type),
  onInteractionEnd: () => console.log('Interaction done')
});

// Check for interactables
if (canInteract(playerId)) {
  showInteractionPrompt('npc', 'Villager');
}

// Handle interaction
function onActionButton() {
  const result = handleInteraction(playerId);
  if (result.success) {
    hideInteractionPrompt();
  }
}

// Update dialog (in game loop)
function update(deltaTime) {
  const dialogSystem = getDialogSystem();
  if (dialogSystem.isActive()) {
    dialogSystem.update(deltaTime);
  }
}

// Handle input
function onKeyPress(key) {
  const handled = handleDialogInput(
    key === 'ArrowUp' ? 'up' :
    key === 'ArrowDown' ? 'down' :
    key === 'Enter' ? 'confirm' :
    key === 'Escape' ? 'cancel' : null
  );
  
  if (!handled) {
    // Process other game input
  }
}
```

### Dialog System Features

**Dynamic Dialog Trees**
- Quest-aware conversations
- Context-sensitive options
- Auto-generated trees for quests

**Choice Styling**
```typescript
choices: [
  { text: 'Normal choice', nextNodeId: 'next' },
  { text: 'Important!', nextNodeId: 'important', style: 'important' },
  { text: 'Danger!', nextNodeId: 'danger', style: 'danger' },
]
```

**Auto-Advance**
```typescript
{
  id: 'auto',
  text: 'This will advance automatically',
  autoAdvance: true,
  autoAdvanceDelay: 2000, // 2 seconds
}
```

### NPC Interaction Types

```typescript
// Check what interactions are available
const info = getNPCInteractionType('elder_rowan');
// Returns:
// {
//   hasDialog: true,
//   hasShop: false,
//   hasQuest: true,
//   questStatus: 'available' | 'active' | 'complete' | 'none'
// }
```

### Dialog Priority System

When talking to an NPC, the system checks in order:
1. **Quest Complete** - Turn in active quest
2. **Quest Active** - Reminder about active quest
3. **Quest Available** - Offer new quest
4. **Default Dialog** - Regular conversation

### Integration Example

```typescript
import { initializeGame } from './core/game-init';
import { 
  initInteractionSystem,
  handleInteraction,
  canInteract,
  showInteractionPrompt,
  hideInteractionPrompt,
  handleDialogInput
} from './core/interaction-system';
import { getDialogSystem } from './ui/dialog-system';
import { autoSaveAfterInteraction } from './core/interaction-system';

async function setupGame() {
  const game = await initializeGame();
  
  // Initialize interaction system
  initInteractionSystem({
    onInteractionStart: () => {
      game.pause(); // Pause game during dialog
    },
    onInteractionEnd: () => {
      game.resume();
      autoSaveAfterInteraction(game.world, game.currentArea);
    }
  });
  
  // Input handling
  document.addEventListener('keydown', (e) => {
    // Dialog input takes priority
    if (getDialogSystem().isActive()) {
      const action = 
        e.key === 'ArrowUp' ? 'up' :
        e.key === 'ArrowDown' ? 'down' :
        e.key === 'Enter' || e.key === ' ' ? 'confirm' :
        e.key === 'Escape' ? 'cancel' : null;
      
      if (action && handleDialogInput(action)) {
        e.preventDefault();
        return;
      }
    }
    
    // Interaction button
    if (e.key === 'e' || e.key === 'E') {
      if (canInteract(game.playerId)) {
        handleInteraction(game.playerId);
      }
    }
  });
  
  // Game loop
  function gameLoop(deltaTime) {
    // Update dialog typing animation
    updateInteraction(deltaTime);
    
    // Show interaction prompt
    if (canInteract(game.playerId) && !getDialogSystem().isActive()) {
      const target = getInteractableEntity(
        Position.x[game.playerId],
        Position.y[game.playerId]
      );
      showInteractionPrompt(target?.type || 'none');
    } else {
      hideInteractionPrompt();
    }
  }
  
  return { game, gameLoop };
}
```

### Dialog UI Controls

| Key | Action |
|-----|--------|
| ↑ / ↓ | Navigate choices |
| Enter / Space | Select / Advance |
| Escape | Close dialog |
| Any key | Skip typing |

### Chest Interaction

```typescript
// Automatically handled by interaction system
// Shows loot notification with animation
// Plays chest open sound
// Auto-saves after opening
```

### Visual Features

**Interaction Prompt**
- Shows "[E] Talk to NPC" style prompts
- Pulsing animation
- Positioned at bottom center

**Loot Notification**
- Animated popup
- Shows items found
- Gold amount
- Auto-dismisses after 3 seconds

**Dialog Box**
- Typewriter text effect
- Speaker portrait area
- Choice highlighting
- Continue indicator

## File Structure

```
src/
├── save/
│   ├── save-manager.ts      # Core save/load functions
│   ├── game-state-manager.ts # State collection/application
│   └── index.ts             # Exports
├── ui/
│   ├── save-load-menu.ts    # Save/load UI
│   ├── dialog-system.ts     # Enhanced dialog system
│   └── index.ts             # Exports
├── core/
│   └── interaction-system.ts # Main interaction handler
└── data/
    ├── dialogs.ts           # Dialog tree definitions
    └── npcs.ts              # NPC definitions
```

## Complete Usage Flow

```typescript
// 1. Initialize game
const game = await initializeGame();

// 2. Initialize systems
initInteractionSystem({
  onInteractionStart: () => game.pause(),
  onInteractionEnd: () => {
    game.resume();
    autoSaveAfterInteraction(game.world, game.currentArea);
  }
});

// 3. Create save menu (for pause menu)
const saveMenu = new SaveLoadMenu({
  container: document.body,
  mode: 'save',
  world: game.world,
  currentArea: game.currentArea,
  onLoad: (data) => restoreGameState(data)
});

// 4. Game loop
function loop(deltaTime) {
  // Update systems
  updateInteraction(deltaTime);
  
  // Check for interactions
  if (canInteract(game.playerId)) {
    showInteractionPrompt('npc');
  }
}

// 5. Input handling
function onKeyDown(e) {
  // Dialog first
  if (handleDialogInput(mapKey(e.key))) return;
  
  // Then other actions
  if (e.key === 'e') handleInteraction(game.playerId);
  if (e.key === 'j') questLog.toggle();
  if (e.key === 'Escape') pauseMenu.toggle();
}
```
