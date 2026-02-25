/**
 * Game Engine
 * 
 * Main game engine class that coordinates all systems.
 * Manages the game loop, systems execution, and world state.
 */

import { Application, Container } from 'pixi.js';
import { createGameWorld, GameWorld, getWorldMeta } from './ecs/world';

// System type definition
export type System = (world: GameWorld, deltaTime: number) => void;

// Engine configuration
export interface EngineConfig {
  width: number;
  height: number;
  backgroundColor: number;
  targetFPS: number;
  pixelPerfect: boolean;
  scale: number;
}

// Default configuration
const DEFAULT_CONFIG: EngineConfig = {
  width: 400,
  height: 240,
  backgroundColor: 0x1a1a2e,
  targetFPS: 60,
  pixelPerfect: true,
  scale: 3,
};

/**
 * Game Engine class
 */
export class Engine {
  private app: Application | null = null;
  private world: GameWorld | null = null;
  private systems: System[] = [];
  private renderSystems: System[] = [];
  private isRunning: boolean = false;
  private lastTime: number = 0;
  private accumulator: number = 0;
  private readonly fixedDeltaTime: number;
  
  public config: EngineConfig;
  public stage: Container | null = null;
  public gameContainer: Container | null = null;
  public uiContainer: Container | null = null;

  constructor(config: Partial<EngineConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.fixedDeltaTime = 1 / this.config.targetFPS;
  }

  /**
   * Initialize the engine
   */
  async init(parentElement: HTMLElement): Promise<void> {
    // Create PixiJS application
    this.app = new Application();
    
    await this.app.init({
      width: this.config.width * this.config.scale,
      height: this.config.height * this.config.scale,
      backgroundColor: this.config.backgroundColor,
      antialias: !this.config.pixelPerfect,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    // Add canvas to DOM
    parentElement.appendChild(this.app.canvas);

    // Create stage containers
    this.stage = this.app.stage;
    
    // Game container (scaled)
    this.gameContainer = new Container();
    this.gameContainer.scale.set(this.config.scale);
    this.stage.addChild(this.gameContainer);

    // UI container (unscaled, rendered on top)
    this.uiContainer = new Container();
    this.stage.addChild(this.uiContainer);

    // Create ECS world
    this.world = createGameWorld();

    // Enable pixel-perfect rendering
    if (this.config.pixelPerfect) {
      this.app.canvas.style.imageRendering = 'pixelated';
    }

    console.log('Engine initialized');
  }

  /**
   * Add a game system (logic update)
   */
  addSystem(system: System): void {
    this.systems.push(system);
  }

  /**
   * Add a render system (called after logic)
   */
  addRenderSystem(system: System): void {
    this.renderSystems.push(system);
  }

  /**
   * Remove a system
   */
  removeSystem(system: System): void {
    const index = this.systems.indexOf(system);
    if (index !== -1) {
      this.systems.splice(index, 1);
    }
  }

  /**
   * Get the ECS world
   */
  getWorld(): GameWorld {
    if (!this.world) {
      throw new Error('Engine not initialized');
    }
    return this.world;
  }

  /**
   * Get the PixiJS application
   */
  getApp(): Application {
    if (!this.app) {
      throw new Error('Engine not initialized');
    }
    return this.app;
  }

  /**
   * Start the game loop
   */
  start(): void {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    
    // Start the update loop
    this.app?.ticker.add(this.update, this);
    
    console.log('Engine started');
  }

  /**
   * Stop the game loop
   */
  stop(): void {
    this.isRunning = false;
    this.app?.ticker.remove(this.update, this);
  }

  /**
   * Main update loop
   */
  private update(ticker: { deltaTime: number }): void {
    if (!this.world || !this.isRunning) return;

    const meta = getWorldMeta(this.world);
    if (meta.paused) return;

    // Calculate delta time in seconds
    const currentTime = performance.now();
    const frameDelta = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    // Cap delta time to prevent spiral of death
    const cappedDelta = Math.min(frameDelta, 0.1);
    
    // Fixed timestep accumulator
    this.accumulator += cappedDelta;

    // Run fixed updates
    while (this.accumulator >= this.fixedDeltaTime) {
      // Update world metadata
      meta.deltaTime = this.fixedDeltaTime;
      meta.totalTime += this.fixedDeltaTime;
      meta.frameCount++;

      // Run all game systems
      for (const system of this.systems) {
        system(this.world, this.fixedDeltaTime);
      }

      this.accumulator -= this.fixedDeltaTime;
    }

    // Run render systems (once per frame)
    for (const system of this.renderSystems) {
      system(this.world, ticker.deltaTime);
    }
  }

  /**
   * Pause the game
   */
  pause(): void {
    if (this.world) {
      getWorldMeta(this.world).paused = true;
    }
  }

  /**
   * Resume the game
   */
  resume(): void {
    if (this.world) {
      getWorldMeta(this.world).paused = false;
      this.lastTime = performance.now();
      this.accumulator = 0;
    }
  }

  /**
   * Check if game is paused
   */
  isPaused(): boolean {
    if (!this.world) return true;
    return getWorldMeta(this.world).paused;
  }

  /**
   * Get total elapsed time
   */
  getTotalTime(): number {
    if (!this.world) return 0;
    return getWorldMeta(this.world).totalTime;
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    this.stop();
    this.systems = [];
    this.renderSystems = [];
    
    if (this.app) {
      this.app.destroy(true);
      this.app = null;
    }
    
    this.world = null;
    this.stage = null;
    this.gameContainer = null;
    this.uiContainer = null;
  }
}

// Singleton instance
let engineInstance: Engine | null = null;

/**
 * Create and initialize the engine
 */
export async function createEngine(config: Partial<EngineConfig> = {}): Promise<Engine> {
  if (engineInstance) {
    engineInstance.destroy();
  }
  
  engineInstance = new Engine(config);
  return engineInstance;
}

/**
 * Get the current engine instance
 */
export function getEngine(): Engine {
  if (!engineInstance) {
    throw new Error('Engine not created. Call createEngine first.');
  }
  return engineInstance;
}
