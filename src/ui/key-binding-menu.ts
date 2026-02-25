/**
 * Key Binding Configuration Menu
 * 
 * Allows players to customize their control scheme.
 * Supports keyboard and gamepad binding.
 */

import { EnhancedInputManager, ActionName, KeyBinding, getEnhancedInput } from '../core/enhanced-input';
import { playUISound } from '../audio';

type BindCategory = 'movement' | 'combat' | 'ui' | 'system';

interface BindingRow {
  action: ActionName;
  binding: KeyBinding;
  element: HTMLElement;
  keyElement: HTMLElement;
}

export class KeyBindingMenu {
  private container: HTMLElement;
  private visible = false;
  private input: EnhancedInputManager;
  private bindings: Map<ActionName, BindingRow> = new Map();
  private listeningForKey: ActionName | null = null;
  private escapeHandler: (e: KeyboardEvent) => void;

  constructor() {
    this.input = getEnhancedInput();
    this.container = this.createContainer();
    this.escapeHandler = (e) => this.handleEscape(e);
    
    document.body.appendChild(this.container);
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'key-binding-menu';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 2000;
      font-family: 'Courier New', monospace;
    `;

    // Title
    const title = document.createElement('h2');
    title.textContent = '⚙️ Key Bindings';
    title.style.cssText = `
      color: #fff;
      margin-bottom: 20px;
      text-shadow: 0 0 10px rgba(255, 255, 255, 0.5);
    `;
    container.appendChild(title);

    // Gamepad status
    const gamepadStatus = document.createElement('div');
    gamepadStatus.id = 'gamepad-status';
    gamepadStatus.style.cssText = `
      color: #888;
      margin-bottom: 20px;
      font-size: 14px;
    `;
    this.updateGamepadStatus(gamepadStatus);
    container.appendChild(gamepadStatus);

    // Binding categories
    const categories: { id: BindCategory; label: string }[] = [
      { id: 'movement', label: '🎮 Movement' },
      { id: 'combat', label: '⚔️ Combat' },
      { id: 'ui', label: '📋 Interface' },
      { id: 'system', label: '⚡ System' },
    ];

    const allBindings = this.input.getAllBindings();

    for (const category of categories) {
      const section = this.createCategorySection(category.label);
      
      for (const [action, binding] of Object.entries(allBindings) as [ActionName, KeyBinding][]) {
        if (binding.category === category.id) {
          const row = this.createBindingRow(action as ActionName, binding);
          section.appendChild(row.element);
          this.bindings.set(action as ActionName, row);
        }
      }
      
      container.appendChild(section);
    }

    // Buttons
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
      display: flex;
      gap: 20px;
      margin-top: 30px;
    `;

    const resetBtn = this.createButton('🔄 Reset to Default', () => this.resetToDefault());
    const closeBtn = this.createButton('✓ Done', () => this.hide());
    closeBtn.style.background = 'linear-gradient(135deg, #27ae60 0%, #2ecc71 100%)';

    buttonContainer.appendChild(resetBtn);
    buttonContainer.appendChild(closeBtn);
    container.appendChild(buttonContainer);

    // Instructions
    const instructions = document.createElement('div');
    instructions.style.cssText = `
      color: #666;
      margin-top: 20px;
      font-size: 12px;
      text-align: center;
    `;
    instructions.innerHTML = 'Click on a key to change it<br>Press ESC to cancel';
    container.appendChild(instructions);

    return container;
  }

  private createCategorySection(label: string): HTMLElement {
    const section = document.createElement('div');
    section.style.cssText = `
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid #444;
      border-radius: 8px;
      padding: 15px;
      margin-bottom: 15px;
      width: 400px;
    `;

    const header = document.createElement('h3');
    header.textContent = label;
    header.style.cssText = `
      color: #aaa;
      margin: 0 0 10px 0;
      font-size: 14px;
      border-bottom: 1px solid #444;
      padding-bottom: 5px;
    `;
    section.appendChild(header);

    return section;
  }

  private createBindingRow(action: ActionName, binding: KeyBinding): BindingRow {
    const row = document.createElement('div');
    row.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    `;

    const label = document.createElement('span');
    label.textContent = binding.displayName;
    label.style.color = '#ddd';

    const keyContainer = document.createElement('div');
    keyContainer.style.cssText = `
      display: flex;
      gap: 5px;
    `;

    // Primary key
    const keyElement = document.createElement('button');
    keyElement.textContent = this.formatKey(binding.keys[0]);
    keyElement.style.cssText = `
      background: #333;
      border: 2px solid #555;
      border-radius: 4px;
      color: #fff;
      padding: 5px 15px;
      font-family: inherit;
      cursor: pointer;
      min-width: 80px;
      transition: all 0.2s;
    `;
    keyElement.onmouseenter = () => {
      keyElement.style.borderColor = '#888';
      keyElement.style.background = '#444';
    };
    keyElement.onmouseleave = () => {
      keyElement.style.borderColor = '#555';
      keyElement.style.background = '#333';
    };
    keyElement.onclick = () => this.startListening(action, keyElement);

    // Alt key indicator
    if (binding.keys.length > 1) {
      const altIndicator = document.createElement('span');
      altIndicator.textContent = `+${binding.keys.length - 1}`;
      altIndicator.style.cssText = `
        color: #666;
        font-size: 10px;
        align-self: center;
      `;
      keyContainer.appendChild(altIndicator);
    }

    keyContainer.appendChild(keyElement);
    row.appendChild(label);
    row.appendChild(keyContainer);

    return { action, binding, element: row, keyElement };
  }

  private createButton(text: string, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.style.cssText = `
      background: linear-gradient(135deg, #444 0%, #555 100%);
      border: none;
      border-radius: 4px;
      color: #fff;
      padding: 12px 30px;
      font-family: inherit;
      font-size: 14px;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    `;
    btn.onmouseenter = () => {
      btn.style.transform = 'scale(1.05)';
      btn.style.boxShadow = '0 0 15px rgba(255, 255, 255, 0.3)';
    };
    btn.onmouseleave = () => {
      btn.style.transform = 'scale(1)';
      btn.style.boxShadow = 'none';
    };
    btn.onclick = onClick;
    return btn;
  }

  private formatKey(key: string): string {
    return key
      .replace('Key', '')
      .replace('ArrowUp', '↑')
      .replace('ArrowDown', '↓')
      .replace('ArrowLeft', '←')
      .replace('ArrowRight', '→')
      .replace('Space', 'Space')
      .replace('Enter', 'Enter')
      .replace('Escape', 'Esc')
      .replace('ShiftLeft', 'Shift')
      .replace('ControlLeft', 'Ctrl')
      .replace('AltLeft', 'Alt')
      .replace('Numpad', 'Num ')
      .replace('Digit', '');
  }

  private startListening(action: ActionName, element: HTMLElement): void {
    if (this.listeningForKey) return;

    this.listeningForKey = action;
    element.textContent = '...';
    element.style.borderColor = '#f1c40f';
    element.style.background = '#443';

    playUISound('hover');

    const handler = (e: KeyboardEvent) => {
      e.preventDefault();

      if (e.code === 'Escape') {
        this.cancelListening();
      } else {
        this.applyBinding(action, e.code);
      }

      window.removeEventListener('keydown', handler);
    };

    window.addEventListener('keydown', handler);
    window.addEventListener('keydown', this.escapeHandler);
  }

  private cancelListening(): void {
    if (!this.listeningForKey) return;

    const row = this.bindings.get(this.listeningForKey);
    if (row) {
      row.keyElement.textContent = this.formatKey(row.binding.keys[0]);
      row.keyElement.style.borderColor = '#555';
      row.keyElement.style.background = '#333';
    }

    this.listeningForKey = null;
    window.removeEventListener('keydown', this.escapeHandler);

    playUISound('cancel');
  }

  private applyBinding(action: ActionName, keyCode: string): void {
    if (!this.listeningForKey) return;

    // Check for conflicts
    const conflicts = this.findConflicts(keyCode, action);
    if (conflicts.length > 0) {
      // Remove conflicting bindings
      for (const conflict of conflicts) {
        const row = this.bindings.get(conflict);
        if (row) {
          row.binding.keys = row.binding.keys.filter(k => k !== keyCode);
          row.keyElement.textContent = this.formatKey(row.binding.keys[0] || '???');
        }
      }
    }

    // Apply new binding
    const row = this.bindings.get(action);
    if (row) {
      // Replace primary key
      row.binding.keys = [keyCode, ...row.binding.keys.slice(1)];
      row.keyElement.textContent = this.formatKey(keyCode);
      row.keyElement.style.borderColor = '#27ae60';
      row.keyElement.style.background = '#343';

      // Update input manager
      this.input.remapKey(action, row.binding.keys);
    }

    this.listeningForKey = null;
    window.removeEventListener('keydown', this.escapeHandler);

    playUISound('confirm');

    // Reset style after delay
    setTimeout(() => {
      if (row) {
        row.keyElement.style.borderColor = '#555';
        row.keyElement.style.background = '#333';
      }
    }, 300);
  }

  private findConflicts(keyCode: string, excludeAction: ActionName): ActionName[] {
    const conflicts: ActionName[] = [];
    for (const [action, row] of this.bindings.entries()) {
      if (action !== excludeAction && row.binding.keys.includes(keyCode)) {
        conflicts.push(action);
      }
    }
    return conflicts;
  }

  private resetToDefault(): void {
    this.input.resetToDefaults();
    this.bindings.clear();
    
    // Rebuild UI
    this.container.remove();
    this.container = this.createContainer();
    document.body.appendChild(this.container);
    
    if (this.visible) {
      this.container.style.display = 'flex';
    }

    playUISound('confirm');
  }

  private handleEscape(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      this.hide();
    }
  }

  private updateGamepadStatus(element: HTMLElement): void {
    const connected = this.input.isGamepadConnected();
    const info = this.input.getGamepadInfo();
    
    if (connected && info) {
      element.textContent = `🎮 ${info}`;
      element.style.color = '#2ecc71';
    } else {
      element.textContent = 'No gamepad connected';
      element.style.color = '#666';
    }
  }

  show(): void {
    this.visible = true;
    this.container.style.display = 'flex';
    
    // Update gamepad status
    const status = this.container.querySelector('#gamepad-status');
    if (status) {
      this.updateGamepadStatus(status as HTMLElement);
    }

    playUISound('open');
  }

  hide(): void {
    this.visible = false;
    this.container.style.display = 'none';
    
    if (this.listeningForKey) {
      this.cancelListening();
    }

    playUISound('close');
  }

  isVisible(): boolean {
    return this.visible;
  }

  destroy(): void {
    this.container.remove();
  }
}

// Singleton instance
let menuInstance: KeyBindingMenu | null = null;

export function getKeyBindingMenu(): KeyBindingMenu {
  if (!menuInstance) {
    menuInstance = new KeyBindingMenu();
  }
  return menuInstance;
}

export function showKeyBindingMenu(): void {
  getKeyBindingMenu().show();
}

export function hideKeyBindingMenu(): void {
  getKeyBindingMenu().hide();
}

export function destroyKeyBindingMenu(): void {
  menuInstance?.destroy();
  menuInstance = null;
}
