# Action RPG Engine - API Reference

Complete API documentation for the Action RPG Engine.

## Table of Contents

- [Engine API](#engine-api)
- [Input API](#input-api)
- [Entity/Component API](#entitycomponent-api)
- [Systems API](#systems-api)
- [UI API](#ui-api)

---

## Engine API

### createEngine(config)

Creates and initializes the game engine.

```typescript
import { createEngine } from './core/engine';

const engine = await createEngine({
  width: 400,              // Game width in pixels
  height: 240,             // Game height in pixels
  scale: 3,                // Pixel scale factor
  pixelPerfect: true,      // Enable pixel-perfect rendering
  backgroundColor: 0x1a1a2e, // Background color
});

await engine.init(container); // container is HTMLElement
engine.start();
```

### Engine Class

#### Methods

| Method | Description |
|--------|-------------|
| `init(parentElement)` | Initialize engine with DOM container |
| `addSystem(system)` | Add a game system |
| `addRenderSystem(system)` | Add a render system |
| `removeSystem(system)` | Remove a system |
| `start()` | Start game loop |
| `stop()` | Stop game loop |
| `pause()` | Pause game |
| `resume()` | Resume game |
| `getWorld()` | Get ECS world |
| `getApp()` | Get PixiJS Application |
| `destroy()` | Clean up resources |

#### Properties

| Property | Type | Description |
|----------|------|-------------|
| `config` | EngineConfig | Engine configuration |
| `stage` | Container | Root PixiJS container |
| `gameContainer` | Container | Scaled game content |
| `uiContainer` | Container | Unscaled UI layer |

---

## Input API

### initInput()

Initialize the input manager.

```typescript
import { initInput, updateInput, getInput } from './core/input';

initInput();

// In game loop
function inputSystem(world, deltaTime) {
  updateInput(); // Must be called each frame
  const input = getInput();
  
  // Check inputs
  if (input.attackJustPressed) {
    // Perform attack
  }
}
```

### InputManager Properties

| Property | Type | Description |
|----------|------|-------------|
| `axisX` | number | Horizontal input (-1 to 1) |
| `axisY` | number | Vertical input (-1 to 1) |
| `attack` | boolean | Attack button held |
| `attackJustPressed` | boolean | Attack pressed this frame |
| `spell` | boolean | Spell button held |
| `spellJustPressed` | boolean | Spell pressed this frame |
| `interact` | boolean | Interact button held |
| `interactJustPressed` | boolean | Interact pressed this frame |
| `menu` | boolean | Menu button held |
| `menuJustPressed` | boolean | Menu pressed this frame |

### Key Bindings

**Movement:**
- Arrow Keys / WASD / Numpad 8426

**Actions:**
- Attack: Space, Z, J
- Spell: X, K, Left Shift
- Interact: E, C, Enter
- Menu: Escape, I, Tab

---

## Entity/Component API

### Position

```typescript
import { Position, setPosition, getPosition } from './core/ecs/components';

// Set position
Position.x[eid] = 100;
Position.y[eid] = 200;
Position.z[eid] = 0; // Layer depth

// Or use helper
setPosition(eid, 100, 200, 0);

// Get position
const pos = getPosition(eid); // { x, y, z }
```

### Health

```typescript
import { 
  Health, 
  setHealth, 
  takeDamage, 
  heal, 
  isDead, 
  isInvulnerable,
  setInvulnerable 
} from './core/ecs/components';

// Initialize
setHealth(eid, maxHealth, currentHealth?);

// Modify
const died = takeDamage(eid, 25); // Returns true if lethal
heal(eid, 10);

// Check
if (isDead(eid)) { /* Handle death */ }
if (isInvulnerable(eid)) { /* Skip damage */ }

// Make invulnerable for 0.5 seconds
setInvulnerable(eid, 0.5);
```

### Combat

```typescript
import { Combat } from './core/ecs/components';

Combat.isAttacking[eid] = 1;
Combat.attackCooldown[eid] = 0.5;
Combat.facing[eid] = 2; // 0=up, 1=right, 2=down, 3=left
Combat.comboCount[eid] = 1;
Combat.comboTimer[eid] = 1.5;
```

### Sprite

```typescript
import { Sprite, setSprite, setSpriteFrame, flipSprite } from './core/ecs/components';

setSprite(eid, {
  textureId: 0,
  width: 16,
  height: 24,
  anchorX: 0.5,
  anchorY: 0.5,
  layer: LAYER.ENTITY,
  alpha: 1,
  tint: 0xFFFFFF,
  visible: true,
});

setSpriteFrame(eid, 1, 0); // frameX, frameY
flipSprite(eid, true, false); // flipX, flipY
```

### Animation

```typescript
import { Animation, playAnimation, stopAnimation } from './core/ecs/components';

// Play animation by index
playAnimation(eid, 0, true); // animationIndex, loop

// Stop
stopAnimation(eid);

// Check
if (Animation.playing[eid]) { /* Animation playing */ }
```

### Collider

```typescript
import { 
  Collider, 
  setBoxCollider, 
  setCircleCollider,
  COLLISION_LAYER 
} from './core/ecs/components';

// Box collider
setBoxCollider(eid, 
  16, 16,           // width, height
  COLLISION_LAYER.PLAYER, // layer
  COLLISION_LAYER.ENEMY | COLLISION_LAYER.OBSTACLE, // mask
  0, 0              // offsetX, offsetY
);

// Circle collider
setCircleCollider(eid, 8, layer, mask);
```

### Stats

```typescript
import { Stats, setStats, addExperience, recalculateDerivedStats } from './core/ecs/components';

// Initialize
setStats(eid, 1); // level 1

// Core stats
Stats.strength[eid] = 10;
Stats.vitality[eid] = 10;
Stats.intelligence[eid] = 10;
Stats.agility[eid] = 10;

// Experience
const leveledUp = addExperience(eid, 100);
if (leveledUp) {
  recalculateDerivedStats(eid);
}

// Derived stats (auto-calculated)
Stats.attack[eid];
Stats.defense[eid];
Stats.speed[eid];
```

---

## Systems API

### Animation System

```typescript
import { 
  animationSystem, 
  playAnimation, 
  stopAnimation,
  addAnimation,
  createAnimation 
} from './systems/render/animation';

// Register animation for entity
addAnimation(eid, 'walk', createAnimation({
  name: 'walk',
  frames: [0, 1, 2, 3],
  frameDuration: 0.15,
  loop: true,
}));

// Play
playAnimation(eid, 'walk', true);

// Stop
stopAnimation(eid);

// Add to engine
engine.addSystem(animationSystem);
```

### Combat System

```typescript
import { 
  combatSystem, 
  createHitbox, 
  createMeleeHitbox 
} from './systems/combat/attack';

// Create hitbox manually
const hitbox = createHitbox(world, ownerEid, {
  x: 100,
  y: 200,
  width: 20,
  height: 20,
  damage: 25,
  knockback: 100,
  lifetime: 0.2,
  piercing: false,
});

// Create melee hitbox (based on facing)
const melee = createMeleeHitbox(world, attackerEid, {
  range: 30,
  width: 20,
  damage: 15,
  knockback: 50,
});

// Add system
engine.addSystem(combatSystem);
```

### Spell Casting System

```typescript
import { 
  spellCastingSystem,
  castSpell,
  canCastSpell,
  getSpellCooldown,
  getSpellProgress,
  SpellDef 
} from './systems/combat/spell-casting';
import { getSpell } from './data/spells';

// Cast a spell
const fireball = getSpell('fireball')!;
if (canCastSpell(playerEid, fireball)) {
  castSpell(world, playerEid, fireball);
}

// Check cooldown
const remainingCooldown = getSpellCooldown(playerEid, 'fireball');

// Check spell progress
const progress = getSpellProgress('fireball', playerEid);
console.log(`Level ${progress.level}, ${progress.uses}/${progress.nextLevel} uses`);

// Add system
engine.addSystem(spellCastingSystem);
```

### Particle System

```typescript
import { 
  updateParticles,
  createExplosion,
  createHitEffect,
  createHealEffect,
  createLevelUpEffect,
  cleanupParticles 
} from './systems/render/particles';

// Built-in effects
createExplosion(x, y, 0xFF6600, 1.0);
createHitEffect(x, y, 0xFFFFFF);
createHealEffect(x, y);
createLevelUpEffect(x, y);

// Custom emitter
import { createParticleEmitter, PARTICLE_PRESETS } from './systems/render/particles';

const emitter = createParticleEmitter({
  x: 100,
  y: 200,
  emissionRate: 20,
  maxParticles: 50,
  duration: 2.0,
  particleConfig: PARTICLE_PRESETS.magic,
});

// Add systems
engine.addSystem(updateParticles);
engine.addRenderSystem(updateParticles);
```

### Audio System

```typescript
import { 
  initAudio,
  playBGM,
  playSFX,
  playAttackSound,
  playHitSound,
  playSpellSound,
  playUISound,
  setBGMVolume,
  setSFXVolume,
  playBGMTrack 
} from './audio';

// Initialize (after user interaction)
initAudio();

// Play BGM
playBGMTrack.town();
playBGMTrack.battle();
playBGM('assets/audio/bgm/custom.ogg', true); // with fade-in

// Play SFX
playAttackSound('sword');
playHitSound('enemy');
playSpellSound('fire');
playUISound('click');

// Volume control
setBGMVolume(0.7);
setSFXVolume(0.8);
```

### AI System

```typescript
import { 
  enemyAISystem,
  initEnemyAI,
  setAIState,
  registerPatrolPath,
  BehaviorType,
  AIState 
} from './systems/ai/enemy-ai';

// Initialize enemy AI
initEnemyAI(enemyEid, BehaviorType.Aggressive, {
  aggroRange: 100,
  attackRange: 20,
});

// Register patrol path
const pathIndex = registerPatrolPath([
  { x: 100, y: 100 },
  { x: 200, y: 100 },
], true); // loop

// Assign path
import { setPatrolPath } from './systems/ai/enemy-ai';
setPatrolPath(enemyEid, pathIndex);

// Force state change
setAIState(enemyEid, AIState.Chase);

// Add system
engine.addSystem(enemyAISystem);
```

### Camera System

```typescript
import { 
  cameraSystem, 
  initCamera, 
  shakeCamera,
  setCameraPosition 
} from './systems/render/camera';

// Initialize
initCamera();

// Add system
engine.addSystem(cameraSystem);

// Screen shake
shakeCamera(5, 0.5); // amount, duration

// Set position directly
setCameraPosition(100, 200);
```

### Collision System

```typescript
import { 
  collisionDetectionSystem,
  onCollision,
  checkCollision,
  COLLISION_LAYERS 
} from './systems/physics/collision';

// Listen for collisions
onCollision((eid1, eid2, type) => {
  console.log(`Collision: ${type} between ${eid1} and ${eid2}`);
});

// Check specific collision
if (checkCollision(player, enemy)) {
  // Handle collision
}

// Add system
engine.addSystem(collisionDetectionSystem);
```

### Save/Load System

```typescript
import { 
  saveGame,
  loadGame,
  autoSave,
  hasSave,
  getSaveInfo,
  exportSave,
  importSave,
  getFormattedPlayTime 
} from './save';

// Save to slot 1
saveGame(1, world, 'forest_area');

// Load from slot 1
const saveData = loadGame(1);
if (saveData) {
  // Apply to world
}

// Auto-save
autoSave(world, currentArea);

// Check save exists
if (hasSave(1)) {
  const info = getSaveInfo(1);
  console.log(`Level ${info.level} - ${info.area}`);
}

// Export/Import
const json = exportSave(1);
importSave(json, 2); // Copy to slot 2

// Play time
console.log(getFormattedPlayTime()); // "01:23:45"
```

---

## UI API

### HUD

```typescript
import { 
  createHUD, 
  updateHUD, 
  showDamageNumber, 
  showHealNumber 
} from './ui';

// Create
const hud = createHUD(engine);

// Update (add to render loop)
engine.addRenderSystem((world) => {
  updateHUD(world);
});

// Show floating numbers
showDamageNumber(x, y, 25, false); // amount, isCrit
showHealNumber(x, y, 30);
```

### Dialog Box

```typescript
import { 
  createDialogBox, 
  showDialog, 
  closeDialog,
  isDialogOpen,
  updateDialog,
  handleDialogInput,
  DialogTree 
} from './ui';

// Define dialog tree
const tree: DialogTree = new Map([
  ['start', {
    id: 'start',
    speaker: 'NPC',
    text: 'Hello traveler!',
    choices: [
      { text: 'Hello!', nextNodeId: 'greeting' },
      { text: 'Goodbye', nextNodeId: 'exit' },
    ],
  }],
  // ... more nodes
]);

// Show dialog
showDialog('start', tree, () => {
  console.log('Dialog ended');
});

// Update (in game loop)
if (isDialogOpen()) {
  updateDialog(deltaTime);
  handleDialogInput(input);
}
```

### Inventory Screen

```typescript
import { 
  createInventoryScreen,
  getInventoryScreen 
} from './ui';

// Create
const inventory = createInventoryScreen();

// Show/hide
inventory.show();
inventory.hide();
inventory.toggle();

// Update data
inventory.updateInventory(items);
inventory.updateEquipment(equippedItems);

// Handle input
inventory.handleInput(input);
```

---

## Quick Reference

### Common Imports

```typescript
// Core
import { createEngine, getEngine } from './core/engine';
import { initInput, updateInput, getInput } from './core/input';

// Components
import { 
  Position, 
  Health, 
  Mana, 
  Combat, 
  Sprite,
  setHealth,
  takeDamage 
} from './core/ecs/components';

// Systems
import { 
  spriteRenderSystem,
  cameraSystem,
  animationSystem,
  updateParticles 
} from './systems';

// UI
import { createHUD, updateHUD } from './ui';

// Audio
import { initAudio, playBGMTrack } from './audio';
```

### System Registration Order

```typescript
// 1. Input
engine.addSystem(inputSystem);

// 2. AI
engine.addSystem(enemyAISystem);

// 3. Game Logic
engine.addSystem(playerMovementSystem);
engine.addSystem(movementSystem);
engine.addSystem(collisionDetectionSystem);
engine.addSystem(combatSystem);
engine.addSystem(spellCastingSystem);

// 4. Camera
engine.addSystem(cameraSystem);

// 5. Animation
engine.addSystem(animationSystem);

// 6. Particles
engine.addSystem(updateParticles);

// 7. Render
engine.addRenderSystem(spriteRenderSystem);
engine.addRenderSystem(updateHUD);
engine.addRenderSystem(updateParticles);
```

---

*Documentation last updated: 2024*
