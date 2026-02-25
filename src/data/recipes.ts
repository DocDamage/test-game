/**
 * Crafting Recipes Database
 * 
 * Defines all craftable items with material requirements.
 * Recipes can be discovered or unlocked.
 */



export interface RecipeMaterial {
  materialId: string;
  count: number;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  resultItemId: string;
  resultCount: number;
  materials: RecipeMaterial[];
  category: 'weapon' | 'armor' | 'accessory' | 'consumable' | 'material';
  levelRequirement: number;
  goldCost: number;
  discovered: boolean; // If false, must be discovered/learned
  discoverable: boolean; // Can this recipe be discovered?
}

// ============================================================================
// WEAPON RECIPES
// ============================================================================

export const WEAPON_RECIPES: Recipe[] = [
  {
    id: 'craft_iron_sword',
    name: 'Iron Sword',
    description: 'Forge a sturdy iron sword.',
    resultItemId: 'iron_sword',
    resultCount: 1,
    materials: [
      { materialId: 'iron_ore', count: 3 },
      { materialId: 'wood', count: 1 },
    ],
    category: 'weapon',
    levelRequirement: 3,
    goldCost: 50,
    discovered: true,
    discoverable: false,
  },
  {
    id: 'craft_steel_longsword',
    name: 'Steel Longsword',
    description: 'A well-crafted steel blade.',
    resultItemId: 'steel_longsword',
    resultCount: 1,
    materials: [
      { materialId: 'iron_ore', count: 5 },
      { materialId: 'coal', count: 2 },
      { materialId: 'leather', count: 1 },
    ],
    category: 'weapon',
    levelRequirement: 8,
    goldCost: 150,
    discovered: false,
    discoverable: true,
  },
  {
    id: 'craft_flame_blade',
    name: 'Flame Blade',
    description: 'A sword enchanted with fire.',
    resultItemId: 'flame_blade',
    resultCount: 1,
    materials: [
      { materialId: 'steel_longsword', count: 1 },
      { materialId: 'fire_essence', count: 3 },
      { materialId: 'salamander_scale', count: 2 },
    ],
    category: 'weapon',
    levelRequirement: 15,
    goldCost: 500,
    discovered: false,
    discoverable: true,
  },
  {
    id: 'craft_crystal_staff',
    name: 'Crystal Staff',
    description: 'A staff made of magical crystal.',
    resultItemId: 'crystal_staff',
    resultCount: 1,
    materials: [
      { materialId: 'crystal_shard', count: 3 },
      { materialId: 'mana_essence', count: 2 },
      { materialId: 'heartwood', count: 1 },
    ],
    category: 'weapon',
    levelRequirement: 14,
    goldCost: 480,
    discovered: false,
    discoverable: true,
  },
];

// ============================================================================
// ARMOR RECIPES
// ============================================================================

export const ARMOR_RECIPES: Recipe[] = [
  {
    id: 'craft_leather_armor',
    name: 'Leather Armor',
    description: 'Basic protective gear.',
    resultItemId: 'leather_armor',
    resultCount: 1,
    materials: [
      { materialId: 'leather', count: 4 },
      { materialId: 'thread', count: 2 },
    ],
    category: 'armor',
    levelRequirement: 4,
    goldCost: 60,
    discovered: true,
    discoverable: false,
  },
  {
    id: 'craft_iron_plate',
    name: 'Iron Plate Armor',
    description: 'Heavy plate armor.',
    resultItemId: 'iron_plate',
    resultCount: 1,
    materials: [
      { materialId: 'iron_ore', count: 6 },
      { materialId: 'leather', count: 2 },
    ],
    category: 'armor',
    levelRequirement: 8,
    goldCost: 200,
    discovered: false,
    discoverable: true,
  },
  {
    id: 'craft_silver_armor',
    name: 'Silver Armor',
    description: 'Blessed silver armor.',
    resultItemId: 'silver_armor',
    resultCount: 1,
    materials: [
      { materialId: 'silver_ore', count: 5 },
      { materialId: 'holy_water', count: 1 },
      { materialId: 'mithril_thread', count: 2 },
    ],
    category: 'armor',
    levelRequirement: 20,
    goldCost: 1000,
    discovered: false,
    discoverable: true,
  },
];

// ============================================================================
// ACCESSORY RECIPES
// ============================================================================

export const ACCESSORY_RECIPES: Recipe[] = [
  {
    id: 'craft_health_ring',
    name: 'Health Ring',
    description: 'A ring that enhances vitality.',
    resultItemId: 'health_ring',
    resultCount: 1,
    materials: [
      { materialId: 'silver_ore', count: 2 },
      { materialId: 'ruby', count: 1 },
    ],
    category: 'accessory',
    levelRequirement: 5,
    goldCost: 200,
    discovered: true,
    discoverable: false,
  },
  {
    id: 'craft_mana_ring',
    name: 'Mana Ring',
    description: 'A ring that enhances magical reserves.',
    resultItemId: 'mana_ring',
    resultCount: 1,
    materials: [
      { materialId: 'silver_ore', count: 2 },
      { materialId: 'sapphire', count: 1 },
    ],
    category: 'accessory',
    levelRequirement: 5,
    goldCost: 200,
    discovered: true,
    discoverable: false,
  },
  {
    id: 'craft_ring_of_power',
    name: 'Ring of Power',
    description: 'A powerful ring that enhances all stats.',
    resultItemId: 'ring_of_power',
    resultCount: 1,
    materials: [
      { materialId: 'gold_ore', count: 3 },
      { materialId: 'ruby', count: 1 },
      { materialId: 'sapphire', count: 1 },
      { materialId: 'emerald', count: 1 },
      { materialId: 'diamond', count: 1 },
    ],
    category: 'accessory',
    levelRequirement: 25,
    goldCost: 2000,
    discovered: false,
    discoverable: true,
  },
];

// ============================================================================
// CONSUMABLE RECIPES
// ============================================================================

export const CONSUMABLE_RECIPES: Recipe[] = [
  {
    id: 'craft_health_potion',
    name: 'Health Potion',
    description: 'Restore 50 HP.',
    resultItemId: 'health_potion',
    resultCount: 1,
    materials: [
      { materialId: 'red_herb', count: 2 },
      { materialId: 'water', count: 1 },
    ],
    category: 'consumable',
    levelRequirement: 1,
    goldCost: 20,
    discovered: true,
    discoverable: false,
  },
  {
    id: 'craft_mana_potion',
    name: 'Mana Potion',
    description: 'Restore 30 MP.',
    resultItemId: 'mana_potion',
    resultCount: 1,
    materials: [
      { materialId: 'blue_herb', count: 2 },
      { materialId: 'water', count: 1 },
    ],
    category: 'consumable',
    levelRequirement: 1,
    goldCost: 25,
    discovered: true,
    discoverable: false,
  },
  {
    id: 'craft_elixir',
    name: 'Elixir',
    description: 'A powerful restorative.',
    resultItemId: 'elixir',
    resultCount: 1,
    materials: [
      { materialId: 'health_potion', count: 2 },
      { materialId: 'mana_potion', count: 2 },
      { materialId: 'phoenix_feather', count: 1 },
    ],
    category: 'consumable',
    levelRequirement: 20,
    goldCost: 300,
    discovered: false,
    discoverable: true,
  },
  {
    id: 'craft_antidote',
    name: 'Antidote',
    description: 'Cures poison.',
    resultItemId: 'antidote',
    resultCount: 1,
    materials: [
      { materialId: 'green_herb', count: 2 },
      { materialId: 'water', count: 1 },
    ],
    category: 'consumable',
    levelRequirement: 3,
    goldCost: 25,
    discovered: true,
    discoverable: false,
  },
];

// ============================================================================
// ALL RECIPES
// ============================================================================

export const ALL_RECIPES: Recipe[] = [
  ...WEAPON_RECIPES,
  ...ARMOR_RECIPES,
  ...ACCESSORY_RECIPES,
  ...CONSUMABLE_RECIPES,
];

// Recipe discovery tracking
const discoveredRecipes = new Set<string>();
const unlockedRecipes = new Set<string>();

/**
 * Initialize recipe system
 */
export function initRecipeSystem(): void {
  discoveredRecipes.clear();
  unlockedRecipes.clear();
  
  // Mark initially discovered recipes
  for (const recipe of ALL_RECIPES) {
    if (recipe.discovered) {
      discoveredRecipes.add(recipe.id);
    }
    if (!recipe.discoverable) {
      unlockedRecipes.add(recipe.id);
    }
  }
}

/**
 * Get recipe by ID
 */
export function getRecipe(recipeId: string): Recipe | undefined {
  return ALL_RECIPES.find(r => r.id === recipeId);
}

/**
 * Get all discovered recipes
 */
export function getDiscoveredRecipes(): Recipe[] {
  return ALL_RECIPES.filter(r => discoveredRecipes.has(r.id));
}

/**
 * Get recipes by category
 */
export function getRecipesByCategory(category: Recipe['category']): Recipe[] {
  return ALL_RECIPES.filter(r => r.category === category && discoveredRecipes.has(r.id));
}

/**
 * Check if recipe is discovered
 */
export function isRecipeDiscovered(recipeId: string): boolean {
  return discoveredRecipes.has(recipeId);
}

/**
 * Discover a recipe
 */
export function discoverRecipe(recipeId: string): boolean {
  const recipe = getRecipe(recipeId);
  if (!recipe || !recipe.discoverable) return false;
  
  if (discoveredRecipes.has(recipeId)) return false;
  
  discoveredRecipes.add(recipeId);
  
  // Dispatch discovery event
  window.dispatchEvent(new CustomEvent('recipe:discovered', {
    detail: { recipeId, recipe }
  }));
  
  return true;
}

/**
 * Check if player can craft recipe
 */
export function canCraftRecipe(
  recipeId: string,
  hasMaterials: (materialId: string, count: number) => boolean,
  playerLevel: number,
  gold: number
): { canCraft: boolean; reason?: string } {
  const recipe = getRecipe(recipeId);
  if (!recipe) return { canCraft: false, reason: 'Recipe not found' };
  
  if (!discoveredRecipes.has(recipeId)) {
    return { canCraft: false, reason: 'Recipe not discovered' };
  }
  
  if (playerLevel < recipe.levelRequirement) {
    return { canCraft: false, reason: `Requires level ${recipe.levelRequirement}` };
  }
  
  if (gold < recipe.goldCost) {
    return { canCraft: false, reason: `Need ${recipe.goldCost} gold` };
  }
  
  for (const mat of recipe.materials) {
    if (!hasMaterials(mat.materialId, mat.count)) {
      return { canCraft: false, reason: `Missing ${mat.materialId}` };
    }
  }
  
  return { canCraft: true };
}

/**
 * Try to discover a random recipe (on enemy kill, chest open, etc.)
 */
export function tryDiscoverRandomRecipe(chance: number = 0.1): Recipe | null {
  if (Math.random() > chance) return null;
  
  const undiscovered = ALL_RECIPES.filter(r => 
    r.discoverable && !discoveredRecipes.has(r.id)
  );
  
  if (undiscovered.length === 0) return null;
  
  const recipe = undiscovered[Math.floor(Math.random() * undiscovered.length)];
  discoverRecipe(recipe.id);
  return recipe;
}

/**
 * Get recipe discovery progress
 */
export function getRecipeDiscoveryProgress(): { discovered: number; total: number } {
  const discoverable = ALL_RECIPES.filter(r => r.discoverable);
  return {
    discovered: discoverable.filter(r => discoveredRecipes.has(r.id)).length,
    total: discoverable.length,
  };
}

/**
 * Save recipe data
 */
export function getRecipeSaveData(): string[] {
  return Array.from(discoveredRecipes);
}

/**
 * Load recipe data
 */
export function loadRecipeSaveData(recipeIds: string[]): void {
  for (const id of recipeIds) {
    discoveredRecipes.add(id);
  }
}
