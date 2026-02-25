# Map Rendering & Entity Spawning System

## Overview

The map system loads Tiled JSON maps, renders tilemaps, and spawns entities from object layers.

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Map Loader    │────▶│  Area Manager    │────▶│ Entity Spawner  │
│                 │     │                  │     │                 │
│ - Load Tiled    │     │ - Manage areas   │     │ - Spawn enemies │
│ - Parse objects │     │ - Transitions    │     │ - Spawn NPCs    │
│ - Create Area   │     │ - Persistence    │     │ - Spawn chests  │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Tilemap JSON  │     │   Tilemap Render │     │   ECS World     │
│   (35 maps)     │     │   (PixiJS)       │     │   (Entities)    │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

## Quick Start

### 1. Initialize and Load Maps

```typescript
import { 
  loadMapAsArea, 
  loadRegionMaps, 
  loadAllGameMaps,
  registerArea,
  loadArea 
} from './maps';
import { GameWorld } from './core/ecs/world';

// Load a single map
const area = await loadMapAsArea('assets/maps/firepeaks/firepeaks_smoldering_path.json');
if (area) {
  registerArea(area);
}

// Load all maps in a region
const firepeaksAreas = await loadRegionMaps('firepeaks');
firepeaksAreas.forEach(area => registerArea(area));

// Load all game maps
const allAreas = await loadAllGameMaps();
allAreas.forEach(area => registerArea(area));
```

### 2. Load an Area

```typescript
import { loadArea, setPlayerEntity } from './maps';

// Set the player entity (must be spawned first)
const playerId = spawnPlayerEntity(world, HeroId.Kael, 100, 100);
setPlayerEntity(playerId);

// Load the area
const success = await loadArea(world, 'firepeaks_smoldering_path');
if (success) {
  console.log('Area loaded successfully!');
}
```

### 3. Area Transitions

```typescript
import { checkExitCollision, transitionToArea } from './maps';

// In your game loop
function updateGame(deltaTime: number) {
  // Check if player is at an exit
  const playerPos = { x: Position.x[playerId], y: Position.y[playerId] };
  const exit = checkExitCollision(playerPos);
  
  if (exit && playerPressedActionButton) {
    // Transition to new area
    await transitionToArea(world, exit);
  }
}
```

## Map Format

### Tiled JSON Structure

Maps should follow this structure:

```json
{
  "width": 40,
  "height": 30,
  "tilewidth": 32,
  "tileheight": 32,
  "properties": [
    { "name": "region", "value": "firepeaks" },
    { "name": "type", "value": "field" },
    { "name": "level_range", "value": "8-12" },
    { "name": "bgm", "value": "Dungeon_arb1_mvt" }
  ],
  "layers": [
    {
      "name": "ground",
      "type": "tilelayer",
      "data": [1, 1, 1, ...]
    },
    {
      "name": "collision",
      "type": "tilelayer",
      "data": [0, 0, 1, ...]
    },
    {
      "name": "objects",
      "type": "objectgroup",
      "objects": [
        {
          "id": 1,
          "name": "player_spawn",
          "type": "spawn",
          "x": 320,
          "y": 240
        },
        {
          "id": 2,
          "name": "goblin_1",
          "type": "enemy",
          "x": 200,
          "y": 150,
          "properties": [
            { "name": "enemy_id", "value": "goblin" },
            { "name": "level", "value": 5 }
          ]
        }
      ]
    }
  ]
}
```

### Object Types

| Type | Properties | Description |
|------|------------|-------------|
| `spawn` | `name: string` | Player spawn point |
| `enemy` | `enemy_id`, `level` | Enemy spawn |
| `npc` | `npc_id`, `dialog_tree`, `shop_id` | NPC spawn |
| `chest` | `items`, `gold`, `locked` | Treasure chest |
| `exit` | `to_area`, `to_spawn`, `direction` | Area transition |
| `boss` | `enemy_id`, `level` | Boss enemy |

## Entity Spawning

### Spawn Individual Entities

```typescript
import { 
  spawnEnemy, 
  spawnNPC, 
  spawnChest,
  spawnPlayerEntity 
} from './maps';

// Spawn player
const playerId = spawnPlayerEntity(world, HeroId.Kael, 100, 100);

// Spawn enemy
const enemyId = await spawnEnemy(world, {
  id: 'goblin_1',
  templateId: 'goblin',
  position: { x: 200, y: 150 },
  level: 5
});

// Spawn NPC
const npcId = spawnNPC(world, {
  id: 'shopkeeper_1',
  npcId: 'shopkeeper',
  name: 'Grenda',
  position: { x: 300, y: 200 },
  shopId: 'general_store',
  sprite: 'npc_merchant'
});

// Spawn chest
const chestId = spawnChest(world, {
  id: 'chest_1',
  position: { x: 400, y: 300 },
  items: ['health_potion', 'gold_100'],
  gold: 50
});
```

### Interact with Chests

```typescript
import { openChest, isChestOpened } from './maps';

// Try to open chest
const loot = openChest(chestId);
if (loot) {
  console.log(`Found ${loot.items.join(', ')} and ${loot.gold} gold!`);
} else if (isChestOpened(chestId)) {
  console.log('Chest is already empty');
}
```

### Query Spawned Entities

```typescript
import { 
  getAllSpawnedEntities, 
  getSpawnedEntitiesByType,
  getInteractableEntity,
  getEnemyInRange 
} from './maps';

// Get all spawned entities
const allEntities = getAllSpawnedEntities();

// Get only enemies
const enemies = getSpawnedEntitiesByType('enemy');

// Check for interactable NPC/object
const playerPos = { x: Position.x[playerId], y: Position.y[playerId] };
const interactable = getInteractableEntity(playerPos.x, playerPos.y);
if (interactable) {
  console.log(`Can interact with: ${interactable.spawnId}`);
}

// Check for enemies in combat range
const enemy = getEnemyInRange(playerPos.x, playerPos.y, 60);
if (enemy) {
  console.log(`Enemy in range: ${enemy.spawnId}`);
}
```

## Area State Persistence

```typescript
import { 
  defeatEnemy, 
  isEnemyDefeated,
  openChest,
  isChestOpened,
  getAreaPersistentState 
} from './maps';

// When enemy dies
defeatEnemy('goblin_1');

// Check if defeated
if (isEnemyDefeated('goblin_1')) {
  // Don't respawn
}

// When chest is opened
openChest(chestId);

// Get state for saving
const state = getAreaPersistentState();
saveGame({
  defeatedEnemies: state.defeatedEnemies,
  openedChests: state.openedChests,
  visitedAreas: state.visitedAreas
});
```

## Camera Integration

The area manager automatically sets camera bounds based on map size:

```typescript
import { getCurrentTilemap, tileToWorldWithMap } from './maps';

// Get current map
const tilemap = getCurrentTilemap();
if (tilemap) {
  // Convert tile coordinates to world
  const worldPos = tileToWorldWithMap(10, 10, tilemap);
  
  // Convert world to tile
  const tilePos = tileToWorldWithMap(playerX, playerY, tilemap);
  
  // Check collision
  if (tilemap.isSolidAt(playerX, playerY)) {
    // Handle collision
  }
}
```

## Region Tilesets

Each region uses a different tileset:

| Region | Tileset |
|--------|---------|
| Firepeaks | `ashlands_tileset.png` |
| Abyssal Depths | `beach_tileset.png` |
| Verdant Forests | `tf_jungle_tileset.png` |
| Forgotten Ruins | `ruindungeons_sheet_full.png` |
| Storm Skies | `tfsewer_tileset_master.png` |
| Stormforge | `tf_steampunk/tf_steampunk_tileset.png` |
| Crystal Spires | `tf_darkdimension_sheet.png` |
| Ghostlands | `vamps_8_3.png` |
| Nexus | `tf_jungle_tileset.png` |

## Complete Example

```typescript
import { 
  loadAllGameMaps, 
  registerAreas,
  loadArea,
  setPlayerEntity,
  spawnPlayerEntity
} from './maps';
import { initializeSprites } from './core/sprite-initializer';
import { GameWorld, createGameWorld } from './core/ecs/world';
import { HeroId } from './data/heroes';

async function initGame() {
  // Create world
  const world = createGameWorld();
  
  // Initialize sprites
  await initializeSprites();
  
  // Load all maps
  const areas = await loadAllGameMaps();
  areas.forEach(area => registerArea(area));
  
  // Spawn player
  const playerId = spawnPlayerEntity(world, HeroId.Kael, 0, 0);
  setPlayerEntity(playerId);
  
  // Load starting area
  await loadArea(world, 'nexus_village');
  
  return world;
}

// Game loop
function gameLoop(deltaTime: number) {
  // Check for area transitions
  const exit = checkExitCollision({
    x: Position.x[playerId],
    y: Position.y[playerId]
  });
  
  if (exit && input.pressed.action) {
    transitionToArea(world, exit);
  }
  
  // Check for interactions
  const interactable = getInteractableEntity(
    Position.x[playerId],
    Position.y[playerId]
  );
  
  if (interactable && input.pressed.interact) {
    handleInteraction(interactable);
  }
}
```

## File Structure

```
src/
├── maps/
│   ├── index.ts           # Module exports
│   ├── tilemap.ts         # Tilemap class & rendering
│   ├── area-manager.ts    # Area loading & transitions
│   ├── map-loader.ts      # Tiled JSON loading
│   └── entity-spawner.ts  # Entity spawning from maps
└── data/
    ├── enemies.ts         # Enemy templates
    ├── npcs.ts            # NPC definitions
    └── regions.ts         # Region data
```

## Troubleshooting

**Maps not loading:**
- Check that map JSON files are in `public/assets/maps/{region}/`
- Verify tileset paths in `REGION_TILESETS`
- Check browser console for 404 errors

**Entities not spawning:**
- Verify object layer exists with correct type names
- Check enemy template IDs exist in `enemies.ts`
- Ensure `loadArea()` completes successfully

**Collision not working:**
- Verify collision layer exists with correct name
- Call `tilemap.setCollisionLayer('collision')` after loading
- Check tile GIDs in collision layer are non-zero

**Area transitions not working:**
- Verify exit objects have `to_area` property
- Check that target area is registered
- Ensure `checkExitCollision()` is called in game loop
