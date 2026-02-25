/**
 * Shop Database
 * 
 * Shop definitions with inventories, prices, and restock logic.
 */

import { ItemRarity } from './items';

export interface ShopItem {
  itemId: string;
  basePrice: number;
  stock: number; // -1 for unlimited
  levelRequirement?: number;
}

export interface ShopInventory {
  items: ShopItem[];
  refreshInterval?: number; // minutes, undefined for never
  lastRefresh?: number;
}

export interface Shop {
  id: string;
  name: string;
  description: string;
  region: string;
  type: 'general' | 'weapons' | 'armor' | 'magic' | 'inn' | 'blacksmith' | 'alchemist';
  inventory: ShopInventory;
  buyMultiplier: number; // Shop buys at this % of value (0.5 = 50%)
  sellMultiplier: number; // Shop sells at this % markup (1.5 = 150%)
  gold: number; // Shop's available gold (-1 for unlimited)
  reputationRequired?: number;
  questRequired?: string;
}

// ============================================================================
// NEXUS VILLAGE SHOPS
// ============================================================================

export const NEXUS_SHOPS: Record<string, Shop> = {
  // General Store
  emmas_emporium: {
    id: 'emmas_emporium',
    name: "Emma's Emporium",
    description: 'A cozy general store with basic supplies for adventurers.',
    region: 'nexus',
    type: 'general',
    buyMultiplier: 0.4,
    sellMultiplier: 1.5,
    gold: 2000,
    inventory: {
      items: [
        { itemId: 'small_health_potion', basePrice: 15, stock: -1 },
        { itemId: 'health_potion', basePrice: 40, stock: 10 },
        { itemId: 'small_mana_potion', basePrice: 20, stock: -1 },
        { itemId: 'mana_potion', basePrice: 50, stock: 8 },
        { itemId: 'antidote', basePrice: 25, stock: 5 },
      ],
      refreshInterval: 30,
    },
  },

  // Blacksmith
  thornberry_forge: {
    id: 'thornberry_forge',
    name: 'Thornberry Forge',
    description: 'The clang of hammer on anvil fills this sturdy smithy.',
    region: 'nexus',
    type: 'blacksmith',
    buyMultiplier: 0.5,
    sellMultiplier: 1.6,
    gold: 5000,
    inventory: {
      items: [
        { itemId: 'rusty_sword', basePrice: 25, stock: -1 },
        { itemId: 'iron_sword', basePrice: 100, stock: 3, levelRequirement: 3 },
        { itemId: 'iron_dagger', basePrice: 60, stock: 2 },
        { itemId: 'short_bow', basePrice: 70, stock: 2, levelRequirement: 2 },
        { itemId: 'wooden_staff', basePrice: 50, stock: 3 },
        { itemId: 'cloth_tunic', basePrice: 35, stock: -1 },
        { itemId: 'leather_armor', basePrice: 120, stock: 3, levelRequirement: 4 },
        { itemId: 'leather_helm', basePrice: 80, stock: 3, levelRequirement: 3 },
        { itemId: 'iron_helmet', basePrice: 160, stock: 2, levelRequirement: 6 },
      ],
      refreshInterval: 60,
    },
  },

  // Magic Shop
  starweavers_tower: {
    id: 'starweavers_tower',
    name: 'Starweaver\'s Tower',
    description: 'Mystical artifacts and reagents line the shelves.',
    region: 'nexus',
    type: 'magic',
    buyMultiplier: 0.45,
    sellMultiplier: 1.8,
    gold: 8000,
    inventory: {
      items: [
        { itemId: 'mana_potion', basePrice: 50, stock: -1 },
        { itemId: 'large_mana_potion', basePrice: 120, stock: 5, levelRequirement: 15 },
        { itemId: 'elixir', basePrice: 300, stock: 2, levelRequirement: 20 },
        { itemId: 'health_ring', basePrice: 200, stock: 1, levelRequirement: 5 },
        { itemId: 'mana_ring', basePrice: 200, stock: 1, levelRequirement: 5 },
        { itemId: 'crown_of_wisdom', basePrice: 1200, stock: 1, levelRequirement: 18 },
      ],
      refreshInterval: 120,
    },
  },
};

// ============================================================================
// FIRE REGION SHOPS
// ============================================================================

export const FIRE_SHOPS: Record<string, Shop> = {
  // Volcano outpost
  ember_emporium: {
    id: 'ember_emporium',
    name: 'Ember Emporium',
    description: 'A heat-resistant shop near the volcano.',
    region: 'fire',
    type: 'general',
    buyMultiplier: 0.45,
    sellMultiplier: 1.6,
    gold: 3000,
    inventory: {
      items: [
        { itemId: 'health_potion', basePrice: 45, stock: -1 },
        { itemId: 'large_health_potion', basePrice: 110, stock: 5, levelRequirement: 15 },
        { itemId: 'fire_ward_potion', basePrice: 75, stock: 3 },
        { itemId: 'salamander_scale', basePrice: 25, stock: 10 },
        { itemId: 'fire_essence', basePrice: 80, stock: 5 },
      ],
      refreshInterval: 45,
    },
  },

  // Dwarven forge
  magma_forge: {
    id: 'magma_forge',
    name: 'Magma Forge',
    description: 'Dwarven smiths craft exceptional fire-resistant gear.',
    region: 'fire',
    type: 'blacksmith',
    buyMultiplier: 0.55,
    sellMultiplier: 1.7,
    gold: 10000,
    inventory: {
      items: [
        { itemId: 'steel_longsword', basePrice: 300, stock: 2, levelRequirement: 8 },
        { itemId: 'battle_axe', basePrice: 280, stock: 2, levelRequirement: 7 },
        { itemId: 'flame_blade', basePrice: 1000, stock: 1, levelRequirement: 15 },
        { itemId: 'iron_plate', basePrice: 240, stock: 2, levelRequirement: 8 },
        { itemId: 'forge_plate', basePrice: 1200, stock: 1, levelRequirement: 12 },
        { itemId: 'fire_resistance_ring', basePrice: 560, stock: 1, levelRequirement: 12 },
      ],
      refreshInterval: 90,
    },
  },
};

// ============================================================================
// WATER REGION SHOPS
// ============================================================================

export const WATER_SHOPS: Record<string, Shop> = {
  // Port town
  tidewalker_trading: {
    id: 'tidewalker_trading',
    name: 'Tidewalker Trading Co.',
    description: 'Goods from across the seas.',
    region: 'water',
    type: 'general',
    buyMultiplier: 0.5,
    sellMultiplier: 1.5,
    gold: 4000,
    inventory: {
      items: [
        { itemId: 'health_potion', basePrice: 40, stock: -1 },
        { itemId: 'mana_potion', basePrice: 50, stock: -1 },
        { itemId: 'water_breathing_charm', basePrice: 100, stock: 3 },
        { itemId: 'kraken_tentacle', basePrice: 240, stock: 3 },
      ],
      refreshInterval: 30,
    },
  },

  // Merfolk enchanter
  abyssal_artifacts: {
    id: 'abyssal_artifacts',
    name: 'Abyssal Artifacts',
    description: 'Mysterious items from the deep.',
    region: 'water',
    type: 'magic',
    buyMultiplier: 0.4,
    sellMultiplier: 2.0,
    gold: 12000,
    inventory: {
      items: [
        { itemId: 'trident_of_depths', basePrice: 1500, stock: 1, levelRequirement: 15 },
        { itemId: 'tide_weave_robes', basePrice: 1400, stock: 1, levelRequirement: 15 },
        { itemId: 'ice_resistance_ring', basePrice: 560, stock: 1, levelRequirement: 12 },
        { itemId: 'elixir', basePrice: 280, stock: 3, levelRequirement: 20 },
      ],
      refreshInterval: 180,
    },
  },
};

// ============================================================================
// EARTH REGION SHOPS
// ============================================================================

export const EARTH_SHOPS: Record<string, Shop> = {
  // Nature shop
  root_and_remety: {
    id: 'root_and_remety',
    name: 'Root & Remedy',
    description: 'Herbal remedies and natural goods.',
    region: 'earth',
    type: 'alchemist',
    buyMultiplier: 0.5,
    sellMultiplier: 1.4,
    gold: 3500,
    inventory: {
      items: [
        { itemId: 'small_health_potion', basePrice: 12, stock: -1 },
        { itemId: 'health_potion', basePrice: 35, stock: -1 },
        { itemId: 'large_health_potion', basePrice: 90, stock: 8 },
        { itemId: 'antidote', basePrice: 20, stock: -1 },
        { itemId: 'heartwood', basePrice: 64, stock: 10 },
        { itemId: 'strength_potion', basePrice: 180, stock: 3, levelRequirement: 10 },
      ],
      refreshInterval: 20,
    },
  },

  // Ranger gear
  heartwood_armory: {
    id: 'heartwood_armory',
    name: 'Heartwood Armory',
    description: 'Gear crafted from the forest itself.',
    region: 'earth',
    type: 'weapons',
    buyMultiplier: 0.5,
    sellMultiplier: 1.5,
    gold: 6000,
    inventory: {
      items: [
        { itemId: 'heartwood_bow', basePrice: 900, stock: 1, levelRequirement: 8 },
        { itemId: 'longbow', basePrice: 240, stock: 2, levelRequirement: 6 },
        { itemId: 'studded_leather', basePrice: 360, stock: 2, levelRequirement: 10 },
        { itemId: 'thornproof_armor', basePrice: 1000, stock: 1, levelRequirement: 10 },
        { itemId: 'agility_boots', basePrice: 500, stock: 1, levelRequirement: 10 },
      ],
      refreshInterval: 60,
    },
  },
};

// ============================================================================
// SHADOW REGION SHOPS
// ============================================================================

export const SHADOW_SHOPS: Record<string, Shop> = {
  // Thieves guild
  shadows_market: {
    id: 'shadows_market',
    name: 'Shadow\'s Market',
    description: 'Questionable goods at reasonable prices.',
    region: 'shadow',
    type: 'general',
    buyMultiplier: 0.6, // Pays better for "acquired" goods
    sellMultiplier: 1.4, // Sells cheaper
    gold: 8000,
    inventory: {
      items: [
        { itemId: 'silver_rapier', basePrice: 400, stock: 1, levelRequirement: 10 },
        { itemId: 'void_dagger', basePrice: 1600, stock: 1, levelRequirement: 20 },
        { itemId: 'cloak_of_eternal_dusk', basePrice: 5600, stock: 1, levelRequirement: 25 },
        { itemId: 'speed_potion', basePrice: 180, stock: 3, levelRequirement: 10 },
      ],
      refreshInterval: 120,
    },
  },
};

// ============================================================================
// AIR REGION SHOPS
// ============================================================================

export const AIR_SHOPS: Record<string, Shop> = {
  // Sky haven
  cloudborne_goods: {
    id: 'cloudborne_goods',
    name: 'Cloudborne Goods',
    description: 'Lightweight gear for high-altitude living.',
    region: 'air',
    type: 'general',
    buyMultiplier: 0.45,
    sellMultiplier: 1.6,
    gold: 5000,
    inventory: {
      items: [
        { itemId: 'health_potion', basePrice: 45, stock: -1 },
        { itemId: 'mana_potion', basePrice: 55, stock: -1 },
        { itemId: 'storm_fan', basePrice: 2250, stock: 1, levelRequirement: 25 },
        { itemId: 'elixir', basePrice: 320, stock: 2, levelRequirement: 20 },
      ],
      refreshInterval: 60,
    },
  },
};

// ============================================================================
// LIGHTNING REGION SHOPS
// ============================================================================

export const LIGHTNING_SHOPS: Record<string, Shop> = {
  // Storm village
  thunderstrike_armory: {
    id: 'thunderstrike_armory',
    name: 'Thunderstrike Armory',
    description: 'Gear infused with storm energy.',
    region: 'lightning',
    type: 'blacksmith',
    buyMultiplier: 0.5,
    sellMultiplier: 1.7,
    gold: 9000,
    inventory: {
      items: [
        { itemId: 'lightning_spear', basePrice: 1300, stock: 1, levelRequirement: 15 },
        { itemId: 'arc_whip', basePrice: 2750, stock: 1, levelRequirement: 30 },
        { itemId: 'lightning_plate', basePrice: 8000, stock: 1, levelRequirement: 32 },
        { itemId: 'lightning_resistance_ring', basePrice: 560, stock: 1, levelRequirement: 12 },
      ],
      refreshInterval: 120,
    },
  },
};

// ============================================================================
// LIGHT REGION SHOPS
// ============================================================================

export const LIGHT_SHOPS: Record<string, Shop> = {
  // Holy city
  luminara_bazaar: {
    id: 'luminara_bazaar',
    name: 'Luminara Bazaar',
    description: 'Blessed goods for the faithful.',
    region: 'light',
    type: 'magic',
    buyMultiplier: 0.4,
    sellMultiplier: 1.8,
    gold: 15000,
    inventory: {
      items: [
        { itemId: 'large_health_potion', basePrice: 120, stock: -1 },
        { itemId: 'phoenix_feather', basePrice: 2500, stock: 2, levelRequirement: 30 },
        { itemId: 'holy_staff', basePrice: 7500, stock: 1, levelRequirement: 35 },
        { itemId: 'radiant_plate', basePrice: 13750, stock: 1, levelRequirement: 38 },
        { itemId: 'elixir', basePrice: 300, stock: 5, levelRequirement: 20 },
      ],
      refreshInterval: 240,
    },
  },
};

// ============================================================================
// SPIRIT REGION SHOPS
// ============================================================================

export const SPIRIT_SHOPS: Record<string, Shop> = {
  // Mystic shop
  etherium_exchange: {
    id: 'etherium_exchange',
    name: 'Etherium Exchange',
    description: 'Trades in the currency of souls.',
    region: 'spirit',
    type: 'magic',
    buyMultiplier: 0.5,
    sellMultiplier: 2.0,
    gold: 20000,
    inventory: {
      items: [
        { itemId: 'spectral_scythe', basePrice: 17500, stock: 1, levelRequirement: 40 },
        { itemId: 'mystic_amulet', basePrice: 10000, stock: 1, levelRequirement: 40 },
        { itemId: 'spirit_essence', basePrice: 1250, stock: 5 },
        { itemId: 'phoenix_feather', basePrice: 2200, stock: 3, levelRequirement: 30 },
        { itemId: 'void_crystal', basePrice: 500, stock: 5 },
      ],
      refreshInterval: 300,
    },
  },
};

// ============================================================================
// ALL SHOPS
// ============================================================================

export const ALL_SHOPS: Record<string, Shop> = {
  ...NEXUS_SHOPS,
  ...FIRE_SHOPS,
  ...WATER_SHOPS,
  ...EARTH_SHOPS,
  ...SHADOW_SHOPS,
  ...AIR_SHOPS,
  ...LIGHTNING_SHOPS,
  ...LIGHT_SHOPS,
  ...SPIRIT_SHOPS,
};

/**
 * Get shop by ID
 */
export function getShop(shopId: string): Shop | undefined {
  return ALL_SHOPS[shopId];
}

/**
 * Get all shops in a region
 */
export function getShopsByRegion(region: string): Shop[] {
  return Object.values(ALL_SHOPS).filter(shop => shop.region === region);
}

/**
 * Get shops by type
 */
export function getShopsByType(type: Shop['type']): Shop[] {
  return Object.values(ALL_SHOPS).filter(shop => shop.type === type);
}

/**
 * Calculate shop buy price (what player pays)
 */
export function getShopBuyPrice(shop: Shop, baseValue: number): number {
  return Math.floor(baseValue * shop.sellMultiplier);
}

/**
 * Calculate shop sell price (what player receives)
 */
export function getShopSellPrice(shop: Shop, baseValue: number): number {
  return Math.floor(baseValue * shop.buyMultiplier);
}

/**
 * Refresh shop inventory
 */
export function refreshShopInventory(shop: Shop): void {
  const now = Date.now();
  const inventory = shop.inventory;
  
  if (!inventory.refreshInterval) return;
  if (inventory.lastRefresh && 
      (now - inventory.lastRefresh) < (inventory.refreshInterval * 60 * 1000)) {
    return;
  }

  // Reset stock to original values
  inventory.items.forEach(item => {
    if (item.stock !== -1) {
      // Random variation in stock
      const variance = Math.floor(Math.random() * 3) - 1; // -1, 0, or 1
      item.stock = Math.max(0, item.stock + variance + 1);
    }
  });

  inventory.lastRefresh = now;
}

/**
 * Get rarity-based color
 */
export function getRarityColor(rarity: ItemRarity): string {
  const colors: Record<ItemRarity, string> = {
    [ItemRarity.Common]: '#888888',
    [ItemRarity.Uncommon]: '#22cc22',
    [ItemRarity.Rare]: '#2266ff',
    [ItemRarity.Epic]: '#aa44ff',
    [ItemRarity.Legendary]: '#ffaa00',
  };
  return colors[rarity];
}

/**
 * Get rarity display name
 */
export function getRarityName(rarity: ItemRarity): string {
  return rarity.charAt(0).toUpperCase() + rarity.slice(1);
}
