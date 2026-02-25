/**
 * Dialog System
 * 
 * Enhanced NPC interaction with dialog trees, shop integration,
 * quest giving, and choice selection.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { getEngine } from '../core/engine';
import { playUISound } from '../audio';
import { getQuestManager } from '../quests';
import { getShop, getNPC } from '../data/npcs';
import { DIALOGS } from '../data/dialogs';

// Enhanced dialog types
export interface DialogChoice {
  text: string;
  nextNodeId: string;
  condition?: () => boolean;
  action?: () => void;
  style?: 'normal' | 'important' | 'danger';
}

export interface DialogNode {
  id: string;
  speaker: string;
  portrait?: string;
  text: string;
  choices?: DialogChoice[];
  onComplete?: () => void;
  autoAdvance?: boolean;
  autoAdvanceDelay?: number;
}

export type DialogTree = Map<string, DialogNode>;

// Dialog context for dynamic content
export interface DialogContext {
  npcId: string;
  hasQuestAvailable: boolean;
  hasActiveQuest: boolean;
  canCompleteQuest: boolean;
  questId?: string;
  shopOpen?: boolean;
}

// NPC interaction result
export interface InteractionResult {
  type: 'dialog' | 'shop' | 'quest' | 'none';
  dialogTree?: DialogTree;
  shopId?: string;
  questId?: string;
}

export class DialogSystem {
  private container: Container;
  private visible = false;
  private currentNode?: DialogNode;
  private currentTree?: DialogTree;
  private displayedText = '';
  private fullText = '';
  private textIndex = 0;
  private typingSpeed = 40;
  private typingTimer = 0;
  private choices: DialogChoice[] = [];
  private selectedChoice = 0;
  private isTyping = false;
  private onDialogEnd?: () => void;
  private context?: DialogContext;

  // UI elements
  private textElement!: Text;
  private speakerElement!: Text;
  private continueIndicator!: Graphics;
  private choiceElements: Text[] = [];
  private choiceSelectionBox!: Graphics;
  private portraitContainer!: Container;
  private bg!: Graphics;

  constructor() {
    this.container = new Container();
    this.container.visible = false;
    this.createUI();
  }

  private createUI(): void {
    const engine = getEngine();
    if (!engine.uiContainer) return;

    // Main background
    this.bg = new Graphics();
    this.drawBackground();

    // Portrait container
    this.portraitContainer = new Container();
    this.portraitContainer.position.set(20, 100);

    // Speaker name background
    const speakerBg = new Graphics();
    speakerBg.rect(100, 85, 120, 20);
    speakerBg.fill({ color: 0x2a2a4e });
    speakerBg.stroke({ width: 1, color: 0x444466 });

    // Speaker name
    this.speakerElement = new Text({
      text: '',
      style: {
        fontFamily: 'Courier New',
        fontSize: 10,
        fill: 0xFFFFFF,
        fontWeight: 'bold',
      },
    });
    this.speakerElement.x = 105;
    this.speakerElement.y = 88;

    // Dialog text
    this.textElement = new Text({
      text: '',
      style: {
        fontFamily: 'Courier New',
        fontSize: 10,
        fill: 0xCCCCCC,
        wordWrap: true,
        wordWrapWidth: 340,
        lineHeight: 14,
      },
    });
    this.textElement.x = 110;
    this.textElement.y = 115;

    // Continue indicator
    this.continueIndicator = new Graphics();
    this.drawContinueIndicator();
    this.continueIndicator.visible = false;

    // Choice selection box
    this.choiceSelectionBox = new Graphics();
    this.choiceSelectionBox.rect(0, 0, 340, 18);
    this.choiceSelectionBox.fill({ color: 0x4a4a6a, alpha: 0.5 });
    this.choiceSelectionBox.stroke({ width: 1, color: 0x8888aa });
    this.choiceSelectionBox.visible = false;

    // Add to container
    this.container.addChild(this.bg);
    this.container.addChild(this.portraitContainer);
    this.container.addChild(speakerBg);
    this.container.addChild(this.speakerElement);
    this.container.addChild(this.textElement);
    this.container.addChild(this.continueIndicator);
    this.container.addChild(this.choiceSelectionBox);

    engine.uiContainer.addChild(this.container);
  }

  private drawBackground(): void {
    this.bg.clear();
    this.bg.rect(10, 80, 380, 155);
    this.bg.fill({ color: 0x1a1a2e, alpha: 0.95 });
    this.bg.stroke({ width: 2, color: 0x444466 });

    // Decorative corner accents
    const accentColor = 0x666688;
    this.bg.rect(10, 80, 20, 2);
    this.bg.fill({ color: accentColor });
    this.bg.rect(10, 80, 2, 20);
    this.bg.fill({ color: accentColor });
    this.bg.rect(370, 80, 20, 2);
    this.bg.fill({ color: accentColor });
    this.bg.rect(388, 80, 2, 20);
    this.bg.fill({ color: accentColor });
  }

  private drawContinueIndicator(): void {
    this.continueIndicator.clear();
    this.continueIndicator.regularPoly(360, 220, 6, 5, Math.PI);
    this.continueIndicator.fill({ color: 0xFFFFFF });
  }

  /**
   * Start a dialog with an NPC
   */
  startDialog(npcId: string, onEnd?: () => void): boolean {
    const npc = getNPC(npcId);
    if (!npc) return false;

    // Build dialog context
    this.context = this.buildContext(npcId);

    // Get appropriate dialog tree
    const tree = this.getDialogTree(npcId, this.context);
    if (!tree) return false;

    this.currentTree = tree;
    this.onDialogEnd = onEnd;
    this.visible = true;
    this.container.visible = true;
    this.selectedChoice = 0;

    // Get starting node
    const startNode = this.getStartNode(tree, this.context);
    if (startNode) {
      this.showNode(startNode);
    }

    playUISound('open');
    return true;
  }

  /**
   * Build dialog context for NPC
   */
  private buildContext(npcId: string): DialogContext {
    const questManager = getQuestManager();
    const npcQuests = questManager.getQuestsForNPC(npcId);

    return {
      npcId,
      hasQuestAvailable: npcQuests.available.length > 0,
      hasActiveQuest: npcQuests.active.length > 0,
      canCompleteQuest: npcQuests.canComplete.length > 0,
      questId: npcQuests.available[0]?.id || npcQuests.active[0]?.id || npcQuests.canComplete[0]?.id,
    };
  }

  /**
   * Get the appropriate dialog tree for context
   */
  private getDialogTree(npcId: string, context: DialogContext): DialogTree | undefined {
    // Priority: complete quest > active quest > available quest > default

    if (context.canCompleteQuest) {
      return this.createQuestCompleteTree(npcId, context);
    }

    if (context.hasActiveQuest) {
      return this.createQuestActiveTree(npcId, context);
    }

    if (context.hasQuestAvailable) {
      return this.createQuestOfferTree(npcId, context);
    }

    // Fall back to default dialog
    const npc = getNPC(npcId);
    if (npc?.dialogTreeId && DIALOGS[npc.dialogTreeId as keyof typeof DIALOGS]) {
      return DIALOGS[npc.dialogTreeId as keyof typeof DIALOGS];
    }

    // Generic greeting
    return this.createGenericTree(npcId);
  }

  /**
   * Get starting node based on context
   */
  private getStartNode(tree: DialogTree, context: DialogContext): DialogNode | undefined {
    if (context.canCompleteQuest) {
      return tree.get('complete_quest');
    }
    if (context.hasActiveQuest) {
      return tree.get('quest_reminder');
    }
    return tree.get('start');
  }

  /**
   * Show a dialog node
   */
  private showNode(node: DialogNode): void {
    this.currentNode = node;
    this.fullText = node.text;
    this.displayedText = '';
    this.textIndex = 0;
    this.isTyping = true;
    this.choices = [];
    this.selectedChoice = 0;

    // Update speaker
    this.speakerElement.text = node.speaker;

    // Load portrait if available
    this.loadPortrait(node.portrait);

    // Clear choices
    this.clearChoices();

    // Start typing
    this.textElement.text = '';
    this.continueIndicator.visible = false;

    // Auto-advance if configured
    if (node.autoAdvance && node.autoAdvanceDelay) {
      setTimeout(() => this.advance(), node.autoAdvanceDelay);
    }
  }

  private loadPortrait(portraitPath?: string): void {
    this.portraitContainer.removeChildren();

    if (!portraitPath) {
      // Default placeholder
      const placeholder = new Graphics();
      placeholder.rect(0, 0, 64, 64);
      placeholder.fill({ color: 0x333344 });
      placeholder.stroke({ width: 2, color: 0x555566 });
      this.portraitContainer.addChild(placeholder);
      return;
    }

    // In a real implementation, load the portrait image
    // For now, use placeholder
    const placeholder = new Graphics();
    placeholder.rect(0, 0, 64, 64);
    placeholder.fill({ color: 0x444455 });
    placeholder.stroke({ width: 2, color: 0x666677 });
    this.portraitContainer.addChild(placeholder);
  }

  /**
   * Update typing animation
   */
  update(deltaTime: number): void {
    if (!this.visible || !this.isTyping) return;

    this.typingTimer += deltaTime;

    const charInterval = 1 / this.typingSpeed;
    while (this.typingTimer >= charInterval && this.textIndex < this.fullText.length) {
      this.typingTimer -= charInterval;
      this.displayedText += this.fullText[this.textIndex];
      this.textIndex++;
    }

    this.textElement.text = this.displayedText;

    if (this.textIndex >= this.fullText.length) {
      this.finishTyping();
    }
  }

  private finishTyping(): void {
    this.isTyping = false;
    this.textElement.text = this.fullText;
    this.continueIndicator.visible = true;

    // Show choices if available
    if (this.currentNode?.choices) {
      this.showChoices(this.currentNode.choices);
    }
  }

  private showChoices(choices: DialogChoice[]): void {
    // Filter choices by condition
    this.choices = choices.filter(c => !c.condition || c.condition());
    this.selectedChoice = 0;

    this.clearChoices();

    this.choices.forEach((choice, index) => {
      const y = 160 + index * 20;

      const text = new Text({
        text: `> ${choice.text}`,
        style: {
          fontFamily: 'Courier New',
          fontSize: 9,
          fill: this.getChoiceColor(choice.style),
          wordWrap: true,
          wordWrapWidth: 330,
        },
      });
      text.x = 120;
      text.y = y;

      this.choiceElements.push(text);
      this.container.addChild(text);
    });

    this.updateChoiceSelection();
  }

  private getChoiceColor(style?: string): number {
    switch (style) {
      case 'important': return 0xFFD700;
      case 'danger': return 0xFF4444;
      default: return 0xAAAAAA;
    }
  }

  private updateChoiceSelection(): void {
    if (this.choices.length === 0) {
      this.choiceSelectionBox.visible = false;
      return;
    }

    this.choiceSelectionBox.visible = true;
    this.choiceSelectionBox.y = 160 + this.selectedChoice * 20 - 2;
  }

  private clearChoices(): void {
    for (const text of this.choiceElements) {
      this.container.removeChild(text);
    }
    this.choiceElements = [];
    this.choiceSelectionBox.visible = false;
  }

  /**
   * Advance dialog (skip typing or select choice)
   */
  advance(): void {
    if (this.isTyping) {
      this.finishTyping();
      return;
    }

    if (this.choices.length > 0) {
      this.selectChoice(this.selectedChoice);
    } else if (this.currentNode?.onComplete) {
      this.currentNode.onComplete();
    }
  }

  private selectChoice(index: number): void {
    const choice = this.choices[index];
    if (!choice) return;

    playUISound('confirm');

    // Execute action if present
    if (choice.action) {
      choice.action();
    }

    // Go to next node
    if (this.currentTree && choice.nextNodeId) {
      const nextNode = this.currentTree.get(choice.nextNodeId);
      if (nextNode) {
        this.showNode(nextNode);
      } else {
        this.close();
      }
    } else {
      this.close();
    }
  }

  /**
   * Handle input
   */
  handleInput(action: 'up' | 'down' | 'confirm' | 'cancel'): boolean {
    if (!this.visible) return false;

    switch (action) {
      case 'up':
        if (this.choices.length > 0) {
          this.selectedChoice = (this.selectedChoice - 1 + this.choices.length) % this.choices.length;
          this.updateChoiceSelection();
          playUISound('hover');
        }
        return true;

      case 'down':
        if (this.choices.length > 0) {
          this.selectedChoice = (this.selectedChoice + 1) % this.choices.length;
          this.updateChoiceSelection();
          playUISound('hover');
        }
        return true;

      case 'confirm':
        this.advance();
        return true;

      case 'cancel':
        if (!this.isTyping) {
          this.close();
        }
        return true;
    }

    return false;
  }

  /**
   * Close dialog
   */
  close(): void {
    this.visible = false;
    this.container.visible = false;
    playUISound('close');
    this.onDialogEnd?.();
  }

  /**
   * Check if dialog is active
   */
  isActive(): boolean {
    return this.visible;
  }

  // ============================================================================
  // DIALOG TREE BUILDERS
  // ============================================================================

  private createQuestOfferTree(npcId: string, context: DialogContext): DialogTree {
    const questManager = getQuestManager();
    const quest = context.questId ? questManager.getActiveQuestById(context.questId) : null;
    const npc = getNPC(npcId);

    const tree = new Map<string, DialogNode>();

    tree.set('start', {
      id: 'start',
      speaker: npc?.name || 'NPC',
      text: `Greetings, adventurer! I have a task that needs doing. Would you hear me out?`,
      choices: [
        { text: 'Tell me more.', nextNodeId: 'quest_details' },
        { text: 'Not right now.', nextNodeId: 'exit' },
      ],
    });

    tree.set('quest_details', {
      id: 'quest_details',
      speaker: npc?.name || 'NPC',
      text: quest?.description || 'I need your help with something important.',
      choices: [
        { text: 'I\'ll help you.', nextNodeId: 'accept', style: 'important' },
        { text: 'I need to prepare first.', nextNodeId: 'prepare' },
        { text: 'Not interested.', nextNodeId: 'refuse' },
      ],
    });

    tree.set('accept', {
      id: 'accept',
      speaker: npc?.name || 'NPC',
      text: `Excellent! I knew I could count on you. Return to me when the task is complete.`,
      onComplete: () => {
        if (context.questId) {
          questManager.acceptQuest(context.questId);
        }
      },
    });

    tree.set('prepare', {
      id: 'prepare',
      speaker: npc?.name || 'NPC',
      text: 'Of course. Come back when you\'re ready. This task isn\'t going anywhere.',
    });

    tree.set('refuse', {
      id: 'refuse',
      speaker: npc?.name || 'NPC',
      text: 'I understand. It\'s a dangerous world out there. If you change your mind, I\'ll be here.',
    });

    tree.set('exit', {
      id: 'exit',
      speaker: npc?.name || 'NPC',
      text: 'Very well. Safe travels, friend.',
    });

    return tree;
  }

  private createQuestActiveTree(npcId: string, context: DialogContext): DialogTree {
    const npc = getNPC(npcId);

    const tree = new Map<string, DialogNode>();

    tree.set('quest_reminder', {
      id: 'quest_reminder',
      speaker: npc?.name || 'NPC',
      text: `Have you made progress on that task I gave you? Don't worry, there's no rush.`,
      choices: [
        { text: 'Still working on it.', nextNodeId: 'continue' },
        { text: 'I need to abandon this quest.', nextNodeId: 'abandon', style: 'danger' },
      ],
    });

    tree.set('continue', {
      id: 'continue',
      speaker: npc?.name || 'NPC',
      text: 'Take your time. Better to be prepared than to rush in blindly.',
    });

    tree.set('abandon', {
      id: 'abandon',
      speaker: npc?.name || 'NPC',
      text: 'Are you certain? Once abandoned, you\'ll need to start over.',
      choices: [
        { text: 'Yes, abandon it.', nextNodeId: 'confirm_abandon', style: 'danger' },
        { text: 'No, I\'ll continue.', nextNodeId: 'continue' },
      ],
    });

    tree.set('confirm_abandon', {
      id: 'confirm_abandon',
      speaker: npc?.name || 'NPC',
      text: 'Very well. The task will remain for someone else. Perhaps another time.',
      onComplete: () => {
        if (context.questId) {
          getQuestManager().abandonQuest(context.questId);
        }
      },
    });

    return tree;
  }

  private createQuestCompleteTree(npcId: string, context: DialogContext): DialogTree {
    const npc = getNPC(npcId);
    const questManager = getQuestManager();
    const quest = context.questId ? questManager.getActiveQuestById(context.questId) : null;

    const tree = new Map<string, DialogNode>();

    tree.set('complete_quest', {
      id: 'complete_quest',
      speaker: npc?.name || 'NPC',
      text: `You've completed the task! I knew you were the right person for this job.`,
      choices: [
        { text: 'Here are the results.', nextNodeId: 'rewards', style: 'important' },
      ],
    });

    tree.set('rewards', {
      id: 'rewards',
      speaker: npc?.name || 'NPC',
      text: `Here is your reward. ${quest?.rewards?.experience ? `You've earned ${quest.rewards.experience} experience` : ''} ${quest?.rewards?.gold ? `and ${quest.rewards.gold} gold` : ''}. Well done!`,
      onComplete: () => {
        if (context.questId) {
          questManager.completeQuest(context.questId);
        }
      },
    });

    return tree;
  }

  private createGenericTree(npcId: string): DialogTree {
    const npc = getNPC(npcId);

    const tree = new Map<string, DialogNode>();

    tree.set('start', {
      id: 'start',
      speaker: npc?.name || 'NPC',
      text: `Greetings, traveler. What brings you to these parts?`,
      choices: [
        { text: 'Just passing through.', nextNodeId: 'exit' },
        { text: 'Looking for work.', nextNodeId: 'work' },
        { text: 'Goodbye.', nextNodeId: 'exit' },
      ],
    });

    tree.set('work', {
      id: 'work',
      speaker: npc?.name || 'NPC',
      text: `I'm afraid I don't have anything for you right now. Check with the town notice board.`,
    });

    tree.set('exit', {
      id: 'exit',
      speaker: npc?.name || 'NPC',
      text: 'Safe travels, friend.',
    });

    return tree;
  }

  // ============================================================================
  // SHOP INTEGRATION
  // ============================================================================

  /**
   * Open shop interface
   */
  openShop(shopId: string, _onClose?: () => void): void {
    const shop = getShop(shopId);
    if (!shop) return;

    // This would integrate with the shop UI
    console.log(`Opening shop: ${shop.name}`);
    // ShopUI.open(shop, onClose);
  }

  /**
   * Destroy the dialog system
   */
  destroy(): void {
    this.close();
    const engine = getEngine();
    if (engine.uiContainer) {
      engine.uiContainer.removeChild(this.container);
    }
  }
}

// Singleton instance
let dialogSystemInstance: DialogSystem | null = null;

export function getDialogSystem(): DialogSystem {
  if (!dialogSystemInstance) {
    dialogSystemInstance = new DialogSystem();
  }
  return dialogSystemInstance;
}
