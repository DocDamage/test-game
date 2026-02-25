/**
 * Combat Feedback System
 * 
 * Visual and audio feedback for combat actions.
 * Handles damage numbers, screen shake, hit effects, and knockback.
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Health } from '../../core/ecs/components/health';
import { Sprite } from '../../core/ecs/components/sprite';

import { Player } from '../../core/ecs/components/player';
import { defineQuery } from 'bitecs';
import { playHitSound, playUISound } from '../../audio';

// Damage number tracking
interface DamageNumber {
  x: number;
  y: number;
  value: number;
  isCrit: boolean;
  isHeal: boolean;
  lifetime: number;
  maxLifetime: number;
  velocityX: number;
  velocityY: number;
}

const damageNumbers: DamageNumber[] = [];

// Screen shake state
interface ScreenShake {
  intensity: number;
  duration: number;
  timer: number;
}

let screenShake: ScreenShake | null = null;

// Hit stop (game freeze on impact)
let hitStopTime = 0;
let hitStopDuration = 0;

// Flash effect state
interface FlashEffect {
  color: string;
  duration: number;
  timer: number;
}

let flashEffect: FlashEffect | null = null;

// Queries
const healthQuery = defineQuery([Health, Position, Sprite]);

/**
 * Combat feedback system - processes visual effects
 */
export function combatFeedbackSystem(world: GameWorld, deltaTime: number): void {
  // Update damage numbers
  updateDamageNumbers(deltaTime);
  
  // Update screen shake
  updateScreenShake(deltaTime);
  
  // Update hit stop
  updateHitStop(deltaTime);
  
  // Update flash effects
  updateFlashEffect(deltaTime);
  
  // Process health changes
  processHealthChanges(world, deltaTime);
}

/**
 * Show a damage number at position
 */
export function showDamageNumber(
  x: number,
  y: number,
  damage: number,
  isCrit: boolean = false,
  isHeal: boolean = false
): void {
  damageNumbers.push({
    x,
    y,
    value: damage,
    isCrit,
    isHeal,
    lifetime: 1.0,
    maxLifetime: 1.0,
    velocityX: (Math.random() - 0.5) * 50,
    velocityY: -80 - Math.random() * 40, // Float upward
  });
  
  // Limit max damage numbers
  if (damageNumbers.length > 20) {
    damageNumbers.shift();
  }
}

/**
 * Show healing number
 */
export function showHealNumber(x: number, y: number, amount: number): void {
  showDamageNumber(x, y, amount, false, true);
}

/**
 * Update damage numbers
 */
function updateDamageNumbers(deltaTime: number): void {
  for (let i = damageNumbers.length - 1; i >= 0; i--) {
    const dn = damageNumbers[i];
    
    // Update position
    dn.x += dn.velocityX * deltaTime;
    dn.y += dn.velocityY * deltaTime;
    dn.velocityY += 100 * deltaTime; // Gravity
    
    // Update lifetime
    dn.lifetime -= deltaTime;
    
    if (dn.lifetime <= 0) {
      damageNumbers.splice(i, 1);
    }
  }
}

/**
 * Trigger screen shake
 */
export function triggerScreenShake(intensity: number, duration: number): void {
  if (screenShake) {
    // Add to existing shake if more intense
    if (intensity > screenShake.intensity * (screenShake.timer / screenShake.duration)) {
      screenShake.intensity = intensity;
      screenShake.duration = duration;
      screenShake.timer = duration;
    }
  } else {
    screenShake = {
      intensity,
      duration,
      timer: duration,
    };
  }
  
  // Dispatch event for camera system
  window.dispatchEvent(new CustomEvent('camera:shake', {
    detail: { intensity, duration }
  }));
}

/**
 * Update screen shake
 */
function updateScreenShake(deltaTime: number): void {
  if (!screenShake) return;
  
  screenShake.timer -= deltaTime;
  
  if (screenShake.timer <= 0) {
    screenShake = null;
  }
}

/**
 * Get current screen shake offset
 */
export function getScreenShakeOffset(): { x: number; y: number } {
  if (!screenShake || screenShake.timer <= 0) {
    return { x: 0, y: 0 };
  }
  
  const progress = screenShake.timer / screenShake.duration;
  const currentIntensity = screenShake.intensity * progress;
  
  // Decaying random offset
  const time = performance.now() / 1000;
  const x = Math.sin(time * 50) * currentIntensity * 10;
  const y = Math.cos(time * 45) * currentIntensity * 10;
  
  return { x, y };
}

/**
 * Trigger hit stop (brief freeze for impact)
 */
export function triggerHitStop(duration: number): void {
  // Only apply for significant hits
  if (duration > hitStopDuration) {
    hitStopTime = duration;
    hitStopDuration = duration;
  }
}

/**
 * Update hit stop
 */
function updateHitStop(deltaTime: number): void {
  if (hitStopTime > 0) {
    hitStopTime -= deltaTime;
  }
}

/**
 * Check if game is in hit stop
 */
export function isInHitStop(): boolean {
  return hitStopTime > 0;
}

/**
 * Trigger flash effect
 */
export function triggerFlash(color: string, duration: number): void {
  flashEffect = {
    color,
    duration,
    timer: duration,
  };
}

/**
 * Update flash effect
 */
function updateFlashEffect(deltaTime: number): void {
  if (!flashEffect) return;
  
  flashEffect.timer -= deltaTime;
  
  if (flashEffect.timer <= 0) {
    flashEffect = null;
  }
}

/**
 * Get current flash overlay color
 */
export function getFlashOverlay(): string | null {
  if (!flashEffect) return null;
  
  const progress = flashEffect.timer / flashEffect.duration;
  const alpha = Math.floor(progress * 0.5 * 255).toString(16).padStart(2, '0');
  
  return flashEffect.color + alpha;
}

/**
 * Process health changes for feedback
 */
function processHealthChanges(world: GameWorld, _deltaTime: number): void {
  // Track previous health values
  const prevHealth = (world as any).prevHealth || new Map();
  
  const entities = healthQuery(world);
  
  for (const eid of entities) {
    const currentHealth = Health.current[eid];
    const previous = prevHealth.get(eid) || currentHealth;
    
    // Health decreased (damage taken)
    if (currentHealth < previous) {
      const damage = previous - currentHealth;
      const x = Position.x[eid];
      const y = Position.y[eid] - 20; // Above entity
      
      // Check if it was a crit (could store this info in Combat component)
      const isCrit = damage > previous * 0.3; // Simple crit detection
      
      showDamageNumber(x, y, damage, isCrit);
      
      // Screen shake for player damage
      if (Player.isPlayer[eid]) {
        triggerScreenShake(0.3, 0.2);
        triggerFlash('#ff0000', 0.1);
        playUISound('cancel');
      } else {
        // Enemy hit
        triggerScreenShake(0.1, 0.1);
        playHitSound('enemy');
      }
      
      // Hit stop for heavy hits
      if (isCrit) {
        triggerHitStop(0.05);
      }
    }
    
    // Health increased (healing)
    if (currentHealth > previous) {
      const heal = currentHealth - previous;
      const x = Position.x[eid];
      const y = Position.y[eid] - 20;
      
      showHealNumber(x, y, heal);
      playUISound('confirm');
    }
    
    prevHealth.set(eid, currentHealth);
  }
  
  (world as any).prevHealth = prevHealth;
}

/**
 * Apply knockback to entity
 */
export function applyKnockback(
  eid: number,
  dirX: number,
  dirY: number,
  force: number
): void {
  Velocity.x[eid] = dirX * force;
  Velocity.y[eid] = dirY * force;
}

/**
 * Create hit spark effect at position
 */
export function createHitSpark(x: number, y: number, elementType: number = 0): void {
  // Element colors
  const colors: Record<number, string> = {
    0: '#ffffff', // Physical - white
    1: '#ff4400', // Fire - orange
    2: '#44aaff', // Ice - blue
    3: '#ffff44', // Lightning - yellow
    4: '#44ff44', // Earth - green
    5: '#44ffff', // Wind - cyan
    6: '#ff44ff', // Water - purple
    7: '#ffffff', // Light - white
    8: '#444444', // Dark - black
  };
  
  const color = colors[elementType] || '#ffffff';
  
  // Dispatch particle event
  window.dispatchEvent(new CustomEvent('particles:create', {
    detail: {
      x,
      y,
      type: 'hit_spark',
      color,
      count: 5,
    }
  }));
}

/**
 * Render damage numbers (call from render system)
 */
export function renderDamageNumbers(ctx: CanvasRenderingContext2D, cameraX: number, cameraY: number): void {
  ctx.save();
  
  for (const dn of damageNumbers) {
    const progress = 1 - (dn.lifetime / dn.maxLifetime);
    const alpha = dn.lifetime / dn.maxLifetime;
    
    // Calculate screen position
    const screenX = dn.x - cameraX;
    const screenY = dn.y - cameraY;
    
    // Determine style
    let fontSize = 16;
    let color = '#ffffff';
    let outline = '#000000';
    
    if (dn.isCrit) {
      fontSize = 24 + Math.sin(progress * Math.PI) * 8;
      color = '#ff4400';
    } else if (dn.isHeal) {
      color = '#44ff44';
    } else {
      fontSize = 16 + Math.sin(progress * Math.PI) * 4;
    }
    
    // Draw text
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${fontSize}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Outline
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.strokeText(String(dn.value), screenX, screenY);
    
    // Fill
    ctx.fillStyle = color;
    ctx.fillText(String(dn.value), screenX, screenY);
  }
  
  ctx.restore();
}

/**
 * Clear all feedback effects
 */
export function clearCombatFeedback(): void {
  damageNumbers.length = 0;
  screenShake = null;
  hitStopTime = 0;
  flashEffect = null;
}

/**
 * Get active damage numbers count
 */
export function getDamageNumberCount(): number {
  return damageNumbers.length;
}
