/**
 * Particle Effects System
 * 
 * High-performance particle rendering with pooling.
 * Supports various effect types: fire, ice, magic, hits, environment.
 */

import { Container, Graphics } from 'pixi.js';
import { getEngine } from '../../core/engine';

// Particle configuration
interface ParticleConfig {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  alpha: number;
  rotation: number;
  rotationSpeed: number;
  gravity: number;
  drag: number;
  scaleStart: number;
  scaleEnd: number;
  blendMode: 'normal' | 'add' | 'multiply';
}

// Active particle
interface Particle extends ParticleConfig {
  sprite: Graphics;
  active: boolean;
}

// Emitter configuration
export interface EmitterConfig {
  x: number;
  y: number;
  type: 'fire' | 'ice' | 'poison' | 'magic' | 'hit' | 'sparkle' | 'smoke' | 'levelup' | 'status_apply' | 'cleanse';
  color?: number;
  count?: number;
  duration?: number;
  continuous?: boolean;
  spawnRate?: number; // particles per second if continuous
}

// Active emitter
interface Emitter {
  config: EmitterConfig;
  timer: number;
  spawnAccumulator: number;
  active: boolean;
}

// Particle pools by type
const particlePools: Map<string, Particle[]> = new Map();
const activeParticles: Particle[] = [];
const activeEmitters: Emitter[] = [];

let particleContainer: Container | null = null;
let initialized = false;

// Effect colors
const EFFECT_COLORS: Record<string, number[]> = {
  fire: [0xff4400, 0xff6600, 0xff8800, 0xffaa00],
  ice: [0x44aaff, 0x88ccff, 0xaaddff, 0xffffff],
  poison: [0x44ff44, 0x66ff66, 0x228822],
  magic: [0xff44ff, 0xaa44ff, 0x8844ff],
  hit: [0xffffff, 0xffaaaa, 0xff6666],
  sparkle: [0xffff44, 0xffffff, 0xffdd88],
  smoke: [0x666666, 0x888888, 0x444444],
  levelup: [0xffd700, 0xffaa00, 0xffff00],
  cleanse: [0x44ff44, 0x88ff88, 0xaaffaa],
  status_apply: [0xffffff, 0xcccccc],
};

/**
 * Initialize particle system
 */
export function initParticleSystem(): void {
  if (initialized) return;
  
  try {
    const engine = getEngine();
    particleContainer = new Container();
    particleContainer.name = 'particles';
    engine.gameContainer?.addChild(particleContainer);
    
    // Initialize pools
    particlePools.set('fire', []);
    particlePools.set('ice', []);
    particlePools.set('poison', []);
    particlePools.set('magic', []);
    particlePools.set('hit', []);
    particlePools.set('sparkle', []);
    particlePools.set('smoke', []);
    particlePools.set('default', []);
    
    initialized = true;
    console.log('Particle system initialized');
  } catch (e) {
    console.warn('Failed to initialize particle system:', e);
  }
}

/**
 * Create a particle
 */
function createParticle(_type: string): Particle {
  const sprite = new Graphics();
  
  return {
    sprite,
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 4,
    color: 0xffffff,
    alpha: 1,
    rotation: 0,
    rotationSpeed: 0,
    gravity: 0,
    drag: 0,
    scaleStart: 1,
    scaleEnd: 0,
    blendMode: 'add',
  };
}

/**
 * Get particle from pool
 */
function getParticle(type: string): Particle {
  const pool = particlePools.get(type) || particlePools.get('default')!;
  
  // Find inactive particle
  for (const p of pool) {
    if (!p.active) return p;
  }
  
  // Create new if pool empty
  const p = createParticle(type);
  pool.push(p);
  return p;
}

/**
 * Spawn a single particle
 */
function spawnParticle(config: EmitterConfig, offsetX: number = 0, offsetY: number = 0): Particle {
  const type = config.type;
  const p = getParticle(type);
  
  // Setup particle
  p.active = true;
  p.x = config.x + offsetX;
  p.y = config.y + offsetY;
  p.life = 0.5 + Math.random() * 0.5;
  p.maxLife = p.life;
  
  // Type-specific configuration
  const colors = EFFECT_COLORS[type] || [0xffffff];
  p.color = colors[Math.floor(Math.random() * colors.length)];
  
  switch (type) {
    case 'fire':
      p.vx = (Math.random() - 0.5) * 30;
      p.vy = -20 - Math.random() * 30;
      p.gravity = -10;
      p.size = 4 + Math.random() * 4;
      p.scaleStart = 1;
      p.scaleEnd = 0.2;
      p.blendMode = 'add';
      break;
      
    case 'ice':
      p.vx = (Math.random() - 0.5) * 40;
      p.vy = (Math.random() - 0.5) * 40;
      p.gravity = 0;
      p.drag = 2;
      p.size = 2 + Math.random() * 3;
      p.rotationSpeed = (Math.random() - 0.5) * 5;
      p.blendMode = 'add';
      break;
      
    case 'poison':
      p.vx = (Math.random() - 0.5) * 20;
      p.vy = -10 - Math.random() * 20;
      p.gravity = -5;
      p.size = 3 + Math.random() * 3;
      p.scaleStart = 0.8;
      p.scaleEnd = 0;
      break;
      
    case 'magic':
      p.vx = (Math.random() - 0.5) * 60;
      p.vy = (Math.random() - 0.5) * 60;
      p.gravity = 0;
      p.drag = 1;
      p.size = 2 + Math.random() * 4;
      p.rotationSpeed = (Math.random() - 0.5) * 10;
      p.blendMode = 'add';
      break;
      
    case 'hit':
      p.vx = (Math.random() - 0.5) * 150;
      p.vy = (Math.random() - 0.5) * 150;
      p.gravity = 100;
      p.drag = 3;
      p.size = 2 + Math.random() * 3;
      p.life = 0.3;
      p.maxLife = p.life;
      break;
      
    case 'sparkle':
      p.vx = (Math.random() - 0.5) * 20;
      p.vy = -30 - Math.random() * 20;
      p.gravity = 0;
      p.size = 2 + Math.random() * 2;
      p.rotationSpeed = Math.random() * 10;
      p.blendMode = 'add';
      break;
      
    case 'smoke':
      p.vx = (Math.random() - 0.5) * 20;
      p.vy = -20 - Math.random() * 20;
      p.gravity = -5;
      p.size = 6 + Math.random() * 6;
      p.scaleStart = 1;
      p.scaleEnd = 1.5;
      p.alpha = 0.5;
      break;
      
    case 'levelup':
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 100;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.gravity = 0;
      p.drag = 2;
      p.size = 4 + Math.random() * 4;
      p.rotationSpeed = Math.random() * 5;
      p.blendMode = 'add';
      break;
      
    case 'status_apply':
      p.vx = (Math.random() - 0.5) * 40;
      p.vy = -50 - Math.random() * 50;
      p.gravity = -20;
      p.size = 3 + Math.random() * 3;
      p.blendMode = 'add';
      break;
      
    case 'cleanse':
      p.vx = (Math.random() - 0.5) * 30;
      p.vy = -30 - Math.random() * 30;
      p.gravity = -10;
      p.size = 4 + Math.random() * 4;
      p.blendMode = 'add';
      break;
      
    default:
      p.vx = (Math.random() - 0.5) * 50;
      p.vy = (Math.random() - 0.5) * 50;
      p.size = 4;
  }
  
  // Override color if specified
  if (config.color) {
    p.color = config.color;
  }
  
  // Draw particle
  updateParticleGraphics(p);
  
  // Add to container and tracking
  if (particleContainer && !particleContainer.children.includes(p.sprite)) {
    particleContainer.addChild(p.sprite);
  }
  activeParticles.push(p);
  
  return p;
}

/**
 * Update particle graphics based on config
 */
function updateParticleGraphics(p: Particle): void {
  const g = p.sprite as Graphics;
  g.clear();
  
  // Draw circle with color
  g.beginFill(p.color, p.alpha);
  g.drawCircle(0, 0, p.size);
  g.endFill();
  
  // Position
  g.x = p.x;
  g.y = p.y;
  g.rotation = p.rotation;
}

/**
 * Create particle emitter
 */
export function createParticleEmitter(config: EmitterConfig): void {
  const count = config.count || 10;
  
  if (config.continuous) {
    // Add as continuous emitter
    activeEmitters.push({
      config,
      timer: config.duration || 1,
      spawnAccumulator: 0,
      active: true,
    });
  } else {
    // Spawn burst
    for (let i = 0; i < count; i++) {
      spawnParticle(config);
    }
  }
}

/**
 * Update particle system
 */
export function particleSystem(_world: any, deltaTime: number): void {
  if (!initialized) return;
  
  // Update emitters
  for (let i = activeEmitters.length - 1; i >= 0; i--) {
    const emitter = activeEmitters[i];
    if (!emitter.active) continue;
    
    emitter.timer -= deltaTime;
    
    // Spawn particles
    const spawnRate = emitter.config.spawnRate || 10;
    emitter.spawnAccumulator += spawnRate * deltaTime;
    
    while (emitter.spawnAccumulator >= 1) {
      emitter.spawnAccumulator--;
      spawnParticle(emitter.config);
    }
    
    // Remove expired emitters
    if (emitter.timer <= 0 && !emitter.config.continuous) {
      activeEmitters.splice(i, 1);
    }
  }
  
  // Update particles
  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    if (!p.active) continue;
    
    // Update physics
    p.x += p.vx * deltaTime;
    p.y += p.vy * deltaTime;
    p.vy += p.gravity * deltaTime;
    p.vx *= (1 - p.drag * deltaTime);
    p.vy *= (1 - p.drag * deltaTime);
    p.rotation += p.rotationSpeed * deltaTime;
    
    // Update life
    p.life -= deltaTime;
    
    // Calculate alpha based on remaining life
    const lifeRatio = p.life / p.maxLife;
    p.alpha = lifeRatio;
    
    // Calculate scale
    const scale = p.scaleStart + (p.scaleEnd - p.scaleStart) * (1 - lifeRatio);
    p.sprite.scale.set(scale);
    
    // Update position and alpha
    p.sprite.x = p.x;
    p.sprite.y = p.y;
    p.sprite.alpha = p.alpha;
    p.sprite.rotation = p.rotation;
    
    // Remove dead particles
    if (p.life <= 0) {
      p.active = false;
      p.sprite.visible = false;
      activeParticles.splice(i, 1);
    }
  }
}

/**
 * Create hit effect at position
 */
export function createHitEffect(x: number, y: number, element: string = 'physical'): void {
  const colors: Record<string, number> = {
    physical: 0xffffff,
    fire: 0xff4400,
    ice: 0x44aaff,
    lightning: 0xffff44,
    poison: 0x44ff44,
    dark: 0x8844ff,
  };
  
  createParticleEmitter({
    x,
    y,
    type: 'hit',
    color: colors[element] || 0xffffff,
    count: 5,
  });
}

/**
 * Create fire effect (for torches, fire spells)
 */
export function createFireEffect(x: number, y: number, duration: number = 1): void {
  createParticleEmitter({
    x,
    y,
    type: 'fire',
    continuous: true,
    duration,
    spawnRate: 5,
  });
}

/**
 * Create level up effect
 */
export function createLevelUpEffect(x: number, y: number): void {
  createParticleEmitter({
    x,
    y,
    type: 'levelup',
    count: 30,
  });
}

/**
 * Create status effect apply visual
 */
export function createStatusEffectVisual(x: number, y: number, isDebuff: boolean): void {
  createParticleEmitter({
    x,
    y,
    type: 'status_apply',
    color: isDebuff ? 0xff4444 : 0x44ff44,
    count: 8,
  });
}

/**
 * Clear all particles
 */
export function clearParticles(): void {
  // Deactivate all particles
  for (const p of activeParticles) {
    p.active = false;
    p.sprite.visible = false;
  }
  activeParticles.length = 0;
  
  // Clear emitters
  activeEmitters.length = 0;
}

/**
 * Clean up particle system
 */
export function cleanupParticleSystem(): void {
  clearParticles();
  
  // Remove container
  if (particleContainer) {
    particleContainer.removeChildren();
    particleContainer.destroy();
    particleContainer = null;
  }
  
  // Clear pools
  particlePools.clear();
  
  initialized = false;
}

/**
 * Get active particle count
 */
export function getActiveParticleCount(): number {
  return activeParticles.length;
}

/**
 * Get active emitter count
 */
export function getActiveEmitterCount(): number {
  return activeEmitters.length;
}
