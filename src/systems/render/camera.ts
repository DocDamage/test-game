/**
 * Camera System
 * 
 * Manages the game camera, following the player and handling screen boundaries.
 * Smoothly interpolates camera position for a polished feel.
 */

import { defineQuery } from 'bitecs';
import { Position, Player } from '../../core/ecs/components';
import { getEngine } from '../../core/engine';
import { updateParallax } from './parallax-system';

// Camera configuration
interface CameraConfig {
  followSpeed: number;      // How fast camera catches up (0-1)
  deadZoneX: number;        // Horizontal deadzone before camera moves
  deadZoneY: number;        // Vertical deadzone before camera moves
  minX: number;             // Minimum camera X position
  minY: number;             // Minimum camera Y position
  maxX: number;             // Maximum camera X position
  maxY: number;             // Maximum camera Y position
  boundsEnabled: boolean;   // Whether to enforce bounds
}

// Camera state
interface CameraState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  zoom: number;
  shakeAmount: number;
  shakeDecay: number;
}

// Default configuration
const DEFAULT_CONFIG: CameraConfig = {
  followSpeed: 0.1,
  deadZoneX: 20,
  deadZoneY: 15,
  minX: -Infinity,
  minY: -Infinity,
  maxX: Infinity,
  maxY: Infinity,
  boundsEnabled: false,
};

// Camera state (module-level to persist between frames)
let cameraState: CameraState = {
  x: 0,
  y: 0,
  targetX: 0,
  targetY: 0,
  zoom: 1,
  shakeAmount: 0,
  shakeDecay: 0,
};

let cameraConfig: CameraConfig = { ...DEFAULT_CONFIG };

// Query for player entities
const playerQuery = defineQuery([Player, Position]);

/**
 * Configure the camera
 */
export function configureCamera(config: Partial<CameraConfig>): void {
  cameraConfig = { ...cameraConfig, ...config };
}

/**
 * Set camera bounds
 */
export function setCameraBounds(minX: number, minY: number, maxX: number, maxY: number): void {
  cameraConfig.minX = minX;
  cameraConfig.minY = minY;
  cameraConfig.maxX = maxX;
  cameraConfig.maxY = maxY;
  cameraConfig.boundsEnabled = true;
}

/**
 * Clear camera bounds
 */
export function clearCameraBounds(): void {
  cameraConfig.boundsEnabled = false;
  cameraConfig.minX = -Infinity;
  cameraConfig.minY = -Infinity;
  cameraConfig.maxX = Infinity;
  cameraConfig.maxY = Infinity;
}

/**
 * Set camera position directly
 */
export function setCameraPosition(x: number, y: number): void {
  cameraState.x = x;
  cameraState.y = y;
  cameraState.targetX = x;
  cameraState.targetY = y;
  applyCameraTransform();
}

/**
 * Get current camera position
 */
export function getCameraPosition(): { x: number; y: number } {
  return { x: cameraState.x, y: cameraState.y };
}

/**
 * Apply screen shake effect
 */
export function shakeCamera(amount: number, duration: number): void {
  cameraState.shakeAmount = amount;
  cameraState.shakeDecay = amount / duration;
}

/**
 * Convert world position to screen position
 */
export function worldToScreen(worldX: number, worldY: number): { x: number; y: number } {
  const engine = getEngine();
  const scale = engine.config.scale;
  
  return {
    x: (worldX - cameraState.x) * scale + (engine.config.width * scale) / 2,
    y: (worldY - cameraState.y) * scale + (engine.config.height * scale) / 2,
  };
}

/**
 * Convert screen position to world position
 */
export function screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
  const engine = getEngine();
  const scale = engine.config.scale;
  
  return {
    x: (screenX - (engine.config.width * scale) / 2) / scale + cameraState.x,
    y: (screenY - (engine.config.height * scale) / 2) / scale + cameraState.y,
  };
}

/**
 * Apply camera transform to the game container
 */
function applyCameraTransform(): void {
  const engine = getEngine();
  if (!engine.gameContainer) return;
  
  const scale = engine.config.scale;
  const screenWidth = engine.config.width * scale;
  const screenHeight = engine.config.height * scale;
  
  // Calculate shake offset
  let shakeX = 0;
  let shakeY = 0;
  if (cameraState.shakeAmount > 0) {
    shakeX = (Math.random() - 0.5) * cameraState.shakeAmount * 2;
    shakeY = (Math.random() - 0.5) * cameraState.shakeAmount * 2;
  }
  
  // Position the container so that camera position is centered
  const offsetX = -cameraState.x * scale + screenWidth / 2 + shakeX;
  const offsetY = -cameraState.y * scale + screenHeight / 2 + shakeY;
  
  engine.gameContainer.position.set(offsetX, offsetY);
}

/**
 * Camera system
 * Updates camera position to follow the player
 */
export function cameraSystem(world: any, deltaTime: number): void {
  const players = playerQuery(world);
  
  if (players.length === 0) return;
  
  // Get the first player
  const playerEid = players[0];
  
  // Calculate target position (center on player)
  const targetX = Position.x[playerEid];
  const targetY = Position.y[playerEid];
  
  // Update stored target
  cameraState.targetX = targetX;
  cameraState.targetY = targetY;
  
  // Calculate distance to target
  const dx = targetX - cameraState.x;
  const dy = targetY - cameraState.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Only move camera if outside deadzone
  if (distance > cameraConfig.deadZoneX || distance > cameraConfig.deadZoneY) {
    // Smoothly interpolate camera position
    const speed = Math.min(1, cameraConfig.followSpeed * deltaTime * 60);
    cameraState.x += dx * speed;
    cameraState.y += dy * speed;
  }
  
  // Apply bounds
  if (cameraConfig.boundsEnabled) {
    cameraState.x = Math.max(cameraConfig.minX, Math.min(cameraConfig.maxX, cameraState.x));
    cameraState.y = Math.max(cameraConfig.minY, Math.min(cameraConfig.maxY, cameraState.y));
  }
  
  // Update shake
  if (cameraState.shakeAmount > 0) {
    cameraState.shakeAmount -= cameraState.shakeDecay * deltaTime;
    if (cameraState.shakeAmount < 0) {
      cameraState.shakeAmount = 0;
    }
  }
  
  // Apply transform
  applyCameraTransform();
  
  // Update parallax backgrounds
  updateParallax(cameraState.x, cameraState.y);
}

/**
 * Initialize camera to center of screen
 */
export function initCamera(): void {
  const engine = getEngine();
  cameraState.x = engine.config.width / 2;
  cameraState.y = engine.config.height / 2;
  cameraState.targetX = cameraState.x;
  cameraState.targetY = cameraState.y;
}

/**
 * Reset camera state
 */
export function resetCamera(): void {
  cameraState = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    zoom: 1,
    shakeAmount: 0,
    shakeDecay: 0,
  };
  cameraConfig = { ...DEFAULT_CONFIG };
}
