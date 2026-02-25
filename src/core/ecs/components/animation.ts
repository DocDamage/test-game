/**
 * Animation Component
 * 
 * Stores animation state for sprite-based entities.
 * Supports multiple named animations with frame sequences.
 */

import { defineComponent, Types } from 'bitecs';

export const Animation = defineComponent({
  // Current animation state
  currentAnimation: Types.ui32, // Index into animation list
  currentFrame: Types.i32,
  frameTime: Types.f32, // Time accumulated for current frame
  
  // Animation speed multiplier
  speed: Types.f32,
  
  // State flags
  playing: Types.ui8,
  looping: Types.ui8,
  
  // Callback trigger (set when animation completes)
  onComplete: Types.ui8,
});

// Animation directions for character sprites
export const enum Direction {
  Down = 0,
  Left = 1,
  Right = 2,
  Up = 3,
}

// Standard animation names
export const enum AnimationType {
  Idle = 0,
  Walk = 1,
  Run = 2,
  Attack = 3,
  Cast = 4,
  Hurt = 5,
  Death = 6,
  Jump = 7,
  Special = 8,
}

// Animation data structure (stored externally, referenced by index)
export interface AnimationData {
  name: string;
  frames: number[]; // Frame indices
  frameDuration: number; // Duration per frame in seconds
  loop: boolean;
  nextAnimation?: string; // Animation to play after this one
}

/**
 * Helper functions for Animation component
 */
export function playAnimation(
  eid: number,
  animationIndex: number,
  loop: boolean = true
) {
  Animation.currentAnimation[eid] = animationIndex;
  Animation.currentFrame[eid] = 0;
  Animation.frameTime[eid] = 0;
  Animation.playing[eid] = 1;
  Animation.looping[eid] = loop ? 1 : 0;
  Animation.onComplete[eid] = 0;
}

export function stopAnimation(eid: number) {
  Animation.playing[eid] = 0;
}

export function resumeAnimation(eid: number) {
  Animation.playing[eid] = 1;
}

export function setAnimationSpeed(eid: number, speed: number) {
  Animation.speed[eid] = speed;
}

export function isAnimationPlaying(eid: number): boolean {
  return Animation.playing[eid] === 1;
}

export function isAnimationComplete(eid: number): boolean {
  return Animation.onComplete[eid] === 1;
}
