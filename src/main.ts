/**
 * Legends of the Shattered Realms - Main Entry Point
 * 
 * Initializes the complete RPG with all systems:
 * - 8 Playable Heroes with skill trees
 * - 8 Regions with towns, dungeons, and shard temples
 * - Faction reputation system
 * - Party system with hero switching
 * - 50+ enemy types from MV Trinity
 * - 90+ items across all categories
 * - Full quest system for 8 shards
 */

import { createEngine } from './core/engine';
import { defineQuery } from 'bitecs';
import {
  Position, Health, Mana, Combat,
} from './core/ecs/components';
import { initInput, updateInput, destroyInput } from './core/input';
import { createHUD, updateHUD, destroyHUD } from './ui';
import {
  spriteRenderSystem, cleanupSprites, cameraSystem,
  initCamera, resetCamera, animationSystem,
  movementSystem, collisionDetectionSystem, combatSystem,
} from './systems';

// Area management
import {
  initAreaManager, loadArea, unloadCurrentArea,
  registerAreas, checkExitCollision, transitionToArea, updateArea,
} from './maps';
import { getAllAreas } from './data/regions';

// Game systems
import { QuestManager } from './quests';
import { runSaveLoadSmokeChecks } from './save';

import { initializeGame } from './game-integration';
import { ALL_ITEMS } from './data/items-database';
import { ENEMY_SPRITES } from './data/enemy-sprites';
import { NPCS, DIALOG_TREES, SHOPS } from './data/npcs';
import { getFactionManager } from './data/factions';

// Queries
const healthManaQuery = defineQuery([Health, Mana]);
const combatQuery = defineQuery([Combat]);
const playerQuery = defineQuery([Position]);

// Global game state
let gameState: {
  party: any;
  questManager: QuestManager;
  factionManager: ReturnType<typeof getFactionManager>;
  isRunning: boolean;
} | null = null;

// Area tracking
const _areaState = { currentAreaId: null as string | null };
const SAVE_SMOKE_SESSION_KEY = 'arpg_save_smoke_checks_v1';

function runDevSaveSmokeChecks(): void {
  const host = window.location.hostname;
  const isLocalDevHost =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.local');
  if (!isLocalDevHost) return;

  if (sessionStorage.getItem(SAVE_SMOKE_SESSION_KEY) === 'done') {
    return;
  }

  try {
    const report = runSaveLoadSmokeChecks();
    if (!report.ok) {
      console.warn('[save-smoke] save/load smoke checks failed', report);
    } else {
      console.info('[save-smoke] save/load smoke checks passed');
    }
    (window as any).lastSaveSmokeReport = report;
  } catch (err) {
    console.warn('[save-smoke] failed to run smoke checks', err);
  } finally {
    sessionStorage.setItem(SAVE_SMOKE_SESSION_KEY, 'done');
  }
}

/**
 * Input update wrapper
 */
function inputSystem() {
  updateInput();
}

/**
 * Health/Mana Regeneration System
 */
function regenerationSystem(world: any, deltaTime: number) {
  const entities = healthManaQuery(world);
  
  for (const eid of entities) {
    // Health regeneration
    if (Health.regeneration[eid] > 0 && Health.current[eid] < Health.max[eid]) {
      Health.current[eid] = Math.min(
        Health.max[eid],
        Health.current[eid] + Health.regeneration[eid] * deltaTime
      );
    }
    
    // Mana regeneration (with cooldown)
    if (Mana.regenCooldown[eid] > 0) {
      Mana.regenCooldown[eid] -= deltaTime;
    } else if (Mana.regeneration[eid] > 0 && Mana.current[eid] < Mana.max[eid]) {
      Mana.current[eid] = Math.min(
        Mana.max[eid],
        Mana.current[eid] + Mana.regeneration[eid] * deltaTime
      );
    }
  }
}

/**
 * Combat Cooldown System
 */
function combatCooldownSystem(world: any, deltaTime: number) {
  const entities = combatQuery(world);
  
  for (const eid of entities) {
    if (Combat.attackCooldown[eid] > 0) {
      Combat.attackCooldown[eid] -= deltaTime;
    }
    
    if (Combat.isAttacking[eid] && Combat.attackTimer[eid] > 0) {
      Combat.attackTimer[eid] -= deltaTime;
      if (Combat.attackTimer[eid] <= 0) {
        Combat.isAttacking[eid] = 0;
        Combat.attackCooldown[eid] = 0.3;
      }
    }
    
    if (Combat.comboTimer[eid] > 0) {
      Combat.comboTimer[eid] -= deltaTime;
      if (Combat.comboTimer[eid] <= 0) {
        Combat.comboCount[eid] = 0;
      }
    }
  }
}

/**
 * Area transition system
 */
function areaTransitionSystem(world: any) {
  const players = playerQuery(world);
  
  for (const eid of players) {
    const playerPos = {
      x: Position.x[eid],
      y: Position.y[eid],
    };
    
    const exit = checkExitCollision(playerPos);
    if (exit) {
      handleAreaTransition(world, exit);
    }
  }
}

/**
 * Handle area transition
 */
async function handleAreaTransition(world: any, exit: any) {
  if (!gameState?.isRunning) return;
  
  gameState.isRunning = false;
  
  try {
    const success = await transitionToArea(world, exit);
    if (success) {
      _areaState.currentAreaId = exit.toArea;
      console.log(`Transitioned to: ${exit.toArea}`);
    }
  } catch (err) {
    console.error('Area transition failed:', err);
  } finally {
    gameState.isRunning = true;
  }
}

/**
 * Quest tracking system
 */
function questTrackingSystem() {
  // Track quest objectives, enemy kills, item collections, etc.
  if (!gameState) return;
  
  // This would check various game events and update quests
  // For now, placeholder for future implementation
}

/**
 * Initialize and start the game
 */
async function main() {
  runDevSaveSmokeChecks();

  console.log('========================================');
  console.log('  LEGENDS OF THE SHATTERED REALMS');
  console.log('  Heavy RPG Edition v1.0');
  console.log('========================================');
  
  const loadingElement = document.getElementById('loading');
  
  try {
    // Update loading text
    if (loadingElement) {
      loadingElement.innerHTML = '<div>Initializing game world...</div>';
    }
    
    // Create engine
    const engine = await createEngine({
      width: 400,
      height: 240,
      scale: 3,
      pixelPerfect: true,
      backgroundColor: 0x1a1a2e,
    });
    
    const container = document.getElementById('game-container');
    if (!container) {
      throw new Error('Game container not found');
    }
    
    await engine.init(container);
    
    // Initialize subsystems
    initInput();
    initCamera();
    createHUD(engine);
    
    if (loadingElement) {
      loadingElement.innerHTML = '<div>Loading assets...</div>';
    }
    
    // Get world reference
    const world = engine.getWorld();
    
    // Initialize complete game
    if (loadingElement) {
      loadingElement.innerHTML = '<div>Creating heroes...</div>';
    }
    
    const { party, questManager, factionManager } = initializeGame(world);
    
    // Register all areas
    if (loadingElement) {
      loadingElement.innerHTML = '<div>Building world...</div>';
    }
    
    registerAreas(getAllAreas());
    
    // Set up game state
    gameState = {
      party,
      questManager,
      factionManager,
      isRunning: false,
    };
    
    // Initialize area manager
    initAreaManager({
      onTransitionStart: () => console.log('Transitioning...'),
      onTransitionComplete: () => console.log('Transition complete'),
    });
    
    // Load starting area (Nexus)
    if (loadingElement) {
      loadingElement.innerHTML = '<div>Entering world...</div>';
    }
    
    // Try to load Nexus, fallback to first available area
    const nexusArea = getAllAreas().find(a => a.id === 'nexus_village');
    const startingArea = nexusArea || getAllAreas()[0];
    
    if (startingArea) {
      const areaLoaded = await loadArea(world, startingArea.id);
      if (areaLoaded) {
        _areaState.currentAreaId = startingArea.id;
        console.log(`Loaded starting area: ${startingArea.name}`);
      } else {
        console.warn('Failed to load starting area, using fallback');
      }
    }
    
    // Add systems to engine
    engine.addSystem(inputSystem);
    engine.addSystem(movementSystem);
    engine.addSystem(collisionDetectionSystem);
    engine.addSystem(regenerationSystem);
    engine.addSystem(combatCooldownSystem);
    engine.addSystem(combatSystem);
    engine.addSystem(questTrackingSystem);
    engine.addSystem(areaTransitionSystem);
    engine.addSystem((_w, dt) => updateArea(dt));
    engine.addSystem(cameraSystem);
    engine.addSystem(animationSystem);
    
    // Render systems
    engine.addRenderSystem(spriteRenderSystem);
    engine.addRenderSystem(updateHUD);
    
    // Hide loading screen
    if (loadingElement) {
      loadingElement.style.display = 'none';
    }
    
    // Start the game
    gameState.isRunning = true;
    engine.start();
    
    // Display welcome message
    console.log('========================================');
    console.log('  GAME STARTED SUCCESSFULLY!');
    console.log('========================================');
    console.log('');
    console.log('Quest: Collect all 8 Prism Shards');
    console.log('Current Hero: Kael the Forgeborn');
    console.log('Starting Location: Nexus Village');
    console.log('');
    console.log('Controls:');
    console.log('  WASD / Arrows - Move');
    console.log('  Space / Z - Attack');
    console.log('  X / Shift - Cast Spell');
    console.log('  E / Enter - Interact');
    console.log('  Escape / Tab - Menu');
    console.log('');
    console.log('Good luck, champion!');
    
  } catch (error) {
    console.error('Failed to start game:', error);
    if (loadingElement) {
      loadingElement.innerHTML = `
        <div style="color: #ff4444;">
          <div>Failed to start game</div>
          <div style="font-size: 14px; margin-top: 10px;">${error}</div>
        </div>
      `;
    }
  }
}

// Handle cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (gameState) {
    gameState.isRunning = false;
  }
  destroyInput();
  cleanupSprites();
  resetCamera();
  destroyHUD();
  unloadCurrentArea();
});

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}

// Export game state for debugging
(window as any).getGameState = () => gameState;
(window as any).getItems = () => ALL_ITEMS;
(window as any).getEnemies = () => ENEMY_SPRITES;
(window as any).getNPCs = () => NPCS;
(window as any).getDialogs = () => DIALOG_TREES;
(window as any).getShops = () => SHOPS;
