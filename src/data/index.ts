/**
 * Data Index
 * 
 * Central export for game data definitions.
 */

export {
  ALL_SPELLS,
  FIRE_SPELLS,
  ICE_SPELLS,
  LIGHTNING_SPELLS,
  EARTH_SPELLS,
  WIND_SPELLS,
  WATER_SPELLS,
  LIGHT_SPELLS,
  DARK_SPELLS,
  TIME_SPELLS,
  GRAVITY_SPELLS,
  getSpell,
  getSpellsByElement,
  getStarterSpells,
} from './spells';

export {
  SHOPKEEPER_DIALOG,
  VILLAGER_DIALOG,
  QUEST_GIVER_DIALOG,
  DIALOGS,
} from './dialogs';

export {
  // Enums
  ItemType,
  ItemRarity,
  WeaponType,
  ArmorWeight,
  MaterialCategory,
  StatType,
  // Item collections
  WEAPONS,
  ARMORS,
  ACCESSORIES,
  CONSUMABLES,
  MATERIALS,
  KEY_ITEMS,
  ALL_ITEMS,
  ITEM_BY_ID,
  // Helper functions
  getItem,
  getItemsByType,
  getItemsByRarity,
  canEquip,
  calculateItemPower,
  getStarterEquipment,
  getStarterConsumables,
  isEquipment,
  getShopItems,
  getSellValue,
  getCraftingMaterials,
  getMaterialsByCategory,
  getWeaponsByType,
  getArmorByWeight,
} from './items';

export type {
  SpellDef,
  SpellType,
  SpellEffectType,
} from '../systems/combat/spell-casting';

export type {
  Item,
  Weapon,
  Armor,
  Accessory,
  Consumable,
  Material,
  KeyItem,
  SpellTome,
  AnyItem,
} from './items';

// Balance configuration
export {
  // Experience
  EXPERIENCE_CURVE,
  EXPERIENCE_TABLE,
  getTotalExperienceForLevel,
  getExperienceForLevel,
  getEnemyExperienceReward,
  
  // Stats
  BASE_STATS,
  STAT_SCALING,
  calculateMaxHP,
  calculateMaxMP,
  calculateHPRegen,
  calculateMPRegen,
  calculateBaseAttack,
  calculateAttack,
  calculateBaseDefense,
  calculateDefense,
  calculateMagicAttack,
  calculateBaseMagicDefense,
  calculateMagicDefense,
  calculateSpeed,
  calculateCritChance,
  calculateCritDamage,
  
  // Damage
  DAMAGE_CONSTANTS,
  calculatePhysicalDamage,
  calculateMagicalDamage,
  applyDamageVariance,
  getDamageReductionPercent,
  
  // Combat
  COMBAT_CONSTANTS,
  calculateHitChance,
  calculateDodgeChance,
  calculateBlockChance,
  calculateKnockbackResistance,
  
  // Equipment
  RARITY_MULTIPLIERS,
  calculateItemLevelRequirement,
  calculateItemValue,
  SHOP_PRICING,
  calculateBuyPrice,
  calculateSellPrice,
  calculateRepairCost,
  
  // Spells
  SPELL_CONSTANTS,
  calculateSpellMPCost,
  calculateSpellDamage,
  calculateCooldownReduction,
  calculateSpellCooldown,
  
  // Enemies
  ENEMY_SCALING,
  scaleEnemyHealth,
  scaleEnemyDamage,
  scaleEnemyExperience,
  scaleEnemyGold,
  DIFFICULTY_SETTINGS,
  applyDifficultyModifiers,
  
  // Drops
  DROP_RATES,
  applyLuckToDropRates,
  rollRarity,
  
  // Status Effects
  STATUS_EFFECT_CONSTANTS,
  calculateBurnDamage,
  calculatePoisonDamage,
  calculateSlowEffect,
  calculateStunDuration,
  calculateFreezeDuration,
  
  // Milestones
  LEVEL_MILESTONES,
  analyzePlayerPower,
  getExpectedPowerForLevel,
  
  // Speed
  GAME_SPEEDS,
  
  // Helpers
  clamp,
  lerp,
  roundTo,
  formatPercent,
  
  // Validation
  isValidDamage,
  isValidHealth,
  isValidStat,
  isValidLevel,
  isValidItemValue,
  isValidDropRates,
  validateBalance,
  getBalanceSummary,
} from './balance';

export type {
  DropRates,
  ItemStats,
  PlayerStats,
  Difficulty,
} from './balance';

// Crafting Recipes
export {
  ALL_RECIPES,
  WEAPON_RECIPES,
  ARMOR_RECIPES,
  ACCESSORY_RECIPES,
  CONSUMABLE_RECIPES,
  getRecipe,
  getDiscoveredRecipes,
  getRecipesByCategory,
  isRecipeDiscovered,
  discoverRecipe,
  canCraftRecipe,
  tryDiscoverRandomRecipe,
  getRecipeDiscoveryProgress,
  initRecipeSystem,
  getRecipeSaveData,
  loadRecipeSaveData,
} from './recipes';

export type {
  Recipe,
  RecipeMaterial,
} from './recipes';

// Shops
export {
  NEXUS_SHOPS,
  FIRE_SHOPS,
  WATER_SHOPS,
  EARTH_SHOPS,
  SHADOW_SHOPS,
  AIR_SHOPS,
  LIGHTNING_SHOPS,
  LIGHT_SHOPS,
  SPIRIT_SHOPS,
  ALL_SHOPS,
  getShop,
  getShopsByRegion,
  getShopsByType,
  getShopBuyPrice,
  getShopSellPrice,
  refreshShopInventory,
  getRarityColor,
  getRarityName,
} from './shops';

export type {
  Shop,
  ShopItem,
  ShopInventory,
} from './shops';
