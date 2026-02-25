# Sprite System Documentation

## Overview

The sprite system provides comprehensive sprite loading, animation, and rendering for all entities (heroes, enemies, NPCs) in Legends of the Shattered Realms.

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Sprite Registry │────▶│  Entity Sprites  │────▶│ Sprite Renderer │
│                 │     │                  │     │                 │
│ - Hero sheets   │     │ - Setup helpers  │     │ - PixiJS render │
│ - Enemy sprites │     │ - Animation play │     │ - Effects       │
│ - NPC sheets    │     │ - Entity factory │     │ - Cleanup       │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Assets Loader  │     │  Animation System │────▶│   ECS World     │
│                 │     │                  │     │                 │
│ - PixiJS Assets │     │ - Frame updates  │     │ - Entities      │
│ - Texture cache │     │ - State machine  │     │ - Components    │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

## Components

### 1. Sprite Registry (`systems/render/sprite-registry.ts`)

Manages loading and caching of all sprite sheets and textures.

#### Hero Sprite Configurations
All 8 heroes use `Actor4_mvt.png` with 48x48 pixel frames:
- **Kael** (index 0) - Fire Warrior
- **Lira** (index 1) - Water Mage  
- **Finn** (index 2) - Earth Ranger
- **Sylas** (index 3) - Shadow Rogue
- **Elara** (index 4) - Wind Bard
- **Thorne** (index 5) - Lightning Engineer
- **Mira** (index 6) - Light Priest
- **Draven** (index 7) - Spirit Necromancer

Each hero has animations:
- `idle` - 3 frames
- `walk` - 4 frames
- `attack` - 4 frames
- `hurt` - 2 frames
- `die` - 4 frames
- `cast` - 4 frames

#### Enemy Sprites
Individual sprite files from MV Trinity Resource Pack (64x64 frames):
- Fire: salamander, fire_spirit, lava_golem, magma_worm, ifrit
- Water: giant_crab, merman, drowned_sailor, kraken_spawn, siren
- Earth: wolf, thornling, forest_bear, thornbeast, corrupted_dryad
- Shadow: shadow_cultist, wraith, shadow_beast, void_touched
- And more...

### 2. Entity Sprites (`systems/render/entity-sprites.ts`)

Factory functions for creating entities with proper sprite setup.

#### Usage Examples

**Create a Hero:**
```typescript
import { createHeroEntity, playHeroAnimation } from './systems';
import { HeroId } from './data/heroes';

// Create Kael at position (100, 200)
const heroId = createHeroEntity(world, HeroId.Kael, 100, 200);

// Play animations
playHeroAnimation(heroId, 'walk');
playHeroAnimation(heroId, 'attack', false); // one-shot
```

**Create an Enemy:**
```typescript
import { createEnemyEntity, playEnemyAnimation } from './systems';

// Create a salamander
const enemyId = await createEnemyEntity(world, 'salamander', 300, 200);

// Play hurt animation
playEnemyAnimation(enemyId, 'hurt', false);
```

**Create an NPC:**
```typescript
import { createNPCEntity } from './systems';

const npcId = createNPCEntity(world, 'shopkeeper', 150, 150);
```

### 3. Sprite Renderer (`systems/render/sprite-render.ts`)

ECS system that renders sprites using PixiJS.

#### Features
- Texture lookup based on entity type and animation frame
- Sprite flipping for facing direction
- Layer-based depth sorting
- Visual effects (flash, shake)

#### Effects API
```typescript
import { shakeSprite, flashSpriteWhite, setFacingDirection } from './systems';

// Shake sprite (damage impact)
shakeSprite(entityId, 5, 0.3);

// Flash white (invulnerability/damage)
flashSpriteWhite(entityId, 0.1);

// Set facing direction
setFacingDirection(entityId, true); // facing right
setFacingDirection(entityId, false); // facing left
```

### 4. Sprite Initializer (`core/sprite-initializer.ts`)

Handles preloading sprites for regions and initialization.

```typescript
import { initializeSprites, preloadRegionEnemies } from './core/sprite-initializer';

// At game start
await initializeSprites();

// When entering a region
await preloadRegionEnemies('firepeaks');
```

## Animation System Integration

The sprite system integrates with the existing animation system:

```typescript
import { 
  addAnimation, 
  playAnimation, 
  createAnimation,
  createDirectionalAnimations 
} from './systems';

// Create custom animation
addAnimation(entityId, 'custom', createAnimation({
  name: 'custom',
  frames: [0, 1, 2, 3],
  frameDuration: 0.15,
  loop: true
}));

// Play it
playAnimation(entityId, 'custom');

// Create directional animations (down, left, right, up)
const anims = createDirectionalAnimations('walk', 4, 0.15);
Object.entries(anims).forEach(([name, anim]) => {
  addAnimation(entityId, name, anim);
});
```

## Sprite Layers

```typescript
import { LAYER } from './core/ecs/components/sprite';

// Available layers
LAYER.GROUND        // 0  - Tilemaps, ground
LAYER.SHADOW        // 10 - Entity shadows
LAYER.ENTITY_BOTTOM // 20 - Lower body
LAYER.ENTITY        // 30 - Main entity (default)
LAYER.ENTITY_TOP    // 40 - Upper body, hats
LAYER.EFFECT        // 50 - Spells, effects
LAYER.PROJECTILE    // 60 - Arrows, spells
LAYER.UI_BOTTOM     // 90 - UI underlay
LAYER.UI            // 100 - UI elements
```

## File Structure

```
src/
├── systems/
│   └── render/
│       ├── sprite-registry.ts    # Sprite loading & caching
│       ├── entity-sprites.ts     # Entity factory functions
│       ├── sprite-render.ts      # ECS render system
│       └── animation.ts          # Animation system
├── data/
│   ├── heroes.ts                 # Hero definitions + spriteIndex
│   └── enemy-sprites.ts          # Enemy sprite mappings
└── core/
    └── sprite-initializer.ts     # Initialization helpers
```

## Performance Considerations

1. **Lazy Loading**: Enemy sprites are loaded on-demand when first encountered
2. **Region Preloading**: Preload sprites for upcoming regions during transitions
3. **Texture Caching**: All textures are cached after first load
4. **Cleanup**: Sprites are automatically destroyed when entities are removed

## Adding New Sprites

### Add a New Enemy
1. Add entry to `data/enemy-sprites.ts`:
```typescript
my_new_enemy: {
  spriteFile: 'EnemyFile_mvt.png',
  frameWidth: 64,
  frameHeight: 64,
  animations: {
    idle: { row: 0, frames: 3 },
    walk: { row: 1, frames: 4 },
    attack: { row: 2, frames: 4 },
    hurt: { row: 3, frames: 2 },
    die: { row: 3, frames: 4 },
  },
  tint: 0xffffff,
}
```

2. Use it:
```typescript
const enemy = await createEnemyEntity(world, 'my_new_enemy', x, y);
```

### Add a New Hero
1. Add to `HERO_SPRITE_CONFIGS` in `systems/render/sprite-registry.ts`:
```typescript
[HeroId.NewHero]: {
  heroId: HeroId.NewHero,
  sheetIndex: 8, // Next available index
  frameWidth: 48,
  frameHeight: 48,
  animations: { /* ... */ },
}
```

2. Add hero definition to `data/heroes.ts`

## Troubleshooting

**Sprites not showing:**
- Check that sprite files are in `public/assets/sprites/`
- Verify paths match in `SPRITE_SHEETS` config
- Ensure `initializeSprites()` was called

**Animations not playing:**
- Verify entity has `Animation` component
- Check animation name matches registered name
- Ensure `animationSystem` is in the game loop

**Wrong textures displayed:**
- Verify `registerEntitySprite()` was called with correct type/id
- Check frame index calculations in animation data
