/**
 * Interaction System
 * 
 * Handles player interactions with NPCs, objects, and the environment.
 * Integrates dialog, shops, quests, and other interactions.
 */

import { getInteractableEntity, openChest } from '../maps';
import { getDialogSystem } from '../ui/dialog-system';
import { getQuestManager } from '../quests';
import { getNPC } from '../data/npcs';
import { playUISound, ItemSounds } from '../audio';
import { Position } from './ecs/components/position';

// Interaction types
export type InteractionType = 'none' | 'npc' | 'chest' | 'door' | 'sign' | 'collectible';

// Interaction result
export interface InteractionResult {
  type: InteractionType;
  success: boolean;
  message?: string;
}

// Interaction state
interface InteractionState {
  isInteracting: boolean;
  currentTarget: number | null;
  targetType: InteractionType;
}

const state: InteractionState = {
  isInteracting: false,
  currentTarget: null,
  targetType: 'none',
};

// Callbacks
let onInteractionStart: ((type: InteractionType) => void) | null = null;
let onInteractionEnd: (() => void) | null = null;

/**
 * Initialize the interaction system
 */
export function initInteractionSystem(callbacks?: {
  onInteractionStart?: (type: InteractionType) => void;
  onInteractionEnd?: () => void;
}): void {
  onInteractionStart = callbacks?.onInteractionStart || null;
  onInteractionEnd = callbacks?.onInteractionEnd || null;
}

/**
 * Check for and handle player interaction
 */
export function handleInteraction(playerId: number): InteractionResult {
  if (state.isInteracting) {
    return { type: 'none', success: false, message: 'Already interacting' };
  }

  const playerX = Position.x[playerId];
  const playerY = Position.y[playerId];

  // Check for interactable entities
  const entity = getInteractableEntity(playerX, playerY);

  if (!entity) {
    return { type: 'none', success: false };
  }

  // Handle based on entity type
  switch (entity.type) {
    case 'npc':
      return handleNPCInteraction(entity.spawnId);

    case 'chest':
      return handleChestInteraction(entity.eid);

    default:
      return { type: 'none', success: false };
  }
}

/**
 * Handle NPC interaction
 */
function handleNPCInteraction(npcSpawnId: string): InteractionResult {
  // Extract NPC ID from spawn ID (npc_123 -> npcId)
  const npcId = npcSpawnId.replace('npc_', '');
  const npc = getNPC(npcId);

  if (!npc) {
    return { type: 'npc', success: false, message: 'NPC not found' };
  }

  state.isInteracting = true;
  state.currentTarget = parseInt(npcSpawnId.split('_')[1]) || null;
  state.targetType = 'npc';

  onInteractionStart?.('npc');
  playUISound('open');

  // Start dialog
  const dialogSystem = getDialogSystem();
  dialogSystem.startDialog(npcId, () => {
    state.isInteracting = false;
    state.currentTarget = null;
    state.targetType = 'none';
    onInteractionEnd?.();
  });

  return { type: 'npc', success: true };
}

/**
 * Handle chest interaction
 */
function handleChestInteraction(chestId: number): InteractionResult {
  state.isInteracting = true;
  state.currentTarget = chestId;
  state.targetType = 'chest';

  onInteractionStart?.('chest');

  // Try to open chest
  const loot = openChest(chestId);

  if (loot) {
    ItemSounds.openChest();

    // Add items to inventory
    // TODO: Implement inventory addition

    // Show notification
    const itemList = loot.items.length > 0 ? loot.items.join(', ') : 'nothing';
    showLootNotification(itemList, loot.gold);

    state.isInteracting = false;
    state.currentTarget = null;
    state.targetType = 'none';
    onInteractionEnd?.();

    return {
      type: 'chest',
      success: true,
      message: `Found: ${itemList}${loot.gold > 0 ? ` and ${loot.gold} gold` : ''}`,
    };
  } else {
    // Chest already opened
    playUISound('cancel');

    state.isInteracting = false;
    state.currentTarget = null;
    state.targetType = 'none';
    onInteractionEnd?.();

    return { type: 'chest', success: false, message: 'Chest is empty' };
  }
}

/**
 * Show loot notification
 */
function showLootNotification(items: string, gold: number): void {
  const container = document.createElement('div');
  container.style.cssText = `
    position: fixed;
    top: 100px;
    left: 50%;
    transform: translateX(-50%);
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    border: 2px solid #ffd700;
    border-radius: 8px;
    padding: 20px 30px;
    color: #fff;
    font-family: 'Courier New', monospace;
    text-align: center;
    z-index: 1500;
    animation: lootPopup 0.5s ease-out;
  `;

  const title = document.createElement('div');
  title.textContent = '📦 Chest Opened!';
  title.style.cssText = `
    color: #ffd700;
    font-size: 18px;
    font-weight: bold;
    margin-bottom: 10px;
  `;

  const content = document.createElement('div');
  content.innerHTML = `
    <div style="color: #aaa; margin-bottom: 5px;">Found:</div>
    <div style="color: #fff; font-size: 16px;">${items}</div>
    ${gold > 0 ? `<div style="color: #ffd700; margin-top: 10px;">💰 ${gold} Gold</div>` : ''}
  `;

  container.appendChild(title);
  container.appendChild(content);

  // Add animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes lootPopup {
      0% { transform: translateX(-50%) scale(0.5); opacity: 0; }
      50% { transform: translateX(-50%) scale(1.1); }
      100% { transform: translateX(-50%) scale(1); opacity: 1; }
    }
  `;
  document.head.appendChild(style);

  document.body.appendChild(container);

  setTimeout(() => {
    container.style.opacity = '0';
    container.style.transition = 'opacity 0.5s';
    setTimeout(() => container.remove(), 500);
  }, 3000);
}

/**
 * Check if player can interact with something
 */
export function canInteract(playerId: number): boolean {
  if (state.isInteracting) return false;

  const playerX = Position.x[playerId];
  const playerY = Position.y[playerId];
  const entity = getInteractableEntity(playerX, playerY);

  return entity !== null;
}

/**
 * Get current interaction target info
 */
export function getInteractionTarget(): {
  type: InteractionType;
  name?: string;
} | null {
  if (!state.isInteracting) return null;

  return {
    type: state.targetType,
    name: state.targetType === 'npc' ? 'NPC' : undefined,
  };
}

/**
 * Check if currently interacting
 */
export function isInteracting(): boolean {
  return state.isInteracting;
}

/**
 * Force end current interaction
 */
export function endInteraction(): void {
  if (!state.isInteracting) return;

  const dialogSystem = getDialogSystem();
  if (dialogSystem.isActive()) {
    dialogSystem.close();
  }

  state.isInteracting = false;
  state.currentTarget = null;
  state.targetType = 'none';
  onInteractionEnd?.();
}

/**
 * Handle dialog input (to be called from main input handler)
 */
export function handleDialogInput(action: 'up' | 'down' | 'confirm' | 'cancel'): boolean {
  const dialogSystem = getDialogSystem();
  if (!dialogSystem.isActive()) return false;

  return dialogSystem.handleInput(action);
}

/**
 * Update dialog system (call in game loop)
 */
export function updateInteraction(deltaTime: number): void {
  const dialogSystem = getDialogSystem();
  if (dialogSystem.isActive()) {
    dialogSystem.update(deltaTime);
  }
}

// ============================================================================
// QUEST-RELATED INTERACTIONS
// ============================================================================

/**
 * Start a quest conversation with an NPC
 */
export function startQuestConversation(npcId: string, questId: string): void {
  const questManager = getQuestManager();
  const npc = getNPC(npcId);

  if (!npc) return;

  const quest = questManager.getActiveQuestById(questId);
  if (!quest) return;

  state.isInteracting = true;
  state.targetType = 'npc';

  onInteractionStart?.('npc');

  const dialogSystem = getDialogSystem();
  dialogSystem.startDialog(npcId, () => {
    state.isInteracting = false;
    onInteractionEnd?.();
  });
}

/**
 * Check if NPC has quest interactions available
 */
export function getNPCInteractionType(npcId: string): {
  hasDialog: boolean;
  hasShop: boolean;
  hasQuest: boolean;
  questStatus: 'none' | 'available' | 'active' | 'complete';
} {
  const npc = getNPC(npcId);
  const questManager = getQuestManager();

  if (!npc) {
    return { hasDialog: false, hasShop: false, hasQuest: false, questStatus: 'none' };
  }

  const npcQuests = questManager.getQuestsForNPC(npcId);

  let questStatus: 'none' | 'available' | 'active' | 'complete' = 'none';
  if (npcQuests.canComplete.length > 0) questStatus = 'complete';
  else if (npcQuests.active.length > 0) questStatus = 'active';
  else if (npcQuests.available.length > 0) questStatus = 'available';

  return {
    hasDialog: !!npc.dialogTreeId,
    hasShop: !!npc.shopId,
    hasQuest: questStatus !== 'none',
    questStatus,
  };
}

// ============================================================================
// INTERACTION PROMPT
// ============================================================================

/**
 * Show interaction prompt
 */
export function showInteractionPrompt(type: InteractionType, name?: string): HTMLElement {
  // Remove existing prompt
  hideInteractionPrompt();

  const prompt = document.createElement('div');
  prompt.id = 'interaction-prompt';
  prompt.style.cssText = `
    position: fixed;
    bottom: 200px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.8);
    border: 2px solid #888;
    border-radius: 4px;
    padding: 10px 20px;
    color: #fff;
    font-family: 'Courier New', monospace;
    font-size: 14px;
    z-index: 100;
    display: flex;
    align-items: center;
    gap: 10px;
    animation: promptPulse 1.5s infinite;
  `;

  const key = document.createElement('span');
  key.textContent = '[E]';
  key.style.cssText = `
    background: #444;
    padding: 2px 8px;
    border-radius: 4px;
    font-weight: bold;
  `;

  const text = document.createElement('span');
  const actionText = getActionText(type);
  text.textContent = `${actionText}${name ? ` ${name}` : ''}`;

  prompt.appendChild(key);
  prompt.appendChild(text);

  // Add animation
  const style = document.createElement('style');
  style.id = 'prompt-style';
  style.textContent = `
    @keyframes promptPulse {
      0%, 100% { opacity: 1; transform: translateX(-50%) scale(1); }
      50% { opacity: 0.8; transform: translateX(-50%) scale(1.02); }
    }
  `;
  document.head.appendChild(style);

  document.body.appendChild(prompt);

  return prompt;
}

/**
 * Hide interaction prompt
 */
export function hideInteractionPrompt(): void {
  const existing = document.getElementById('interaction-prompt');
  if (existing) {
    existing.remove();
  }
  const style = document.getElementById('prompt-style');
  if (style) {
    style.remove();
  }
}

function getActionText(type: InteractionType): string {
  switch (type) {
    case 'npc': return 'Talk to';
    case 'chest': return 'Open';
    case 'door': return 'Enter';
    case 'sign': return 'Read';
    case 'collectible': return 'Pick up';
    default: return 'Interact';
  }
}

// ============================================================================
// AUTO-SAVE INTEGRATION
// ============================================================================

import { autoSave } from '../save';

/**
 * Auto-save after significant interactions
 */
export function autoSaveAfterInteraction(world: any, currentArea: string): void {
  // Small delay to ensure all state is updated
  setTimeout(() => {
    autoSave(world, currentArea);
    console.log('Auto-saved after interaction');
  }, 500);
}
