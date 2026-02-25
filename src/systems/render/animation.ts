/**
 * Animation System
 * 
 * Handles sprite animation updates and synchronization with the Sprite component.
 * Supports multiple animations per entity, looping, and callbacks.
 */

import { defineQuery } from 'bitecs';
import { Animation, AnimationData } from '../../core/ecs/components/animation';
import { Sprite } from '../../core/ecs/components/sprite';

// Query for entities with Animation component
const animationQuery = defineQuery([Animation, Sprite]);

// Animation registry - stores AnimationData for each entity
// Key: entityId_animationName
const animationRegistry: Map<string, AnimationData> = new Map();

// Completion callbacks
const completionCallbacks: Map<number, Array<() => void>> = new Map();

// Current animation name per entity
const currentAnimationName: Map<number, string> = new Map();

/**
 * Animation system - updates animation frames based on elapsed time
 */
export function animationSystem(world: any, deltaTime: number): void {
  const entities = animationQuery(world);
  
  for (const eid of entities) {
    // Skip if not playing
    if (!Animation.playing[eid]) continue;
    
    // Build registry key
    const animName = currentAnimationName.get(eid);
    if (!animName) continue;
    
    const registryKey = `${eid}_${animName}`;
    const animData = animationRegistry.get(registryKey);
    
    if (!animData) continue;
    
    // Accumulate time
    Animation.frameTime[eid] += deltaTime * Animation.speed[eid];
    
    // Check if it's time to advance frame
    if (Animation.frameTime[eid] >= animData.frameDuration) {
      Animation.frameTime[eid] = 0;
      
      const currentFrame = Animation.currentFrame[eid];
      const nextFrame = currentFrame + 1;
      
      // Check if we've reached the end
      if (nextFrame >= animData.frames.length) {
        if (animData.loop || Animation.looping[eid]) {
          // Loop back to start
          Animation.currentFrame[eid] = 0;
        } else {
          // Animation complete
          Animation.currentFrame[eid] = animData.frames.length - 1;
          Animation.playing[eid] = 0;
          
          // Trigger callbacks
          const callbacks = completionCallbacks.get(eid);
          if (callbacks) {
            callbacks.forEach(cb => cb());
            completionCallbacks.delete(eid);
          }
          
          // Handle chained animation
          if (animData.nextAnimation) {
            playAnimation(eid, animData.nextAnimation);
          }
          
          continue;
        }
      } else {
        Animation.currentFrame[eid] = nextFrame;
      }
      
      // Update sprite frame - use frame index as texture ID
      const frameIndex = animData.frames[Animation.currentFrame[eid]];
      Sprite.textureId[eid] = frameIndex;
    }
  }
}

/**
 * Add an animation to an entity's registry
 */
export function addAnimation(
  eid: number,
  name: string,
  animData: AnimationData
): void {
  const registryKey = `${eid}_${name}`;
  animationRegistry.set(registryKey, animData);
}

/**
 * Play an animation on an entity
 */
export function playAnimation(
  eid: number,
  name: string | number,
  looping?: boolean
): boolean {
  const animName = typeof name === 'number' ? `anim_${name}` : name;
  const registryKey = `${eid}_${animName}`;
  const animData = animationRegistry.get(registryKey);
  
  if (!animData) {
    console.warn(`Animation '${animName}' not found for entity ${eid}`);
    return false;
  }
  
  // Reset animation state
  Animation.currentFrame[eid] = 0;
  Animation.frameTime[eid] = 0;
  Animation.playing[eid] = 1;
  
  // Set looping (use parameter if provided, otherwise use animation data)
  if (looping !== undefined) {
    Animation.looping[eid] = looping ? 1 : 0;
  } else {
    Animation.looping[eid] = animData.loop ? 1 : 0;
  }
  
  // Store current animation name and index
  currentAnimationName.set(eid, animName);
  
  // Find animation index (simple hash for now)
  const animIndex = hashString(animName);
  Animation.currentAnimation[eid] = animIndex;
  
  // Immediately sync first frame
  if (animData.frames.length > 0) {
    Sprite.textureId[eid] = animData.frames[0];
  }
  
  return true;
}

/**
 * Stop the current animation
 */
export function stopAnimation(eid: number): void {
  Animation.playing[eid] = 0;
}

/**
 * Pause the current animation (preserves frame)
 */
export function pauseAnimation(eid: number): void {
  Animation.playing[eid] = 0;
}

/**
 * Resume a paused animation
 */
export function resumeAnimation(eid: number): void {
  if (Animation.currentAnimation[eid] >= 0) {
    Animation.playing[eid] = 1;
  }
}

/**
 * Set animation playback speed
 */
export function setAnimationSpeed(eid: number, speed: number): void {
  Animation.speed[eid] = Math.max(0, speed);
}

/**
 * Register a callback for when the current animation completes
 */
export function onAnimationComplete(eid: number, callback: () => void): void {
  if (!completionCallbacks.has(eid)) {
    completionCallbacks.set(eid, []);
  }
  completionCallbacks.get(eid)!.push(callback);
}

/**
 * Get the current animation name
 */
export function getCurrentAnimationName(eid: number): string | undefined {
  return currentAnimationName.get(eid);
}

/**
 * Check if an animation is currently playing
 */
export function isAnimationPlaying(eid: number): boolean {
  return Animation.playing[eid] === 1;
}

/**
 * Remove all animations for an entity (cleanup)
 */
export function removeAnimations(eid: number): void {
  // Remove all animations for this entity from registry
  for (const key of animationRegistry.keys()) {
    if (key.startsWith(`${eid}_`)) {
      animationRegistry.delete(key);
    }
  }
  
  currentAnimationName.delete(eid);
  completionCallbacks.delete(eid);
}

/**
 * Create animation data from a configuration object
 */
export function createAnimation(config: {
  name: string;
  frames: number[];
  frameDuration: number;
  loop?: boolean;
  nextAnimation?: string;
}): AnimationData {
  return {
    name: config.name,
    frames: config.frames,
    frameDuration: config.frameDuration,
    loop: config.loop ?? true,
    nextAnimation: config.nextAnimation,
  };
}

/**
 * Create directional animations (down, left, right, up)
 * Returns animation data for each direction with proper frame indices
 */
export function createDirectionalAnimations(
  baseName: string,
  framesPerDirection: number,
  frameDuration: number,
  loop: boolean = true,
  columns: number = 3
): Record<string, AnimationData> {
  const directions = ['down', 'left', 'right', 'up'];
  const anims: Record<string, AnimationData> = {};
  
  directions.forEach((dir, dirIndex) => {
    const frames: number[] = [];
    for (let i = 0; i < framesPerDirection; i++) {
      // Calculate frame index based on row (direction) and column (frame)
      frames.push(dirIndex * columns + i);
    }
    
    anims[dir] = {
      name: `${baseName}_${dir}`,
      frames,
      frameDuration,
      loop,
    };
  });
  
  return anims;
}

/**
 * Create animation from a frame range (for sprite sheets)
 */
export function createFrameRangeAnimation(
  name: string,
  startFrame: number,
  endFrame: number,
  frameDuration: number,
  loop: boolean = true
): AnimationData {
  const frames: number[] = [];
  
  for (let i = startFrame; i <= endFrame; i++) {
    frames.push(i);
  }
  
  return {
    name,
    frames,
    frameDuration,
    loop,
  };
}

/**
 * Simple string hash function for animation indices
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash) % 10000; // Keep it in a reasonable range
}

/**
 * Get animation data for an entity
 */
export function getAnimationData(eid: number, name: string): AnimationData | undefined {
  return animationRegistry.get(`${eid}_${name}`);
}

/**
 * Check if an entity has a specific animation
 */
export function hasAnimation(eid: number, name: string): boolean {
  return animationRegistry.has(`${eid}_${name}`);
}
