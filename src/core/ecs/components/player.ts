/**
 * Player Component
 * 
 * Marker component and data specific to the player character.
 * Stores gold, current area, and player-specific state.
 */

import { defineComponent, Types } from 'bitecs';

export const Player = defineComponent({
  // Marker - this entity is the player
  isPlayer: Types.ui8,
  
  // Currency
  gold: Types.ui32,
  
  // Current location
  currentArea: Types.ui32, // String ID stored as hash
  spawnPoint: Types.ui32,
  
  // Player state
  state: Types.ui8,
  
  // Interaction
  interactingWith: Types.eid,
  canInteract: Types.ui8,
  
  // Game progress flags (bitmask)
  flags: Types.ui32,
});

// Player states
export const enum PlayerState {
  Normal = 0,
  InDialog = 1,
  InMenu = 2,
  InCutscene = 3,
  Dead = 4,
}

// Player flag bits
export const PLAYER_FLAGS = {
  NONE: 0,
  HAS_DASH: 1 << 0,
  HAS_DOUBLE_JUMP: 1 << 1,
  HAS_WALL_CLING: 1 << 2,
  HAS_MAGIC_BOOK: 1 << 3,
  CAN_SWIM: 1 << 4,
  // Add more as needed
};

/**
 * Helper functions for Player component
 */
export function setPlayer(eid: number, startingGold: number = 100) {
  Player.isPlayer[eid] = 1;
  Player.gold[eid] = startingGold;
  Player.currentArea[eid] = 0; // Will be set by area loader
  Player.spawnPoint[eid] = 0;
  Player.state[eid] = PlayerState.Normal;
  Player.interactingWith[eid] = 0;
  Player.canInteract[eid] = 0;
  Player.flags[eid] = PLAYER_FLAGS.NONE;
}

export function isPlayer(eid: number): boolean {
  return Player.isPlayer[eid] === 1;
}

export function addGold(eid: number, amount: number): boolean {
  if (Player.gold[eid] + amount < 0) return false;
  Player.gold[eid] += amount;
  return true;
}

export function spendGold(eid: number, amount: number): boolean {
  if (Player.gold[eid] < amount) return false;
  Player.gold[eid] -= amount;
  return true;
}

export function setPlayerState(eid: number, state: PlayerState) {
  Player.state[eid] = state;
}

export function getPlayerState(eid: number): PlayerState {
  return Player.state[eid] as PlayerState;
}

export function canPlayerAct(eid: number): boolean {
  const state = Player.state[eid];
  return state === PlayerState.Normal;
}

export function setFlag(eid: number, flag: number) {
  Player.flags[eid] |= flag;
}

export function hasFlag(eid: number, flag: number): boolean {
  return (Player.flags[eid] & flag) !== 0;
}

export function setArea(eid: number, areaId: number, spawnPoint: number = 0) {
  Player.currentArea[eid] = areaId;
  Player.spawnPoint[eid] = spawnPoint;
}
