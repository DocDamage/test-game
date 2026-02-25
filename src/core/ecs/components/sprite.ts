/**
 * Sprite Component
 * 
 * Stores rendering information for an entity.
 * References texture assets and rendering properties.
 */

import { defineComponent, Types } from 'bitecs';

export const Sprite = defineComponent({
  // Texture/sprite reference (index into sprite sheet or asset ID)
  textureId: Types.ui32,
  
  // Sprite dimensions
  width: Types.f32,
  height: Types.f32,
  
  // Anchor point (0-1 range, 0.5 = center)
  anchorX: Types.f32,
  anchorY: Types.f32,
  
  // Rendering layer (higher = rendered on top)
  layer: Types.i32,
  
  // Visual properties
  alpha: Types.f32,
  tint: Types.ui32, // RGB color multiplication
  
  // Animation frame info
  frameX: Types.i32,
  frameY: Types.i32,
  
  // Flip flags
  flipX: Types.ui8,
  flipY: Types.ui8,
  
  // Visibility
  visible: Types.ui8,
});

// Layer presets for depth sorting
export const LAYER = {
  GROUND: 0,
  SHADOW: 10,
  ENTITY_BOTTOM: 20,
  ENTITY: 30,
  ENTITY_TOP: 40,
  EFFECT: 50,
  PROJECTILE: 60,
  UI_BOTTOM: 90,
  UI: 100,
} as const;

// Common anchor presets
export const ANCHOR = {
  TOP_LEFT: { x: 0, y: 0 },
  TOP_CENTER: { x: 0.5, y: 0 },
  TOP_RIGHT: { x: 1, y: 0 },
  CENTER_LEFT: { x: 0, y: 0.5 },
  CENTER: { x: 0.5, y: 0.5 },
  CENTER_RIGHT: { x: 1, y: 0.5 },
  BOTTOM_LEFT: { x: 0, y: 1 },
  BOTTOM_CENTER: { x: 0.5, y: 1 },
  BOTTOM_RIGHT: { x: 1, y: 1 },
} as const;

/**
 * Helper functions for Sprite component
 */
export function setSprite(eid: number, options: Partial<{
  textureId: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  layer: number;
  alpha: number;
  tint: number;
  visible: boolean;
}>) {
  if (options.textureId !== undefined) Sprite.textureId[eid] = options.textureId;
  if (options.width !== undefined) Sprite.width[eid] = options.width;
  if (options.height !== undefined) Sprite.height[eid] = options.height;
  if (options.anchorX !== undefined) Sprite.anchorX[eid] = options.anchorX;
  if (options.anchorY !== undefined) Sprite.anchorY[eid] = options.anchorY;
  if (options.layer !== undefined) Sprite.layer[eid] = options.layer;
  if (options.alpha !== undefined) Sprite.alpha[eid] = options.alpha;
  if (options.tint !== undefined) Sprite.tint[eid] = options.tint;
  if (options.visible !== undefined) Sprite.visible[eid] = options.visible ? 1 : 0;
}

export function setSpriteFrame(eid: number, frameX: number, frameY: number) {
  Sprite.frameX[eid] = frameX;
  Sprite.frameY[eid] = frameY;
}

export function flipSprite(eid: number, flipX?: boolean, flipY?: boolean) {
  if (flipX !== undefined) Sprite.flipX[eid] = flipX ? 1 : 0;
  if (flipY !== undefined) Sprite.flipY[eid] = flipY ? 1 : 0;
}

export function setSpriteAlpha(eid: number, alpha: number) {
  Sprite.alpha[eid] = Math.max(0, Math.min(1, alpha));
}

// Convert RGB to tint value
export function rgbToTint(r: number, g: number, b: number): number {
  return (r << 16) | (g << 8) | b;
}
