/**
 * Shop UI
 * 
 * Interactive shop interface for buying and selling items.
 * Features category tabs, item details, and transaction handling.
 */

import { Shop, ShopItem, getShop, getShopBuyPrice, getShopSellPrice, refreshShopInventory, getRarityColor } from '../data/shops';
import { getItem, ItemType, AnyItem } from '../data/items';
import { playUISound } from '../audio';
import { Player } from '../core/ecs/components/player';
import { GameWorld } from '../core/ecs/world';
import { getInventoryItems, giveItem, takeItem } from '../inventory/inventory-manager';

interface ShopUIConfig {
  container: HTMLElement;
  world: GameWorld;
  playerId: number;
}

export class ShopUI {
  private container: HTMLElement;
  private config: ShopUIConfig;
  private currentShop?: Shop;
  private mode: 'buy' | 'sell' = 'buy';
  private selectedCategory: ItemType | 'all' = 'all';
  private playerGold: number = 0;
  private isVisible: boolean = false;

  private elements: {
    overlay?: HTMLElement;
    shopName?: HTMLElement;
    shopDescription?: HTMLElement;
    goldDisplay?: HTMLElement;
    modeTabs?: HTMLElement;
    categoryTabs?: HTMLElement;
    itemGrid?: HTMLElement;
    itemDetails?: HTMLElement;
    transactionPanel?: HTMLElement;
    closeButton?: HTMLElement;
  } = {};

  constructor(config: ShopUIConfig) {
    this.container = config.container;
    this.config = config;
    this.createUI();
  }

  private createUI(): void {
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'shop-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      display: none;
      flex-direction: column;
      z-index: 3000;
      font-family: 'Courier New', monospace;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      align-items: center;
      padding: 20px 30px;
      border-bottom: 2px solid #4a4a6a;
      background: linear-gradient(90deg, #1a1a2e 0%, #2a2a4e 100%);
    `;

    this.elements.shopName = document.createElement('h2');
    this.elements.shopName.style.cssText = `
      margin: 0;
      color: #ffd700;
      font-size: 24px;
      font-weight: bold;
    `;

    this.elements.shopDescription = document.createElement('p');
    this.elements.shopDescription.style.cssText = `
      margin: 0 0 0 20px;
      color: #888;
      font-size: 14px;
      font-style: italic;
    `;

    this.elements.goldDisplay = document.createElement('div');
    this.elements.goldDisplay.style.cssText = `
      margin-left: auto;
      padding: 10px 20px;
      background: rgba(255, 215, 0, 0.1);
      border: 1px solid #ffd700;
      border-radius: 4px;
      color: #ffd700;
      font-size: 18px;
      font-weight: bold;
    `;

    this.elements.closeButton = document.createElement('button');
    this.elements.closeButton.textContent = '✕';
    this.elements.closeButton.style.cssText = `
      margin-left: 20px;
      padding: 10px 15px;
      background: transparent;
      border: 1px solid #666;
      border-radius: 4px;
      color: #fff;
      cursor: pointer;
      font-size: 18px;
      transition: all 0.2s;
    `;
    this.elements.closeButton.onmouseenter = () => {
      this.elements.closeButton!.style.borderColor = '#ff4444';
      this.elements.closeButton!.style.color = '#ff4444';
    };
    this.elements.closeButton.onmouseleave = () => {
      this.elements.closeButton!.style.borderColor = '#666';
      this.elements.closeButton!.style.color = '#fff';
    };
    this.elements.closeButton.onclick = () => this.hide();

    header.appendChild(this.elements.shopName);
    header.appendChild(this.elements.shopDescription);
    header.appendChild(this.elements.goldDisplay);
    header.appendChild(this.elements.closeButton);

    // Mode tabs (Buy/Sell)
    this.elements.modeTabs = document.createElement('div');
    this.elements.modeTabs.style.cssText = `
      display: flex;
      padding: 15px 30px;
      gap: 10px;
      border-bottom: 1px solid #333;
    `;

    ['buy', 'sell'].forEach(mode => {
      const btn = document.createElement('button');
      btn.textContent = mode.toUpperCase();
      btn.style.cssText = this.getModeTabStyle(mode === this.mode);
      btn.onclick = () => {
        playUISound('click');
        this.mode = mode as 'buy' | 'sell';
        this.updateModeTabs();
        this.refreshItems();
      };
      btn.dataset.mode = mode;
      this.elements.modeTabs!.appendChild(btn);
    });

    // Category tabs
    this.elements.categoryTabs = document.createElement('div');
    this.elements.categoryTabs.style.cssText = `
      display: flex;
      padding: 10px 30px;
      gap: 5px;
      border-bottom: 1px solid #333;
      flex-wrap: wrap;
    `;

    const categories: Array<{ id: ItemType | 'all'; label: string }> = [
      { id: 'all', label: 'All' },
      { id: ItemType.Weapon, label: 'Weapons' },
      { id: ItemType.Armor, label: 'Armor' },
      { id: ItemType.Helmet, label: 'Helmets' },
      { id: ItemType.Accessory, label: 'Accessories' },
      { id: ItemType.Consumable, label: 'Consumables' },
      { id: ItemType.Material, label: 'Materials' },
    ];

    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.textContent = cat.label;
      btn.style.cssText = this.getCategoryTabStyle(cat.id === this.selectedCategory);
      btn.onclick = () => {
        playUISound('click');
        this.selectedCategory = cat.id;
        this.updateCategoryTabs();
        this.refreshItems();
      };
      btn.dataset.category = cat.id;
      this.elements.categoryTabs!.appendChild(btn);
    });

    // Main content area
    const content = document.createElement('div');
    content.style.cssText = `
      flex: 1;
      display: flex;
      padding: 20px 30px;
      gap: 20px;
      overflow: hidden;
    `;

    // Item grid
    this.elements.itemGrid = document.createElement('div');
    this.elements.itemGrid.style.cssText = `
      flex: 1;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 15px;
      overflow-y: auto;
      padding-right: 10px;
    `;

    // Right panel (details + transaction)
    const rightPanel = document.createElement('div');
    rightPanel.style.cssText = `
      width: 300px;
      display: flex;
      flex-direction: column;
      gap: 15px;
    `;

    // Item details
    this.elements.itemDetails = document.createElement('div');
    this.elements.itemDetails.style.cssText = `
      flex: 1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid #444;
      border-radius: 8px;
      padding: 20px;
      color: #fff;
    `;
    this.elements.itemDetails.innerHTML = '<div style="color: #666; text-align: center; margin-top: 50%;">Select an item</div>';

    rightPanel.appendChild(this.elements.itemDetails);

    content.appendChild(this.elements.itemGrid);
    content.appendChild(rightPanel);

    // Assemble
    this.elements.overlay.appendChild(header);
    this.elements.overlay.appendChild(this.elements.modeTabs);
    this.elements.overlay.appendChild(this.elements.categoryTabs);
    this.elements.overlay.appendChild(content);
    this.container.appendChild(this.elements.overlay);

    // Keyboard handler
    document.addEventListener('keydown', this.handleKeyDown);
  }

  private getModeTabStyle(active: boolean): string {
    return `
      padding: 12px 30px;
      background: ${active ? '#ffd700' : 'transparent'};
      border: 2px solid #ffd700;
      border-radius: 4px;
      color: ${active ? '#000' : '#ffd700'};
      font-weight: bold;
      cursor: pointer;
      transition: all 0.2s;
      font-size: 14px;
    `;
  }

  private getCategoryTabStyle(active: boolean): string {
    return `
      padding: 8px 16px;
      background: ${active ? '#4a4a6a' : 'transparent'};
      border: 1px solid ${active ? '#666' : '#444'};
      border-radius: 4px;
      color: ${active ? '#fff' : '#888'};
      cursor: pointer;
      transition: all 0.2s;
      font-size: 12px;
    `;
  }

  private updateModeTabs(): void {
    this.elements.modeTabs?.querySelectorAll('button').forEach(btn => {
      const isActive = btn.dataset.mode === this.mode;
      btn.style.cssText = this.getModeTabStyle(isActive);
    });
  }

  private updateCategoryTabs(): void {
    this.elements.categoryTabs?.querySelectorAll('button').forEach(btn => {
      const isActive = btn.dataset.category === this.selectedCategory;
      btn.style.cssText = this.getCategoryTabStyle(isActive);
    });
  }

  private refreshItems(): void {
    if (!this.currentShop) return;

    this.elements.itemGrid!.innerHTML = '';

    if (this.mode === 'buy') {
      this.renderBuyItems();
    } else {
      this.renderSellItems();
    }
  }

  private renderBuyItems(): void {
    if (!this.currentShop) return;

    const items = this.currentShop.inventory.items.filter(shopItem => {
      const item = getItem(shopItem.itemId);
      if (!item) return false;
      if (this.selectedCategory !== 'all' && item.type !== this.selectedCategory) return false;
      if (shopItem.stock === 0) return false;
      return true;
    });

    if (items.length === 0) {
      this.elements.itemGrid!.innerHTML = '<div style="color: #666; text-align: center; grid-column: 1/-1; padding: 40px;">No items available</div>';
      return;
    }

    items.forEach(shopItem => {
      const item = getItem(shopItem.itemId);
      if (!item) return;

      const price = getShopBuyPrice(this.currentShop!, item.value);
      const canAfford = this.playerGold >= price;
      const meetsLevel = !shopItem.levelRequirement || this.getPlayerLevel() >= shopItem.levelRequirement;

      const card = this.createItemCard(item, {
        price,
        stock: shopItem.stock,
        canAfford,
        meetsLevel,
        levelReq: shopItem.levelRequirement,
      });

      card.onclick = () => this.selectBuyItem(shopItem, item);
      this.elements.itemGrid!.appendChild(card);
    });
  }

  private renderSellItems(): void {
    // Get player inventory - this would need to be connected to actual inventory system
    // For now, showing placeholder
    const playerItems = this.getPlayerInventory();

    const filtered = playerItems.filter(invItem => {
      const item = getItem(invItem.itemId);
      if (!item) return false;
      if (this.selectedCategory !== 'all' && item.type !== this.selectedCategory) return false;
      return true;
    });

    if (filtered.length === 0) {
      this.elements.itemGrid!.innerHTML = '<div style="color: #666; text-align: center; grid-column: 1/-1; padding: 40px;">No items to sell</div>';
      return;
    }

    filtered.forEach(invItem => {
      const item = getItem(invItem.itemId);
      if (!item) return;

      const price = getShopSellPrice(this.currentShop!, item.value);
      const card = this.createItemCard(item, {
        price,
        stock: invItem.quantity,
        isSell: true,
      });

      card.onclick = () => this.selectSellItem(invItem, item);
      this.elements.itemGrid!.appendChild(card);
    });
  }

  private createItemCard(
    item: AnyItem,
    options: {
      price: number;
      stock: number;
      canAfford?: boolean;
      meetsLevel?: boolean;
      levelReq?: number;
      isSell?: boolean;
    }
  ): HTMLElement {
    const card = document.createElement('div');
    card.style.cssText = `
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid #444;
      border-radius: 8px;
      padding: 15px;
      cursor: pointer;
      transition: all 0.2s;
      position: relative;
    `;

    card.onmouseenter = () => {
      card.style.borderColor = '#ffd700';
      card.style.background = 'rgba(255, 215, 0, 0.05)';
    };
    card.onmouseleave = () => {
      card.style.borderColor = '#444';
      card.style.background = 'rgba(255, 255, 255, 0.05)';
    };

    const rarityColor = getRarityColor(item.rarity);
    const disabled = options.canAfford === false || options.meetsLevel === false;

    card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
        <span style="color: ${rarityColor}; font-weight: bold; font-size: 14px;">${item.name}</span>
        ${options.stock > 0 ? `<span style="color: #666; font-size: 11px;">x${options.stock === -1 ? '∞' : options.stock}</span>` : ''}
      </div>
      <div style="color: #888; font-size: 12px; margin-bottom: 8px; line-height: 1.4;">
        ${item.description.substring(0, 60)}${item.description.length > 60 ? '...' : ''}
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span style="color: ${disabled ? '#666' : '#ffd700'}; font-weight: bold;">
          ${options.isSell ? '+' : ''}${options.price}G
        </span>
        ${options.levelReq ? `<span style="color: ${options.meetsLevel ? '#4aff4a' : '#ff4444'}; font-size: 11px;">Lv.${options.levelReq}</span>` : ''}
      </div>
    `;

    if (disabled) {
      card.style.opacity = '0.5';
      card.style.cursor = 'not-allowed';
    }

    return card;
  }

  private selectBuyItem(shopItem: ShopItem, item: AnyItem): void {
    const price = getShopBuyPrice(this.currentShop!, item.value);
    
    if (this.playerGold < price) {
      playUISound('cancel');
      return;
    }
    if (shopItem.levelRequirement && this.getPlayerLevel() < shopItem.levelRequirement) {
      playUISound('cancel');
      return;
    }

    playUISound('click');
    this.showItemDetails(item, price, 'buy', shopItem.stock);
  }

  private selectSellItem(invItem: { itemId: string; quantity: number }, item: AnyItem): void {
    const price = getShopSellPrice(this.currentShop!, item.value);
    playUISound('click');
    this.showItemDetails(item, price, 'sell', invItem.quantity);
  }

  private showItemDetails(item: AnyItem, price: number, mode: 'buy' | 'sell', stock: number): void {
    const rarityColor = getRarityColor(item.rarity);
    
    this.elements.itemDetails!.innerHTML = `
      <div style="text-align: center; margin-bottom: 20px;">
        <div style="font-size: 48px; margin-bottom: 10px;">📦</div>
        <div style="color: ${rarityColor}; font-size: 20px; font-weight: bold; margin-bottom: 5px;">${item.name}</div>
        <div style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">${item.rarity}</div>
      </div>
      
      <div style="color: #aaa; font-size: 14px; line-height: 1.6; margin-bottom: 20px; padding: 15px; background: rgba(0,0,0,0.3); border-radius: 4px;">
        ${item.description}
      </div>

      ${this.renderItemStats(item)}

      <div style="border-top: 1px solid #444; padding-top: 15px; margin-top: 15px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
          <span style="color: #888;">${mode === 'buy' ? 'Price' : 'Sell for'}</span>
          <span style="color: ${mode === 'buy' ? '#ffd700' : '#4aff4a'}; font-weight: bold; font-size: 18px;">
            ${mode === 'sell' ? '+' : ''}${price}G
          </span>
        </div>
        
        ${stock !== -1 ? `<div style="color: #888; font-size: 12px; margin-bottom: 15px;">In stock: ${stock}</div>` : ''}

        <div style="display: flex; gap: 10px;">
          <button id="shop-confirm" style="flex: 1; padding: 12px; background: ${mode === 'buy' ? '#4a4a2a' : '#2a4a2a'}; border: 1px solid ${mode === 'buy' ? '#8a8a4a' : '#4a8a4a'}; border-radius: 4px; color: ${mode === 'buy' ? '#ffd700' : '#4aff4a'}; font-weight: bold; cursor: pointer;">
            ${mode === 'buy' ? 'BUY' : 'SELL'}
          </button>
          ${stock > 1 || (stock === -1 && mode === 'sell') ? `
            <button id="shop-max" style="padding: 12px; background: #333; border: 1px solid #555; border-radius: 4px; color: #fff; cursor: pointer;">
              MAX
            </button>
          ` : ''}
        </div>
      </div>
    `;

    // Add button handlers
    const confirmBtn = this.elements.itemDetails!.querySelector('#shop-confirm');
    confirmBtn?.addEventListener('click', () => {
      if (mode === 'buy') {
        this.executeBuy(item, price);
      } else {
        this.executeSell(item, price);
      }
    });
  }

  private renderItemStats(item: AnyItem): string {
    const stats: string[] = [];

    if ('damage' in item) {
      stats.push(`<div style="display: flex; justify-content: space-between;"><span>Damage:</span><span style="color: #ff6666;">${item.damage}</span></div>`);
    }
    if ('defense' in item) {
      stats.push(`<div style="display: flex; justify-content: space-between;"><span>Defense:</span><span style="color: #6666ff;">${item.defense}</span></div>`);
    }
    if ('magicDefense' in item) {
      stats.push(`<div style="display: flex; justify-content: space-between;"><span>M. Defense:</span><span style="color: #6666ff;">${item.magicDefense}</span></div>`);
    }
    if ('effect' in item && item.effect) {
      stats.push(`<div style="color: #66ff66; font-size: 12px; margin-top: 5px;">Effect: ${item.effect.type}</div>`);
    }
    if ('specialEffect' in item && item.specialEffect) {
      stats.push(`<div style="color: #ffaa44; font-size: 12px; margin-top: 5px;">✨ ${item.specialEffect}</div>`);
    }

    if (stats.length === 0) return '';

    return `<div style="background: rgba(255,255,255,0.05); border-radius: 4px; padding: 10px; margin-bottom: 15px; font-size: 13px;">${stats.join('')}</div>`;
  }

  private executeBuy(item: AnyItem, price: number): void {
    if (this.playerGold < price) {
      playUISound('cancel');
      return;
    }

    // Deduct gold and add to inventory
    if (!giveItem(this.config.world, this.config.playerId, item.id)) {
      this.showToast('Inventory full!', '#ff4a4a');
      return;
    }
    
    Player.gold[this.config.playerId] -= price;
    this.playerGold -= price;
    this.updateGoldDisplay();
    
    // Update shop stock
    const shopItem = this.currentShop?.inventory.items.find(i => i.itemId === item.id);
    if (shopItem && shopItem.stock > 0) {
      shopItem.stock--;
    }

    playUISound('confirm');
    this.refreshItems();
    this.elements.itemDetails!.innerHTML = '<div style="color: #4aff4a; text-align: center; padding: 40px;">Purchased!</div>';

    // Dispatch event for inventory system
    window.dispatchEvent(new CustomEvent('shop:purchase', { detail: { itemId: item.id, price } }));
  }

  private executeSell(item: AnyItem, price: number): void {
    // Remove from inventory and add gold
    if (!takeItem(this.config.world, this.config.playerId, item.id)) {
      this.showToast('Failed to sell item!', '#ff4a4a');
      return;
    }
    
    Player.gold[this.config.playerId] += price;
    this.playerGold += price;
    this.updateGoldDisplay();

    playUISound('confirm');
    this.refreshItems();
    this.elements.itemDetails!.innerHTML = '<div style="color: #4aff4a; text-align: center; padding: 40px;">Sold!</div>';

    // Dispatch event for inventory system
    window.dispatchEvent(new CustomEvent('shop:sell', { detail: { itemId: item.id, price } }));
  }

  private updateGoldDisplay(): void {
    if (this.elements.goldDisplay) {
      this.elements.goldDisplay.textContent = `${this.playerGold}G`;
    }
  }

  private showToast(message: string, color: string): void {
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

  private getPlayerLevel(): number {
    // Get from ECS component
    const { Stats } = require('../core/ecs/components/stats');
    return Stats.level[this.config.playerId] || 1;
  }

  private getPlayerInventory(): Array<{ itemId: string; quantity: number }> {
    const items = getInventoryItems(this.config.playerId);
    return items.map(item => ({
      itemId: item.itemId,
      quantity: item.count,
    }));
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.isVisible) return;
    if (e.key === 'Escape') {
      playUISound('cancel');
      this.hide();
    }
  };

  /**
   * Open shop interface
   */
  openShop(shopId: string): void {
    const shop = getShop(shopId);
    if (!shop) {
      console.error(`Shop not found: ${shopId}`);
      return;
    }

    this.currentShop = shop;
    refreshShopInventory(shop);

    // Update UI
    this.elements.shopName!.textContent = shop.name;
    this.elements.shopDescription!.textContent = shop.description;
    
    // Get player gold from ECS
    this.playerGold = Player.gold[this.config.playerId] || 0;
    this.updateGoldDisplay();

    this.show();
    this.refreshItems();
  }

  /**
   * Show the shop UI
   */
  show(): void {
    this.isVisible = true;
    this.elements.overlay!.style.display = 'flex';
  }

  /**
   * Hide the shop UI
   */
  hide(): void {
    this.isVisible = false;
    this.elements.overlay!.style.display = 'none';
  }

  /**
   * Check if shop is open
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Destroy the shop UI
   */
  destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    if (this.elements.overlay) {
      this.container.removeChild(this.elements.overlay);
    }
  }
}
