/**
 * Dialog Box
 * 
 * Displays NPC conversations with typewriter effect and choices.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { getEngine } from '../core/engine';

// Dialog choice
export interface DialogChoice {
  text: string;
  nextNodeId: string;
  condition?: () => boolean;
  action?: () => void;
}

// Dialog node
export interface DialogNode {
  id: string;
  speaker: string;
  portrait?: string;
  text: string;
  choices?: DialogChoice[];
  onComplete?: () => void;
}

// Dialog tree
export type DialogTree = Map<string, DialogNode>;

// Dialog state
export class DialogBox {
  private container: Container;
  private visible = false;
  private currentNode?: DialogNode;
  private currentTree?: DialogTree;
  private displayedText = '';
  private fullText = '';
  private textIndex = 0;
  private typingSpeed = 25; // characters per second
  private typingTimer = 0;
  private choices: DialogChoice[] = [];
  private selectedChoice = 0;
  private isTyping = false;
  private onDialogEnd?: () => void;
  
  // UI elements
  private textElement!: Text;
  private speakerElement!: Text;
  private continueIndicator!: Graphics;
  private choiceElements: Text[] = [];
  
  constructor() {
    this.container = new Container();
    this.container.visible = false;
    this.createUI();
  }
  
  private createUI(): void {
    const engine = getEngine();
    if (!engine.uiContainer) return;
    
    // Background
    const bg = new Graphics();
    bg.rect(10, 160, 380, 75);
    bg.fill({ color: 0x1a1a2e, alpha: 0.95 });
    bg.stroke({ width: 2, color: 0x444466 });
    
    // Speaker name background
    const speakerBg = new Graphics();
    speakerBg.rect(10, 145, 100, 18);
    speakerBg.fill({ color: 0x2a2a4e });
    speakerBg.stroke({ width: 1, color: 0x444466 });
    
    // Speaker name
    this.speakerElement = new Text({
      text: '',
      style: {
        fontFamily: 'Courier New',
        fontSize: 8,
        fill: 0xFFFFFF,
        fontWeight: 'bold',
      },
    });
    this.speakerElement.x = 15;
    this.speakerElement.y = 148;
    
    // Dialog text
    this.textElement = new Text({
      text: '',
      style: {
        fontFamily: 'Courier New',
        fontSize: 8,
        fill: 0xCCCCCC,
        wordWrap: true,
        wordWrapWidth: 360,
        lineHeight: 12,
      },
    });
    this.textElement.x = 20;
    this.textElement.y = 168;
    
    // Continue indicator (arrow)
    this.continueIndicator = new Graphics();
    this.drawContinueArrow();
    this.continueIndicator.x = 375;
    this.continueIndicator.y = 225;
    this.continueIndicator.visible = false;
    
    this.container.addChild(bg, speakerBg, this.speakerElement, this.textElement, this.continueIndicator);
    engine.uiContainer.addChild(this.container);
  }
  
  private drawContinueArrow(): void {
    this.continueIndicator.clear();
    this.continueIndicator.moveTo(0, 0);
    this.continueIndicator.lineTo(8, 4);
    this.continueIndicator.lineTo(0, 8);
    this.continueIndicator.closePath();
    this.continueIndicator.fill({ color: 0xFFFFFF });
  }
  
  /**
   * Show a dialog
   */
  showDialog(nodeId: string, tree: DialogTree, onEnd?: () => void): void {
    this.currentTree = tree;
    this.onDialogEnd = onEnd;
    this.visible = true;
    this.container.visible = true;
    
    this.loadNode(nodeId);
  }
  
  /**
   * Load a dialog node
   */
  private loadNode(nodeId: string): void {
    const node = this.currentTree?.get(nodeId);
    if (!node) {
      this.closeDialog();
      return;
    }
    
    this.currentNode = node;
    this.fullText = this.parseText(node.text);
    this.displayedText = '';
    this.textIndex = 0;
    this.isTyping = true;
    this.typingTimer = 0;
    
    // Update speaker
    this.speakerElement.text = node.speaker;
    
    // Clear choices
    this.clearChoices();
    
    // Hide continue indicator
    this.continueIndicator.visible = false;
  }
  
  /**
   * Parse text for simple markup
   */
  private parseText(text: string): string {
    // Remove markup tags for now (could be extended for colors, etc.)
    return text
      .replace(/\{color:[^}]*\}/g, '')
      .replace(/\{\/color\}/g, '')
      .replace(/\{b\}/g, '')
      .replace(/\{\/b\}/g, '')
      .replace(/\{i\}/g, '')
      .replace(/\{\/i\}/g, '')
      .replace(/\{pause:[^}]*\}/g, '');
  }
  
  /**
   * Update typing effect
   */
  update(deltaTime: number): void {
    if (!this.visible || !this.isTyping) return;
    
    this.typingTimer += deltaTime;
    const charInterval = 1 / this.typingSpeed;
    
    while (this.typingTimer >= charInterval && this.textIndex < this.fullText.length) {
      this.displayedText += this.fullText[this.textIndex];
      this.textIndex++;
      this.typingTimer -= charInterval;
    }
    
    this.textElement.text = this.displayedText;
    
    if (this.textIndex >= this.fullText.length) {
      this.finishTyping();
    }
  }
  
  /**
   * Finish typing animation
   */
  private finishTyping(): void {
    this.isTyping = false;
    this.textElement.text = this.fullText;
    this.continueIndicator.visible = true;
    
    // Show choices if available
    if (this.currentNode?.choices) {
      this.showChoices(this.currentNode.choices);
    }
  }
  
  /**
   * Skip typing animation
   */
  skipTyping(): void {
    if (this.isTyping) {
      this.finishTyping();
    }
  }
  
  /**
   * Advance to next dialog
   */
  advanceDialog(): void {
    if (this.isTyping) {
      this.skipTyping();
      return;
    }
    
    // If there are choices, require selection
    if (this.choices.length > 0) {
      this.selectChoice(this.selectedChoice);
      return;
    }
    
    // Call onComplete callback
    if (this.currentNode?.onComplete) {
      this.currentNode.onComplete();
    }
    
    // Close dialog (no choices means end of conversation)
    this.closeDialog();
  }
  
  /**
   * Show choice options
   */
  private showChoices(choices: DialogChoice[]): void {
    // Filter by conditions
    this.choices = choices.filter(c => !c.condition || c.condition());
    this.selectedChoice = 0;
    
    const startY = 200;
    
    this.choices.forEach((choice, i) => {
      const text = new Text({
        text: `> ${choice.text}`,
        style: {
          fontFamily: 'Courier New',
          fontSize: 7,
          fill: i === this.selectedChoice ? 0xFFFF00 : 0xAAAAAA,
        },
      });
      text.x = 30;
      text.y = startY + i * 12;
      
      this.container.addChild(text);
      this.choiceElements.push(text);
    });
  }
  
  /**
   * Clear choice display
   */
  private clearChoices(): void {
    for (const element of this.choiceElements) {
      element.destroy();
    }
    this.choiceElements = [];
    this.choices = [];
  }
  
  /**
   * Navigate choices
   */
  navigateChoice(direction: -1 | 1): void {
    if (this.choices.length === 0) return;
    
    this.selectedChoice += direction;
    if (this.selectedChoice < 0) this.selectedChoice = this.choices.length - 1;
    if (this.selectedChoice >= this.choices.length) this.selectedChoice = 0;
    
    this.updateChoiceDisplay();
  }
  
  /**
   * Update choice highlight
   */
  private updateChoiceDisplay(): void {
    this.choiceElements.forEach((element, i) => {
      element.style.fill = i === this.selectedChoice ? 0xFFFF00 : 0xAAAAAA;
    });
  }
  
  /**
   * Select a choice
   */
  selectChoice(index: number): void {
    if (index < 0 || index >= this.choices.length) return;
    
    const choice = this.choices[index];
    
    // Execute action if present
    if (choice.action) {
      choice.action();
    }
    
    // Load next node
    this.loadNode(choice.nextNodeId);
  }
  
  /**
   * Close dialog
   */
  closeDialog(): void {
    this.visible = false;
    this.container.visible = false;
    this.clearChoices();
    
    if (this.onDialogEnd) {
      this.onDialogEnd();
      this.onDialogEnd = undefined;
    }
  }
  
  /**
   * Check if dialog is open
   */
  isOpen(): boolean {
    return this.visible;
  }
  
  /**
   * Handle input
   */
  handleInput(input: {
    interactJustPressed: boolean;
    menuJustPressed: boolean;
    axisY: number;
  }): void {
    if (!this.visible) return;
    
    if (input.interactJustPressed) {
      this.advanceDialog();
    }
    
    if (input.menuJustPressed) {
      this.skipTyping();
    }
    
    if (input.axisY > 0.5) {
      this.navigateChoice(1);
    } else if (input.axisY < -0.5) {
      this.navigateChoice(-1);
    }
  }
  
  destroy(): void {
    this.container.destroy();
  }
}

// Singleton instance
let dialogBox: DialogBox | null = null;

export function createDialogBox(): DialogBox {
  if (!dialogBox) {
    dialogBox = new DialogBox();
  }
  return dialogBox;
}

export function getDialogBox(): DialogBox | null {
  return dialogBox;
}

export function destroyDialogBox(): void {
  dialogBox?.destroy();
  dialogBox = null;
}

// Convenience function
export function showDialog(nodeId: string, tree: DialogTree, onEnd?: () => void): void {
  createDialogBox().showDialog(nodeId, tree, onEnd);
}

export function closeDialog(): void {
  dialogBox?.closeDialog();
}

export function isDialogOpen(): boolean {
  return dialogBox?.isOpen() || false;
}

export function updateDialog(deltaTime: number): void {
  dialogBox?.update(deltaTime);
}

export function handleDialogInput(input: any): void {
  dialogBox?.handleInput(input);
}
