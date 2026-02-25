# Audio & Quest Systems Documentation

## Audio System

### Overview
The audio system provides comprehensive sound management including:
- Region-specific background music
- Ambient environmental sounds
- Combat music transitions
- Sound effects (combat, UI, footsteps)
- Volume control and muting

### Quick Start

```typescript
import { 
  initializeGame,
  playRegionBGM,
  startCombatMusic,
  endCombatMusic 
} from './core/game-init';
import { playUISound, playWeaponAttack } from './audio';

// Initialize game (sets up audio)
const game = await initializeGame();

// Play region BGM automatically when loading areas
// BGM changes based on region and area type

// Combat music
startCombatMusic(); // Regular combat
startCombatMusic(true); // Boss fight
endCombatMusic(); // Return to region BGM

// UI sounds
playUISound('click');
playUISound('confirm');

// Combat sounds
playWeaponAttack('sword');
```

### Region BGM

Each region has specific background music:

| Region | BGM Tracks |
|--------|-----------|
| Firepeaks | Dungeon_arb1_mvt, Dungeon_arb2_mvt |
| Abyssal Depths | Ship1_mvt, Ship2_mvt, Ship3_mvt |
| Verdant Forests | Field1_mvt, Field2_mvt, Theme6_mvt |
| Forgotten Ruins | Dungeon_arb1_mvt, Dungeon5_mvt |
| Storm Skies | Field2_mvt, Theme5_mvt |
| Stormforge | Dungeon3_mvt, Dungeon4_mvt |
| Crystal Spires | Theme3_mvt, Theme4_mvt |
| Ghostlands | Dungeon_arb1_mvt, Dungeon2_mvt |
| Nexus | Theme1_mvt, Town1_mvt |

### Ambient Sounds

```typescript
import { playAmbientSound, stopAmbientSound, setAmbientVolume } from './audio';

// Play ambient sound for region
await playAmbientSound('firepeaks');

// Control ambient
setAmbientVolume(0.5);
stopAmbientSound();
```

### Sound Effect Categories

```typescript
import { 
  playWeaponAttack,
  playDamageSound,
  playElementalSound,
  UISounds,
  ItemSounds,
  playFootstep
} from './audio';

// Combat
playWeaponAttack('sword'); // sword, spear, bow, staff, dagger
playDamageSound(true, false); // isPlayer, isCritical

// Spells
playElementalSound('fire'); // fire, water, earth, air, light, dark, heal

// UI
UISounds.click();
UISounds.confirm();
UISounds.open();

// Items
ItemSounds.pickup();
ItemSounds.openChest();

// Footsteps (throttled automatically)
playFootstep('grass'); // grass, stone, wood
```

### Volume Control

```typescript
import { 
  setBGMVolume, 
  setSFXVolume, 
  setMasterVolume,
  toggleMute 
} from './audio';

setBGMVolume(0.7);    // 0-1
setSFXVolume(0.8);    // 0-1
setMasterVolume(1.0); // 0-1

const isMuted = toggleMute();
```

## Quest System

### Overview
The quest system manages quest tracking, objectives, completion, and rewards.

### Quick Start

```typescript
import { getQuestManager, QUESTS } from './quests';
import { showQuestNotification } from './ui';

// Get quest manager
const questManager = getQuestManager();

// Register all quests
questManager.registerQuests(QUESTS);

// Accept a quest
const success = questManager.acceptQuest('goblin_menace');
if (success) {
  showQuestNotification('started', 'Goblin Menace');
}

// Track events
questManager.onEnemyKilled('goblin', enemyId);
questManager.onItemCollected('green_herb', 1);
questManager.onLocationVisited('whispering_woods');
questManager.onNPCInteract('elder_rowan');
```

### Quest Types

```typescript
enum QuestType {
  Kill = 'kill',       // Defeat enemies
  Collect = 'collect', // Gather items
  Delivery = 'delivery', // Take item to NPC
  Talk = 'talk',       // Speak with NPC
  Explore = 'explore', // Visit location
  Boss = 'boss',       // Defeat boss
}
```

### Quest Events

```typescript
// Listen for quest events
questManager.on('quest-started', ({ questId, quest }) => {
  console.log(`Started: ${quest.name}`);
});

questManager.on('quest-completed', ({ questId, quest }) => {
  showQuestNotification('completed', quest.name);
});

questManager.on('quest-turned-in', ({ questId, rewards }) => {
  console.log('Rewards:', rewards);
});

questManager.on('objective-complete', ({ questId, objectiveId }) => {
  console.log('Objective done!');
});
```

### Quest Log UI

```typescript
import { QuestLogUI } from './ui';

// Create quest log
const questLog = new QuestLogUI({
  container: document.body,
  onClose: () => console.log('Quest log closed')
});

// Show/hide
questLog.show();
questLog.hide();
questLog.toggle();

// Check state
if (questLog.isOpen()) {
  // Disable other controls
}
```

### Objective Markers

```typescript
import { ObjectiveMarkerSystem } from './ui';

// Create marker system
const markers = new ObjectiveMarkerSystem(gameContainer);

// Update every frame
function gameLoop() {
  markers.updateCamera(camera.x, camera.y);
}

// Refresh when quests change
markers.refreshMarkers();

// Toggle on/off
markers.toggle();
markers.setEnabled(false);
```

### Quest Factory

```typescript
import { QuestFactory } from './quests';

// Create kill quest
const killQuest = QuestFactory.createKillQuest(
  'kill_wolves',
  'Wolf Hunter',
  'Defeat 3 wolves',
  'npc_guard',
  'wolf',
  3,
  { experience: 100, gold: 50 },
  { levelRequirement: 2 }
);

// Create collect quest
const collectQuest = QuestFactory.createCollectQuest(
  'collect_herbs',
  'Herb Gathering',
  'Collect 10 herbs',
  'npc_healer',
  'green_herb',
  10,
  { experience: 75, gold: 25 }
);

// Create boss quest
const bossQuest = QuestFactory.createBossQuest(
  'defeat_troll',
  'Troll Slayer',
  'Defeat the cave troll',
  'npc_elder',
  'cave_troll',
  { experience: 500, gold: 200, items: ['troll_heart'] }
);
```

### Quest Progress Queries

```typescript
// Get active quests
const active = questManager.getActiveQuests();

// Get completed quests
const completed = questManager.getCompletedQuests();

// Get available quests
const available = questManager.getAvailableQuests();

// Get quests for specific NPC
const npcQuests = questManager.getQuestsForNPC('elder_rowan');
// Returns { available, active, canComplete }

// Check status
if (questManager.isQuestActive('goblin_menace')) {
  // Show different dialog
}

if (questManager.isQuestTurnedIn('goblin_menace')) {
  // Enable follow-up quest
}

// Get completion percentage
const percent = questManager.getQuestCompletionPercentage();
```

### Save/Load Quests

```typescript
// Save
const saveData = questManager.getSaveData();
localStorage.setItem('quests', JSON.stringify(saveData));

// Load
const loaded = JSON.parse(localStorage.getItem('quests') || '[]');
questManager.loadSaveData(loaded);
```

## Integration Example

```typescript
import { initializeGame } from './core/game-init';
import { getQuestManager, QUESTS } from './quests';
import { QuestLogUI, showQuestNotification } from './ui';
import { playRegionBGM, startCombatMusic, endCombatMusic } from './audio';

async function setupGame() {
  // Initialize
  const game = await initializeGame({
    startArea: 'nexus_village',
    heroId: HeroId.Kael
  });

  // Setup quests
  const questManager = getQuestManager();
  questManager.registerQuests(QUESTS);

  // Create quest log
  const questLog = new QuestLogUI({
    container: document.body
  });

  // Quest events
  questManager.on('quest-started', ({ quest }) => {
    showQuestNotification('started', quest.name);
  });

  questManager.on('quest-completed', ({ quest }) => {
    showQuestNotification('completed', quest.name);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'j') {
      questLog.toggle();
    }
  });

  // Game loop
  function gameLoop() {
    // Check for quest updates
    if (enemyDefeated) {
      questManager.onEnemyKilled(enemyType, enemyId);
    }

    if (itemCollected) {
      questManager.onItemCollected(itemId, quantity);
    }

    if (areaChanged) {
      playRegionBGM(newRegion, areaType);
    }

    if (combatStarted) {
      startCombatMusic(isBoss);
    }

    if (combatEnded) {
      endCombatMusic();
    }
  }

  return { game, questLog, questManager };
}
```

## File Structure

```
src/
├── audio/
│   ├── audio-manager.ts    # Core audio functions
│   ├── region-audio.ts     # Region-based BGM/ambient
│   └── index.ts            # Exports
├── quests/
│   ├── quest-system.ts     # QuestManager class
│   └── index.ts            # Exports
├── ui/
│   ├── quest-log.ts        # Quest log UI
│   ├── objective-markers.ts # In-world markers
│   └── index.ts            # Exports
└── data/
    └── quests.ts           # Quest definitions
```

## Complete Quest Definition Example

```typescript
{
  id: 'goblin_menace',
  name: 'Goblin Menace',
  description: 'Goblins have been attacking travelers...',
  type: QuestType.Kill,
  giver: 'elder_rowan',
  prerequisites: [],
  levelRequirement: 1,
  objectives: [
    {
      id: 'goblin_menace_obj1',
      description: 'Defeat 5 goblins',
      type: ObjectiveType.Kill,
      target: 'goblin',
      required: 5,
      current: 0,
    }
  ],
  rewards: {
    experience: 150,
    gold: 75,
    items: ['health_potion'],
  },
  state: QuestState.Available,
  progress: 0,
  currentObjective: 0,
  isMainQuest: false,
}
```
