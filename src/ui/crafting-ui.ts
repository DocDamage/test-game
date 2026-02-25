/**
 * Crafting UI
 * 
 * Interface for crafting items at blacksmiths or alchemy stations.
 * Shows recipes, material requirements, and crafting results.
 */

import { GameWorld } from '../core/ecs/world';
import { Player } from '../core/ecs/components/player';
import { Stats } from '../core/ecs/components/stats';
import { getInventoryItems, takeItem, giveItem } from '../inventory/inventory-manager';
import { 
  getDiscoveredRecipes, 
  canCraftRecipe,
  Recipe 
} from '../data/recipes';
import { getRarityColor } from '../data/shops';
import { getItem } from '../data/items';
import { playUISound } from '../audio';
import { createParticleEmitter } from '../systems/render/particles';

interface CraftingUIConfig {
  container: HTMLElement;
  world: GameWorld;
  playerId: number;
  stationType: 'blacksmith' | 'alchemy' | 'enchanter';
}

export class CraftingUI {
  private container: HTMLElement;
  private config: CraftingUIConfig;
  private isVisible: boolean = false;
  private selectedRecipe: Recipe | null = null;
  private currentCategory: Recipe['category'] | 'all' = 'all';

  private elements: {
    overlay?: HTMLElement;
    title?: HTMLElement;
    recipeList?: HTMLElement;
    recipeDetails?: HTMLElement;
    materialsList?: HTMLElement;
    craftButton?: HTMLElement;
    closeButton?: HTMLElement;
    goldDisplay?: HTMLElement;
    categoryTabs?: HTMLElement;
  } = {};

  constructor(config: CraftingUIConfig) {
    this.container = config.container;
    this.config = config;
    this.createUI();
  }

  private createUI(): void {
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'crafting-overlay';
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
      grid-template-columns: 300px 1fr 350px;
      gap: 20px;
      height: 100%;
      max-width: 1400px;
      margin: 0 auto;
    `;

    // Left panel - Recipe categories
    const leftPanel = document.createElement('div');
    leftPanel.style.cssText = `
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      padding: 20px;
      display: flex;
      flex-direction: column;
    `;

    this.elements.title = document.createElement('h2');
    this.elements.title.textContent = 'CRAFTING';
    this.elements.title.style.cssText = `
      color: #ffd700;
      margin: 0 0 20px 0;
      font-size: 20px;
      text-align: center;
    `;
    leftPanel.appendChild(this.elements.title);

    // Category tabs
    this.elements.categoryTabs = document.createElement('div');
    this.elements.categoryTabs.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 8px;
    `;

    const categories: Array<{ id: Recipe['category'] | 'all'; label: string; icon: string }> = [
      { id: 'all', label: 'All Recipes', icon: '📋' },
      { id: 'weapon', label: 'Weapons', icon: '⚔️' },
      { id: 'armor', label: 'Armor', icon: '🛡️' },
      { id: 'accessory', label: 'Accessories', icon: '💍' },
      { id: 'consumable', label: 'Consumables', icon: '🧪' },
    ];

    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.innerHTML = `${cat.icon} ${cat.label}`;
      btn.style.cssText = `
        padding: 12px;
        background: ${cat.id === this.currentCategory ? '#4a4a6a' : 'transparent'};
        border: 1px solid #4a4a6a;
        border-radius: 4px;
        color: ${cat.id === this.currentCategory ? '#ffd700' : '#fff'};
        cursor: pointer;
        text-align: left;
        font-size: 14px;
        transition: all 0.2s;
      `;
      btn.onmouseenter = () => {
        btn.style.background = '#5a5a7a';
      };
      btn.onmouseleave = () => {
        btn.style.background = cat.id === this.currentCategory ? '#4a4a6a' : 'transparent';
      };
      btn.onclick = () => {
        playUISound('click');
        this.currentCategory = cat.id;
        this.refreshCategoryTabs();
        this.refreshRecipeList();
      };
      btn.dataset.category = cat.id;
      this.elements.categoryTabs!.appendChild(btn);
    });

    leftPanel.appendChild(this.elements.categoryTabs);

    // Center panel - Recipe list
    this.elements.recipeList = document.createElement('div');
    this.elements.recipeList.style.cssText = `
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      padding: 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    `;

    // Right panel - Recipe details
    this.elements.recipeDetails = document.createElement('div');
    this.elements.recipeDetails.style.cssText = `
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      padding: 20px;
      display: flex;
      flex-direction: column;
    `;

    // Gold display
    this.elements.goldDisplay = document.createElement('div');
    this.elements.goldDisplay.style.cssText = `
      background: rgba(255, 215, 0, 0.1);
      border: 1px solid #ffd700;
      border-radius: 4px;
      padding: 10px;
      color: #ffd700;
      text-align: center;
      margin-bottom: 20px;
      font-weight: bold;
    `;
    this.elements.recipeDetails.appendChild(this.elements.goldDisplay);

    // Materials list
    const materialsTitle = document.createElement('h3');
    materialsTitle.textContent = 'MATERIALS';
    materialsTitle.style.cssText = `
      color: #888;
      font-size: 14px;
      margin: 0 0 15px 0;
    `;
    this.elements.recipeDetails.appendChild(materialsTitle);

    this.elements.materialsList = document.createElement('div');
    this.elements.materialsList.style.cssText = `
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
    `;
    this.elements.recipeDetails.appendChild(this.elements.materialsList);

    // Craft button
    this.elements.craftButton = document.createElement('button');
    this.elements.craftButton.textContent = 'CRAFT';
    this.elements.craftButton.style.cssText = `
      padding: 15px;
      background: #2a5a2a;
      border: 2px solid #4a8a4a;
      border-radius: 4px;
      color: #4aff4a;
      font-weight: bold;
      font-size: 16px;
      cursor: pointer;
      margin-top: 15px;
    `;
    this.elements.craftButton.onclick = () => this.craftSelectedRecipe();
    this.elements.recipeDetails.appendChild(this.elements.craftButton);

    // Close button
    this.elements.closeButton = document.createElement('button');
    this.elements.closeButton.textContent = 'CLOSE';
    this.elements.closeButton.style.cssText = `
      padding: 12px;
      background: #3a3a4a;
      border: 1px solid #555;
      border-radius: 4px;
      color: #888;
      cursor: pointer;
      margin-top: 10px;
    `;
    this.elements.closeButton.onclick = () => this.hide();
    this.elements.recipeDetails.appendChild(this.elements.closeButton);

    layout.appendChild(leftPanel);
    layout.appendChild(this.elements.recipeList);
    layout.appendChild(this.elements.recipeDetails);

    this.elements.overlay.appendChild(layout);
    this.container.appendChild(this.elements.overlay);

    // Keyboard handler
    document.addEventListener('keydown', this.handleKeyDown);
  }

  private refreshCategoryTabs(): void {
    this.elements.categoryTabs?.querySelectorAll('button').forEach(btn => {
      const isActive = btn.dataset.category === this.currentCategory;
      btn.style.background = isActive ? '#4a4a6a' : 'transparent';
      btn.style.color = isActive ? '#ffd700' : '#fff';
    });
  }

  private refreshRecipeList(): void {
    this.elements.recipeList!.innerHTML = '';
    
    const recipes = getDiscoveredRecipes().filter(r => 
      this.currentCategory === 'all' || r.category === this.currentCategory
    );

    if (recipes.length === 0) {
      this.elements.recipeList!.innerHTML = `
        <div style="color: #666; text-align: center; padding: 40px;">
          No recipes discovered yet.<br>
          <small>Defeat enemies and explore to find recipes!</small>
        </div>
      `;
      return;
    }

    const playerLevel = Stats.level[this.config.playerId] || 1;
    const inventory = getInventoryItems(this.config.playerId);
    const gold = Player.gold[this.config.playerId] || 0;

    recipes.forEach(recipe => {
      const resultItem = getItem(recipe.resultItemId);
      if (!resultItem) return;

      const card = document.createElement('div');
      const canCraft = canCraftRecipe(
        recipe.id,
        (matId, count) => inventory.some(i => i.itemId === matId && i.count >= count),
        playerLevel,
        gold
      );

      const rarityColor = getRarityColor(resultItem.rarity);

      card.style.cssText = `
        padding: 15px;
        background: ${this.selectedRecipe?.id === recipe.id ? 'rgba(255, 215, 0, 0.1)' : 'rgba(0, 0, 0, 0.3)'};
        border: 2px solid ${this.selectedRecipe?.id === recipe.id ? '#ffd700' : '#444'};
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s;
      `;

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="color: ${rarityColor}; font-weight: bold;">${recipe.name}</div>
            <div style="color: #888; font-size: 12px;">${resultItem.type} • Lv.${recipe.levelRequirement}</div>
          </div>
          <div style="color: ${canCraft.canCraft ? '#4aff4a' : '#ff4a4a'}; font-size: 12px;">
            ${canCraft.canCraft ? '✓' : '✗'}
          </div>
        </div>
      `;

      card.onmouseenter = () => {
        card.style.borderColor = '#666';
      };
      card.onmouseleave = () => {
        card.style.borderColor = this.selectedRecipe?.id === recipe.id ? '#ffd700' : '#444';
      };
      card.onclick = () => this.selectRecipe(recipe);

      this.elements.recipeList!.appendChild(card);
    });
  }

  private selectRecipe(recipe: Recipe): void {
    this.selectedRecipe = recipe;
    playUISound('click');
    this.refreshRecipeList();
    this.refreshRecipeDetails();
  }

  private refreshRecipeDetails(): void {
    const gold = Player.gold[this.config.playerId] || 0;
    this.elements.goldDisplay!.textContent = `${gold}G Available`;

    if (!this.selectedRecipe) {
      this.elements.materialsList!.innerHTML = `
        <div style="color: #666; text-align: center; padding: 40px;">
          Select a recipe to view details
        </div>
      `;
      (this.elements.craftButton as HTMLButtonElement)!.disabled = true;
      this.elements.craftButton!.style.opacity = '0.5';
      return;
    }

    const resultItem = getItem(this.selectedRecipe.resultItemId);
    if (!resultItem) return;

    // Show materials
    this.elements.materialsList!.innerHTML = '';
    const inventory = getInventoryItems(this.config.playerId);

    this.selectedRecipe.materials.forEach(mat => {
      const matItem = getItem(mat.materialId);
      const hasCount = inventory.find(i => i.itemId === mat.materialId)?.count || 0;
      const hasEnough = hasCount >= mat.count;

      const row = document.createElement('div');
      row.style.cssText = `
        display: flex;
        justify-content: space-between;
        padding: 8px;
        background: rgba(0, 0, 0, 0.3);
        border-radius: 4px;
        color: ${hasEnough ? '#fff' : '#ff6666'};
      `;
      row.innerHTML = `
        <span>${matItem?.name || mat.materialId}</span>
        <span>${hasCount}/${mat.count}</span>
      `;
      this.elements.materialsList!.appendChild(row);
    });

    // Gold cost
    const goldRow = document.createElement('div');
    goldRow.style.cssText = `
      display: flex;
      justify-content: space-between;
      padding: 8px;
      background: rgba(255, 215, 0, 0.1);
      border-radius: 4px;
      color: ${gold >= this.selectedRecipe.goldCost ? '#ffd700' : '#ff6666'};
      margin-top: 10px;
    `;
    goldRow.innerHTML = `
      <span>Crafting Cost</span>
      <span>${this.selectedRecipe.goldCost}G</span>
    `;
    this.elements.materialsList!.appendChild(goldRow);

    // Check craftable
    const playerLevel = Stats.level[this.config.playerId] || 1;
    const canCraft = canCraftRecipe(
      this.selectedRecipe.id,
      (matId, count) => inventory.some(i => i.itemId === matId && i.count >= count),
      playerLevel,
      gold
    );

    (this.elements.craftButton as HTMLButtonElement)!.disabled = !canCraft.canCraft;
    this.elements.craftButton!.style.opacity = canCraft.canCraft ? '1' : '0.5';
    this.elements.craftButton!.textContent = canCraft.canCraft ? 'CRAFT' : canCraft.reason || 'CANNOT CRAFT';
  }

  private craftSelectedRecipe(): void {
    if (!this.selectedRecipe) return;

    const playerLevel = Stats.level[this.config.playerId] || 1;
    const gold = Player.gold[this.config.playerId] || 0;
    const inventory = getInventoryItems(this.config.playerId);

    const canCraft = canCraftRecipe(
      this.selectedRecipe.id,
      (matId, count) => inventory.some(i => i.itemId === matId && i.count >= count),
      playerLevel,
      gold
    );

    if (!canCraft.canCraft) {
      playUISound('cancel');
      return;
    }

    // Deduct materials
    for (const mat of this.selectedRecipe.materials) {
      takeItem(this.config.world, this.config.playerId, mat.materialId, mat.count);
    }

    // Deduct gold
    Player.gold[this.config.playerId] -= this.selectedRecipe.goldCost;

    // Give result
    giveItem(this.config.world, this.config.playerId, this.selectedRecipe.resultItemId, this.selectedRecipe.resultCount);

    // Effects
    playUISound('confirm');
    createParticleEmitter({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      type: 'sparkle',
      count: 15,
    });

    this.refreshRecipeDetails();
    this.refreshRecipeList();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.isVisible) return;
    if (e.key === 'Escape') {
      this.hide();
    }
  };

  /**
   * Show crafting UI
   */
  show(): void {
    this.isVisible = true;
    this.elements.overlay!.style.display = 'block';
    this.refreshRecipeList();
    this.refreshRecipeDetails();
  }

  /**
   * Hide crafting UI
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
   * Destroy the UI
   */
  destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    if (this.elements.overlay) {
      this.container.removeChild(this.elements.overlay);
    }
  }
}
