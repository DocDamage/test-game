/**
 * Pause Menu
 * 
 * In-game pause menu with Resume, Save, Load, Settings, and Quit options.
 * Blurred background effect and smooth transitions.
 */

import { SaveLoadMenu } from '../save/save-load-menu';
import { GameWorld } from '../core/ecs/world';
import { playUISound, pauseBGM, resumeBGM } from '../audio';
import { getPlayerEntity } from '../maps/area-manager';

const PAUSE_MENU_STYLE_ID = 'pause-menu-style';

interface PauseMenuConfig {
  container: HTMLElement;
  world: GameWorld;
  currentArea: string;
  onResume: () => void;
  onSave: () => void;
  onLoad: () => void;
  onOpenSettings: () => void;
  onQuitToMenu: () => void;
}

export class PauseMenu {
  private container: HTMLElement;
  private config: PauseMenuConfig;
  private isPaused: boolean = false;
  private selectedIndex: number = 0;
  private saveLoadMenu?: SaveLoadMenu;

  private elements: {
    overlay?: HTMLElement;
    menuContainer?: HTMLElement;
    menuItems: HTMLElement[];
    statusDisplay?: HTMLElement;
    pauseText?: HTMLElement;
  } = { menuItems: [] };

  private menuItems: Array<{ id: string; label: string; shortcut?: string; action: () => void }> = [];

  constructor(config: PauseMenuConfig) {
    this.container = config.container;
    this.config = config;
    this.createUI();
    this.setupMenuItems();
  }

  private createUI(): void {
    // Main overlay with blur
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'pause-menu-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(5px);
      display: none;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 4000;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;

    // "PAUSED" text
    this.elements.pauseText = document.createElement('div');
    this.elements.pauseText.textContent = 'PAUSED';
    this.elements.pauseText.style.cssText = `
      font-size: 48px;
      font-weight: bold;
      color: #fff;
      letter-spacing: 8px;
      margin-bottom: 40px;
      text-shadow: 0 0 30px rgba(255, 255, 255, 0.3);
      animation: pulse 2s ease-in-out infinite;
    `;

    if (!document.getElementById(PAUSE_MENU_STYLE_ID)) {
      const style = document.createElement('style');
      style.id = PAUSE_MENU_STYLE_ID;
      style.textContent = `
        @keyframes pulse {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 1; }
        }
      `;
      document.head.appendChild(style);
    }

    // Menu container
    this.elements.menuContainer = document.createElement('div');
    this.elements.menuContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 280px;
      background: rgba(20, 20, 30, 0.95);
      padding: 30px 40px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.1);
    `;

    // Status display (area, level, etc)
    this.elements.statusDisplay = document.createElement('div');
    this.elements.statusDisplay.style.cssText = `
      text-align: center;
      color: #888;
      font-size: 12px;
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      font-family: 'Courier New', monospace;
    `;

    // Assemble
    this.elements.overlay.appendChild(this.elements.pauseText);
    this.elements.overlay.appendChild(this.elements.menuContainer);
    this.elements.overlay.appendChild(this.elements.statusDisplay);
    this.container.appendChild(this.elements.overlay);

    // Keyboard handler
    document.addEventListener('keydown', this.handleKeyDown);
  }

  private setupMenuItems(): void {
    this.menuItems = [
      {
        id: 'resume',
        label: 'Resume Game',
        shortcut: 'ESC',
        action: () => this.resume(),
      },
      {
        id: 'save',
        label: 'Save Game',
        action: () => this.openSaveMenu(),
      },
      {
        id: 'load',
        label: 'Load Game',
        action: () => this.openLoadMenu(),
      },
      {
        id: 'settings',
        label: 'Settings',
        action: () => this.openSettings(),
      },
      {
        id: 'quit',
        label: 'Quit to Menu',
        action: () => this.quitToMenu(),
      },
    ];

    // Create menu elements
    this.menuItems.forEach((item, index) => {
      const el = document.createElement('button');
      el.className = 'pause-menu-item';
      el.style.cssText = this.getMenuItemStyle(index === this.selectedIndex);
      
      el.innerHTML = `
        <span>${item.label}</span>
        ${item.shortcut ? `<span style="color: #666; font-size: 12px;">${item.shortcut}</span>` : ''}
      `;

      el.onmouseenter = () => {
        this.selectedIndex = index;
        this.updateMenuDisplay();
        playUISound('hover');
      };

      el.onmouseleave = () => {
        el.style.background = 'transparent';
      };

      el.onclick = () => {
        playUISound('confirm');
        item.action();
      };

      this.elements.menuItems.push(el);
      this.elements.menuContainer?.appendChild(el);
    });

    // Initialize save/load menu (hidden initially)
    this.saveLoadMenu = new SaveLoadMenu({
      container: this.container,
      world: this.config.world,
      currentArea: this.config.currentArea,
    });
  }

  private getMenuItemStyle(selected: boolean): string {
    return `
      padding: 14px 20px;
      background: ${selected ? 'rgba(255, 215, 0, 0.1)' : 'transparent'};
      border: none;
      border-radius: 6px;
      color: ${selected ? '#ffd700' : '#fff'};
      font-size: 16px;
      font-family: 'Courier New', monospace;
      cursor: pointer;
      transition: all 0.15s;
      display: flex;
      justify-content: space-between;
      align-items: center;
      text-align: left;
    `;
  }

  private updateMenuDisplay(): void {
    this.elements.menuItems.forEach((el, index) => {
      el.style.cssText = this.getMenuItemStyle(index === this.selectedIndex);
    });

    // Update status
    const playerId = getPlayerEntity();
    if (playerId && this.elements.statusDisplay) {
      this.elements.statusDisplay.innerHTML = `
        <div style="color: #ffd700; margin-bottom: 5px;">Player</div>
        <div>Level ${playerId} • ${this.config.currentArea}</div>
      `;
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.isPaused) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.show();
      }
      return;
    }

    // If save/load menu is open, let it handle input
    if (this.saveLoadMenu?.isOpen()) return;

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        this.resume();
        break;

      case 'ArrowUp':
        e.preventDefault();
        this.selectedIndex = (this.selectedIndex - 1 + this.menuItems.length) % this.menuItems.length;
        this.updateMenuDisplay();
        playUISound('hover');
        break;

      case 'ArrowDown':
        e.preventDefault();
        this.selectedIndex = (this.selectedIndex + 1) % this.menuItems.length;
        this.updateMenuDisplay();
        playUISound('hover');
        break;

      case 'Enter':
        e.preventDefault();
        playUISound('confirm');
        this.menuItems[this.selectedIndex].action();
        break;
    }
  };

  private resume(): void {
    this.hide();
    this.config.onResume();
  }

  private openSaveMenu(): void {
    this.saveLoadMenu?.setMode('save');
    this.saveLoadMenu?.show();
    this.saveLoadMenu?.setOnClose(() => {
      this.updateMenuDisplay();
    });
  }

  private openLoadMenu(): void {
    this.saveLoadMenu?.setMode('load');
    this.saveLoadMenu?.show();
    this.saveLoadMenu?.setOnClose(() => {
      this.updateMenuDisplay();
    });
  }

  private openSettings(): void {
    this.config.onOpenSettings();
  }

  private quitToMenu(): void {
    if (confirm('Quit to main menu? Any unsaved progress will be lost.')) {
      playUISound('confirm');
      this.hide();
      this.config.onQuitToMenu();
    }
  }

  /**
   * Show pause menu
   */
  show(): void {
    if (!this.elements.overlay) return;
    
    this.isPaused = true;
    pauseBGM();
    
    this.elements.overlay.style.display = 'flex';
    requestAnimationFrame(() => {
      this.elements.overlay!.style.opacity = '1';
    });

    this.updateMenuDisplay();
    
    // Dispatch pause event
    window.dispatchEvent(new CustomEvent('game:pause'));
  }

  /**
   * Hide pause menu
   */
  hide(): void {
    if (!this.elements.overlay) return;
    
    this.isPaused = false;
    resumeBGM();
    
    this.elements.overlay.style.opacity = '0';
    setTimeout(() => {
      this.elements.overlay!.style.display = 'none';
    }, 300);

    // Dispatch resume event
    window.dispatchEvent(new CustomEvent('game:resume'));
  }

  /**
   * Toggle pause state
   */
  toggle(): void {
    if (this.isPaused) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * Check if game is paused
   */
  isOpen(): boolean {
    return this.isPaused;
  }

  /**
   * Update current area reference
   */
  setArea(area: string): void {
    this.config.currentArea = area;
    this.saveLoadMenu?.setCurrentArea(area);
    if (this.isPaused) this.updateMenuDisplay();
  }

  /**
   * Destroy the menu
   */
  destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    this.saveLoadMenu?.destroy();
    if (this.elements.overlay && this.elements.overlay.parentElement === this.container) {
      this.container.removeChild(this.elements.overlay);
    }
  }
}

/**
 * Quick pause overlay (for dialogs, etc.)
 */
export function showQuickPauseOverlay(container: HTMLElement, message: string, duration: number = 1500): void {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 3500;
    animation: fadeIn 0.3s ease;
  `;

  const text = document.createElement('div');
  text.textContent = message;
  text.style.cssText = `
    color: #fff;
    font-size: 24px;
    font-weight: bold;
    text-align: center;
    text-shadow: 0 0 20px rgba(0, 0, 0, 0.8);
  `;

  overlay.appendChild(text);
  container.appendChild(overlay);

  setTimeout(() => {
    overlay.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => overlay.remove(), 300);
  }, duration);
}
