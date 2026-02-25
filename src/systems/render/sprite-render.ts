/**
 * Sprite Rendering System
 * 
 * Renders entities with Sprite and Position components using PixiJS.
 * Manages the lifecycle of PixiJS sprites to match ECS entities.
 * Uses textures from the Sprite Registry for actual sprites.
 */

import { defineQuery } from 'bitecs';
import { Sprite as PixiSprite, Texture } from 'pixi.js';
import { Position, Sprite } from '../../core/ecs/components';
import { getEngine } from '../../core/engine';
import { getHeroFrame, getEnemyFrame } from './sprite-registry';
import type { HeroId } from '../../data/heroes';
// Map of entity IDs to PixiJS sprites
const spriteMap: Map<number, PixiSprite> = new Map();

// Track entity sprite types for texture lookup
const entitySpriteTypes = new Map<number, { type: 'hero' | 'enemy' | 'npc'; id: string }>();

// Query for entities with both Position and Sprite components
const renderQuery = defineQuery([Position, Sprite]);

/**
 * Register an entity's sprite type for texture lookup
 */
export function registerEntitySprite(
  eid: number,
  type: 'hero' | 'enemy' | 'npc',
  id: string
): void {
  entitySpriteTypes.set(eid, { type, id });
}

/**
 * Get or create a PixiJS sprite for an entity
 */
function getOrCreateSprite(eid: number): PixiSprite {
  let sprite = spriteMap.get(eid);
  
  if (!sprite) {
    // Create new sprite
    sprite = new PixiSprite();
    spriteMap.set(eid, sprite);
    
    // Add to the game container
    const engine = getEngine();
    if (engine.gameContainer) {
      engine.gameContainer.addChild(sprite);
    }
  }
  
  return sprite;
}

/**
 * Get the appropriate texture for an entity based on its type and current frame
 */
function getEntityTexture(eid: number, frameIndex: number): Texture {
  const spriteType = entitySpriteTypes.get(eid);
  
  if (spriteType) {
    switch (spriteType.type) {
      case 'hero':
        const heroFrame = getHeroFrame(spriteType.id as HeroId, frameIndex);
        if (heroFrame) return heroFrame;
        break;
      case 'enemy':
        const enemyFrame = getEnemyFrame(spriteType.id, frameIndex);
        if (enemyFrame) return enemyFrame;
        break;
    }
  }
  
  // Fallback to placeholder if no texture found
  return createPlaceholderTexture(
    Sprite.width[eid] || 32,
    Sprite.height[eid] || 32
  );
}

/**
 * Create a colored placeholder texture
 */
export function createPlaceholderTexture(
  width: number,
  height: number,
  color: number = 0xff00ff
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  
  // Fill with color
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, width, height);
  
  // Add border
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, width, height);
  
  // Add cross
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, height);
  ctx.moveTo(width, 0);
  ctx.lineTo(0, height);
  ctx.stroke();
  
  return Texture.from(canvas);
}

/**
 * Sprite rendering system
 * Updates PixiJS sprites to match ECS entity state
 */
export function spriteRenderSystem(world: any, _deltaTime: number): void {
  const entities = renderQuery(world);
  const engine = getEngine();
  
  // Track which entities were rendered this frame
  const renderedEntities = new Set<number>();
  
  for (const eid of entities) {
    renderedEntities.add(eid);
    
    const pixiSprite = getOrCreateSprite(eid);
    
    // Update position
    pixiSprite.x = Position.x[eid];
    pixiSprite.y = Position.y[eid];
    
    // Update visibility
    pixiSprite.visible = Sprite.visible[eid] !== 0;
    
    // Update alpha
    pixiSprite.alpha = Sprite.alpha[eid];
    
    // Update tint
    pixiSprite.tint = Sprite.tint[eid];
    
    // Update anchor
    pixiSprite.anchor.set(Sprite.anchorX[eid], Sprite.anchorY[eid]);
    
    // Update scale/flip
    const scaleX = Sprite.flipX[eid] ? -1 : 1;
    const scaleY = Sprite.flipY[eid] ? -1 : 1;
    pixiSprite.scale.set(scaleX, scaleY);
    
    // Update texture based on animation frame
    const textureId = Sprite.textureId[eid];
    const newTexture = getEntityTexture(eid, textureId);
    
    if (pixiSprite.texture !== newTexture) {
      pixiSprite.texture = newTexture;
    }
    
    // Update dimensions if not set
    if (pixiSprite.width !== Sprite.width[eid] || pixiSprite.height !== Sprite.height[eid]) {
      // Keep original texture dimensions, scale is handled by pixiSprite.scale
    }
    
    // Update z-index based on layer
    pixiSprite.zIndex = Sprite.layer[eid];
    
    // Enable sortable children on container if not already
    if (engine.gameContainer && !engine.gameContainer.sortableChildren) {
      engine.gameContainer.sortableChildren = true;
    }
  }
  
  // Clean up sprites for entities that no longer exist
  for (const [eid, sprite] of spriteMap.entries()) {
    if (!renderedEntities.has(eid)) {
      sprite.destroy();
      spriteMap.delete(eid);
      entitySpriteTypes.delete(eid);
    }
  }
}

/**
 * Clean up all sprites
 */
export function cleanupSprites(): void {
  for (const sprite of spriteMap.values()) {
    sprite.destroy();
  }
  spriteMap.clear();
  entitySpriteTypes.clear();
}

/**
 * Get the PixiJS sprite for an entity (for advanced manipulation)
 */
export function getPixiSprite(eid: number): PixiSprite | undefined {
  return spriteMap.get(eid);
}

/**
 * Set sprite texture directly (for effects)
 */
export function setSpriteTexture(eid: number, texture: Texture): void {
  const sprite = spriteMap.get(eid);
  if (sprite) {
    sprite.texture = texture;
  }
}

/**
 * Shake a sprite (for damage/impact effects)
 */
export function shakeSprite(eid: number, intensity: number = 5, duration: number = 0.3): void {
  const sprite = spriteMap.get(eid);
  if (!sprite) return;
  
  const originalX = sprite.x;
  const originalY = sprite.y;
  const startTime = Date.now();
  
  function updateShake() {
    const s = spriteMap.get(eid);
    if (!s) return;
    
    const elapsed = (Date.now() - startTime) / 1000;
    if (elapsed >= duration) {
      s.x = originalX;
      s.y = originalY;
      return;
    }
    
    const progress = 1 - elapsed / duration;
    const currentIntensity = intensity * progress;
    
    s.x = originalX + (Math.random() - 0.5) * currentIntensity;
    s.y = originalY + (Math.random() - 0.5) * currentIntensity;
    
    requestAnimationFrame(updateShake);
  }
  
  updateShake();
}

/**
 * Flash a sprite white (for damage/invulnerability)
 */
export function flashSpriteWhite(eid: number, duration: number = 0.1): void {
  const sprite = spriteMap.get(eid);
  if (!sprite) return;
  
  const originalTint = sprite.tint;
  sprite.tint = 0xffffff;
  
  setTimeout(() => {
    const s = spriteMap.get(eid);
    if (s) s.tint = originalTint;
  }, duration * 1000);
}
