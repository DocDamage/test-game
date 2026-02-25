/**
 * Entity Sprite Setup
 * 
 * Functions to configure sprites for different entity types.
 * Integrates with the ECS Sprite component and Animation system.
 */

import { addComponent, addEntity, IWorld } from 'bitecs';
import { 
  Sprite as SpriteComponent, 
  setSprite, 
  LAYER, 
  ANCHOR 
} from '../../core/ecs/components/sprite';
import { Animation, playAnimation as playAnimComponent } from '../../core/ecs/components/animation';
import { Position, setPosition } from '../../core/ecs/components/position';
import { 
  addAnimation, 
  playAnimation as playAnimSystem,
  createAnimation,
} from './animation';
import {
  getHeroAnimationFrames,
  getEnemyAnimationFrames,
  getHeroSpriteConfig,
  loadEnemySprite,
} from './sprite-registry';
import type { HeroId } from '../../data/heroes';
import { getEnemySprite } from '../../data/enemy-sprites';

// ============================================================================
// HERO SPRITE SETUP
// ============================================================================

/**
 * Set up sprite and animations for a hero entity
 * Call this after creating a hero entity
 */
export function setupHeroSprite(
  world: IWorld,
  eid: number,
  heroId: HeroId,
  options: {
    layer?: number;
    scale?: number;
  } = {}
): void {
  const config = getHeroSpriteConfig(heroId);
  if (!config) {
    console.warn(`No sprite config found for hero: ${heroId}`);
    return;
  }

  // Add required components
  addComponent(world, SpriteComponent, eid);
  addComponent(world, Animation, eid);
  addComponent(world, Position, eid);
  
  // Configure sprite component
  setSprite(eid, {
    textureId: 0,
    width: config.frameWidth,
    height: config.frameHeight,
    anchorX: ANCHOR.CENTER.x,
    anchorY: ANCHOR.CENTER.y,
    layer: options.layer ?? LAYER.ENTITY,
    alpha: 1,
    tint: 0xffffff,
    visible: true,
  });

  // Set up animations
  setupHeroAnimations(eid, heroId);

  // Play idle animation by default
  playAnimComponent(eid, 0, true);
  playAnimSystem(eid, 'idle', true);
}

/**
 * Set up all animations for a hero
 */
function setupHeroAnimations(eid: number, heroId: HeroId): void {
  const config = getHeroSpriteConfig(heroId);
  if (!config) return;

  // Idle animation
  const idleFrames = getHeroAnimationFrames(heroId, 'idle');
  if (idleFrames) {
    addAnimation(eid, 'idle', createAnimation({
      name: 'idle',
      frames: idleFrames,
      frameDuration: 0.2,
      loop: true,
    }));
  }

  // Walk animation
  const walkFrames = getHeroAnimationFrames(heroId, 'walk');
  if (walkFrames) {
    addAnimation(eid, 'walk', createAnimation({
      name: 'walk',
      frames: walkFrames,
      frameDuration: 0.15,
      loop: true,
    }));
  }

  // Attack animation
  const attackFrames = getHeroAnimationFrames(heroId, 'attack');
  if (attackFrames) {
    addAnimation(eid, 'attack', createAnimation({
      name: 'attack',
      frames: attackFrames,
      frameDuration: 0.1,
      loop: false,
      nextAnimation: 'idle',
    }));
  }

  // Hurt animation
  const hurtFrames = getHeroAnimationFrames(heroId, 'hurt');
  if (hurtFrames) {
    addAnimation(eid, 'hurt', createAnimation({
      name: 'hurt',
      frames: hurtFrames,
      frameDuration: 0.15,
      loop: false,
      nextAnimation: 'idle',
    }));
  }

  // Die animation
  const dieFrames = getHeroAnimationFrames(heroId, 'die');
  if (dieFrames) {
    addAnimation(eid, 'die', createAnimation({
      name: 'die',
      frames: dieFrames,
      frameDuration: 0.2,
      loop: false,
    }));
  }

  // Cast animation
  const castFrames = getHeroAnimationFrames(heroId, 'cast');
  if (castFrames) {
    addAnimation(eid, 'cast', createAnimation({
      name: 'cast',
      frames: castFrames,
      frameDuration: 0.12,
      loop: false,
      nextAnimation: 'idle',
    }));
  }
}

/**
 * Play a hero animation
 */
export function playHeroAnimation(
  eid: number,
  animationName: 'idle' | 'walk' | 'attack' | 'hurt' | 'die' | 'cast',
  loop?: boolean
): boolean {
  return playAnimSystem(eid, animationName, loop);
}

// ============================================================================
// ENEMY SPRITE SETUP
// ============================================================================

/**
 * Set up sprite and animations for an enemy entity
 */
export async function setupEnemySprite(
  world: IWorld,
  eid: number,
  enemyId: string,
  options: {
    layer?: number;
    scale?: number;
    tint?: number;
  } = {}
): Promise<void> {
  const config = getEnemySprite(enemyId);
  if (!config) {
    console.warn(`No sprite config found for enemy: ${enemyId}`);
    return;
  }

  // Load enemy sprite if not already loaded
  await loadEnemySprite(enemyId, config);

  // Add required components
  addComponent(world, SpriteComponent, eid);
  addComponent(world, Animation, eid);
  addComponent(world, Position, eid);

  // Configure sprite component
  const scale = options.scale ?? config.scale ?? 1;
  setSprite(eid, {
    textureId: 0,
    width: config.frameWidth * scale,
    height: config.frameHeight * scale,
    anchorX: ANCHOR.CENTER.x,
    anchorY: ANCHOR.CENTER.y,
    layer: options.layer ?? LAYER.ENTITY,
    alpha: 1,
    tint: options.tint ?? config.tint ?? 0xffffff,
    visible: true,
  });

  // Set up animations
  setupEnemyAnimations(eid, enemyId, config);

  // Play idle animation by default
  playAnimComponent(eid, 0, true);
  playAnimSystem(eid, 'idle', true);
}

/**
 * Set up all animations for an enemy
 */
function setupEnemyAnimations(
  eid: number,
  _enemyId: string,
  config: ReturnType<typeof getEnemySprite>
): void {
  if (!config) return;

  // Idle animation
  const idleFrames = getEnemyAnimationFrames(config, 'idle');
  if (idleFrames) {
    addAnimation(eid, 'idle', createAnimation({
      name: 'idle',
      frames: idleFrames,
      frameDuration: 0.25,
      loop: true,
    }));
  }

  // Walk animation
  const walkFrames = getEnemyAnimationFrames(config, 'walk');
  if (walkFrames) {
    addAnimation(eid, 'walk', createAnimation({
      name: 'walk',
      frames: walkFrames,
      frameDuration: 0.18,
      loop: true,
    }));
  }

  // Attack animation
  const attackFrames = getEnemyAnimationFrames(config, 'attack');
  if (attackFrames) {
    addAnimation(eid, 'attack', createAnimation({
      name: 'attack',
      frames: attackFrames,
      frameDuration: 0.12,
      loop: false,
      nextAnimation: 'idle',
    }));
  }

  // Hurt animation
  const hurtFrames = getEnemyAnimationFrames(config, 'hurt');
  if (hurtFrames) {
    addAnimation(eid, 'hurt', createAnimation({
      name: 'hurt',
      frames: hurtFrames,
      frameDuration: 0.15,
      loop: false,
      nextAnimation: 'idle',
    }));
  }

  // Die animation
  const dieFrames = getEnemyAnimationFrames(config, 'die');
  if (dieFrames) {
    addAnimation(eid, 'die', createAnimation({
      name: 'die',
      frames: dieFrames,
      frameDuration: 0.2,
      loop: false,
    }));
  }
}

/**
 * Play an enemy animation
 */
export function playEnemyAnimation(
  eid: number,
  animationName: 'idle' | 'walk' | 'attack' | 'hurt' | 'die',
  loop?: boolean
): boolean {
  return playAnimSystem(eid, animationName, loop);
}

// ============================================================================
// NPC SPRITE SETUP
// ============================================================================

/**
 * Set up sprite for an NPC entity
 * NPCs use simpler animations (usually just idle and walk)
 */
export function setupNPCSprite(
  world: IWorld,
  eid: number,
  npcType: string,
  options: {
    layer?: number;
    scale?: number;
    tint?: number;
  } = {}
): void {
  // Add required components
  addComponent(world, SpriteComponent, eid);
  addComponent(world, Animation, eid);
  addComponent(world, Position, eid);

  // Configure sprite component
  setSprite(eid, {
    textureId: 0,
    width: 48,
    height: 48,
    anchorX: ANCHOR.CENTER.x,
    anchorY: ANCHOR.CENTER.y,
    layer: options.layer ?? LAYER.ENTITY,
    alpha: 1,
    tint: options.tint ?? 0xffffff,
    visible: true,
  });

  // Set up basic NPC animations
  setupNPCAnimations(eid, npcType);

  // Play idle animation by default
  playAnimComponent(eid, 0, true);
  playAnimSystem(eid, 'idle', true);
}

/**
 * Set up NPC animations
 * NPCs use generic animations from the NPC sprite sheet
 */
function setupNPCAnimations(eid: number, npcType: string): void {
  // Calculate base frame index based on npcType hash
  // This allows different NPC types to use different sprites from the sheet
  const npcIndex = hashString(npcType) % 8; // 8 different NPC sprites in sheet
  const framesPerNPC = 12; // 12 frames per row

  // Idle animation (first 3 frames of row)
  const idleFrames: number[] = [];
  for (let i = 0; i < 3; i++) {
    idleFrames.push(npcIndex * framesPerNPC + i);
  }

  addAnimation(eid, 'idle', createAnimation({
    name: 'idle',
    frames: idleFrames,
    frameDuration: 0.3,
    loop: true,
  }));

  // Walk animation (next 4 frames)
  const walkFrames: number[] = [];
  for (let i = 3; i < 7; i++) {
    walkFrames.push(npcIndex * framesPerNPC + i);
  }

  addAnimation(eid, 'walk', createAnimation({
    name: 'walk',
    frames: walkFrames,
    frameDuration: 0.2,
    loop: true,
  }));
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Flip a sprite horizontally (for facing direction)
 */
export function setFacingDirection(eid: number, facingRight: boolean): void {
  SpriteComponent.flipX[eid] = facingRight ? 0 : 1;
}

/**
 * Set sprite visibility
 */
export function setSpriteVisibility(eid: number, visible: boolean): void {
  SpriteComponent.visible[eid] = visible ? 1 : 0;
}

/**
 * Set sprite alpha
 */
export function setSpriteAlpha(eid: number, alpha: number): void {
  SpriteComponent.alpha[eid] = Math.max(0, Math.min(1, alpha));
}

/**
 * Set sprite tint
 */
export function setSpriteTint(eid: number, tint: number): void {
  SpriteComponent.tint[eid] = tint;
}

/**
 * Flash a sprite (damage/heal feedback)
 */
export function flashSprite(
  eid: number,
  color: number,
  duration: number = 0.1
): void {
  const originalTint = SpriteComponent.tint[eid];
  SpriteComponent.tint[eid] = color;

  setTimeout(() => {
    SpriteComponent.tint[eid] = originalTint;
  }, duration * 1000);
}

/**
 * Simple hash function for NPC types
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// ============================================================================
// ENTITY CREATION HELPERS
// ============================================================================

/**
 * Create a hero entity with full sprite setup
 */
export function createHeroEntity(
  world: IWorld,
  heroId: HeroId,
  x: number,
  y: number
): number {
  const eid = addEntity(world);
  
  setupHeroSprite(world, eid, heroId);
  setPosition(eid, x, y);
  
  return eid;
}

/**
 * Create an enemy entity with full sprite setup
 */
export async function createEnemyEntity(
  world: IWorld,
  enemyId: string,
  x: number,
  y: number
): Promise<number> {
  const eid = addEntity(world);
  
  await setupEnemySprite(world, eid, enemyId);
  setPosition(eid, x, y);
  
  return eid;
}

/**
 * Create an NPC entity with full sprite setup
 */
export function createNPCEntity(
  world: IWorld,
  npcType: string,
  x: number,
  y: number
): number {
  const eid = addEntity(world);
  
  setupNPCSprite(world, eid, npcType);
  setPosition(eid, x, y);
  
  return eid;
}
