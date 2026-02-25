/**
 * World Regions - Legends of the Shattered Realms
 * 
 * 8 Major regions, one for each element/faction
 * Each region has: overworld areas, towns, dungeons, and a Shard Temple
 */

import { Area } from '../maps/area-manager';

export interface Region {
  id: string;
  name: string;
  element: string;
  faction: string;
  description: string;
  climate: string;
  dangerLevel: number; // 1-10
  areas: Area[];
  towns: string[];
  dungeons: string[];
  shardTemple: string;
  bossId: string;
  recommendedLevel: number;
  music: string;
}

// ============================================================================
// 8 MAJOR REGIONS
// ============================================================================

export const REGIONS: Record<string, Region> = {
  // ============================================================================
  // 1. FIRE REGION - Firepeaks
  // ============================================================================
  firepeaks: {
    id: 'firepeaks',
    name: 'The Firepeaks',
    element: 'fire',
    faction: 'Forge Clan',
    description: 'Volcanic mountains of molten rivers and ash-choked valleys. Home to the Forge Clan, master smiths who channel volcanic fury into legendary weapons.',
    climate: 'volcanic',
    dangerLevel: 7,
    recommendedLevel: 10,
    areas: [
      {
        id: 'firepeaks_entrance',
        name: 'Smoldering Path',
        type: 'field',
        tilemapPath: 'assets/maps/firepeaks_path.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'salamander_1', templateId: 'salamander', position: { x: 150, y: 180 }, level: 10 },
          { id: 'salamander_2', templateId: 'salamander', position: { x: 250, y: 150 }, level: 11 },
          { id: 'fire_spirit_1', templateId: 'fire_spirit', position: { x: 350, y: 120 }, level: 12 },
        ],
        chestSpawns: [
          { id: 'fp_chest_1', position: { x: 300, y: 200 }, items: ['fire_ward_potion', 'phoenix_feather'], gold: 50 },
        ],
        npcSpawns: [
          { id: 'forge_scout', npcId: 'forge_scout', name: 'Forge Scout', position: { x: 100, y: 180 }, dialogTreeId: 'fire_warning', sprite: 'soldier' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'nexus', toSpawnPoint: 'from_fire', direction: 'west' },
          { id: 'to_magma_fields', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'magma_fields', toSpawnPoint: 'from_entrance', direction: 'east' },
        ],
        bgm: 'Field_arb1_mvt',
        lighting: 'day',
      },
      {
        id: 'magma_fields',
        name: 'Magma Fields',
        type: 'field',
        tilemapPath: 'assets/maps/magma_fields.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 150 },
        enemySpawns: [
          { id: 'lava_golem_1', templateId: 'lava_golem', position: { x: 200, y: 120 }, level: 12 },
          { id: 'lava_golem_2', templateId: 'lava_golem', position: { x: 300, y: 180 }, level: 13 },
          { id: 'magma_worm_1', templateId: 'magma_worm', position: { x: 350, y: 100 }, level: 14 },
          { id: 'ifrit_1', templateId: 'ifrit', position: { x: 150, y: 200 }, level: 15 },
        ],
        chestSpawns: [
          { id: 'mf_chest_1', position: { x: 250, y: 150 }, items: ['inferno_blade'], gold: 100, locked: true, keyItem: 'magma_key' },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_entrance', trigger: { x: 0, y: 130, width: 5, height: 40 }, toArea: 'firepeaks_entrance', toSpawnPoint: 'from_magma', direction: 'west' },
          { id: 'to_forge_city', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'forge_city', toSpawnPoint: 'from_fields', direction: 'east' },
        ],
        bgm: 'Field_arb2_mvt',
        lighting: 'day',
      },
      {
        id: 'forge_city',
        name: 'Forge City',
        type: 'town',
        tilemapPath: 'assets/maps/forge_city.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'forge_master', npcId: 'forge_master', name: 'Forge Master Ironhand', position: { x: 150, y: 200 }, dialogTreeId: 'forge_master', shopId: 'legendary_weapons', sprite: 'blacksmith' },
          { id: 'kael_recruit', npcId: 'kael_sister_ghost', name: 'Spirit of Kyra', position: { x: 300, y: 150 }, dialogTreeId: 'kael_recruitment', questGiver: true, sprite: 'elder' },
          { id: 'forge_vendor', npcId: 'forge_vendor', name: 'Hot Iron Vendor', position: { x: 250, y: 250 }, dialogTreeId: 'forge_shop', shopId: 'forge_goods', sprite: 'merchant' },
          { id: 'warlord', npcId: 'warlord_ignar', name: 'Warlord Ignar', position: { x: 350, y: 200 }, dialogTreeId: 'ignar_quest', questGiver: true, sprite: 'guard' },
        ],
        exits: [
          { id: 'to_magma_fields', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'magma_fields', toSpawnPoint: 'from_city', direction: 'west' },
          { id: 'to_volcano_depths', trigger: { x: 395, y: 100, width: 5, height: 40 }, toArea: 'volcano_depths', toSpawnPoint: 'from_city', direction: 'east', locked: true, requiredKey: 'forge_permit' },
        ],
        bgm: 'Town_arb1_mvt',
        lighting: 'interior',
      },
      {
        id: 'volcano_depths',
        name: 'Volcano Depths',
        type: 'dungeon',
        tilemapPath: 'assets/maps/volcano_depths.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 350 },
        enemySpawns: [
          { id: 'magma_beast_1', templateId: 'magma_beast', position: { x: 150, y: 300 }, level: 15 },
          { id: 'flame_wraith_1', templateId: 'flame_wraith', position: { x: 250, y: 250 }, level: 16 },
          { id: 'magma_beast_2', templateId: 'magma_beast', position: { x: 350, y: 200 }, level: 16 },
          { id: 'inferno_demon_1', templateId: 'inferno_demon', position: { x: 200, y: 150 }, level: 18 },
          { id: 'flame_wraith_2', templateId: 'flame_wraith', position: { x: 300, y: 100 }, level: 18 },
        ],
        chestSpawns: [
          { id: 'vd_chest_1', position: { x: 150, y: 200 }, items: ['fire_shard'], gold: 200 },
          { id: 'vd_chest_2', position: { x: 350, y: 300 }, items: ['phoenix_tear', 'inferno_blade'], gold: 150 },
        ],
        npcSpawns: [
          { id: 'trapped_forge', npcId: 'trapped_forge', name: 'Trapped Forgemaster', position: { x: 200, y: 250 }, dialogTreeId: 'volcano_rescue', questGiver: true, sprite: 'prisoner' },
        ],
        exits: [
          { id: 'to_forge_city', trigger: { x: 0, y: 330, width: 5, height: 40 }, toArea: 'forge_city', toSpawnPoint: 'from_depths', direction: 'west' },
          { id: 'to_fire_temple', trigger: { x: 395, y: 80, width: 5, height: 40 }, toArea: 'fire_temple', toSpawnPoint: 'from_depths', direction: 'east' },
        ],
        bgm: 'Dungeon_arb1_mvt',
        lighting: 'cave',
      },
      {
        id: 'fire_temple',
        name: 'Crimson Spire',
        type: 'dungeon',
        tilemapPath: 'assets/maps/fire_temple.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 380 },
        enemySpawns: [
          { id: 'temple_guard_1', templateId: 'flame_sentinel', position: { x: 150, y: 300 }, level: 18 },
          { id: 'temple_guard_2', templateId: 'flame_sentinel', position: { x: 250, y: 300 }, level: 18 },
          { id: 'temple_guard_3', templateId: 'flame_sentinel', position: { x: 200, y: 200 }, level: 20 },
        ],
        chestSpawns: [
          { id: 'ft_chest_1', position: { x: 100, y: 250 }, items: ['fire_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_volcano_depths', trigger: { x: 180, y: 395, width: 40, height: 5 }, toArea: 'volcano_depths', toSpawnPoint: 'from_temple', direction: 'south' },
        ],
        bgm: 'Dungeon_arb2_mvt',
        lighting: 'cave',
      },
    ],
    towns: ['forge_city', 'town_ashford_village'],
    dungeons: ['volcano_depths', 'fire_temple', 'dungeon_magma_core'],
    shardTemple: 'fire_temple',
    bossId: 'ignar_flame_tyrant',
    music: 'Field_arb1_mvt',
  },

  // ============================================================================
  // 2. WATER REGION - Abyssal Depths
  // ============================================================================
  abyssal_depths: {
    id: 'abyssal_depths',
    name: 'Abyssal Depths',
    element: 'water',
    faction: 'Tide Covenant',
    description: 'Sunken ruins and underwater caverns where the Tide Covenant maintains their laboratories. Bioluminescent creatures light the crushing darkness.',
    climate: 'underwater',
    dangerLevel: 6,
    recommendedLevel: 15,
    areas: [
      {
        id: 'coral_shores',
        name: 'Coral Shores',
        type: 'field',
        tilemapPath: 'assets/maps/coral_shores.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'crab_1', templateId: 'giant_crab', position: { x: 150, y: 220 }, level: 14 },
          { id: 'merman_1', templateId: 'merman', position: { x: 250, y: 180 }, level: 15 },
          { id: 'crab_2', templateId: 'giant_crab', position: { x: 350, y: 200 }, level: 15 },
        ],
        chestSpawns: [
          { id: 'cs_chest_1', position: { x: 300, y: 150 }, items: ['water_breathing_charm'], gold: 60 },
        ],
        npcSpawns: [
          { id: 'tide_scout', npcId: 'tide_scout', name: 'Tide Scout', position: { x: 100, y: 200 }, dialogTreeId: 'depths_warning', sprite: 'mermaid' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'nexus', toSpawnPoint: 'from_water', direction: 'west' },
          { id: 'to_sunken_ruins', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'sunken_ruins', toSpawnPoint: 'from_shores', direction: 'east' },
        ],
        bgm: 'Field_chi1_mvt',
        lighting: 'day',
      },
      {
        id: 'sunken_ruins',
        name: 'Sunken Ruins',
        type: 'dungeon',
        tilemapPath: 'assets/maps/sunken_ruins.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'drowned_1', templateId: 'drowned_sailor', position: { x: 150, y: 150 }, level: 16 },
          { id: 'kraken_spawn_1', templateId: 'kraken_spawn', position: { x: 250, y: 250 }, level: 17 },
          { id: 'siren_1', templateId: 'siren', position: { x: 350, y: 150 }, level: 18 },
          { id: 'drowned_2', templateId: 'drowned_sailor', position: { x: 200, y: 300 }, level: 17 },
        ],
        chestSpawns: [
          { id: 'sr_chest_1', position: { x: 300, y: 200 }, items: ['trident_of_depths'], gold: 120 },
        ],
        npcSpawns: [
          { id: 'lira_ghost', npcId: 'lira_mother_ghost', name: 'Spirit of Mother', position: { x: 200, y: 180 }, dialogTreeId: 'lira_recruitment', questGiver: true, sprite: 'mermaid' },
        ],
        exits: [
          { id: 'to_coral_shores', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'coral_shores', toSpawnPoint: 'from_ruins', direction: 'west' },
          { id: 'to_tide_labs', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'tide_labs', toSpawnPoint: 'from_ruins', direction: 'east' },
        ],
        bgm: 'Dungeon_chi1_mvt',
        lighting: 'cave',
      },
      {
        id: 'tide_labs',
        name: 'Tide Laboratories',
        type: 'town',
        tilemapPath: 'assets/maps/tide_labs.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'tide_matriarch', npcId: 'tide_matriarch', name: 'Matriarch Coral', position: { x: 200, y: 200 }, dialogTreeId: 'tide_leader', shopId: 'potion_master', sprite: 'elder' },
          { id: 'lira_recruit', npcId: 'lira_recruit', name: 'Lira', position: { x: 300, y: 250 }, dialogTreeId: 'lira_join', questGiver: true, sprite: 'mermaid' },
        ],
        exits: [
          { id: 'to_sunken_ruins', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'sunken_ruins', toSpawnPoint: 'from_labs', direction: 'west' },
          { id: 'to_abyssal_trench', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'abyssal_trench', toSpawnPoint: 'from_labs', direction: 'east' },
        ],
        bgm: 'Town_chi1_mvt',
        lighting: 'interior',
      },
      {
        id: 'abyssal_trench',
        name: 'The Abyssal Trench',
        type: 'dungeon',
        tilemapPath: 'assets/maps/abyssal_trench.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 50 },
        enemySpawns: [
          { id: 'kraken_1', templateId: 'kraken', position: { x: 150, y: 150 }, level: 20 },
          { id: 'leviathan_1', templateId: 'leviathan', position: { x: 300, y: 200 }, level: 22 },
          { id: 'deep_horror_1', templateId: 'deep_horror', position: { x: 250, y: 300 }, level: 23 },
        ],
        chestSpawns: [
          { id: 'at_chest_1', position: { x: 200, y: 350 }, items: ['water_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_tide_labs', trigger: { x: 180, y: 0, width: 40, height: 5 }, toArea: 'tide_labs', toSpawnPoint: 'from_trench', direction: 'north' },
        ],
        bgm: 'Dungeon_chi2_mvt',
        lighting: 'cave',
      },
    ],
    towns: ['tide_labs', 'town_port_azure'],
    dungeons: ['sunken_ruins', 'abyssal_trench', 'dungeon_sunken_cathedral'],
    shardTemple: 'abyssal_trench',
    bossId: 'kraken_leviathan',
    music: 'Field_chi1_mvt',
  },

  // ============================================================================
  // 3. EARTH REGION - Verdant Forests
  // ============================================================================
  verdant_forests: {
    id: 'verdant_forests',
    name: 'Verdant Forests',
    element: 'earth',
    faction: 'Rootwardens',
    description: 'Ancient woodlands choked by the Thornblight corruption. Twisted trees and venomous flora guard the secrets of the Rootwardens.',
    climate: 'forest',
    dangerLevel: 5,
    recommendedLevel: 5,
    areas: [
      {
        id: 'forest_edge',
        name: 'Forest Edge',
        type: 'field',
        tilemapPath: 'assets/maps/forest_edge.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'wolf_1', templateId: 'wolf', position: { x: 150, y: 180 }, level: 4 },
          { id: 'thornling_1', templateId: 'thornling', position: { x: 250, y: 220 }, level: 5 },
          { id: 'bear_1', templateId: 'forest_bear', position: { x: 350, y: 180 }, level: 6 },
        ],
        chestSpawns: [
          { id: 'fe_chest_1', position: { x: 300, y: 150 }, items: ['herbal_remedy', 'antidote'], gold: 30 },
        ],
        npcSpawns: [
          { id: 'forest_warden', npcId: 'forest_warden', name: 'Warden Oakheart', position: { x: 100, y: 200 }, dialogTreeId: 'forest_warning', sprite: 'ranger' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'nexus', toSpawnPoint: 'from_forest', direction: 'west' },
          { id: 'to_thornwood', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'thornwood', toSpawnPoint: 'from_edge', direction: 'east' },
        ],
        bgm: 'Field_fnt1_mvt',
        lighting: 'day',
      },
      {
        id: 'thornwood',
        name: 'Thornwood',
        type: 'field',
        tilemapPath: 'assets/maps/thornwood.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'thornbeast_1', templateId: 'thornbeast', position: { x: 150, y: 150 }, level: 6 },
          { id: 'corrupted_dryad_1', templateId: 'corrupted_dryad', position: { x: 250, y: 250 }, level: 7 },
          { id: 'thornbeast_2', templateId: 'thornbeast', position: { x: 350, y: 180 }, level: 7 },
          { id: 'blight_spreader_1', templateId: 'blight_spreader', position: { x: 200, y: 300 }, level: 8 },
        ],
        chestSpawns: [
          { id: 'tw_chest_1', position: { x: 300, y: 200 }, items: ['thornproof_armor'], gold: 80 },
        ],
        npcSpawns: [
          { id: 'finn_recruit', npcId: 'finn_recruit', name: 'Finn', position: { x: 150, y: 250 }, dialogTreeId: 'finn_recruitment', questGiver: true, sprite: 'ranger' },
        ],
        exits: [
          { id: 'to_forest_edge', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'forest_edge', toSpawnPoint: 'from_thornwood', direction: 'west' },
          { id: 'to_grove_village', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'grove_village', toSpawnPoint: 'from_thornwood', direction: 'east' },
        ],
        bgm: 'Field_darkfnt1_mvt',
        lighting: 'day',
      },
      {
        id: 'grove_village',
        name: 'Grove Village',
        type: 'town',
        tilemapPath: 'assets/maps/grove_village.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'elder_root', npcId: 'elder_root', name: 'Elder Rootweaver', position: { x: 200, y: 200 }, dialogTreeId: 'rootwarden_leader', shopId: 'nature_armor', sprite: 'elder' },
          { id: 'healer', npcId: 'forest_healer', name: 'Willow the Healer', position: { x: 300, y: 250 }, dialogTreeId: 'forest_healer', shopId: 'herbal_shop', sprite: 'healer' },
        ],
        exits: [
          { id: 'to_thornwood', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'thornwood', toSpawnPoint: 'from_village', direction: 'west' },
          { id: 'to_heartwood', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'heartwood', toSpawnPoint: 'from_village', direction: 'east' },
        ],
        bgm: 'Town_fnt1_mvt',
        lighting: 'interior',
      },
      {
        id: 'heartwood',
        name: 'Heartwood Sanctum',
        type: 'dungeon',
        tilemapPath: 'assets/maps/heartwood.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 350 },
        enemySpawns: [
          { id: 'thorn_king_1', templateId: 'thorn_king', position: { x: 200, y: 200 }, level: 10 },
          { id: 'corrupted_treant_1', templateId: 'corrupted_treant', position: { x: 300, y: 150 }, level: 12 },
          { id: 'blight_seed_1', templateId: 'blight_seed', position: { x: 250, y: 300 }, level: 11 },
        ],
        chestSpawns: [
          { id: 'hw_chest_1', position: { x: 350, y: 200 }, items: ['earth_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_grove_village', trigger: { x: 0, y: 330, width: 5, height: 40 }, toArea: 'grove_village', toSpawnPoint: 'from_heartwood', direction: 'west' },
        ],
        bgm: 'Dungeon_darkfnt1_mvt',
        lighting: 'cave',
      },
    ],
    towns: ['grove_village'],
    dungeons: ['thornwood', 'heartwood', 'dungeon_verdant_maze'],
    shardTemple: 'heartwood',
    bossId: 'thornheart_blight',
    music: 'Field_fnt1_mvt',
  },

  // ============================================================================
  // 4. SHADOW REGION - Forgotten Ruins
  // ============================================================================
  forgotten_ruins: {
    id: 'forgotten_ruins',
    name: 'Forgotten Ruins',
    element: 'shadow',
    faction: 'Veil Guild',
    description: 'Crumbling labyrinthine city where shadows lengthen and secrets hide in darkness. The Veil Guild operates from the depths.',
    climate: 'ruins',
    dangerLevel: 6,
    recommendedLevel: 20,
    areas: [
      {
        id: 'ruins_entrance',
        name: 'Crumbling Gates',
        type: 'field',
        tilemapPath: 'assets/maps/ruins_entrance.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'shadow_cultist_1', templateId: 'shadow_cultist', position: { x: 150, y: 180 }, level: 18 },
          { id: 'wraith_1', templateId: 'wraith', position: { x: 250, y: 220 }, level: 19 },
          { id: 'shadow_cultist_2', templateId: 'shadow_cultist', position: { x: 350, y: 180 }, level: 19 },
        ],
        chestSpawns: [
          { id: 're_chest_1', position: { x: 300, y: 150 }, items: ['shadow_cloak'], gold: 100 },
        ],
        npcSpawns: [
          { id: 'ruins_guide', npcId: 'ruins_guide', name: 'Veil Guide', position: { x: 100, y: 200 }, dialogTreeId: 'ruins_warning', sprite: 'rogue' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'nexus', toSpawnPoint: 'from_ruins', direction: 'west' },
          { id: 'to_shadow_labyrinth', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'shadow_labyrinth', toSpawnPoint: 'from_entrance', direction: 'east' },
        ],
        bgm: 'Dungeon_ja1_mvt',
        lighting: 'night',
      },
      {
        id: 'shadow_labyrinth',
        name: 'Shadow Labyrinth',
        type: 'dungeon',
        tilemapPath: 'assets/maps/shadow_labyrinth.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 50 },
        enemySpawns: [
          { id: 'shadow_beast_1', templateId: 'shadow_beast', position: { x: 150, y: 150 }, level: 20 },
          { id: 'void_touched_1', templateId: 'void_touched', position: { x: 300, y: 200 }, level: 21 },
          { id: 'shadow_beast_2', templateId: 'shadow_beast', position: { x: 250, y: 300 }, level: 22 },
        ],
        chestSpawns: [
          { id: 'sl_chest_1', position: { x: 200, y: 350 }, items: ['void_dagger'], gold: 150 },
        ],
        npcSpawns: [
          { id: 'sylas_recruit', npcId: 'sylas_recruit', name: 'Sylas', position: { x: 300, y: 250 }, dialogTreeId: 'sylas_recruitment', questGiver: true, sprite: 'rogue' },
        ],
        exits: [
          { id: 'to_ruins_entrance', trigger: { x: 180, y: 0, width: 40, height: 5 }, toArea: 'ruins_entrance', toSpawnPoint: 'from_labyrinth', direction: 'north' },
          { id: 'to_veil_haven', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'veil_haven', toSpawnPoint: 'from_labyrinth', direction: 'east' },
        ],
        bgm: 'Dungeon_ja2_mvt',
        lighting: 'cave',
      },
      {
        id: 'veil_haven',
        name: 'Veil Haven',
        type: 'town',
        tilemapPath: 'assets/maps/veil_haven.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'veil_master', npcId: 'veil_master', name: 'Shadow Master', position: { x: 200, y: 200 }, dialogTreeId: 'veil_leader', shopId: 'shadow_gear', sprite: 'rogue' },
          { id: 'info_broker', npcId: 'info_broker', name: 'Elowen', position: { x: 300, y: 250 }, dialogTreeId: 'elowen_intro', questGiver: true, sprite: 'mage' },
        ],
        exits: [
          { id: 'to_shadow_labyrinth', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'shadow_labyrinth', toSpawnPoint: 'from_haven', direction: 'west' },
          { id: 'to_void_depths', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'void_depths', toSpawnPoint: 'from_haven', direction: 'east' },
        ],
        bgm: 'Town_ja1_mvt',
        lighting: 'interior',
      },
      {
        id: 'void_depths',
        name: 'Void Depths',
        type: 'dungeon',
        tilemapPath: 'assets/maps/void_depths.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 50 },
        enemySpawns: [
          { id: 'void_horror_1', templateId: 'void_horror', position: { x: 150, y: 150 }, level: 25 },
          { id: 'shadow_colossus_1', templateId: 'shadow_colossus', position: { x: 300, y: 200 }, level: 28 },
          { id: 'void_spawn_1', templateId: 'void_spawn', position: { x: 250, y: 300 }, level: 26 },
        ],
        chestSpawns: [
          { id: 'vd_chest_1', position: { x: 200, y: 350 }, items: ['shadow_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_veil_haven', trigger: { x: 180, y: 0, width: 40, height: 5 }, toArea: 'veil_haven', toSpawnPoint: 'from_void', direction: 'north' },
        ],
        bgm: 'Dungeon_darkfnt2_mvt',
        lighting: 'cave',
      },
    ],
    towns: ['veil_haven', 'town_moonshadow_hamlet'],
    dungeons: ['shadow_labyrinth', 'void_depths', 'dungeon_whispering_catacombs'],
    shardTemple: 'void_depths',
    bossId: 'shadow_colossus',
    music: 'Dungeon_ja1_mvt',
  },

  // ============================================================================
  // 5. AIR REGION - Storm Skies
  // ============================================================================
  storm_skies: {
    id: 'storm_skies',
    name: 'Storm Skies',
    element: 'air',
    faction: 'Stormdancers',
    description: 'Floating islands and aerial villages connected by wind bridges. Lightning storms rage perpetually in the upper atmosphere.',
    climate: 'sky',
    dangerLevel: 7,
    recommendedLevel: 25,
    areas: [
      {
        id: 'cloud_docks',
        name: 'Cloud Docks',
        type: 'field',
        tilemapPath: 'assets/maps/cloud_docks.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 350 },
        enemySpawns: [
          { id: 'harpy_1', templateId: 'harpy', position: { x: 150, y: 250 }, level: 24 },
          { id: 'storm_elemental_1', templateId: 'storm_elemental', position: { x: 300, y: 200 }, level: 25 },
          { id: 'harpy_2', templateId: 'harpy', position: { x: 250, y: 150 }, level: 25 },
        ],
        chestSpawns: [
          { id: 'cd_chest_1', position: { x: 350, y: 250 }, items: ['wind_charm'], gold: 120 },
        ],
        npcSpawns: [
          { id: 'sky_guide', npcId: 'sky_guide', name: 'Storm Guide', position: { x: 200, y: 300 }, dialogTreeId: 'sky_warning', sprite: 'bard' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 180, y: 395, width: 40, height: 5 }, toArea: 'nexus', toSpawnPoint: 'from_sky', direction: 'south' },
          { id: 'to_wind_bridges', trigger: { x: 395, y: 200, width: 5, height: 40 }, toArea: 'wind_bridges', toSpawnPoint: 'from_docks', direction: 'east' },
        ],
        bgm: 'Field_ja1_mvt',
        lighting: 'day',
      },
      {
        id: 'wind_bridges',
        name: 'Wind Bridges',
        type: 'field',
        tilemapPath: 'assets/maps/wind_bridges.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'wind_serpent_1', templateId: 'wind_serpent', position: { x: 150, y: 150 }, level: 26 },
          { id: 'thunder_bird_1', templateId: 'thunder_bird', position: { x: 300, y: 250 }, level: 27 },
          { id: 'cloud_giant_1', templateId: 'cloud_giant', position: { x: 250, y: 100 }, level: 28 },
        ],
        chestSpawns: [
          { id: 'wb_chest_1', position: { x: 350, y: 150 }, items: ['storm_fan'], gold: 150 },
        ],
        npcSpawns: [
          { id: 'elara_recruit', npcId: 'elara_recruit', name: 'Elara', position: { x: 200, y: 200 }, dialogTreeId: 'elara_recruitment', questGiver: true, sprite: 'bard' },
        ],
        exits: [
          { id: 'to_cloud_docks', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'cloud_docks', toSpawnPoint: 'from_bridges', direction: 'west' },
          { id: 'to_sky_nomad_camp', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'sky_nomad_camp', toSpawnPoint: 'from_bridges', direction: 'east' },
        ],
        bgm: 'Field_ja2_mvt',
        lighting: 'day',
      },
      {
        id: 'sky_nomad_camp',
        name: 'Sky Nomad Camp',
        type: 'town',
        tilemapPath: 'assets/maps/sky_nomad_camp.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'storm_chief', npcId: 'storm_chief', name: 'Chief Thunderfoot', position: { x: 200, y: 200 }, dialogTreeId: 'stormdancer_leader', shopId: 'wind_gear', sprite: 'bard' },
        ],
        exits: [
          { id: 'to_wind_bridges', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'wind_bridges', toSpawnPoint: 'from_camp', direction: 'west' },
          { id: 'to_tempest_eye', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'tempest_eye', toSpawnPoint: 'from_camp', direction: 'east' },
        ],
        bgm: 'Town_ja2_mvt',
        lighting: 'interior',
      },
      {
        id: 'tempest_eye',
        name: 'Tempest Eye',
        type: 'dungeon',
        tilemapPath: 'assets/maps/tempest_eye.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 350 },
        enemySpawns: [
          { id: 'storm_drake_1', templateId: 'storm_drake', position: { x: 150, y: 250 }, level: 30 },
          { id: 'tempest_giant_1', templateId: 'tempest_giant', position: { x: 300, y: 200 }, level: 32 },
          { id: 'thunder_lord_1', templateId: 'thunder_lord', position: { x: 200, y: 100 }, level: 35 },
        ],
        chestSpawns: [
          { id: 'te_chest_1', position: { x: 250, y: 150 }, items: ['air_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_sky_nomad_camp', trigger: { x: 180, y: 395, width: 40, height: 5 }, toArea: 'sky_nomad_camp', toSpawnPoint: 'from_tempest', direction: 'south' },
        ],
        bgm: 'Dungeon_ja3_mvt',
        lighting: 'cave',
      },
    ],
    towns: ['sky_nomad_camp', 'town_starfall_observatory'],
    dungeons: ['wind_bridges', 'tempest_eye', 'dungeon_thunder_peak'],
    shardTemple: 'tempest_eye',
    bossId: 'thunder_lord',
    music: 'Field_ja1_mvt',
  },

  // ============================================================================
  // 6. LIGHTNING REGION - Stormforge
  // ============================================================================
  stormforge: {
    id: 'stormforge',
    name: 'Stormforge',
    element: 'lightning',
    faction: 'Thunder Collective',
    description: 'Industrial city of crackling forges and arc-powered machinery. The revolutionaries of the Thunder Collective spark change through invention.',
    climate: 'industrial',
    dangerLevel: 8,
    recommendedLevel: 30,
    areas: [
      {
        id: 'forge_outskirts',
        name: 'Forge Outskirts',
        type: 'field',
        tilemapPath: 'assets/maps/forge_outskirts.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'scrap_golem_1', templateId: 'scrap_golem', position: { x: 150, y: 180 }, level: 28 },
          { id: 'lightning_spirit_1', templateId: 'lightning_spirit', position: { x: 250, y: 220 }, level: 29 },
          { id: 'automaton_1', templateId: 'broken_automaton', position: { x: 350, y: 180 }, level: 30 },
        ],
        chestSpawns: [
          { id: 'fo_chest_1', position: { x: 300, y: 150 }, items: ['insulated_gear'], gold: 140 },
        ],
        npcSpawns: [
          { id: 'forge_worker', npcId: 'forge_worker', name: 'Factory Worker', position: { x: 100, y: 200 }, dialogTreeId: 'forge_warning', sprite: 'engineer' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'nexus', toSpawnPoint: 'from_stormforge', direction: 'west' },
          { id: 'to_factory_district', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'factory_district', toSpawnPoint: 'from_outskirts', direction: 'east' },
        ],
        bgm: 'Field_real1_mvt',
        lighting: 'day',
      },
      {
        id: 'factory_district',
        name: 'Factory District',
        type: 'field',
        tilemapPath: 'assets/maps/factory_district.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'security_drone_1', templateId: 'security_drone', position: { x: 150, y: 150 }, level: 30 },
          { id: 'electro_golem_1', templateId: 'electro_golem', position: { x: 300, y: 250 }, level: 32 },
          { id: 'overseer_1', templateId: 'factory_overseer', position: { x: 250, y: 100 }, level: 33 },
        ],
        chestSpawns: [
          { id: 'fd_chest_1', position: { x: 350, y: 200 }, items: ['arc_whip'], gold: 180 },
        ],
        npcSpawns: [
          { id: 'thorne_recruit', npcId: 'thorne_recruit', name: 'Thorne', position: { x: 200, y: 250 }, dialogTreeId: 'thorne_recruitment', questGiver: true, sprite: 'engineer' },
        ],
        exits: [
          { id: 'to_forge_outskirts', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'forge_outskirts', toSpawnPoint: 'from_factory', direction: 'west' },
          { id: 'to_inventors_quarter', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'inventors_quarter', toSpawnPoint: 'from_factory', direction: 'east' },
        ],
        bgm: 'Field_real2_mvt',
        lighting: 'day',
      },
      {
        id: 'inventors_quarter',
        name: 'Inventors Quarter',
        type: 'town',
        tilemapPath: 'assets/maps/inventors_quarter.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'collective_leader', npcId: 'collective_leader', name: 'Chief Inventor Volta', position: { x: 200, y: 200 }, dialogTreeId: 'collective_leader', shopId: 'gadget_shop', sprite: 'engineer' },
        ],
        exits: [
          { id: 'to_factory_district', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'factory_district', toSpawnPoint: 'from_quarter', direction: 'west' },
          { id: 'to_thunder_core', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'thunder_core', toSpawnPoint: 'from_quarter', direction: 'east' },
        ],
        bgm: 'Town_real1_mvt',
        lighting: 'interior',
      },
      {
        id: 'thunder_core',
        name: 'Thunder Core',
        type: 'dungeon',
        tilemapPath: 'assets/maps/thunder_core.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 50 },
        enemySpawns: [
          { id: 'plasma_beast_1', templateId: 'plasma_beast', position: { x: 150, y: 150 }, level: 35 },
          { id: 'lightning_colossus_1', templateId: 'lightning_colossus', position: { x: 300, y: 200 }, level: 38 },
          { id: 'storm_core_1', templateId: 'storm_core', position: { x: 250, y: 300 }, level: 40 },
        ],
        chestSpawns: [
          { id: 'tc_chest_1', position: { x: 200, y: 350 }, items: ['lightning_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_inventors_quarter', trigger: { x: 180, y: 0, width: 40, height: 5 }, toArea: 'inventors_quarter', toSpawnPoint: 'from_core', direction: 'north' },
        ],
        bgm: 'Dungeon_real1_mvt',
        lighting: 'cave',
      },
    ],
    towns: ['inventors_quarter'],
    dungeons: ['factory_district', 'thunder_core'],
    shardTemple: 'thunder_core',
    bossId: 'storm_core',
    music: 'Field_real1_mvt',
  },

  // ============================================================================
  // 7. LIGHT REGION - Crystal Spires
  // ============================================================================
  crystal_spires: {
    id: 'crystal_spires',
    name: 'Crystal Spires',
    element: 'light',
    faction: 'Radiant Choir',
    description: 'Towering crystalline structures that channel pure light. The Radiant Choir maintains their hymns and diplomacy from these gleaming heights.',
    climate: 'crystalline',
    dangerLevel: 8,
    recommendedLevel: 35,
    areas: [
      {
        id: 'spires_base',
        name: 'Spires Base',
        type: 'field',
        tilemapPath: 'assets/maps/spires_base.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 350 },
        enemySpawns: [
          { id: 'light_spirit_1', templateId: 'light_spirit', position: { x: 150, y: 250 }, level: 33 },
          { id: 'crystal_golem_1', templateId: 'crystal_golem', position: { x: 300, y: 200 }, level: 34 },
          { id: 'prism_wisp_1', templateId: 'prism_wisp', position: { x: 250, y: 150 }, level: 35 },
        ],
        chestSpawns: [
          { id: 'sb_chest_1', position: { x: 350, y: 250 }, items: ['prism_lens'], gold: 160 },
        ],
        npcSpawns: [
          { id: 'spire_guide', npcId: 'spire_guide', name: 'Light Guide', position: { x: 200, y: 300 }, dialogTreeId: 'spire_warning', sprite: 'priest' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 180, y: 395, width: 40, height: 5 }, toArea: 'nexus', toSpawnPoint: 'from_spires', direction: 'south' },
          { id: 'to_crystal_ascension', trigger: { x: 395, y: 200, width: 5, height: 40 }, toArea: 'crystal_ascension', toSpawnPoint: 'from_base', direction: 'east' },
        ],
        bgm: 'Thema_real1_mvt',
        lighting: 'day',
      },
      {
        id: 'crystal_ascension',
        name: 'Crystal Ascension',
        type: 'dungeon',
        tilemapPath: 'assets/maps/crystal_ascension.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 350 },
        enemySpawns: [
          { id: 'light_guardian_1', templateId: 'light_guardian', position: { x: 150, y: 250 }, level: 36 },
          { id: 'crystal_warden_1', templateId: 'crystal_warden', position: { x: 300, y: 200 }, level: 38 },
          { id: 'prism_serpent_1', templateId: 'prism_serpent', position: { x: 250, y: 100 }, level: 40 },
        ],
        chestSpawns: [
          { id: 'ca_chest_1', position: { x: 200, y: 150 }, items: ['holy_staff'], gold: 200 },
        ],
        npcSpawns: [
          { id: 'mira_recruit', npcId: 'mira_recruit', name: 'Mira', position: { x: 300, y: 180 }, dialogTreeId: 'mira_recruitment', questGiver: true, sprite: 'priest' },
        ],
        exits: [
          { id: 'to_spires_base', trigger: { x: 180, y: 395, width: 40, height: 5 }, toArea: 'spires_base', toSpawnPoint: 'from_ascension', direction: 'south' },
          { id: 'to_radiant_sanctum', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'radiant_sanctum', toSpawnPoint: 'from_ascension', direction: 'east' },
        ],
        bgm: 'Thema_real2_mvt',
        lighting: 'day',
      },
      {
        id: 'radiant_sanctum',
        name: 'Radiant Sanctum',
        type: 'town',
        tilemapPath: 'assets/maps/radiant_sanctum.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'choir_leader', npcId: 'choir_leader', name: 'High Cantor Lumin', position: { x: 200, y: 200 }, dialogTreeId: 'choir_leader', shopId: 'holy_relics', sprite: 'priest' },
        ],
        exits: [
          { id: 'to_crystal_ascension', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'crystal_ascension', toSpawnPoint: 'from_sanctum', direction: 'west' },
          { id: 'to_prism_nexus', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'prism_nexus', toSpawnPoint: 'from_sanctum', direction: 'east' },
        ],
        bgm: 'Town_real2_mvt',
        lighting: 'interior',
      },
      {
        id: 'prism_nexus',
        name: 'Prism Nexus',
        type: 'dungeon',
        tilemapPath: 'assets/maps/prism_nexus.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 350 },
        enemySpawns: [
          { id: 'light_avatar_1', templateId: 'light_avatar', position: { x: 150, y: 250 }, level: 42 },
          { id: 'prism_guardian_1', templateId: 'prism_guardian', position: { x: 300, y: 200 }, level: 45 },
          { id: 'radiant_angel_1', templateId: 'radiant_angel', position: { x: 200, y: 100 }, level: 48 },
        ],
        chestSpawns: [
          { id: 'pn_chest_1', position: { x: 250, y: 150 }, items: ['light_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_radiant_sanctum', trigger: { x: 180, y: 395, width: 40, height: 5 }, toArea: 'radiant_sanctum', toSpawnPoint: 'from_nexus', direction: 'south' },
        ],
        bgm: 'Thema_real3_mvt',
        lighting: 'day',
      },
    ],
    towns: ['radiant_sanctum'],
    dungeons: ['crystal_ascension', 'prism_nexus', 'dungeon_crystal_caverns'],
    shardTemple: 'prism_nexus',
    bossId: 'radiant_angel',
    music: 'Thema_real1_mvt',
  },

  // ============================================================================
  // 8. SPIRIT REGION - Ghostlands
  // ============================================================================
  ghostlands: {
    id: 'ghostlands',
    name: 'Ghostlands',
    element: 'spirit',
    faction: 'Deathveil Order',
    description: 'Ethereal realm where the veil between life and death is thin. Ancestral spirits and lost souls wander eternally in the mist.',
    climate: 'ethereal',
    dangerLevel: 9,
    recommendedLevel: 40,
    areas: [
      {
        id: 'misty_border',
        name: 'Misty Border',
        type: 'field',
        tilemapPath: 'assets/maps/misty_border.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'wisp_1', templateId: 'wisp', position: { x: 150, y: 180 }, level: 38 },
          { id: 'ghost_soldier_1', templateId: 'ghost_soldier', position: { x: 250, y: 220 }, level: 40 },
          { id: 'wisp_2', templateId: 'wisp', position: { x: 350, y: 180 }, level: 40 },
        ],
        chestSpawns: [
          { id: 'mb_chest_1', position: { x: 300, y: 150 }, items: ['spirit_ward'], gold: 180 },
        ],
        npcSpawns: [
          { id: 'ghost_guide', npcId: 'ghost_guide', name: 'Spirit Guide', position: { x: 100, y: 200 }, dialogTreeId: 'ghostlands_warning', sprite: 'necromancer' },
        ],
        exits: [
          { id: 'to_nexus', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'nexus', toSpawnPoint: 'from_ghostlands', direction: 'west' },
          { id: 'to_haunted_moor', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'haunted_moor', toSpawnPoint: 'from_border', direction: 'east' },
        ],
        bgm: 'Dungeon_darkfnt1_mvt',
        lighting: 'night',
      },
      {
        id: 'haunted_moor',
        name: 'Haunted Moor',
        type: 'field',
        tilemapPath: 'assets/maps/haunted_moor.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 50, y: 200 },
        enemySpawns: [
          { id: 'banshee_1', templateId: 'banshee', position: { x: 150, y: 150 }, level: 42 },
          { id: 'wraith_knight_1', templateId: 'wraith_knight', position: { x: 300, y: 250 }, level: 44 },
          { id: 'soul_devourer_1', templateId: 'soul_devourer', position: { x: 250, y: 100 }, level: 45 },
        ],
        chestSpawns: [
          { id: 'hm_chest_1', position: { x: 350, y: 200 }, items: ['spectral_scythe'], gold: 220 },
        ],
        npcSpawns: [
          { id: 'draven_recruit', npcId: 'draven_recruit', name: 'Draven', position: { x: 200, y: 250 }, dialogTreeId: 'draven_recruitment', questGiver: true, sprite: 'necromancer' },
        ],
        exits: [
          { id: 'to_misty_border', trigger: { x: 0, y: 180, width: 5, height: 40 }, toArea: 'misty_border', toSpawnPoint: 'from_moor', direction: 'west' },
          { id: 'to_soul_rest', trigger: { x: 395, y: 180, width: 5, height: 40 }, toArea: 'soul_rest', toSpawnPoint: 'from_moor', direction: 'east' },
        ],
        bgm: 'Dungeon_darkfnt2_mvt',
        lighting: 'night',
      },
      {
        id: 'soul_rest',
        name: 'Soul Rest',
        type: 'town',
        tilemapPath: 'assets/maps/soul_rest.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 300 },
        enemySpawns: [],
        chestSpawns: [],
        npcSpawns: [
          { id: 'deathveil_leader', npcId: 'deathveil_leader', name: 'High Warden Moros', position: { x: 200, y: 200 }, dialogTreeId: 'deathveil_leader', shopId: 'spirit_gear', sprite: 'necromancer' },
        ],
        exits: [
          { id: 'to_haunted_moor', trigger: { x: 0, y: 280, width: 5, height: 40 }, toArea: 'haunted_moor', toSpawnPoint: 'from_rest', direction: 'west' },
          { id: 'to_etherium', trigger: { x: 395, y: 150, width: 5, height: 40 }, toArea: 'etherium', toSpawnPoint: 'from_rest', direction: 'east' },
        ],
        bgm: 'Town_darkfnt1_mvt',
        lighting: 'interior',
      },
      {
        id: 'etherium',
        name: 'The Etherium',
        type: 'dungeon',
        tilemapPath: 'assets/maps/etherium.json',
        tilesetBasePath: 'assets/tilesets/',
        collisionLayer: 'collision',
        playerSpawn: { x: 200, y: 350 },
        enemySpawns: [
          { id: 'soul_colossus_1', templateId: 'soul_colossus', position: { x: 150, y: 250 }, level: 48 },
          { id: 'spirit_lord_1', templateId: 'spirit_lord', position: { x: 300, y: 200 }, level: 50 },
          { id: 'death_avatar_1', templateId: 'death_avatar', position: { x: 200, y: 100 }, level: 55 },
        ],
        chestSpawns: [
          { id: 'et_chest_1', position: { x: 250, y: 150 }, items: ['spirit_prism_shard'], gold: 500 },
        ],
        npcSpawns: [],
        exits: [
          { id: 'to_soul_rest', trigger: { x: 180, y: 395, width: 40, height: 5 }, toArea: 'soul_rest', toSpawnPoint: 'from_etherium', direction: 'south' },
        ],
        bgm: 'Dungeon_darkfnt3_mvt',
        lighting: 'cave',
      },
    ],
    towns: ['soul_rest'],
    dungeons: ['haunted_moor', 'etherium'],
    shardTemple: 'etherium',
    bossId: 'death_avatar',
    music: 'Dungeon_darkfnt1_mvt',
  },
};

// Helper functions
export function getRegion(id: string): Region | undefined {
  return REGIONS[id];
}

export function getAllRegions(): Region[] {
  return Object.values(REGIONS);
}

export function getRegionByElement(element: string): Region | undefined {
  return getAllRegions().find(r => r.element === element);
}

export function getAllAreas(): Area[] {
  return getAllRegions().flatMap(r => r.areas);
}

export function getArea(id: string): Area | undefined {
  return getAllAreas().find(a => a.id === id);
}
