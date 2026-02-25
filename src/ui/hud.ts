/**
 * HUD System
 * 
 * Renders the heads-up display including health/mana bars, experience,
 * level indicator, gold count, and quick slots.
 */

import { defineQuery } from 'bitecs';
import { Container, Graphics, Text } from 'pixi.js';
import { Health } from '../core/ecs/components/health';
import { Mana } from '../core/ecs/components/mana';
import { Stats } from '../core/ecs/components/stats';
import { Player } from '../core/ecs/components/player';
import type { Engine } from '../core/engine';

// Query for player entities
const playerQuery = defineQuery([Player, Health, Mana, Stats]);

// HUD state
interface HUDState {
  container: Container;
  healthBar: Graphics;
  healthBg: Graphics;
  healthText: Text;
  manaBar: Graphics;
  manaBg: Graphics;
  manaText: Text;
  expBar: Graphics;
  levelText: Text;
  goldText: Text;
  quickSlots: Container[];
  damageNumbers: Container[];
}

let hudState: HUDState | null = null;
let engineRef: Engine | null = null;

// UI Colors
const COLORS = {
  health: 0xe74c3c,
  healthBg: 0x2c0000,
  mana: 0x3498db,
  manaBg: 0x001a2c,
  exp: 0xf1c40f,
  expBg: 0x2c2200,
  gold: 0xffd700,
  text: 0xffffff,
  slotBg: 0x2c3e50,
  slotBorder: 0x7f8c8d,
  slotActive: 0xf39c12,
};

// UI Dimensions (for 400x240 base resolution)
const UI = {
  barWidth: 80,
  barHeight: 8,
  expBarHeight: 3,
  padding: 4,
  slotSize: 18,
  slotGap: 2,
};

/**
 * Create the HUD
 */
export function createHUD(engine: Engine): HUDState {
  engineRef = engine;
  
  const container = new Container();
  
  // Create health bar
  const healthBg = new Graphics();
  healthBg.rect(0, 0, UI.barWidth, UI.barHeight);
  healthBg.fill(COLORS.healthBg);
  
  const healthBar = new Graphics();
  
  const healthText = new Text({
    text: '100/100',
    style: {
      fontFamily: 'Courier New',
      fontSize: 6,
      fill: COLORS.text,
      align: 'center',
    },
  });
  healthText.anchor.set(0.5, 0.5);
  healthText.x = UI.barWidth / 2;
  healthText.y = UI.barHeight / 2;
  
  // Create mana bar
  const manaBg = new Graphics();
  manaBg.rect(0, UI.barHeight + 1, UI.barWidth, UI.barHeight);
  manaBg.fill(COLORS.manaBg);
  
  const manaBar = new Graphics();
  
  const manaText = new Text({
    text: '50/50',
    style: {
      fontFamily: 'Courier New',
      fontSize: 6,
      fill: COLORS.text,
      align: 'center',
    },
  });
  manaText.anchor.set(0.5, 0.5);
  manaText.x = UI.barWidth / 2;
  manaText.y = UI.barHeight * 1.5 + 1;
  
  // Create experience bar
  const expBar = new Graphics();
  
  // Level badge (circle behind level number)
  const levelBg = new Graphics();
  levelBg.circle(12, 12, 10);
  levelBg.fill(COLORS.expBg);
  levelBg.stroke({ width: 2, color: COLORS.exp });
  
  const levelText = new Text({
    text: '1',
    style: {
      fontFamily: 'Courier New',
      fontSize: 10,
      fontWeight: 'bold',
      fill: COLORS.exp,
      align: 'center',
    },
  });
  levelText.anchor.set(0.5, 0.5);
  levelText.x = 12;
  levelText.y = 12;
  
  // Gold display
  const goldText = new Text({
    text: '₲ 0',
    style: {
      fontFamily: 'Courier New',
      fontSize: 8,
      fill: COLORS.gold,
      align: 'right',
    },
  });
  goldText.anchor.set(1, 0);
  goldText.x = 400 - UI.padding;
  goldText.y = UI.padding;
  
  // Quick slots (4 slots at bottom center)
  const quickSlots: Container[] = [];
  const slotContainer = new Container();
  const totalSlotWidth = (UI.slotSize + UI.slotGap) * 4 - UI.slotGap;
  slotContainer.x = (400 - totalSlotWidth) / 2;
  slotContainer.y = 240 - UI.slotSize - UI.padding;
  
  for (let i = 0; i < 4; i++) {
    const slot = new Container();
    slot.x = i * (UI.slotSize + UI.slotGap);
    
    const bg = new Graphics();
    bg.rect(0, 0, UI.slotSize, UI.slotSize);
    bg.fill(COLORS.slotBg);
    bg.stroke({ width: 1, color: COLORS.slotBorder });
    
    const keyLabel = new Text({
      text: ['Z', 'X', 'C', 'V'][i],
      style: {
        fontFamily: 'Courier New',
        fontSize: 6,
        fill: COLORS.text,
      },
    });
    keyLabel.x = 2;
    keyLabel.y = 2;
    
    slot.addChild(bg, keyLabel);
    slotContainer.addChild(slot);
    quickSlots.push(slot);
  }
  
  // Add all elements to container
  container.addChild(
    levelBg,
    healthBg,
    healthBar,
    healthText,
    manaBg,
    manaBar,
    manaText,
    expBar,
    levelText,
    goldText,
    slotContainer
  );
  
  // Position health/mana bars next to level badge
  healthBg.x = 26;
  healthBg.y = 4;
  healthBar.x = 26;
  healthBar.y = 4;
  healthText.x = 26 + UI.barWidth / 2;
  healthText.y = 4 + UI.barHeight / 2;
  manaBg.x = 26;
  manaBg.y = 4;
  manaBar.x = 26;
  manaBar.y = UI.barHeight + 5;
  manaText.x = 26 + UI.barWidth / 2;
  manaText.y = UI.barHeight + 5 + UI.barHeight / 2;
  
  // Position exp bar below mana
  expBar.x = 26;
  expBar.y = UI.barHeight * 2 + 7;
  
  // Add to engine's UI container
  if (engine.uiContainer) {
    engine.uiContainer.addChild(container);
  }
  
  hudState = {
    container,
    healthBar,
    healthBg,
    healthText,
    manaBar,
    manaBg,
    manaText,
    expBar,
    levelText,
    goldText,
    quickSlots,
    damageNumbers: [],
  };
  
  return hudState;
}

/**
 * Update the HUD with current player stats
 */
export function updateHUD(world: any): void {
  if (!hudState) return;
  
  const players = playerQuery(world);
  if (players.length === 0) return;
  
  const playerEid = players[0];
  
  // Update health bar
  const hpPercent = Health.current[playerEid] / Health.max[playerEid];
  const hpWidth = UI.barWidth * hpPercent;
  
  hudState.healthBar.clear();
  hudState.healthBar.rect(26, 4, hpWidth, UI.barHeight);
  hudState.healthBar.fill(COLORS.health);
  
  hudState.healthText.text = `${Math.floor(Health.current[playerEid])}/${Math.floor(Health.max[playerEid])}`;
  
  // Update mana bar
  const mpPercent = Mana.current[playerEid] / Mana.max[playerEid];
  const mpWidth = UI.barWidth * mpPercent;
  
  hudState.manaBar.clear();
  hudState.manaBar.rect(26, UI.barHeight + 5, mpWidth, UI.barHeight);
  hudState.manaBar.fill(COLORS.mana);
  
  hudState.manaText.text = `${Math.floor(Mana.current[playerEid])}/${Math.floor(Mana.max[playerEid])}`;
  
  // Update experience bar
  const expPercent = Stats.experience[playerEid] / Stats.experienceToNext[playerEid];
  const expWidth = UI.barWidth * expPercent;
  
  hudState.expBar.clear();
  hudState.expBar.rect(26, UI.barHeight * 2 + 7, UI.barWidth, UI.expBarHeight);
  hudState.expBar.fill(COLORS.expBg);
  hudState.expBar.rect(26, UI.barHeight * 2 + 7, expWidth, UI.expBarHeight);
  hudState.expBar.fill(COLORS.exp);
  
  // Update level
  hudState.levelText.text = Stats.level[playerEid].toString();
  
  // Update gold
  hudState.goldText.text = `₲ ${Player.gold[playerEid]}`;
}

/**
 * Show floating damage number
 */
export function showDamageNumber(x: number, y: number, amount: number, isCrit: boolean = false): void {
  if (!hudState || !engineRef) return;
  
  // Convert world position to screen position
  const scale = engineRef.config.scale;
  const screenX = (x - engineRef.gameContainer!.x) / scale;
  const screenY = (y - engineRef.gameContainer!.y) / scale;
  
  const text = new Text({
    text: Math.floor(amount).toString(),
    style: {
      fontFamily: 'Arial',
      fontSize: isCrit ? 12 : 8,
      fontWeight: isCrit ? 'bold' : 'normal',
      fill: isCrit ? 0xff6600 : 0xffffff,
      stroke: { width: 2, color: 0x000000 },
    },
  });
  text.anchor.set(0.5, 1);
  text.x = screenX;
  text.y = screenY;
  
  hudState.container.addChild(text);
  
  // Animate
  let time = 0;
  const startY = screenY;
  
  const animate = () => {
    time += 0.05;
    text.y = startY - time * 20;
    text.alpha = 1 - time;
    
    if (time < 1) {
      requestAnimationFrame(animate);
    } else {
      text.destroy();
    }
  };
  
  animate();
}

/**
 * Show floating heal number
 */
export function showHealNumber(x: number, y: number, amount: number): void {
  if (!hudState || !engineRef) return;
  
  const scale = engineRef.config.scale;
  const screenX = (x - engineRef.gameContainer!.x) / scale;
  const screenY = (y - engineRef.gameContainer!.y) / scale;
  
  const text = new Text({
    text: `+${Math.floor(amount)}`,
    style: {
      fontFamily: 'Arial',
      fontSize: 8,
      fill: 0x2ecc71,
      stroke: { width: 2, color: 0x000000 },
    },
  });
  text.anchor.set(0.5, 1);
  text.x = screenX;
  text.y = screenY;
  
  hudState.container.addChild(text);
  
  // Animate
  let time = 0;
  const startY = screenY;
  
  const animate = () => {
    time += 0.05;
    text.y = startY - time * 15;
    text.alpha = 1 - time;
    
    if (time < 1) {
      requestAnimationFrame(animate);
    } else {
      text.destroy();
    }
  };
  
  animate();
}

/**
 * Get the current HUD state
 */
export function getHUD(): HUDState | null {
  return hudState;
}

/**
 * Destroy the HUD
 */
export function destroyHUD(): void {
  if (hudState) {
    hudState.container.destroy();
    hudState = null;
  }
  engineRef = null;
}

/**
 * Set quick slot content (for future use)
 */
export function setQuickSlot(index: number, _icon?: string, cooldown?: number): void {
  if (!hudState || index < 0 || index >= hudState.quickSlots.length) return;
  
  // This is a placeholder for when we have actual spell/item icons
  const slot = hudState.quickSlots[index];
  
  // Clear existing content except background and key label
  while (slot.children.length > 2) {
    slot.removeChildAt(2);
  }
  
  // Could add icon sprite here
  if (cooldown !== undefined && cooldown > 0) {
    // Show cooldown overlay
    const overlay = new Graphics();
    overlay.rect(0, 0, UI.slotSize, UI.slotSize * cooldown);
    overlay.fill({ color: 0x000000, alpha: 0.5 });
    slot.addChild(overlay);
  }
}
