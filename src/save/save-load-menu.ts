/**
 * Save/Load Menu
 * 
 * UI for managing save slots with import/export functionality.
 */

import { GameWorld } from '../core/ecs/world';
import { loadGame, saveGame, deleteSave, importSave, getSaveInfo, applySaveData } from './save-manager';
import { playUISound } from '../audio';

interface SaveLoadMenuConfig {
  container: HTMLElement;
  world: GameWorld;
  currentArea: string;
}

const SAVE_LOAD_TOAST_STYLE_ID = 'save-load-menu-toast-style';

export class SaveLoadMenu {
  private container: HTMLElement;
  private config: SaveLoadMenuConfig;
  private mode: 'save' | 'load' = 'save';
  private isVisible: boolean = false;
  private onCloseCallback?: () => void;

  private elements: {
    overlay?: HTMLElement;
    title?: HTMLElement;
    slotsContainer?: HTMLElement;
    backButton?: HTMLElement;
    importButton?: HTMLButtonElement;
  } = {};

  constructor(config: SaveLoadMenuConfig) {
    this.container = config.container;
    this.config = config;
    this.createUI();
  }

  private createUI(): void {
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'save-load-menu-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      display: none;
      flex-direction: column;
      z-index: 4100;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      align-items: center;
      padding: 20px 40px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    `;

    this.elements.title = document.createElement('h2');
    this.elements.title.style.cssText = `
      font-size: 24px;
      color: #ffd700;
      margin: 0;
      font-weight: bold;
      letter-spacing: 2px;
    `;

    this.elements.backButton = document.createElement('button');
    this.elements.backButton.textContent = '← Back';
    this.elements.backButton.style.cssText = `
      margin-left: auto;
      padding: 10px 20px;
      background: transparent;
      border: 1px solid #4a4a6a;
      border-radius: 4px;
      color: #fff;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s;
    `;
    this.elements.backButton.onmouseenter = () => {
      this.elements.backButton!.style.borderColor = '#ffd700';
      this.elements.backButton!.style.color = '#ffd700';
    };
    this.elements.backButton.onmouseleave = () => {
      this.elements.backButton!.style.borderColor = '#4a4a6a';
      this.elements.backButton!.style.color = '#fff';
    };
    this.elements.backButton.onclick = () => {
      playUISound('cancel');
      this.hide();
    };

    header.appendChild(this.elements.title);
    header.appendChild(this.elements.backButton);

    // Import button
    const importBtn = document.createElement('button');
    importBtn.textContent = '📥 Import';
    importBtn.style.cssText = `
      margin-left: 15px;
      padding: 10px 20px;
      background: #2a2a3a;
      border: 1px solid #4a4a6a;
      border-radius: 4px;
      color: #fff;
      cursor: pointer;
      font-size: 14px;
    `;
    importBtn.onclick = () => this.showImportDialog();
    this.elements.importButton = importBtn;
    header.appendChild(importBtn);

    // Slots container
    this.elements.slotsContainer = document.createElement('div');
    this.elements.slotsContainer.style.cssText = `
      flex: 1;
      padding: 30px 40px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
      max-width: 1000px;
      margin: 0 auto;
      width: 100%;
    `;

    // Assemble
    this.elements.overlay.appendChild(header);
    this.elements.overlay.appendChild(this.elements.slotsContainer);
    this.container.appendChild(this.elements.overlay);

    // Keyboard handler
    document.addEventListener('keydown', this.handleKeyDown);
    this.setMode(this.mode);
  }

  private refreshSlots(): void {
    if (!this.elements.slotsContainer) return;
    this.elements.slotsContainer.innerHTML = '';

    // Slot 0 = Auto-save, 1-3 = Manual
    const slots = [
      { num: 0, name: 'Auto-Save', desc: 'Saved automatically at key moments' },
      { num: 1, name: 'Save Slot 1', desc: 'Manual save' },
      { num: 2, name: 'Save Slot 2', desc: 'Manual save' },
      { num: 3, name: 'Save Slot 3', desc: 'Manual save' },
    ];

    slots.forEach(slot => {
      const metadata = getSaveInfo(slot.num);
      const hasData = metadata.exists;

      const card = document.createElement('div');
      card.style.cssText = `
        padding: 20px;
        background: ${hasData ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.02)'};
        border: 2px solid ${hasData ? '#4a4a6a' : '#333'};
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s;
        display: flex;
        flex-direction: column;
      `;

      if (hasData) {
        card.onmouseenter = () => {
          card.style.borderColor = '#ffd700';
          card.style.background = 'rgba(255, 215, 0, 0.1)';
        };
        card.onmouseleave = () => {
          card.style.borderColor = '#4a4a6a';
          card.style.background = 'rgba(255, 255, 255, 0.05)';
        };
      }

      // Slot header
      const header = document.createElement('div');
      header.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
      `;

      const slotName = document.createElement('span');
      slotName.textContent = slot.name;
      slotName.style.cssText = `
        font-weight: bold;
        font-size: 16px;
        color: ${slot.num === 0 ? '#ffd700' : '#fff'};
      `;

      const date = document.createElement('span');
      date.textContent = metadata?.timestamp 
        ? new Date(metadata.timestamp).toLocaleDateString()
        : '';
      date.style.cssText = 'color: #666; font-size: 12px;';

      header.appendChild(slotName);
      header.appendChild(date);
      card.appendChild(header);

      if (hasData && metadata) {
        // Save details
        const details = document.createElement('div');
        details.style.cssText = `
          flex: 1;
          color: #888;
          font-size: 13px;
          line-height: 1.6;
        `;
        const timestamp = metadata.timestamp || Date.now();
        details.innerHTML = `
          <div>Level ${metadata.level || '?'} • ${metadata.area || 'Unknown'}</div>
          <div style="color: #666; margin-top: 5px;">${new Date(timestamp).toLocaleString()}</div>
        `;
        card.appendChild(details);

        // Action buttons
        const actions = document.createElement('div');
        actions.style.cssText = `
          display: flex;
          gap: 10px;
          margin-top: 15px;
        `;

        if (this.mode === 'load') {
          const loadBtn = document.createElement('button');
          loadBtn.textContent = 'Load';
          loadBtn.style.cssText = `
            flex: 1;
            padding: 10px;
            background: #2a5a2a;
            border: 1px solid #4a8a4a;
            border-radius: 4px;
            color: #4aff4a;
            cursor: pointer;
            font-size: 14px;
          `;
          loadBtn.onclick = (e) => {
            e.stopPropagation();
            this.loadSlot(slot.num);
          };
          actions.appendChild(loadBtn);
        } else {
          const saveBtn = document.createElement('button');
          saveBtn.textContent = 'Overwrite';
          saveBtn.style.cssText = `
            flex: 1;
            padding: 10px;
            background: #5a5a2a;
            border: 1px solid #8a8a4a;
            border-radius: 4px;
            color: #ffff4a;
            cursor: pointer;
            font-size: 14px;
          `;
          saveBtn.onclick = (e) => {
            e.stopPropagation();
            this.saveToSlot(slot.num);
          };
          actions.appendChild(saveBtn);
        }

        // Export button
        const exportBtn = document.createElement('button');
        exportBtn.textContent = '📤';
        exportBtn.title = 'Export';
        exportBtn.style.cssText = `
          padding: 10px 15px;
          background: #2a2a3a;
          border: 1px solid #4a4a6a;
          border-radius: 4px;
          color: #fff;
          cursor: pointer;
        `;
        exportBtn.onclick = (e) => {
          e.stopPropagation();
          this.exportSlot(slot.num);
        };
        actions.appendChild(exportBtn);

        // Delete button
        if (slot.num !== 0) {
          const deleteBtn = document.createElement('button');
          deleteBtn.textContent = '🗑️';
          deleteBtn.title = 'Delete';
          deleteBtn.style.cssText = `
            padding: 10px 15px;
            background: #3a1a1a;
            border: 1px solid #5a2a2a;
            border-radius: 4px;
            color: #ff4a4a;
            cursor: pointer;
          `;
          deleteBtn.onclick = (e) => {
            e.stopPropagation();
            this.deleteSlot(slot.num);
          };
          actions.appendChild(deleteBtn);
        }

        card.appendChild(actions);
      } else {
        // Empty slot
        const empty = document.createElement('div');
        empty.style.cssText = `
          flex: 1;
          color: #555;
          font-size: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        `;
        empty.textContent = 'Empty Slot';
        card.appendChild(empty);

        if (this.mode === 'save') {
          const newBtn = document.createElement('button');
          newBtn.textContent = 'Create New Save';
          newBtn.style.cssText = `
            padding: 12px;
            background: #2a5a2a;
            border: 1px solid #4a8a4a;
            border-radius: 4px;
            color: #4aff4a;
            cursor: pointer;
            font-size: 14px;
            margin-top: 15px;
          `;
          newBtn.onclick = (e) => {
            e.stopPropagation();
            this.saveToSlot(slot.num);
          };
          card.appendChild(newBtn);
        }
      }

      this.elements.slotsContainer!.appendChild(card);
    });
  }

  private saveToSlot(slot: number): void {
    if (slot !== 0 && getSaveInfo(slot).exists) {
      const confirmed = confirm(`Overwrite save in Slot ${slot}?`);
      if (!confirmed) return;
    }

    try {
      saveGame(slot, this.config.world, this.config.currentArea);
      playUISound('confirm');
      this.refreshSlots();
      
      // Show success toast
      this.showToast('Game Saved!', '#4aff4a');
    } catch (e) {
      console.error('Failed to save:', e);
      this.showToast('Save Failed!', '#ff4a4a');
    }
  }

  private loadSlot(slot: number): void {
    const confirmed = confirm(`Load game from ${slot === 0 ? 'Auto-Save' : `Slot ${slot}`}?\nUnsaved progress will be lost.`);
    if (!confirmed) return;

    try {
      const saveData = loadGame(slot);
      if (saveData) {
        applySaveData(this.config.world, saveData);
        playUISound('confirm');
        this.hide();
        this.showToast('Game Loaded!', '#4aff4a');
      }
    } catch (e) {
      console.error('Failed to load:', e);
      this.showToast('Load Failed!', '#ff4a4a');
    }
  }

  private deleteSlot(slot: number): void {
    const confirmed = confirm(`Delete save in Slot ${slot}?\nThis cannot be undone.`);
    if (!confirmed) return;

    deleteSave(slot);
    playUISound('cancel');
    this.refreshSlots();
  }

  private exportSlot(slot: number): void {
    const saveData = loadGame(slot);
    if (!saveData) return;

    const data = JSON.stringify(saveData, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `shattered-realms-save-${slot}-${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
    this.showToast('Save Exported!', '#4aff4a');
  }

  private showImportDialog(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        JSON.parse(text);
        
        // Find empty slot
        let targetSlot = -1;
        for (let i = 1; i <= 3; i++) {
          if (!getSaveInfo(i).exists) {
            targetSlot = i;
            break;
          }
        }

        if (targetSlot === -1) {
          const overwrite = confirm('All slots full. Overwrite Slot 1?');
          if (overwrite) targetSlot = 1;
        }

        if (targetSlot !== -1) {
          const success = importSave(text, targetSlot);
          if (success) {
            this.refreshSlots();
            this.showToast('Save Imported!', '#4aff4a');
          } else {
            this.showToast('Import Failed!', '#ff4a4a');
          }
        }
      } catch (e) {
        console.error('Import failed:', e);
        this.showToast('Import Failed!', '#ff4a4a');
      }
    };
    input.click();
  }

  private ensureToastStyle(): void {
    if (document.getElementById(SAVE_LOAD_TOAST_STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = SAVE_LOAD_TOAST_STYLE_ID;
    style.textContent = `
      @keyframes toastIn {
        from { opacity: 0; transform: translateX(-50%) translateY(20px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
    `;
    document.head.appendChild(style);
  }

  private showToast(message: string, color: string): void {
    this.ensureToastStyle();

    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      padding: 12px 24px;
      background: rgba(0, 0, 0, 0.9);
      border: 1px solid ${color};
      border-radius: 4px;
      color: ${color};
      font-size: 14px;
      z-index: 5000;
      animation: toastIn 0.3s ease;
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.isVisible) return;
    if (e.key === 'Escape') {
      playUISound('cancel');
      this.hide();
    }
  };

  /**
   * Set save/load mode
   */
  setMode(mode: 'save' | 'load'): void {
    this.mode = mode;
    if (this.elements.title) {
      this.elements.title.textContent = mode === 'save' ? 'SAVE GAME' : 'LOAD GAME';
    }
    if (this.elements.importButton) {
      this.elements.importButton.style.display = mode === 'load' ? 'inline-flex' : 'none';
    }
  }

  /**
   * Update area used for newly created saves
   */
  setCurrentArea(area: string): void {
    this.config.currentArea = area;
  }

  /**
   * Update world reference used by save/load operations
   */
  setWorld(world: GameWorld): void {
    this.config.world = world;
  }

  /**
   * Set callback for when menu closes
   */
  setOnClose(callback: () => void): void {
    this.onCloseCallback = callback;
  }

  /**
   * Show the menu
   */
  show(): void {
    if (!this.elements.overlay) return;
    
    this.isVisible = true;
    this.elements.overlay.style.display = 'flex';
    requestAnimationFrame(() => {
      this.elements.overlay!.style.opacity = '1';
    });

    this.refreshSlots();
  }

  /**
   * Hide the menu
   */
  hide(): void {
    if (!this.elements.overlay) return;
    
    this.isVisible = false;
    this.elements.overlay.style.opacity = '0';
    setTimeout(() => {
      this.elements.overlay!.style.display = 'none';
    }, 300);

    this.onCloseCallback?.();
  }

  /**
   * Check if menu is open
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Destroy the menu
   */
  destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    if (this.elements.overlay && this.elements.overlay.parentElement === this.container) {
      this.container.removeChild(this.elements.overlay);
    }
  }
}
