/**
 * Sprite Registry
 * 
 * Centralized sprite management for all entity types (heroes, enemies, NPCs).
 * Handles loading sprite sheets, creating frame textures, and providing
 * sprite configurations for entity creation.
 */

import { Assets, Texture, Rectangle } from 'pixi.js';
import { HeroId } from '../../data/heroes';
import { EnemySpriteConfig } from '../../data/enemy-sprites';

// ============================================================================
// TYPES & CONFIGURATIONS
// ============================================================================

export interface SpriteSheetConfig {
  path: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  animations?: Record<string, { row: number; frames: number }>;
}

export interface SpriteFrame {
  texture: Texture;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LoadedSpriteSheet {
  config: SpriteSheetConfig;
  baseTexture: Texture;
  frames: Map<number, SpriteFrame>; // frameIndex -> frame
  animations: Map<string, number[]>; // animationName -> frameIndices
}

// Hero sprite configuration (Actor4_mvt.png layout)
export interface HeroSpriteConfig {
  heroId: HeroId;
  sheetIndex: number; // 0-7 position in Actor4_mvt.png
  frameWidth: number;
  frameHeight: number;
  animations: {
    idle: { row: number; frames: number };
    walk: { row: number; frames: number };
    attack: { row: number; frames: number };
    hurt: { row: number; frames: number };
    die: { row: number; frames: number };
    cast?: { row: number; frames: number };
  };
}

// ============================================================================
// HERO SPRITE CONFIGURATIONS
// ============================================================================

export const HERO_SPRITE_CONFIGS: Record<HeroId, HeroSpriteConfig> = {
  [HeroId.Kael]: {
    heroId: HeroId.Kael,
    sheetIndex: 0,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
  [HeroId.Lira]: {
    heroId: HeroId.Lira,
    sheetIndex: 1,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
  [HeroId.Finn]: {
    heroId: HeroId.Finn,
    sheetIndex: 2,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
  [HeroId.Sylas]: {
    heroId: HeroId.Sylas,
    sheetIndex: 3,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
  [HeroId.Elara]: {
    heroId: HeroId.Elara,
    sheetIndex: 4,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
  [HeroId.Thorne]: {
    heroId: HeroId.Thorne,
    sheetIndex: 5,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
  [HeroId.Mira]: {
    heroId: HeroId.Mira,
    sheetIndex: 6,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
  [HeroId.Draven]: {
    heroId: HeroId.Draven,
    sheetIndex: 7,
    frameWidth: 48,
    frameHeight: 48,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
      cast: { row: 4, frames: 4 },
    },
  },
};

// ============================================================================
// SPRITE SHEET DEFINITIONS
// ============================================================================

const SPRITE_SHEET_PATH = 'assets/sprites';

export const SPRITE_SHEETS: Record<string, SpriteSheetConfig> = {
  heroes: {
    path: `${SPRITE_SHEET_PATH}/characters/Actor4_mvt.png`,
    frameWidth: 48,
    frameHeight: 48,
    columns: 12,
    rows: 8,
  },
  enemies: {
    path: `${SPRITE_SHEET_PATH}/enemies`,
    frameWidth: 64,
    frameHeight: 64,
    columns: 4,
    rows: 4,
  },
  npcs: {
    path: `${SPRITE_SHEET_PATH}/characters/People5_mvt.png`,
    frameWidth: 48,
    frameHeight: 48,
    columns: 12,
    rows: 8,
  },
};

// ============================================================================
// REGISTRY STATE
// ============================================================================

// Loaded sprite sheets
const loadedSheets = new Map<string, LoadedSpriteSheet>();

// Individual enemy textures (loaded separately)
const enemyTextures = new Map<string, Map<number, Texture>>(); // enemyId -> frameIndex -> texture

// NPC textures
const npcTextures = new Map<string, Map<number, Texture>>(); // npcType -> frameIndex -> texture

// Loading promises (to prevent duplicate loads)
const loadingPromises = new Map<string, Promise<void>>();

// ============================================================================
// LOADING FUNCTIONS
// ============================================================================

/**
 * Load the hero sprite sheet
 */
export async function loadHeroSpriteSheet(): Promise<void> {
  const sheetName = 'heroes';
  if (loadedSheets.has(sheetName)) return;
  if (loadingPromises.has(sheetName)) return loadingPromises.get(sheetName);

  const promise = loadSpriteSheetInternal(sheetName, SPRITE_SHEETS.heroes);
  loadingPromises.set(sheetName, promise);
  return promise;
}

/**
 * Load an enemy sprite
 */
export async function loadEnemySprite(enemyId: string, config: EnemySpriteConfig): Promise<void> {
  if (enemyTextures.has(enemyId)) return;
  if (loadingPromises.has(`enemy_${enemyId}`)) return loadingPromises.get(`enemy_${enemyId}`);

  const promise = loadEnemySpriteInternal(enemyId, config);
  loadingPromises.set(`enemy_${enemyId}`, promise);
  return promise;
}

/**
 * Load the NPC sprite sheet
 */
export async function loadNPCSpriteSheet(): Promise<void> {
  const sheetName = 'npcs';
  if (loadedSheets.has(sheetName)) return;
  if (loadingPromises.has(sheetName)) return loadingPromises.get(sheetName);

  const promise = loadSpriteSheetInternal(sheetName, SPRITE_SHEETS.npcs);
  loadingPromises.set(sheetName, promise);
  return promise;
}

/**
 * Load all essential sprites (call at game start)
 */
export async function loadAllSprites(): Promise<void> {
  await Promise.all([
    loadHeroSpriteSheet(),
    loadNPCSpriteSheet(),
  ]);
}

// ============================================================================
// GETTER FUNCTIONS
// ============================================================================

/**
 * Get a hero's frame texture
 */
export function getHeroFrame(heroId: HeroId, frameIndex: number): Texture | undefined {
  const sheet = loadedSheets.get('heroes');
  if (!sheet) return undefined;

  const config = HERO_SPRITE_CONFIGS[heroId];
  if (!config) return undefined;

  // Calculate global frame index based on hero's position in sheet
  // Each hero has 12 columns, 8 rows total in sheet
  const heroRow = config.sheetIndex;
  const framesPerRow = 12;
  const globalFrameIndex = heroRow * framesPerRow + frameIndex;

  return sheet.frames.get(globalFrameIndex)?.texture;
}

/**
 * Get hero animation frame indices
 */
export function getHeroAnimationFrames(
  heroId: HeroId,
  animationName: string
): number[] | undefined {
  const config = HERO_SPRITE_CONFIGS[heroId];
  if (!config) return undefined;

  const anim = config.animations[animationName as keyof typeof config.animations];
  if (!anim) return undefined;

  const frames: number[] = [];
  const framesPerRow = 12;
  const heroBaseRow = config.sheetIndex * 5; // 5 rows per hero (idle, walk, attack, hurt/die, cast)
  const row = heroBaseRow + anim.row;

  for (let i = 0; i < anim.frames; i++) {
    frames.push(row * framesPerRow + i);
  }

  return frames;
}

/**
 * Get an enemy's frame texture
 */
export function getEnemyFrame(enemyId: string, frameIndex: number): Texture | undefined {
  return enemyTextures.get(enemyId)?.get(frameIndex);
}

/**
 * Get enemy animation frame indices
 */
export function getEnemyAnimationFrames(
  config: EnemySpriteConfig,
  animationName: string
): number[] | undefined {
  const anim = config.animations[animationName as keyof typeof config.animations];
  if (!anim) return undefined;

  const frames: number[] = [];
  const framesPerRow = 4; // Enemies have 4 columns

  for (let i = 0; i < anim.frames; i++) {
    frames.push(anim.row * framesPerRow + i);
  }

  return frames;
}

/**
 * Get an NPC's frame texture
 */
export function getNPCFrame(npcType: string, frameIndex: number): Texture | undefined {
  return npcTextures.get(npcType)?.get(frameIndex);
}

/**
 * Get hero sprite configuration
 */
export function getHeroSpriteConfig(heroId: HeroId): HeroSpriteConfig | undefined {
  return HERO_SPRITE_CONFIGS[heroId];
}

// ============================================================================
// INTERNAL FUNCTIONS
// ============================================================================

async function loadSpriteSheetInternal(
  name: string,
  config: SpriteSheetConfig
): Promise<void> {
  try {
    const texture = await Assets.load<Texture>(config.path);
    const frames = new Map<number, SpriteFrame>();
    const animations = new Map<string, number[]>();

    // Create frame textures
    let frameIndex = 0;
    for (let row = 0; row < config.rows; row++) {
      for (let col = 0; col < config.columns; col++) {
        const frame = new Rectangle(
          col * config.frameWidth,
          row * config.frameHeight,
          config.frameWidth,
          config.frameHeight
        );

        const frameTexture = new Texture({
          source: texture.source,
          frame,
        });

        frames.set(frameIndex, {
          texture: frameTexture,
          x: col * config.frameWidth,
          y: row * config.frameHeight,
          width: config.frameWidth,
          height: config.frameHeight,
        });

        frameIndex++;
      }
    }

    // Build animation mappings if provided
    if (config.animations) {
      for (const [animName, animData] of Object.entries(config.animations)) {
        const animFrames: number[] = [];
        for (let i = 0; i < animData.frames; i++) {
          animFrames.push(animData.row * config.columns + i);
        }
        animations.set(animName, animFrames);
      }
    }

    loadedSheets.set(name, {
      config,
      baseTexture: texture,
      frames,
      animations,
    });

    console.log(`Loaded sprite sheet: ${name} (${frames.size} frames)`);
  } catch (error) {
    console.error(`Failed to load sprite sheet: ${name}`, error);
    throw error;
  }
}

async function loadEnemySpriteInternal(
  enemyId: string,
  config: EnemySpriteConfig
): Promise<void> {
  try {
    const path = `${SPRITE_SHEET_PATH}/enemies/${config.spriteFile}`;
    const texture = await Assets.load<Texture>(path);
    const frames = new Map<number, Texture>();

    // Create frame textures (4x4 grid)
    let frameIndex = 0;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const frame = new Rectangle(
          col * config.frameWidth,
          row * config.frameHeight,
          config.frameWidth,
          config.frameHeight
        );

        const frameTexture = new Texture({
          source: texture.source,
          frame,
        });

        frames.set(frameIndex, frameTexture);
        frameIndex++;
      }
    }

    enemyTextures.set(enemyId, frames);
    console.log(`Loaded enemy sprite: ${enemyId} (${frames.size} frames)`);
  } catch (error) {
    console.error(`Failed to load enemy sprite: ${enemyId}`, error);
    throw error;
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if a sprite sheet is loaded
 */
export function isSheetLoaded(name: string): boolean {
  return loadedSheets.has(name);
}

/**
 * Check if an enemy sprite is loaded
 */
export function isEnemyLoaded(enemyId: string): boolean {
  return enemyTextures.has(enemyId);
}

/**
 * Clear all loaded sprites (for cleanup)
 */
export function clearAllSprites(): void {
  for (const sheet of loadedSheets.values()) {
    for (const frame of sheet.frames.values()) {
      frame.texture.destroy(false);
    }
    sheet.baseTexture.destroy(false);
  }
  loadedSheets.clear();

  for (const frames of enemyTextures.values()) {
    for (const texture of frames.values()) {
      texture.destroy(false);
    }
  }
  enemyTextures.clear();

  loadingPromises.clear();
}

/**
 * Get loading progress
 */
export function getLoadingProgress(): {
  sheetsLoaded: number;
  sheetsTotal: number;
  enemiesLoaded: number;
} {
  return {
    sheetsLoaded: loadedSheets.size,
    sheetsTotal: Object.keys(SPRITE_SHEETS).length,
    enemiesLoaded: enemyTextures.size,
  };
}
