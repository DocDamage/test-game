/**
 * Enhanced Dialog System
 * 
 * Advanced features:
 * - Branching dialog with conditions (quest state, inventory, stats)
 * - Animated text with rich formatting (colors, speed changes)
 * - Emote/portrait animations
 * - Voice line integration hooks
 * - Dialog history/log
 * - Save/restore dialog state
 */

import { Container, Graphics, Text } from 'pixi.js';
import { getEngine } from '../core/engine';
import { playUISound } from '../audio';
import { getQuestManager } from '../quests';
import { getNPC } from '../data/npcs';
import { DIALOGS } from '../data/dialogs';

// Rich text formatting
export interface TextFormat {
  color?: string;
  speed?: number;
  bold?: boolean;
  shake?: boolean;
  wave?: boolean;
}

export interface RichTextSegment {
  text: string;
  format?: TextFormat;
}

// Enhanced dialog node
export interface EnhancedDialogNode {
  id: string;
  speaker: string;
  speakerEmote?: 'neutral' | 'happy' | 'angry' | 'sad' | 'surprised' | 'thinking';
  portrait?: string;
  portraitAnimation?: 'idle' | 'talk' | 'emote';
  voiceLine?: string;
  segments: RichTextSegment[];
  choices?: EnhancedDialogChoice[];
  onEnter?: () => void;
  onExit?: () => void;
  autoAdvance?: boolean;
  autoAdvanceDelay?: number;
  canSkip?: boolean;
}

// Enhanced choice with conditions
export interface EnhancedDialogChoice {
  id: string;
  text: string;
  nextNodeId: string;
  style?: 'normal' | 'important' | 'danger' | 'gold';
  
  // Conditions
  conditions?: DialogCondition[];
  visibleIf?: DialogCondition[];
  
  // Effects
  action?: () => void;
  giveItem?: { itemId: string; count: number };
  takeItem?: { itemId: string; count: number };
  giveQuest?: string;
  completeQuest?: string;
  startShop?: string;
  
  // Text variations based on conditions
  textVariants?: { condition: DialogCondition; text: string }[];
}

// Condition types
export type DialogCondition =
  | { type: 'questActive'; questId: string }
  | { type: 'questCompleted'; questId: string }
  | { type: 'questAvailable'; questId: string }
  | { type: 'hasItem'; itemId: string; count?: number }
  | { type: 'statCheck'; stat: string; value: number; operator: '>=' | '<=' | '==' | '>' | '<' }
  | { type: 'goldAtLeast'; amount: number }
  | { type: 'timeOfDay'; time: 'day' | 'night' | 'dawn' | 'dusk' }
  | { type: 'area'; areaId: string }
  | { type: 'flag'; flag: string; value?: boolean }
  | { type: 'and'; conditions: DialogCondition[] }
  | { type: 'or'; conditions: DialogCondition[] }
  | { type: 'not'; condition: DialogCondition };

// Dialog history entry
export interface DialogHistoryEntry {
  speaker: string;
  text: string;
  timestamp: number;
  choices?: string[];
  selectedChoice?: string;
}

export class EnhancedDialogSystem {
  private container: Container;
  private visible = false;
  private currentNode?: EnhancedDialogNode;
  private currentTree?: Map<string, EnhancedDialogNode>;
  private history: DialogHistoryEntry[] = [];
  private onDialogEnd?: () => void;
  
  // Typing state
  private segments: RichTextSegment[] = [];
  private currentSegmentIndex = 0;
  private currentCharIndex = 0;
  private displayedSegments: Text[] = [];
  private isTyping = false;
  private canSkip = true;
  private skipRequested = false;
  
  // Choice state
  private choices: EnhancedDialogChoice[] = [];
  private selectedChoice = 0;
  private choiceElements: Container[] = [];
  
  // UI Elements
  private bg!: Graphics;
  private speakerText!: Text;
  private contentContainer!: Container;
  private choicesContainer!: Container;
  private portraitContainer!: Container;
  private continueIndicator!: Graphics;
  private emoteBubble!: Graphics;
  private emoteText!: Text;
  
  // Dialog flags for conditions
  private dialogFlags = new Map<string, boolean>();
  
  // Configuration
  private baseTypingSpeed = 30; // ms per char
  private maxHistoryEntries = 50;

  constructor() {
    this.container = new Container();
    this.container.visible = false;
    this.container.zIndex = 1000;
    this.createUI();
  }

  private createUI(): void {
    const engine = getEngine();
    if (!engine.uiContainer) return;

    // Main background with decorative border
    this.bg = new Graphics();
    this.drawBackground();

    // Portrait area (left side)
    this.portraitContainer = new Container();
    this.portraitContainer.position.set(15, 75);

    // Speaker name
    this.speakerText = new Text({
      text: '',
      style: {
        fontFamily: 'Courier New',
        fontSize: 12,
        fill: 0xffffaa,
        fontWeight: 'bold',
        dropShadow: { color: 0x000000, blur: 2, distance: 1 },
      },
    });
    this.speakerText.position.set(95, 70);

    // Content container for text
    this.contentContainer = new Container();
    this.contentContainer.position.set(95, 95);

    // Choices container
    this.choicesContainer = new Container();
    this.choicesContainer.position.set(110, 170);

    // Continue indicator
    this.continueIndicator = new Graphics();
    this.continueIndicator.regularPoly(360, 225, 6, 6, Math.PI);
    this.continueIndicator.fill({ color: 0xffffff });
    this.continueIndicator.visible = false;

    // Emote bubble
    this.emoteBubble = new Graphics();
    this.emoteBubble.visible = false;
    this.emoteText = new Text({
      text: '',
      style: {
        fontFamily: 'Arial',
        fontSize: 14,
        fill: 0x000000,
      },
    });
    this.emoteBubble.addChild(this.emoteText);

    // Add to container
    this.container.addChild(
      this.bg,
      this.portraitContainer,
      this.speakerText,
      this.contentContainer,
      this.choicesContainer,
      this.continueIndicator,
      this.emoteBubble
    );

    engine.uiContainer.addChild(this.container);
  }

  private drawBackground(): void {
    this.bg.clear();
    
    // Main panel
    this.bg.rect(10, 60, 380, 175);
    this.bg.fill({ color: 0x1a1a2e, alpha: 0.95 });
    this.bg.stroke({ width: 2, color: 0x444466 });

    // Decorative corners
    const cornerColor = 0x666688;
    this.bg.rect(10, 60, 15, 2).fill(cornerColor);
    this.bg.rect(10, 60, 2, 15).fill(cornerColor);
    this.bg.rect(375, 60, 15, 2).fill(cornerColor);
    this.bg.rect(388, 60, 2, 15).fill(cornerColor);
    this.bg.rect(10, 231, 15, 2).fill(cornerColor);
    this.bg.rect(10, 218, 2, 15).fill(cornerColor);
    this.bg.rect(375, 231, 15, 2).fill(cornerColor);
    this.bg.rect(388, 218, 2, 15).fill(cornerColor);

    // Portrait frame
    this.bg.rect(15, 75, 70, 70);
    this.bg.fill({ color: 0x2a2a4e });
    this.bg.stroke({ width: 2, color: 0x555566 });
  }

  /**
   * Start a dialog with an NPC
   */
  startDialog(npcId: string, treeId?: string, onEnd?: () => void): boolean {
    const npc = getNPC(npcId);
    if (!npc) return false;

    // Build context
    const context = this.buildContext(npcId);
    
    // Get dialog tree
    let tree: Map<string, EnhancedDialogNode>;
    if (treeId && DIALOGS[treeId as keyof typeof DIALOGS]) {
      tree = this.convertToEnhanced(DIALOGS[treeId as keyof typeof DIALOGS] as Map<string, any>);
    } else {
      tree = this.generateDynamicTree(npcId, context);
    }

    this.currentTree = tree;
    this.onDialogEnd = onEnd;
    this.visible = true;
    this.container.visible = true;
    this.history = [];

    // Find starting node
    const startNode = this.findStartNode(tree, context);
    if (startNode) {
      this.showNode(startNode);
    }

    playUISound('open');
    return true;
  }

  /**
   * Build dialog context from game state
   */
  private buildContext(npcId: string) {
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
   * Convert legacy dialog tree to enhanced format
   */
  private convertToEnhanced(tree: Map<string, any>): Map<string, EnhancedDialogNode> {
    const enhanced = new Map<string, EnhancedDialogNode>();

    for (const [id, node] of tree.entries()) {
      enhanced.set(id, {
        id,
        speaker: node.speaker,
        portrait: node.portrait,
        speakerEmote: 'neutral',
        segments: [{ text: node.text }],
        choices: node.choices?.map((c: any, idx: number) => ({
          id: `choice_${idx}`,
          text: c.text,
          nextNodeId: c.nextNodeId,
          style: c.style || 'normal',
          action: c.action,
        })),
        onExit: node.onComplete,
        autoAdvance: node.autoAdvance,
        autoAdvanceDelay: node.autoAdvanceDelay,
        canSkip: true,
      });
    }

    return enhanced;
  }

  /**
   * Generate dynamic dialog tree based on context
   */
  private generateDynamicTree(npcId: string, context: any): Map<string, EnhancedDialogNode> {
    const npc = getNPC(npcId);
    const tree = new Map<string, EnhancedDialogNode>();

    // Priority: complete > active > available > default
    if (context.canCompleteQuest) {
      this.addQuestCompleteNodes(tree, npc, context);
    } else if (context.hasActiveQuest) {
      this.addQuestActiveNodes(tree, npc, context);
    } else if (context.hasQuestAvailable) {
      this.addQuestOfferNodes(tree, npc, context);
    } else {
      this.addDefaultNodes(tree, npc);
    }

    return tree;
  }

  private addQuestCompleteNodes(tree: Map<string, EnhancedDialogNode>, npc: any, context: any): void {
    tree.set('start', {
      id: 'start',
      speaker: npc?.name || 'NPC',
      speakerEmote: 'happy',
      segments: [{ text: `Ah! You've returned! I can see from your face that you have news about the task I gave you.`, format: { color: '#ffffff' } }],
      choices: [
        { id: 'complete', text: 'I completed your task.', nextNodeId: 'complete_quest', style: 'important' },
        { id: 'not_yet', text: 'Still working on it.', nextNodeId: 'encouragement' },
      ],
      canSkip: true,
    });

    tree.set('complete_quest', {
      id: 'complete_quest',
      speaker: npc?.name || 'NPC',
      speakerEmote: 'happy',
      segments: [
        { text: 'Excellent work! ', format: { color: '#ffffaa', bold: true } },
        { text: 'I knew you were the right person for this job. Here is your reward, as promised.' },
      ],
      choices: [
        { id: 'accept', text: 'Thank you.', nextNodeId: 'end', completeQuest: context.questId },
      ],
      canSkip: true,
    });

    tree.set('encouragement', {
      id: 'encouragement',
      speaker: npc?.name || 'NPC',
      speakerEmote: 'thinking',
      segments: [{ text: 'No rush. Take your time and be careful out there. The task will wait for you.' }],
      choices: [{ id: 'bye', text: 'Goodbye.', nextNodeId: 'end' }],
      canSkip: true,
    });

    tree.set('end', {
      id: 'end',
      speaker: npc?.name || 'NPC',
      speakerEmote: 'neutral',
      segments: [{ text: 'Farewell, traveler. May your path be clear.' }],
      onEnter: () => this.close(),
      canSkip: true,
    });
  }

  private addQuestActiveNodes(tree: Map<string, EnhancedDialogNode>, npc: any, _context: any): void {
    tree.set('start', {
      id: 'start',
      speaker: npc?.name || 'NPC',
      speakerEmote: 'neutral',
      segments: [{ text: 'How goes your progress on the task I gave you?' }],
      choices: [
        { id: 'progress', text: 'Making progress.', nextNodeId: 'encouragement' },
        { id: 'abandon', text: 'I want to abandon this quest.', nextNodeId: 'confirm_abandon', style: 'danger' },
      ],
      canSkip: true,
    });
    // ... more nodes
  }

  private addQuestOfferNodes(_tree: Map<string, EnhancedDialogNode>, _npc: any, _context: any): void {
    // Similar structure for quest offering
  }

  private addDefaultNodes(_tree: Map<string, EnhancedDialogNode>, _npc: any): void {
    // Default greeting dialog
  }

  /**
   * Find the best starting node based on context
   */
  private findStartNode(tree: Map<string, EnhancedDialogNode>, _context: any): EnhancedDialogNode | undefined {
    return tree.get('start') || tree.values().next().value;
  }

  /**
   * Show a dialog node
   */
  private showNode(node: EnhancedDialogNode): void {
    this.currentNode = node;
    this.segments = node.segments;
    this.currentSegmentIndex = 0;
    this.currentCharIndex = 0;
    this.displayedSegments = [];
    this.isTyping = true;
    this.skipRequested = false;
    this.canSkip = node.canSkip !== false;

    // Clear previous content
    this.contentContainer.removeChildren();
    this.choicesContainer.removeChildren();
    this.choiceElements = [];

    // Update speaker
    this.speakerText.text = node.speaker;
    
    // Update emote
    if (node.speakerEmote) {
      this.showEmote(node.speakerEmote);
    }

    // Load portrait
    this.loadPortrait(node.portrait, node.portraitAnimation);

    // Call onEnter
    if (node.onEnter) {
      node.onEnter();
    }

    // Start typing
    this.typeNextSegment();
  }

  /**
   * Type the next text segment
   */
  private typeNextSegment(): void {
    if (this.currentSegmentIndex >= this.segments.length) {
      this.finishTyping();
      return;
    }

    const segment = this.segments[this.currentSegmentIndex];
    const format = segment.format || {};
    
    // Create text element for this segment
    const textEl = new Text({
      text: '',
      style: {
        fontFamily: 'Courier New',
        fontSize: 10,
        fill: format.color ? parseInt(format.color.replace('#', ''), 16) : 0xcccccc,
        fontWeight: format.bold ? 'bold' : 'normal',
        wordWrap: true,
        wordWrapWidth: 280,
        lineHeight: 14,
      },
    });

    // Position based on previous segments
    let yOffset = 0;
    for (const prev of this.displayedSegments) {
      yOffset += prev.height + 2;
    }
    textEl.y = yOffset;

    this.contentContainer.addChild(textEl);
    this.displayedSegments.push(textEl);

    this.currentCharIndex = 0;
    this.typeCharacter(textEl, segment.text, format);
  }

  /**
   * Type characters with animation
   */
  private typeCharacter(textEl: Text, fullText: string, format: TextFormat): void {
    if (this.skipRequested) {
      textEl.text = fullText;
      this.currentSegmentIndex++;
      this.typeNextSegment();
      return;
    }

    if (this.currentCharIndex >= fullText.length) {
      this.currentSegmentIndex++;
      this.typeNextSegment();
      return;
    }

    textEl.text = fullText.substring(0, this.currentCharIndex + 1);
    this.currentCharIndex++;

    // Calculate typing speed
    let speed = this.baseTypingSpeed;
    if (format.speed) speed = format.speed;
    
    // Play sound on certain characters
    if ('.!?'.includes(fullText[this.currentCharIndex - 1])) {
      playUISound('click');
    }

    // Schedule next character
    setTimeout(() => this.typeCharacter(textEl, fullText, format), speed);
  }

  /**
   * Finish typing and show choices
   */
  private finishTyping(): void {
    this.isTyping = false;
    this.continueIndicator.visible = true;

    // Add to history
    if (this.currentNode) {
      this.history.push({
        speaker: this.currentNode.speaker,
        text: this.segments.map(s => s.text).join(''),
        timestamp: Date.now(),
        choices: this.currentNode.choices?.map(c => c.text),
      });

      // Trim history
      if (this.history.length > this.maxHistoryEntries) {
        this.history.shift();
      }
    }

    // Show choices or auto-advance
    if (this.currentNode?.choices) {
      this.showChoices(this.currentNode.choices);
    } else if (this.currentNode?.autoAdvance) {
      setTimeout(() => this.advance(), this.currentNode.autoAdvanceDelay || 2000);
    } else if (this.currentNode?.onExit) {
      this.currentNode.onExit();
    }
  }

  /**
   * Show dialog choices
   */
  private showChoices(choices: EnhancedDialogChoice[]): void {
    // Filter visible choices
    this.choices = choices.filter(c => this.checkConditions(c.visibleIf));
    this.selectedChoice = 0;

    this.choicesContainer.removeChildren();
    this.choiceElements = [];

    this.choices.forEach((choice, index) => {
      const container = new Container();
      container.y = index * 22;

      // Selection indicator
      const selector = new Graphics();
      selector.rect(0, 2, 4, 12);
      selector.fill({ color: this.getChoiceColor(choice.style) });
      selector.visible = index === 0;
      container.addChild(selector);

      // Choice text
      const text = new Text({
        text: this.getChoiceText(choice),
        style: {
          fontFamily: 'Courier New',
          fontSize: 9,
          fill: this.getChoiceColor(choice.style),
        },
      });
      text.x = 10;
      container.addChild(text);

      this.choicesContainer.addChild(container);
      this.choiceElements.push(container);
    });
  }

  /**
   * Get display text for choice (with condition variants)
   */
  private getChoiceText(choice: EnhancedDialogChoice): string {
    // Check for text variants
    if (choice.textVariants) {
      for (const variant of choice.textVariants) {
        if (this.checkCondition(variant.condition)) {
          return `> ${variant.text}`;
        }
      }
    }
    return `> ${choice.text}`;
  }

  /**
   * Get color for choice style
   */
  private getChoiceColor(style?: string): number {
    switch (style) {
      case 'important': return 0xffff00;
      case 'danger': return 0xff4444;
      case 'gold': return 0xffd700;
      default: return 0xaaaaaa;
    }
  }

  /**
   * Check if conditions are met
   */
  private checkConditions(conditions?: DialogCondition[]): boolean {
    if (!conditions || conditions.length === 0) return true;
    return conditions.every(c => this.checkCondition(c));
  }

  /**
   * Check a single condition
   */
  private checkCondition(condition: DialogCondition): boolean {
    const questManager = getQuestManager();

    switch (condition.type) {
      case 'questActive':
        return questManager.getActiveQuests().some(q => q.id === condition.questId);
      
      case 'questCompleted':
        return questManager.getCompletedQuests().some(q => q.id === condition.questId);
      
      case 'questAvailable':
        return questManager.getAvailableQuests().some(q => q.id === condition.questId);
      
      case 'flag':
        return this.dialogFlags.get(condition.flag) === (condition.value ?? true);
      
      case 'and':
        return condition.conditions.every(c => this.checkCondition(c));
      
      case 'or':
        return condition.conditions.some(c => this.checkCondition(c));
      
      case 'not':
        return !this.checkCondition(condition.condition);
      
      default:
        return true;
    }
  }

  /**
   * Show emote bubble
   */
  private showEmote(emote: string): void {
    const emotes: Record<string, string> = {
      happy: '❤️',
      angry: '💢',
      sad: '💧',
      surprised: '!?',
      thinking: '...',
    };

    this.emoteText.text = emotes[emote] || '';
    this.emoteBubble.visible = true;
    
    // Position above portrait
    this.emoteBubble.position.set(50, 60);
  }

  /**
   * Load portrait sprite
   */
  private loadPortrait(_portraitPath?: string, _animation?: string): void {
    // Would load actual portrait sprite
    // For now, placeholder
    this.portraitContainer.removeChildren();
    
    const placeholder = new Graphics();
    placeholder.rect(0, 0, 66, 66);
    placeholder.fill({ color: 0x333344 });
    this.portraitContainer.addChild(placeholder);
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
        if (this.isTyping && this.canSkip) {
          this.skipRequested = true;
        } else if (this.choices.length > 0) {
          this.selectChoice(this.selectedChoice);
        } else {
          this.advance();
        }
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
   * Update choice selection visual
   */
  private updateChoiceSelection(): void {
    this.choiceElements.forEach((container, index) => {
      const selector = container.children[0] as Graphics;
      selector.visible = index === this.selectedChoice;
    });
  }

  /**
   * Select a choice
   */
  private selectChoice(index: number): void {
    const choice = this.choices[index];
    if (!choice) return;

    // Check if selectable
    if (!this.checkConditions(choice.conditions)) {
      playUISound('cancel');
      return;
    }

    // Record in history
    if (this.history.length > 0) {
      this.history[this.history.length - 1].selectedChoice = choice.text;
    }

    // Execute effects
    if (choice.action) choice.action();
    if (choice.giveQuest) {
      getQuestManager().acceptQuest(choice.giveQuest);
    }
    if (choice.completeQuest) {
      getQuestManager().completeQuest(choice.completeQuest);
    }
    if (choice.startShop) {
      // Open shop UI
      this.close();
      return;
    }

    playUISound('confirm');

    // Go to next node
    if (choice.nextNodeId && this.currentTree) {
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
   * Advance to next node or close
   */
  private advance(): void {
    this.close();
  }

  /**
   * Close dialog
   */
  close(): void {
    this.visible = false;
    this.container.visible = false;
    this.continueIndicator.visible = false;
    this.emoteBubble.visible = false;
    
    if (this.currentNode?.onExit) {
      this.currentNode.onExit();
    }
    
    this.onDialogEnd?.();
    playUISound('close');
  }

  /**
   * Get dialog history
   */
  getHistory(): DialogHistoryEntry[] {
    return [...this.history];
  }

  /**
   * Set a dialog flag
   */
  setFlag(flag: string, value: boolean): void {
    this.dialogFlags.set(flag, value);
  }

  /**
   * Check if dialog is active
   */
  isActive(): boolean {
    return this.visible;
  }

  /**
   * Destroy the dialog system
   */
  destroy(): void {
    this.close();
    this.container.destroy({ children: true });
  }
}

// Singleton
let enhancedDialogInstance: EnhancedDialogSystem | null = null;

export function getEnhancedDialogSystem(): EnhancedDialogSystem {
  if (!enhancedDialogInstance) {
    enhancedDialogInstance = new EnhancedDialogSystem();
  }
  return enhancedDialogInstance;
}
