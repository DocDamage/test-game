/**
 * Inventory Screen UI
 * 
 * Grid-based inventory with equipment slots, item tooltips,
 and drag-drop support for organization.
 */

import { GameWorld } from '../core/ecs/world';
import { Inventory, MAX_INVENTORY_SLOTS } from '../core/ecs/components/inventory';
import { EquipmentSlot } from '../core/ecs/components/equipment';
import { Player } from '../core/ecs/components/player';
import { 
  getInventoryItems, 
  getEquippedItems, 
  equipFromInventory, 
  unequipToInventory,
  useConsumable,
  dropItem,
  InventoryItem,
  EquippedItem,
} from '../inventory/inventory-manager';
import { ItemType, AnyItem } from '../data/items';
import { getRarityColor } from '../data/shops';
import { playUISound } from '../audio';

interface InventoryScreenConfig {
  container: HTMLElement;
  world: GameWorld;
  playerId: number;
}

export class InventoryScreen {
  private container: HTMLElement;
  private config: InventoryScreenConfig;
  private isVisible: boolean = false;

  private elements: {
    overlay?: HTMLElement;
    equipmentPanel?: HTMLElement;
    inventoryGrid?: HTMLElement;
    itemDetails?: HTMLElement;
    goldDisplay?: HTMLElement;
    weightDisplay?: HTMLElement;
    categoryFilter?: HTMLElement;
    closeButton?: HTMLElement;
  } = {};

  constructor(config: InventoryScreenConfig) {
    this.container = config.container;
    this.config = config;
    this.createUI();
  }

  private createUI(): void {
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'inventory-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      display: none;
      z-index: 3000;
      font-family: 'Courier New', monospace;
      padding: 30px;
      box-sizing: border-box;
    `;

    // Main layout
    const layout = document.createElement('div');
    layout.style.cssText = `
      display: grid;
      grid-template-columns: 280px 1fr 300px;
      gap: 20px;
      height: 100%;
      max-width: 1400px;
      margin: 0 auto;
    `;

    // Left panel - Equipment
    this.elements.equipmentPanel = document.createElement('div');
    this.elements.equipmentPanel.style.cssText = `
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      padding: 20px;
      display: flex;
      flex-direction: column;
    `;
    this.renderEquipmentPanel();

    // Center panel - Inventory grid
    const centerPanel = document.createElement('div');
    centerPanel.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 15px;
    `;

    // Header with gold and filter
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
    `;

    this.elements.goldDisplay = document.createElement('div');
    this.elements.goldDisplay.style.cssText = `
      color: #ffd700;
      font-size: 20px;
      font-weight: bold;
    `;

    this.elements.weightDisplay = document.createElement('div');
    this.elements.weightDisplay.style.cssText = `
      color: #888;
      font-size: 14px;
    `;

    this.elements.closeButton = document.createElement('button');
    this.elements.closeButton.textContent = '✕';
    this.elements.closeButton.style.cssText = `
      padding: 8px 12px;
      background: transparent;
      border: 1px solid #666;
      border-radius: 4px;
      color: #fff;
      cursor: pointer;
      font-size: 16px;
    `;
    this.elements.closeButton.onclick = () => this.hide();

    header.appendChild(this.elements.goldDisplay);
    header.appendChild(this.elements.weightDisplay);
    header.appendChild(this.elements.closeButton);

    // Category filter
    this.elements.categoryFilter = document.createElement('div');
    this.elements.categoryFilter.style.cssText = `
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    `;

    const categories = [
      { id: 'all', label: 'All', icon: '📦' },
      { id: ItemType.Weapon, label: 'Weapons', icon: '⚔️' },
      { id: ItemType.Armor, label: 'Armor', icon: '🛡️' },
      { id: ItemType.Consumable, label: 'Items', icon: '🧪' },
      { id: ItemType.Material, label: 'Materials', icon: '📜' },
    ];

    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.innerHTML = `${cat.icon} ${cat.label}`;
      btn.style.cssText = `
        padding: 8px 16px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid #444;
        border-radius: 4px;
        color: #fff;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.2s;
      `;
      btn.onmouseenter = () => {
        btn.style.background = 'rgba(255, 215, 0, 0.2)';
        btn.style.borderColor = '#ffd700';
      };
      btn.onmouseleave = () => {
        btn.style.background = 'rgba(255, 255, 255, 0.1)';
        btn.style.borderColor = '#444';
      };
      btn.onclick = () => {
        playUISound('click');
        this.refreshInventory(cat.id);
      };
      this.elements.categoryFilter!.appendChild(btn);
    });

    // Inventory grid
    this.elements.inventoryGrid = document.createElement('div');
    this.elements.inventoryGrid.style.cssText = `
      flex: 1;
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      grid-template-rows: repeat(6, 1fr);
      gap: 8px;
      padding: 15px;
      background: rgba(255, 255, 255, 0.03);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      overflow-y: auto;
    `;

    centerPanel.appendChild(header);
    centerPanel.appendChild(this.elements.categoryFilter);
    centerPanel.appendChild(this.elements.inventoryGrid);

    // Right panel - Item details
    this.elements.itemDetails = document.createElement('div');
    this.elements.itemDetails.style.cssText = `
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      padding: 20px;
    `;
    this.renderEmptyDetails();

    layout.appendChild(this.elements.equipmentPanel);
    layout.appendChild(centerPanel);
    layout.appendChild(this.elements.itemDetails);

    this.elements.overlay.appendChild(layout);
    this.container.appendChild(this.elements.overlay);

    // Keyboard handler
    document.addEventListener('keydown', this.handleKeyDown);
  }

  private renderEquipmentPanel(): void {
    const panel = this.elements.equipmentPanel!;
    panel.innerHTML = '';

    const title = document.createElement('h3');
    title.textContent = 'EQUIPMENT';
    title.style.cssText = `
      color: #ffd700;
      margin: 0 0 20px 0;
      font-size: 18px;
      text-align: center;
      letter-spacing: 2px;
    `;
    panel.appendChild(title);

    const slots = [
      { slot: EquipmentSlot.Weapon, icon: '⚔️', label: 'Weapon' },
      { slot: EquipmentSlot.Armor, icon: '🛡️', label: 'Armor' },
      { slot: EquipmentSlot.Helmet, icon: '⛑️', label: 'Helmet' },
      { slot: EquipmentSlot.Accessory1, icon: '💍', label: 'Accessory' },
      { slot: EquipmentSlot.Accessory2, icon: '💍', label: 'Accessory' },
    ];

    const equipped = getEquippedItems(this.config.playerId);
    const equippedMap = new Map(equipped.map(e => [e.slot, e]));

    slots.forEach(({ slot, icon, label }) => {
      const slotEl = document.createElement('div');
      slotEl.style.cssText = `
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        background: rgba(0, 0, 0, 0.3);
        border: 1px solid #444;
        border-radius: 6px;
        margin-bottom: 10px;
        cursor: pointer;
        transition: all 0.2s;
      `;

      const equippedItem = equippedMap.get(slot);

      if (equippedItem) {
        const rarityColor = getRarityColor(equippedItem.item.rarity);
        slotEl.innerHTML = `
          <span style="font-size: 24px;">${icon}</span>
          <div style="flex: 1; overflow: hidden;">
            <div style="color: ${rarityColor}; font-weight: bold; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${equippedItem.item.name}
            </div>
            <div style="color: #666; font-size: 11px;">${label}</div>
          </div>
        `;
        slotEl.onmouseenter = () => {
          slotEl.style.borderColor = rarityColor;
          slotEl.style.background = 'rgba(255, 215, 0, 0.1)';
        };
        slotEl.onmouseleave = () => {
          slotEl.style.borderColor = '#444';
          slotEl.style.background = 'rgba(0, 0, 0, 0.3)';
        };
        slotEl.onclick = () => this.selectEquippedItem(equippedItem);
      } else {
        slotEl.innerHTML = `
          <span style="font-size: 24px; opacity: 0.3;">${icon}</span>
          <div style="flex: 1;">
            <div style="color: #555; font-size: 14px;">Empty</div>
            <div style="color: #444; font-size: 11px;">${label}</div>
          </div>
        `;
        slotEl.style.opacity = '0.7';
      }

      panel.appendChild(slotEl);
    });

    // Stats summary
    const statsTitle = document.createElement('h4');
    statsTitle.textContent = 'STATS';
    statsTitle.style.cssText = `
      color: #888;
      margin: 20px 0 10px 0;
      font-size: 14px;
      text-align: center;
    `;
    panel.appendChild(statsTitle);

    const statsBox = document.createElement('div');
    statsBox.style.cssText = `
      background: rgba(0, 0, 0, 0.3);
      border-radius: 6px;
      padding: 12px;
      font-size: 13px;
      color: #aaa;
    `;
    statsBox.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <span>Attack:</span> <span style="color: #ff6666;">+0</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <span>Defense:</span> <span style="color: #6666ff;">+0</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <span>M.Attack:</span> <span style="color: #ff66ff;">+0</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span>M.Defense:</span> <span style="color: #66ffff;">+0</span>
      </div>
    `;
    panel.appendChild(statsBox);
  }

  private refreshInventory(filter: string = 'all'): void {
    const grid = this.elements.inventoryGrid!;
    grid.innerHTML = '';

    const items = getInventoryItems(this.config.playerId);
    const filtered = filter === 'all' 
      ? items 
      : items.filter(i => i.item.type === filter);

    // Create grid slots
    for (let i = 0; i < MAX_INVENTORY_SLOTS; i++) {
      const slotEl = document.createElement('div');
      slotEl.style.cssText = `
        aspect-ratio: 1;
        background: rgba(0, 0, 0, 0.4);
        border: 1px solid #444;
        border-radius: 6px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        position: relative;
        transition: all 0.15s;
      `;
      slotEl.dataset.slot = String(i);

      const item = filtered.find(it => it.slot === i);

      if (item) {
        const rarityColor = getRarityColor(item.item.rarity);
        slotEl.innerHTML = `
          <span style="font-size: 24px; margin-bottom: 2px;">📦</span>
          ${item.count > 1 ? `<span style="position: absolute; bottom: 2px; right: 4px; font-size: 11px; color: #fff; font-weight: bold;">${item.count}</span>` : ''}
        `;
        slotEl.style.borderColor = rarityColor;
        slotEl.onmouseenter = () => {
          slotEl.style.transform = 'scale(1.05)';
          slotEl.style.boxShadow = `0 0 10px ${rarityColor}40`;
        };
        slotEl.onmouseleave = () => {
          slotEl.style.transform = 'scale(1)';
          slotEl.style.boxShadow = 'none';
        };
        slotEl.onclick = () => this.selectInventoryItem(item);
        slotEl.ondblclick = () => this.useItem(item);
      } else {
        slotEl.style.opacity = '0.5';
      }

      grid.appendChild(slotEl);
    }

    // Update gold display
    const gold = Player.gold[this.config.playerId] || 0;
    this.elements.goldDisplay!.textContent = `${gold}G`;

    // Update weight (placeholder)
    const usedSlots = Inventory.itemSlots[this.config.playerId];
    this.elements.weightDisplay!.textContent = `${usedSlots}/${MAX_INVENTORY_SLOTS} slots`;
  }

  private selectInventoryItem(item: InventoryItem): void {
    playUISound('click');
    this.renderItemDetails(item.item, item.count, 'inventory', item.slot);
  }

  private selectEquippedItem(item: EquippedItem): void {
    playUISound('click');
    this.renderItemDetails(item.item, 1, 'equipped', item.slot);
  }

  private renderItemDetails(item: AnyItem, count: number, source: 'inventory' | 'equipped', slot: number): void {
    const rarityColor = getRarityColor(item.rarity);
    const isEquippable = [ItemType.Weapon, ItemType.Armor, ItemType.Helmet, ItemType.Accessory].includes(item.type);
    const isConsumable = item.type === ItemType.Consumable;

    this.elements.itemDetails!.innerHTML = `
      <div style="text-align: center; margin-bottom: 20px;">
        <div style="font-size: 64px; margin-bottom: 10px;">📦</div>
        <div style="color: ${rarityColor}; font-size: 18px; font-weight: bold; margin-bottom: 5px;">${item.name}</div>
        <div style="color: #666; font-size: 12px; text-transform: uppercase;">${item.rarity} ${item.type}</div>
        ${count > 1 ? `<div style="color: #888; margin-top: 5px;">Quantity: ${count}</div>` : ''}
      </div>

      <div style="background: rgba(0, 0, 0, 0.3); border-radius: 6px; padding: 15px; margin-bottom: 20px;">
        <div style="color: #aaa; font-size: 13px; line-height: 1.6; margin-bottom: 15px;">
          ${item.description}
        </div>
        ${this.renderItemStats(item)}
      </div>

      <div style="display: flex; flex-direction: column; gap: 8px;">
        ${source === 'inventory' ? `
          ${isEquippable ? `
            <button id="btn-equip" style="padding: 12px; background: #2a4a2a; border: 1px solid #4a8a4a; border-radius: 4px; color: #4aff4a; font-weight: bold; cursor: pointer;">
              ⚔️ EQUIP
            </button>
          ` : ''}
          ${isConsumable ? `
            <button id="btn-use" style="padding: 12px; background: #4a4a2a; border: 1px solid #8a8a4a; border-radius: 4px; color: #ffff4a; font-weight: bold; cursor: pointer;">
              🧪 USE
            </button>
          ` : ''}
          <button id="btn-drop" style="padding: 12px; background: #4a2a2a; border: 1px solid #8a4a4a; border-radius: 4px; color: #ff4a4a; font-weight: bold; cursor: pointer;">
            🗑️ DROP
          </button>
        ` : `
          <button id="btn-unequip" style="padding: 12px; background: #4a4a2a; border: 1px solid #8a8a4a; border-radius: 4px; color: #ffff4a; font-weight: bold; cursor: pointer;">
            ↩️ UNEQUIP
          </button>
        `}
        <button id="btn-close" style="padding: 12px; background: #333; border: 1px solid #555; border-radius: 4px; color: #888; cursor: pointer;">
          CLOSE
        </button>
      </div>
    `;

    // Bind buttons
    const bindBtn = (id: string, handler: () => void) => {
      const btn = this.elements.itemDetails!.querySelector(`#${id}`);
      btn?.addEventListener('click', handler);
    };

    bindBtn('btn-close', () => this.renderEmptyDetails());
    bindBtn('btn-equip', () => {
      equipFromInventory(this.config.world, this.config.playerId, slot);
      this.refreshInventory();
      this.renderEquipmentPanel();
      this.renderEmptyDetails();
    });
    bindBtn('btn-unequip', () => {
      unequipToInventory(this.config.world, this.config.playerId, slot as EquipmentSlot);
      this.refreshInventory();
      this.renderEquipmentPanel();
      this.renderEmptyDetails();
    });
    bindBtn('btn-use', () => {
      useConsumable(this.config.world, this.config.playerId, slot);
      this.refreshInventory();
      this.renderEmptyDetails();
    });
    bindBtn('btn-drop', () => {
      if (confirm(`Drop ${item.name}?`)) {
        dropItem(this.config.world, this.config.playerId, slot);
        this.refreshInventory();
        this.renderEmptyDetails();
      }
    });
  }

  private renderItemStats(item: AnyItem): string {
    const stats: string[] = [];

    if ('damage' in item) {
      stats.push(`<div style="display: flex; justify-content: space-between; color: #ff6666;"><span>Damage:</span><span>${item.damage}</span></div>`);
    }
    if ('defense' in item) {
      stats.push(`<div style="display: flex; justify-content: space-between; color: #6666ff;"><span>Defense:</span><span>${item.defense}</span></div>`);
    }
    if ('magicDefense' in item) {
      stats.push(`<div style="display: flex; justify-content: space-between; color: #66ffff;"><span>M.Def:</span><span>${item.magicDefense}</span></div>`);
    }
    if ('effect' in item && item.effect) {
      stats.push(`<div style="color: #66ff66; font-size: 12px; margin-top: 8px;">Effect: ${item.effect.type}</div>`);
    }
    if ('specialEffect' in item && item.specialEffect) {
      stats.push(`<div style="color: #ffaa44; font-size: 12px; margin-top: 5px;">✨ ${item.specialEffect}</div>`);
    }

    if (stats.length === 0) return '';

    return `<div style="border-top: 1px solid #444; padding-top: 10px; margin-top: 10px;">${stats.join('')}</div>`;
  }

  private renderEmptyDetails(): void {
    this.elements.itemDetails!.innerHTML = `
      <div style="color: #555; text-align: center; padding: 60px 20px;">
        <div style="font-size: 48px; margin-bottom: 15px;">📦</div>
        <div>Select an item to view details</div>
      </div>
    `;

  }

  private useItem(item: InventoryItem): void {
    if (item.item.type === ItemType.Consumable) {
      useConsumable(this.config.world, this.config.playerId, item.slot);
      this.refreshInventory();
    } else if ([ItemType.Weapon, ItemType.Armor, ItemType.Helmet, ItemType.Accessory].includes(item.item.type)) {
      equipFromInventory(this.config.world, this.config.playerId, item.slot);
      this.refreshInventory();
      this.renderEquipmentPanel();
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.isVisible) return;
    if (e.key === 'Escape' || e.key === 'i' || e.key === 'I') {
      playUISound('cancel');
      this.hide();
    }
  };

  /**
   * Show inventory screen
   */
  show(): void {
    this.isVisible = true;
    this.elements.overlay!.style.display = 'block';
    this.refreshInventory();
    this.renderEquipmentPanel();
  }

  /**
   * Hide inventory screen
   */
  hide(): void {
    this.isVisible = false;
    this.elements.overlay!.style.display = 'none';
  }

  /**
   * Toggle visibility
   */
  toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * Check if visible
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Destroy the screen
   */
  destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    if (this.elements.overlay) {
      this.container.removeChild(this.elements.overlay);
    }
  }
}

// Singleton instance
let inventoryScreen: InventoryScreen | null = null;

export function createInventoryScreen(config: InventoryScreenConfig): InventoryScreen {
  if (!inventoryScreen) {
    inventoryScreen = new InventoryScreen(config);
  }
  return inventoryScreen;
}

export function getInventoryScreen(): InventoryScreen | null {
  return inventoryScreen;
}

export function destroyInventoryScreen(): void {
  if (inventoryScreen) {
    inventoryScreen.destroy();
    inventoryScreen = null;
  }
}
