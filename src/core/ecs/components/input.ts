/**
 * Input Component
 * 
 * Stores input state for player-controlled entities.
 * Buffers input for responsive controls.
 */

import { defineComponent, Types } from 'bitecs';

export const Input = defineComponent({
  // Movement axes (-1 to 1)
  moveX: Types.f32,
  moveY: Types.f32,
  
  // Raw input (before dead zone)
  rawMoveX: Types.f32,
  rawMoveY: Types.f32,
  
  // Action buttons
  attack: Types.ui8,
  attackPressed: Types.ui8,    // Just pressed this frame
  attackReleased: Types.ui8,   // Just released this frame
  
  cast: Types.ui8,
  castPressed: Types.ui8,
  castReleased: Types.ui8,
  
  interact: Types.ui8,
  interactPressed: Types.ui8,
  interactReleased: Types.ui8,
  
  defend: Types.ui8,
  defendPressed: Types.ui8,
  defendReleased: Types.ui8,
  
  // Spell quick slots (1-4)
  spell1: Types.ui8,
  spell2: Types.ui8,
  spell3: Types.ui8,
  spell4: Types.ui8,
  
  // Menu inputs
  menu: Types.ui8,
  menuPressed: Types.ui8,
  pause: Types.ui8,
  pausePressed: Types.ui8,
  
  // Input buffer time (for combo systems)
  bufferTime: Types.f32,
  bufferedAction: Types.ui8,
});

// Dead zone for analog sticks
export const DEAD_ZONE = 0.15;

// Buffered action types
export const enum BufferedAction {
  None = 0,
  Attack = 1,
  Cast = 2,
  Interact = 3,
  Defend = 4,
}

/**
 * Helper functions for Input component
 */
export function setInput(eid: number) {
  Input.moveX[eid] = 0;
  Input.moveY[eid] = 0;
  Input.rawMoveX[eid] = 0;
  Input.rawMoveY[eid] = 0;
  
  Input.attack[eid] = 0;
  Input.attackPressed[eid] = 0;
  Input.attackReleased[eid] = 0;
  
  Input.cast[eid] = 0;
  Input.castPressed[eid] = 0;
  Input.castReleased[eid] = 0;
  
  Input.interact[eid] = 0;
  Input.interactPressed[eid] = 0;
  Input.interactReleased[eid] = 0;
  
  Input.defend[eid] = 0;
  Input.defendPressed[eid] = 0;
  Input.defendReleased[eid] = 0;
  
  Input.spell1[eid] = 0;
  Input.spell2[eid] = 0;
  Input.spell3[eid] = 0;
  Input.spell4[eid] = 0;
  
  Input.menu[eid] = 0;
  Input.menuPressed[eid] = 0;
  Input.pause[eid] = 0;
  Input.pausePressed[eid] = 0;
  
  Input.bufferTime[eid] = 0;
  Input.bufferedAction[eid] = BufferedAction.None;
}

export function setMovement(eid: number, x: number, y: number) {
  // Store raw input
  Input.rawMoveX[eid] = x;
  Input.rawMoveY[eid] = y;
  
  // Apply dead zone
  const magnitude = Math.sqrt(x * x + y * y);
  if (magnitude < DEAD_ZONE) {
    Input.moveX[eid] = 0;
    Input.moveY[eid] = 0;
  } else {
    // Normalize and rescale to account for dead zone
    const scale = (magnitude - DEAD_ZONE) / (1 - DEAD_ZONE);
    const normalizedScale = Math.min(1, scale) / magnitude;
    Input.moveX[eid] = x * normalizedScale;
    Input.moveY[eid] = y * normalizedScale;
  }
}

export function getMovement(eid: number): { x: number; y: number } {
  return {
    x: Input.moveX[eid],
    y: Input.moveY[eid],
  };
}

export function getMovementDirection(eid: number): number {
  const x = Input.moveX[eid];
  const y = Input.moveY[eid];
  return Math.atan2(y, x);
}

export function getMovementMagnitude(eid: number): number {
  const x = Input.moveX[eid];
  const y = Input.moveY[eid];
  return Math.sqrt(x * x + y * y);
}

export function isMoving(eid: number): boolean {
  return Input.moveX[eid] !== 0 || Input.moveY[eid] !== 0;
}

export function bufferAction(eid: number, action: BufferedAction, duration: number = 0.15) {
  Input.bufferedAction[eid] = action;
  Input.bufferTime[eid] = duration;
}

export function consumeBufferedAction(eid: number): BufferedAction {
  const action = Input.bufferedAction[eid];
  if (action !== BufferedAction.None) {
    Input.bufferedAction[eid] = BufferedAction.None;
    Input.bufferTime[eid] = 0;
  }
  return action;
}

export function hasBufferedAction(eid: number): boolean {
  return Input.bufferedAction[eid] !== BufferedAction.None && Input.bufferTime[eid] > 0;
}

export function clearPressedStates(eid: number) {
  Input.attackPressed[eid] = 0;
  Input.attackReleased[eid] = 0;
  Input.castPressed[eid] = 0;
  Input.castReleased[eid] = 0;
  Input.interactPressed[eid] = 0;
  Input.interactReleased[eid] = 0;
  Input.defendPressed[eid] = 0;
  Input.defendReleased[eid] = 0;
  Input.menuPressed[eid] = 0;
  Input.pausePressed[eid] = 0;
}
