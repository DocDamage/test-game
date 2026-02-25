# Action RPG Engine

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![PixiJS](https://img.shields.io/badge/PixiJS-8.0-ff69b4.svg)](https://pixijs.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A top-down action RPG framework inspired by **Legend of Zelda** and **Secret of Mana**, built with modern web technologies.

![Game Screenshot](docs/screenshot.png)

## ✨ Features

### Core Systems
- **🏗️ ECS Architecture** - Entity Component System using bitECS for scalable game logic
- **🎮 Game Loop** - Fixed timestep with interpolation for smooth gameplay
- **🎯 Input Handling** - Keyboard and gamepad support with configurable bindings
- **📷 Camera System** - Smooth following with dead zones and screen shake

### Combat
- **⚔️ Melee Combat** - Real-time attacks with hitboxes and combos
- **🔥 35 Spells** - Across 10 elemental schools (Fire, Ice, Lightning, Earth, Wind, Water, Light, Dark, Time, Gravity)
- **📈 Spell Leveling** - Spells improve with use (damage +15%, cost -8%, cooldown -5% per level)
- **💥 Status Effects** - Burn, freeze, stun, slow, knockback, and more

### AI & NPCs
- **🧠 Behavior Types** - Passive, Aggressive, Territorial, Support, Boss
- **🔄 State Machine** - Idle, Patrol, Chase, Attack, Flee, Return states
- **👁️ Vision System** - Line of sight, aggro range, and detection

### UI & HUD
- **❤️ Status Bars** - Health, mana, and experience with smooth animations
- **🎒 Inventory** - 32-slot grid with equipment paper doll
- **💬 Dialog System** - Typewriter text with branching conversations

### Audio & Visuals
- **🔊 Web Audio API** - BGM and SFX with volume control and fading
- **✨ Particle Effects** - Explosions, trails, magic effects
- **🎨 Pixel Perfect** - Crisp rendering at 400x240 resolution, scaled 3x

### Quest System
- **📜 7 Quest Types** - Kill, Collect, Delivery, Talk, Explore, Boss, Escort
- **🎯 Objective Tracking** - Real-time progress updates and completion
- **💰 Reward System** - Experience, gold, items, spell unlocks
- **📋 Quest Log** - Active and completed quest management

### World & Areas
- **🗺️ Area Management** - Towns, dungeons, fields, caves with seamless transitions
- **🚪 Transitions** - Directional exits with fade effects and spawn positioning
- **🎭 Persistence** - Enemy defeats and chest states remembered per area
- **🎵 Dynamic BGM** - Area-specific music that changes with location

### Save System
- **💾 3 Save Slots** + auto-save functionality
- **⏱️ Play Time** - Session and total time tracking
- **📤 Export/Import** - Share saves via JSON

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd game

# Install dependencies
npm install

# Start development server
npm run dev
```

The game will open at `http://localhost:3000`

### Build for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

## 🎮 Controls

| Action | Keys |
|--------|------|
| Move | WASD / Arrow Keys / Numpad (8426) |
| Attack | Space / Z / J |
| Cast Spell | X / K / Left Shift |
| Interact | E / C / Enter |
| Open Menu | Escape / I / Tab |

## 📁 Project Structure

```
src/
├── core/
│   ├── engine.ts           # Main game engine
│   ├── input.ts            # Input management
│   └── ecs/
│       ├── components/     # 20+ ECS components
│       │   ├── position.ts
│       │   ├── health.ts
│       │   ├── combat.ts
│       │   └── ...
│       └── world.ts        # World management
├── systems/
│   ├── render/
│   │   ├── sprite-render.ts
│   │   ├── animation.ts
│   │   ├── particles.ts
│   │   └── camera.ts
│   ├── physics/
│   │   ├── movement.ts
│   │   └── collision.ts
│   ├── combat/
│   │   ├── attack.ts
│   │   └── spell-casting.ts
│   └── ai/
│       └── enemy-ai.ts
├── ui/
│   ├── hud.ts
│   ├── inventory-screen.ts
│   └── dialog-box.ts
├── audio/
│   └── audio-manager.ts
├── maps/
│   ├── tilemap.ts          # Tiled map loading and rendering
│   └── area-manager.ts     # Area transitions and persistence
├── quests/
│   ├── quest-system.ts     # Quest management and tracking
│   ├── quest-factory.ts    # Quest creation helpers
│   └── quest-log.ts        # Quest UI data provider
├── data/
│   ├── spells.ts           # 35 spells across 10 elements
│   ├── dialogs.ts          # NPC conversation trees
│   ├── items.ts            # 90+ items (weapons, armor, consumables)
│   ├── enemies.ts          # 25+ enemy templates with scaling
│   ├── bosses.ts           # 6 boss configurations with phases
│   ├── quests.ts           # All quest definitions
│   ├── balance.ts          # Experience tables and damage formulas
│   └── areas.ts            # Area definitions and spawns
└── main.ts
```

## 🏗️ Architecture Overview

### ECS (Entity Component System)

The game uses **bitECS** for high-performance ECS:

```typescript
// Create an entity
const player = addEntity(world);

// Add components
addComponent(world, Position, player);
addComponent(world, Health, player);
addComponent(world, Combat, player);

// Set component data
Position.x[player] = 100;
Position.y[player] = 200;
setHealth(player, 100);
```

### System Execution Order

1. **Input** - Process keyboard/gamepad
2. **AI** - Update enemy behaviors
3. **Movement** - Apply velocity
4. **Physics** - Collision detection/resolution
5. **Combat** - Hitbox processing, damage
6. **Spells** - Update projectiles, cooldowns
7. **Camera** - Follow player
8. **Render** - Draw sprites, particles, UI

## 📝 Adding Content

### Creating a New Spell

```typescript
// In data/spells.ts
export const MY_SPELLS: SpellDef[] = [
  {
    id: 'my_spell',
    name: 'My Spell',
    description: 'Does cool things!',
    element: ElementType.Fire,
    tier: 1,
    mpCost: 10,
    cooldown: 2.0,
    castTime: 0.3,
    damage: 25,
    range: 200,
    speed: 250,
    effects: [
      { type: SpellEffectType.Burn, value: 5, duration: 3 }
    ],
  },
];
```

### Creating an Enemy

```typescript
// In your game initialization
const enemy = createEnemy(world, x, y, BehaviorType.Aggressive);
initEnemyAI(enemy, BehaviorType.Aggressive, {
  aggroRange: 100,
  attackRange: 20,
});
```

### Adding a Patrol Path

```typescript
// Register a patrol path
const pathIndex = registerPatrolPath([
  { x: 100, y: 100 },
  { x: 200, y: 100 },
  { x: 200, y: 200 },
  { x: 100, y: 200 },
], true); // loop = true

// Assign to enemy
setPatrolPath(enemyEid, pathIndex);
```

## 💡 Development Tips

### Performance Guidelines
- Use object pooling for frequently created/destroyed entities
- Limit particle count (max 1000 globally)
- Use spatial hashing for collision detection with many entities
- Cull off-screen sprites

### Debugging
```typescript
// Enable debug logging
console.log(`Entity ${eid} position: ${Position.x[eid]}, ${Position.y[eid]}`);

// Check component values
console.log(getHealthPercent(eid));
```

### Common Patterns
```typescript
// Create a one-shot system
engine.addSystem((world, dt) => {
  // Do something once
  engine.removeSystem(this);
});

// Spawn particle effect
import { createExplosion } from './systems/render/particles';
createExplosion(x, y, 0xFF6600, 1.5);
```

## 📚 Documentation

- [API Reference](docs/API.md) - Detailed API documentation
- [Architecture Plan](../plans/action-rpg-architecture.md) - Original design document

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [PixiJS](https://pixijs.com/) - 2D rendering engine
- [bitECS](https://github.com/NateTheGreatt/bitECS) - ECS framework
- [MV Trinity Resource Pack](MV%20Trinity%20Resource%20Pack/) - Game assets
- [3D Particle Effect Pack](3D%20Particle%20Effect%20Pack/) - Effect assets

---

**Happy game development!** 🎮
