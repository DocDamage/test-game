/**
 * Enemy Health Bars System
 * 
 * Renders health bars above enemies and other entities.
 * Shows health percentage, status effects, and boss indicators.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { defineQuery, defineSystem } from 'bitecs';
import { Health } from '../core/ecs/components/health';
import { Position } from '../core/ecs/components/position';
import { AI, BehaviorType } from '../core/ecs/components/ai';
import { Sprite } from '../core/ecs/components/sprite';
import { getEngine } from '../core/engine';



// Configuration
const CONFIG = {
  barWidth: 32,
  barHeight: 4,
  offsetY: -40,
  bossBarWidth: 100,
  bossBarHeight: 8,
  showDelay: 0.5, // Seconds before showing health bar after damage
  fadeOutDelay: 2.0, // Seconds before hiding after combat ends
};

// Colors
const COLORS = {
  health: 0xe74c3c,
  healthBg: 0x2c0000,
  healthBoss: 0xff0000,
  shield: 0x3498db,
  poison: 0x2ecc71,
  burn: 0xe67e22,
  freeze: 0x00ffff,
  stun: 0xf1c40f,
  text: 0xffffff,
};

// Health bar tracking
interface HealthBarData {
  eid: number;
  container: Container;
  bg: Graphics;
  bar: Graphics;
  shieldBar?: Graphics;
  statusContainer: Container;
  nameText?: Text;
  visible: boolean;
  damageTimer: number;
  lastHealth: number;
  isBoss: boolean;
}

const healthBars = new Map<number, HealthBarData>();
let worldContainer: Container | null = null;

// Queries
const enemyQuery = defineQuery([Health, Position, AI, Sprite]);

/**
 * Initialize enemy health bars system
 */
export function initEnemyHealthBars(): void {
  const engine = getEngine();
  if (!engine.gameContainer) return;
  
  worldContainer = engine.gameContainer;
}

/**
 * Create health bar for entity
 */
function createHealthBar(eid: number, isBoss: boolean = false): HealthBarData {
  const container = new Container();
  container.visible = false;
  
  const barWidth = isBoss ? CONFIG.bossBarWidth : CONFIG.barWidth;
  const barHeight = isBoss ? CONFIG.bossBarHeight : CONFIG.barHeight;
  
  // Background
  const bg = new Graphics();
  bg.rect(0, 0, barWidth, barHeight);
  bg.fill(COLORS.healthBg);
  bg.stroke({ width: 1, color: 0x000000 });
  
  // Health bar
  const bar = new Graphics();
  
  // Shield bar (overlaid)
  const shieldBar = new Graphics();
  
  // Status effect icons container
  const statusContainer = new Container();
  statusContainer.y = -barHeight - 2;
  
  container.addChild(bg, bar, shieldBar, statusContainer);
  
  // Boss name
  let nameText: Text | undefined;
  if (isBoss) {
    nameText = new Text({
      text: 'Boss',
      style: {
        fontFamily: 'Courier New',
        fontSize: 8,
        fill: COLORS.text,
        fontWeight: 'bold',
        stroke: { width: 2, color: 0x000000 },
      },
    });
    nameText.anchor.set(0.5, 1);
    nameText.x = barWidth / 2;
    nameText.y = -5;
    container.addChild(nameText);
  }
  
  if (worldContainer) {
    worldContainer.addChild(container);
  }
  
  return {
    eid,
    container,
    bg,
    bar,
    shieldBar,
    statusContainer,
    nameText,
    visible: false,
    damageTimer: 0,
    lastHealth: Health.current[eid],
    isBoss,
  };
}

/**
 * Update health bar visuals
 */
function updateHealthBar(data: HealthBarData): void {
  const { eid, bar, shieldBar, container, isBoss } = data;
  
  const currentHealth = Health.current[eid];
  const maxHealth = Health.max[eid];
  const healthPercent = Math.max(0, currentHealth / maxHealth);
  
  const barWidth = isBoss ? CONFIG.bossBarWidth : CONFIG.barWidth;
  const barHeight = isBoss ? CONFIG.bossBarHeight : CONFIG.barHeight;
  
  // Update position
  const x = Position.x[eid];
  const y = Position.y[eid] + CONFIG.offsetY;
  
  container.x = x - barWidth / 2;
  container.y = y;
  
  // Update health bar
  bar.clear();
  if (healthPercent > 0) {
    const color = isBoss ? COLORS.healthBoss : COLORS.health;
    bar.rect(0, 0, barWidth * healthPercent, barHeight);
    bar.fill(color);
  }
  
  // Shield bar - disabled (no shield property on Health component)
  if (shieldBar) {
    shieldBar.visible = false;
  }
}



/**
 * Check if entity is a boss
 */
function isBossEntity(eid: number): boolean {
  return AI.behavior[eid] === BehaviorType.Boss;
}

/**
 * Show damage flash on health bar
 */
function flashDamage(data: HealthBarData): void {
  // Brief white flash
  const flash = new Graphics();
  const barWidth = data.isBoss ? CONFIG.bossBarWidth : CONFIG.barWidth;
  const barHeight = data.isBoss ? CONFIG.bossBarHeight : CONFIG.barHeight;
  
  flash.rect(0, 0, barWidth, barHeight);
  flash.fill({ color: 0xffffff, alpha: 0.5 });
  
  data.container.addChild(flash);
  
  setTimeout(() => {
    data.container.removeChild(flash);
  }, 100);
}

/**
 * Update enemy health bars system
 */
export const updateEnemyHealthBars = defineSystem((world) => {
  if (!worldContainer) return world;
  
  const entities = enemyQuery(world);
  const activeEntities = new Set<number>();
  
  for (const eid of entities) {
    // Skip dead entities
    if (Health.current[eid] <= 0) continue;
    
    activeEntities.add(eid);
    
    // Get or create health bar
    let data = healthBars.get(eid);
    if (!data) {
      const isBoss = isBossEntity(eid);
      data = createHealthBar(eid, isBoss);
      healthBars.set(eid, data);
    }
    
    // Check for damage
    const currentHealth = Health.current[eid];
    if (currentHealth < data.lastHealth) {
      data.damageTimer = CONFIG.fadeOutDelay;
      flashDamage(data);
    }
    data.lastHealth = currentHealth;
    
    // Update visibility
    if (data.damageTimer > 0 || isBossEntity(eid)) {
      data.container.visible = true;
      data.visible = true;
    } else {
      data.container.visible = false;
      data.visible = false;
    }
    
    // Update visuals
    updateHealthBar(data);
  }
  
  // Clean up bars for removed entities
  for (const [eid, data] of healthBars.entries()) {
    if (!activeEntities.has(eid)) {
      data.container.destroy();
      healthBars.delete(eid);
    }
  }
  
  return world;
});

/**
 * Update timers (call with deltaTime)
 */
export function updateHealthBarTimers(deltaTime: number): void {
  for (const data of healthBars.values()) {
    if (data.damageTimer > 0) {
      data.damageTimer -= deltaTime;
      if (data.damageTimer <= 0 && !data.isBoss) {
        data.container.visible = false;
        data.visible = false;
      }
    }
  }
}

/**
 * Force show health bar for entity
 */
export function showHealthBar(eid: number, duration: number = CONFIG.fadeOutDelay): void {
  const data = healthBars.get(eid);
  if (data) {
    data.damageTimer = duration;
    data.container.visible = true;
    data.visible = true;
  }
}

/**
 * Set boss name display
 */
export function setBossName(eid: number, name: string): void {
  const data = healthBars.get(eid);
  if (data && data.nameText) {
    data.nameText.text = name;
  }
}

/**
 * Clear all health bars
 */
export function clearEnemyHealthBars(): void {
  for (const data of healthBars.values()) {
    data.container.destroy();
  }
  healthBars.clear();
}

/**
 * Get active health bar count
 */
export function getHealthBarCount(): number {
  return healthBars.size;
}
