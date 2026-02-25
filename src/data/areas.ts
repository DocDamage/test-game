/**
 * Area Data
 * 
 * Contains all area definitions for the game.
 */

import { Area } from '../maps/area-manager';

export const AREAS: Area[] = [
  // Castle Town - Starting area
  {
    id: 'town_outside_castle',
    name: 'Castle Town',
    type: 'town',
    tilemapPath: 'assets/maps/town_outside_castle.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 200 },
    
    enemySpawns: [], // No enemies in town
    
    chestSpawns: [
      {
        id: 'town_chest_1',
        position: { x: 350, y: 150 },
        items: ['health_potion', 'health_potion'],
        gold: 25,
      },
    ],
    
    npcSpawns: [
      {
        id: 'merchant_1',
        npcId: 'shopkeeper_thorne',
        name: 'Shopkeeper Thorne',
        position: { x: 150, y: 120 },
        dialogTreeId: 'shopkeeper',
        shopId: 'general_store',
        sprite: 'merchant',
      },
      {
        id: 'elder_1',
        npcId: 'elder_rowan',
        name: 'Elder Rowan',
        position: { x: 300, y: 180 },
        dialogTreeId: 'quest_giver',
        questGiver: true,
        sprite: 'elder',
      },
      {
        id: 'villager_1',
        npcId: 'villager_mira',
        name: 'Villager Mira',
        position: { x: 250, y: 250 },
        dialogTreeId: 'villager',
        sprite: 'villager_female',
      },
      {
        id: 'guard_1',
        npcId: 'guard',
        name: 'Town Guard',
        position: { x: 380, y: 180 },
        sprite: 'guard',
      },
    ],
    
    exits: [
      {
        id: 'to_forest',
        trigger: { x: 395, y: 200, width: 5, height: 40 },
        toArea: 'forest_path',
        toSpawnPoint: 'from_town',
        direction: 'east',
      },
    ],
    
    bgm: 'Town_real1_mvt',
    lighting: 'day',
  },

  // Whispering Woods - Combat area
  {
    id: 'forest_path',
    name: 'Whispering Woods',
    type: 'field',
    tilemapPath: 'assets/maps/forest_path.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 50, y: 120 },
    
    enemySpawns: [
      {
        id: 'goblin_1',
        templateId: 'goblin_scout',
        position: { x: 150, y: 100 },
        level: 1,
        respawnTime: 60,
        patrolPath: [
          { x: 150, y: 100 },
          { x: 200, y: 100 },
        ],
      },
      {
        id: 'goblin_2',
        templateId: 'goblin_warrior',
        position: { x: 250, y: 150 },
        level: 2,
        respawnTime: 90,
      },
      {
        id: 'wolf_1',
        templateId: 'wolf',
        position: { x: 180, y: 200 },
        level: 2,
        respawnTime: 60,
      },
      {
        id: 'slime_1',
        templateId: 'green_slime',
        position: { x: 100, y: 180 },
        level: 1,
        respawnTime: 30,
      },
      {
        id: 'slime_2',
        templateId: 'blue_slime',
        position: { x: 300, y: 120 },
        level: 2,
        respawnTime: 30,
      },
    ],
    
    chestSpawns: [
      {
        id: 'forest_chest_1',
        position: { x: 320, y: 80 },
        items: ['iron_sword'],
        gold: 50,
      },
      {
        id: 'forest_chest_2',
        position: { x: 120, y: 220 },
        items: ['mana_potion', 'health_potion'],
      },
    ],
    
    npcSpawns: [
      {
        id: 'hermit',
        npcId: 'forest_hermit',
        name: 'Old Hermit',
        position: { x: 350, y: 200 },
        dialogTreeId: 'hermit',
        questGiver: true,
        sprite: 'hermit',
      },
    ],
    
    exits: [
      {
        id: 'to_town',
        trigger: { x: 0, y: 100, width: 5, height: 40 },
        toArea: 'town_outside_castle',
        toSpawnPoint: 'from_forest',
        direction: 'west',
      },
      {
        id: 'to_cave',
        trigger: { x: 380, y: 220, width: 20, height: 20 },
        toArea: 'hidden_cave',
        toSpawnPoint: 'from_forest',
        direction: 'east',
      },
    ],
    
    bgm: 'Field_fnt1_mvt',
    lighting: 'day',
  },

  // Shadow Cave - Dungeon
  {
    id: 'hidden_cave',
    name: 'Shadow Cave',
    type: 'cave',
    tilemapPath: 'assets/maps/hidden_cave.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 50, y: 200 },
    
    enemySpawns: [
      {
        id: 'bat_1',
        templateId: 'giant_bat',
        position: { x: 150, y: 150 },
        level: 2,
      },
      {
        id: 'slime_cave_1',
        templateId: 'red_slime',
        position: { x: 200, y: 100 },
        level: 3,
      },
      {
        id: 'skeleton_1',
        templateId: 'skeleton',
        position: { x: 300, y: 180 },
        level: 3,
      },
      {
        id: 'cave_troll_boss',
        templateId: 'cave_troll',
        position: { x: 350, y: 120 },
        level: 5,
        // Boss doesn't respawn
      },
    ],
    
    chestSpawns: [
      {
        id: 'cave_chest_1',
        position: { x: 250, y: 150 },
        items: ['cave_key'],
        locked: true,
      },
      {
        id: 'cave_chest_2',
        position: { x: 360, y: 100 },
        items: ['flame_blade', 'elixir'],
        gold: 200,
        locked: true,
        keyItem: 'cave_key',
      },
    ],
    
    npcSpawns: [
      {
        id: 'prisoner',
        npcId: 'imprisoned_merchant',
        name: 'Imprisoned Merchant',
        position: { x: 320, y: 160 },
        dialogTreeId: 'prisoner',
        sprite: 'merchant_injured',
      },
    ],
    
    exits: [
      {
        id: 'to_forest',
        trigger: { x: 0, y: 180, width: 5, height: 40 },
        toArea: 'forest_path',
        toSpawnPoint: 'from_cave',
        direction: 'west',
      },
      {
        id: 'to_secret',
        trigger: { x: 380, y: 100, width: 20, height: 40 },
        toArea: 'secret_area',
        toSpawnPoint: 'from_cave',
        direction: 'east',
        locked: true,
        requiredKey: 'cave_key',
      },
    ],
    
    bgm: 'Dungeon_real1_mvt',
    lighting: 'cave',
  },

  // ============================================================================
  // NEW TOWNS
  // ============================================================================

  // Port Azure - Abyssal Depths
  {
    id: 'town_port_azure',
    name: 'Port Azure',
    type: 'town',
    tilemapPath: 'assets/maps/port_azure.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 300 },
    
    enemySpawns: [],
    
    chestSpawns: [
      {
        id: 'port_azure_chest_1',
        position: { x: 350, y: 250 },
        items: ['water_breathing_charm', 'health_potion'],
        gold: 75,
      },
    ],
    
    npcSpawns: [
      {
        id: 'dockmaster',
        npcId: 'dockmaster_brine',
        name: 'Dockmaster Brine',
        position: { x: 150, y: 350 },
        dialogTreeId: 'dockmaster_info',
        sprite: 'sailor',
      },
      {
        id: 'sea_captain',
        npcId: 'captain_saltbeard',
        name: 'Captain Saltbeard',
        position: { x: 300, y: 320 },
        dialogTreeId: 'captain_tales',
        questGiver: true,
        sprite: 'pirate',
      },
      {
        id: 'fish_merchant',
        npcId: 'fish_merchant_nell',
        name: 'Nell the Fish Merchant',
        position: { x: 250, y: 200 },
        dialogTreeId: 'fish_shop',
        shopId: 'nautical_supplies',
        sprite: 'merchant_female',
      },
    ],
    
    exits: [
      {
        id: 'to_coral_shores',
        trigger: { x: 0, y: 280, width: 5, height: 40 },
        toArea: 'coral_shores',
        toSpawnPoint: 'from_port_azure',
        direction: 'west',
      },
      {
        id: 'to_sunken_cathedral',
        trigger: { x: 395, y: 300, width: 5, height: 40 },
        toArea: 'dungeon_sunken_cathedral',
        toSpawnPoint: 'from_port_azure',
        direction: 'east',
      },
    ],
    
    bgm: 'Town_chi1_mvt',
    lighting: 'day',
  },

  // Ashford Village - Firepeaks
  {
    id: 'town_ashford_village',
    name: 'Ashford Village',
    type: 'town',
    tilemapPath: 'assets/maps/ashford_village.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 300 },
    
    enemySpawns: [],
    
    chestSpawns: [
      {
        id: 'ashford_chest_1',
        position: { x: 150, y: 150 },
        items: ['fire_ward_potion', 'mining_pick'],
        gold: 50,
      },
    ],
    
    npcSpawns: [
      {
        id: 'mine_foreman',
        npcId: 'foreman_gravel',
        name: 'Foreman Gravel',
        position: { x: 300, y: 200 },
        dialogTreeId: 'mine_quest',
        questGiver: true,
        sprite: 'miner',
      },
      {
        id: 'worried_wife',
        npcId: 'mrs_ashford',
        name: 'Mrs. Ashford',
        position: { x: 150, y: 250 },
        dialogTreeId: 'worried_wife_quest',
        questGiver: true,
        sprite: 'villager_female',
      },
      {
        id: 'injured_miner',
        npcId: 'miner_tom',
        name: 'Injured Miner Tom',
        position: { x: 350, y: 280 },
        dialogTreeId: 'injured_miner_info',
        sprite: 'miner_injured',
      },
      {
        id: 'mining_vendor',
        npcId: 'gear_vendor',
        name: 'Mining Gear Vendor',
        position: { x: 250, y: 150 },
        dialogTreeId: 'mining_shop',
        shopId: 'mining_gear',
        sprite: 'merchant',
      },
    ],
    
    exits: [
      {
        id: 'to_magma_fields',
        trigger: { x: 200, y: 395, width: 40, height: 5 },
        toArea: 'magma_fields',
        toSpawnPoint: 'from_ashford',
        direction: 'south',
      },
      {
        id: 'to_magma_core_mines',
        trigger: { x: 395, y: 200, width: 5, height: 40 },
        toArea: 'dungeon_magma_core',
        toSpawnPoint: 'from_ashford',
        direction: 'east',
      },
    ],
    
    bgm: 'Town_arb1_mvt',
    lighting: 'interior',
  },

  // Moonshadow Hamlet - Forgotten Ruins
  {
    id: 'town_moonshadow_hamlet',
    name: 'Moonshadow Hamlet',
    type: 'town',
    tilemapPath: 'assets/maps/moonshadow_hamlet.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 300 },
    
    enemySpawns: [],
    
    chestSpawns: [
      {
        id: 'moonshadow_chest_1',
        position: { x: 350, y: 200 },
        items: ['shadow_cloak', 'smoke_bomb'],
        gold: 100,
      },
    ],
    
    npcSpawns: [
      {
        id: 'shadow_merchant',
        npcId: 'shadow_trader',
        name: 'Shadow Trader',
        position: { x: 150, y: 200 },
        dialogTreeId: 'shadow_shop',
        shopId: 'shadow_gear',
        sprite: 'rogue',
      },
      {
        id: 'escaped_prisoner',
        npcId: 'prisoner_vex',
        name: 'Escaped Prisoner Vex',
        position: { x: 300, y: 250 },
        dialogTreeId: 'escapee_tale',
        questGiver: true,
        sprite: 'prisoner',
      },
      {
        id: 'informant',
        npcId: 'whisper',
        name: 'Whisper the Informant',
        position: { x: 250, y: 150 },
        dialogTreeId: 'info_broker',
        shopId: 'info_broker_shop',
        sprite: 'spy',
      },
    ],
    
    exits: [
      {
        id: 'to_ruins_entrance',
        trigger: { x: 0, y: 280, width: 5, height: 40 },
        toArea: 'ruins_entrance',
        toSpawnPoint: 'from_moonshadow',
        direction: 'west',
      },
      {
        id: 'to_whispering_catacombs',
        trigger: { x: 395, y: 200, width: 5, height: 40 },
        toArea: 'dungeon_whispering_catacombs',
        toSpawnPoint: 'from_moonshadow',
        direction: 'east',
      },
    ],
    
    bgm: 'Town_ja1_mvt',
    lighting: 'night',
  },

  // Starfall Observatory - Storm Skies
  {
    id: 'town_starfall_observatory',
    name: 'Starfall Observatory',
    type: 'town',
    tilemapPath: 'assets/maps/starfall_observatory.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 350 },
    
    enemySpawns: [],
    
    chestSpawns: [
      {
        id: 'starfall_chest_1',
        position: { x: 300, y: 200 },
        items: ['star_chart', 'wind_charm'],
        gold: 150,
      },
    ],
    
    npcSpawns: [
      {
        id: 'stargazer',
        npcId: 'astronomer_elara',
        name: 'Astronomer Elara',
        position: { x: 200, y: 200 },
        dialogTreeId: 'stargazer_info',
        questGiver: true,
        sprite: 'mage',
      },
      {
        id: 'storm_researcher',
        npcId: 'dr_voltarus',
        name: 'Dr. Voltarus',
        position: { x: 350, y: 250 },
        dialogTreeId: 'storm_research',
        questGiver: true,
        sprite: 'scientist',
      },
      {
        id: 'airship_captain',
        npcId: 'captain_skysail',
        name: 'Captain Skysail',
        position: { x: 150, y: 280 },
        dialogTreeId: 'airship_shop',
        shopId: 'sky_gear',
        sprite: 'pilot',
      },
    ],
    
    exits: [
      {
        id: 'to_cloud_docks',
        trigger: { x: 180, y: 395, width: 40, height: 5 },
        toArea: 'cloud_docks',
        toSpawnPoint: 'from_observatory',
        direction: 'south',
      },
      {
        id: 'to_thunder_peak_spire',
        trigger: { x: 395, y: 200, width: 5, height: 40 },
        toArea: 'dungeon_thunder_peak',
        toSpawnPoint: 'from_observatory',
        direction: 'east',
      },
    ],
    
    bgm: 'Town_ja2_mvt',
    lighting: 'interior',
  },

  // ============================================================================
  // NEW DUNGEONS
  // ============================================================================

  // The Sunken Cathedral - Abyssal Depths (level 18-22)
  {
    id: 'dungeon_sunken_cathedral',
    name: 'The Sunken Cathedral',
    type: 'dungeon',
    tilemapPath: 'assets/maps/sunken_cathedral.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 50, y: 350 },
    
    enemySpawns: [
      {
        id: 'drowned_priest_1',
        templateId: 'drowned_priest',
        position: { x: 150, y: 300 },
        level: 18,
        respawnTime: 90,
      },
      {
        id: 'drowned_priest_2',
        templateId: 'drowned_priest',
        position: { x: 300, y: 280 },
        level: 19,
        respawnTime: 90,
      },
      {
        id: 'water_elemental_1',
        templateId: 'water_elemental',
        position: { x: 200, y: 200 },
        level: 20,
        respawnTime: 120,
      },
      {
        id: 'shark_swarm_1',
        templateId: 'shark_swarm',
        position: { x: 350, y: 150 },
        level: 20,
        respawnTime: 60,
      },
      {
        id: 'shark_swarm_2',
        templateId: 'shark_swarm',
        position: { x: 250, y: 100 },
        level: 21,
        respawnTime: 60,
      },
      {
        id: 'bishop_of_the_deep',
        templateId: 'bishop_deep',
        position: { x: 350, y: 200 },
        level: 22,
        // Boss doesn't respawn
      },
    ],
    
    chestSpawns: [
      {
        id: 'cathedral_chest_1',
        position: { x: 150, y: 150 },
        items: ['water_relic'],
        gold: 300,
        locked: true,
      },
      {
        id: 'cathedral_chest_2',
        position: { x: 300, y: 100 },
        items: ['trident_of_tides', 'mana_potion', 'mana_potion'],
        gold: 200,
      },
    ],
    
    npcSpawns: [
      {
        id: 'drowned_librarian',
        npcId: 'librarian_ghost',
        name: 'Drowned Librarian',
        position: { x: 200, y: 250 },
        dialogTreeId: 'cathedral_lore',
        sprite: 'ghost',
      },
    ],
    
    exits: [
      {
        id: 'to_port_azure',
        trigger: { x: 0, y: 330, width: 5, height: 40 },
        toArea: 'town_port_azure',
        toSpawnPoint: 'from_cathedral',
        direction: 'west',
      },
    ],
    
    bgm: 'Dungeon_chi2_mvt',
    lighting: 'cave',
  },

  // Magma Core Mines - Firepeaks (level 12-16)
  {
    id: 'dungeon_magma_core',
    name: 'Magma Core Mines',
    type: 'dungeon',
    tilemapPath: 'assets/maps/magma_core_mines.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 50, y: 200 },
    
    enemySpawns: [
      {
        id: 'magma_elemental_1',
        templateId: 'magma_elemental',
        position: { x: 150, y: 150 },
        level: 12,
        respawnTime: 90,
      },
      {
        id: 'magma_elemental_2',
        templateId: 'magma_elemental',
        position: { x: 300, y: 180 },
        level: 13,
        respawnTime: 90,
      },
      {
        id: 'fire_imp_1',
        templateId: 'fire_imp',
        position: { x: 200, y: 250 },
        level: 13,
        respawnTime: 60,
      },
      {
        id: 'fire_imp_2',
        templateId: 'fire_imp',
        position: { x: 350, y: 220 },
        level: 14,
        respawnTime: 60,
      },
      {
        id: 'lava_worm_1',
        templateId: 'lava_worm',
        position: { x: 250, y: 120 },
        level: 15,
        respawnTime: 120,
      },
      {
        id: 'magma_lord',
        templateId: 'magma_lord',
        position: { x: 350, y: 100 },
        level: 16,
        // Boss doesn't respawn
      },
    ],
    
    chestSpawns: [
      {
        id: 'magma_chest_1',
        position: { x: 150, y: 300 },
        items: ['fire_gem'],
        gold: 250,
        locked: true,
      },
      {
        id: 'magma_chest_2',
        position: { x: 300, y: 250 },
        items: ['inferno_pickaxe', 'fire_resist_potion', 'fire_resist_potion'],
        gold: 150,
      },
    ],
    
    npcSpawns: [
      {
        id: 'trapped_miner',
        npcId: 'miner_trapped',
        name: 'Trapped Miner',
        position: { x: 200, y: 200 },
        dialogTreeId: 'rescue_quest',
        questGiver: true,
        sprite: 'miner_injured',
      },
    ],
    
    exits: [
      {
        id: 'to_ashford_village',
        trigger: { x: 0, y: 180, width: 5, height: 40 },
        toArea: 'town_ashford_village',
        toSpawnPoint: 'from_magma_core',
        direction: 'west',
      },
    ],
    
    bgm: 'Dungeon_arb1_mvt',
    lighting: 'cave',
  },

  // The Whispering Catacombs - Forgotten Ruins (level 20-25)
  {
    id: 'dungeon_whispering_catacombs',
    name: 'The Whispering Catacombs',
    type: 'dungeon',
    tilemapPath: 'assets/maps/whispering_catacombs.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 50 },
    
    enemySpawns: [
      {
        id: 'skeleton_1',
        templateId: 'skeleton_warrior',
        position: { x: 150, y: 150 },
        level: 20,
        respawnTime: 60,
      },
      {
        id: 'skeleton_2',
        templateId: 'skeleton_archer',
        position: { x: 300, y: 180 },
        level: 21,
        respawnTime: 60,
      },
      {
        id: 'wraith_1',
        templateId: 'shadow_wraith',
        position: { x: 250, y: 250 },
        level: 22,
        respawnTime: 90,
      },
      {
        id: 'wraith_2',
        templateId: 'shadow_wraith',
        position: { x: 350, y: 300 },
        level: 23,
        respawnTime: 90,
      },
      {
        id: 'tomb_guardian_1',
        templateId: 'tomb_guardian',
        position: { x: 200, y: 350 },
        level: 24,
        respawnTime: 120,
      },
      {
        id: 'lich_king',
        templateId: 'lich_king',
        position: { x: 300, y: 350 },
        level: 25,
        // Boss doesn't respawn
      },
    ],
    
    chestSpawns: [
      {
        id: 'catacombs_chest_1',
        position: { x: 150, y: 300 },
        items: ['shadow_artifact'],
        gold: 400,
        locked: true,
      },
      {
        id: 'catacombs_chest_2',
        position: { x: 350, y: 200 },
        items: ['necromancers_staff', 'soul_gem', 'soul_gem'],
        gold: 250,
      },
    ],
    
    npcSpawns: [
      {
        id: 'ancient_ghost',
        npcId: 'king_ghost',
        name: 'Ghost of King Aldric',
        position: { x: 250, y: 280 },
        dialogTreeId: 'ancient_king_lore',
        sprite: 'ghost_king',
      },
    ],
    
    exits: [
      {
        id: 'to_moonshadow_hamlet',
        trigger: { x: 180, y: 0, width: 40, height: 5 },
        toArea: 'town_moonshadow_hamlet',
        toSpawnPoint: 'from_catacombs',
        direction: 'north',
      },
    ],
    
    bgm: 'Dungeon_darkfnt2_mvt',
    lighting: 'cave',
  },

  // Thunder Peak Spire - Storm Skies (level 28-32)
  {
    id: 'dungeon_thunder_peak',
    name: 'Thunder Peak Spire',
    type: 'dungeon',
    tilemapPath: 'assets/maps/thunder_peak_spire.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 380 },
    
    enemySpawns: [
      {
        id: 'storm_elemental_1',
        templateId: 'storm_elemental',
        position: { x: 150, y: 300 },
        level: 28,
        respawnTime: 90,
      },
      {
        id: 'storm_elemental_2',
        templateId: 'storm_elemental',
        position: { x: 300, y: 280 },
        level: 29,
        respawnTime: 90,
      },
      {
        id: 'thunder_bird_1',
        templateId: 'thunder_bird',
        position: { x: 250, y: 200 },
        level: 30,
        respawnTime: 120,
      },
      {
        id: 'thunder_bird_2',
        templateId: 'thunder_bird',
        position: { x: 350, y: 150 },
        level: 31,
        respawnTime: 120,
      },
      {
        id: 'lightning_wisp_1',
        templateId: 'lightning_wisp',
        position: { x: 150, y: 150 },
        level: 31,
        respawnTime: 60,
      },
      {
        id: 'storm_tyrant',
        templateId: 'storm_tyrant',
        position: { x: 200, y: 100 },
        level: 32,
        // Boss doesn't respawn
      },
    ],
    
    chestSpawns: [
      {
        id: 'spire_chest_1',
        position: { x: 350, y: 250 },
        items: ['air_essence'],
        gold: 500,
        locked: true,
      },
      {
        id: 'spire_chest_2',
        position: { x: 300, y: 100 },
        items: ['storm_caller', 'lightning_rod'],
        gold: 300,
      },
    ],
    
    npcSpawns: [
      {
        id: 'trapped_researcher',
        npcId: 'researcher_trapped',
        name: 'Trapped Researcher',
        position: { x: 250, y: 250 },
        dialogTreeId: 'spire_rescue',
        questGiver: true,
        sprite: 'scientist',
      },
    ],
    
    exits: [
      {
        id: 'to_starfall_observatory',
        trigger: { x: 180, y: 395, width: 40, height: 5 },
        toArea: 'town_starfall_observatory',
        toSpawnPoint: 'from_spire',
        direction: 'south',
      },
    ],
    
    bgm: 'Dungeon_ja3_mvt',
    lighting: 'cave',
  },

  // The Verdant Maze - Verdant Forests (level 8-12)
  {
    id: 'dungeon_verdant_maze',
    name: 'The Verdant Maze',
    type: 'dungeon',
    tilemapPath: 'assets/maps/verdant_maze.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 50, y: 200 },
    
    enemySpawns: [
      {
        id: 'thornling_1',
        templateId: 'thornling',
        position: { x: 150, y: 150 },
        level: 8,
        respawnTime: 60,
      },
      {
        id: 'thornling_2',
        templateId: 'thornling',
        position: { x: 300, y: 180 },
        level: 9,
        respawnTime: 60,
      },
      {
        id: 'plant_monster_1',
        templateId: 'vine_beast',
        position: { x: 200, y: 250 },
        level: 10,
        respawnTime: 90,
      },
      {
        id: 'plant_monster_2',
        templateId: 'vine_beast',
        position: { x: 350, y: 220 },
        level: 11,
        respawnTime: 90,
      },
      {
        id: 'corrupted_beast_1',
        templateId: 'corrupted_wolf',
        position: { x: 250, y: 120 },
        level: 11,
        respawnTime: 60,
      },
      {
        id: 'maze_keeper',
        templateId: 'maze_keeper',
        position: { x: 350, y: 100 },
        level: 12,
        // Boss doesn't respawn
      },
    ],
    
    chestSpawns: [
      {
        id: 'maze_chest_1',
        position: { x: 150, y: 300 },
        items: ['nature_seed'],
        gold: 200,
        locked: true,
      },
      {
        id: 'maze_chest_2',
        position: { x: 300, y: 250 },
        items: ['thorn_blade', 'herbal_remedy', 'antidote'],
        gold: 100,
      },
    ],
    
    npcSpawns: [
      {
        id: 'lost_adventurer',
        npcId: 'adventurer_lost',
        name: 'Lost Adventurer',
        position: { x: 200, y: 200 },
        dialogTreeId: 'lost_in_maze',
        questGiver: true,
        sprite: 'adventurer',
      },
    ],
    
    exits: [
      {
        id: 'to_grove_village',
        trigger: { x: 0, y: 180, width: 5, height: 40 },
        toArea: 'grove_village',
        toSpawnPoint: 'from_maze',
        direction: 'west',
      },
    ],
    
    bgm: 'Dungeon_fnt1_mvt',
    lighting: 'day',
  },

  // Crystal Caverns - Crystal Spires (level 38-42)
  {
    id: 'dungeon_crystal_caverns',
    name: 'Crystal Caverns',
    type: 'dungeon',
    tilemapPath: 'assets/maps/crystal_caverns.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 350 },
    
    enemySpawns: [
      {
        id: 'crystal_golem_1',
        templateId: 'crystal_golem',
        position: { x: 150, y: 300 },
        level: 38,
        respawnTime: 120,
      },
      {
        id: 'crystal_golem_2',
        templateId: 'crystal_golem',
        position: { x: 300, y: 280 },
        level: 39,
        respawnTime: 120,
      },
      {
        id: 'light_spirit_1',
        templateId: 'light_spirit',
        position: { x: 200, y: 200 },
        level: 40,
        respawnTime: 90,
      },
      {
        id: 'prism_beast_1',
        templateId: 'prism_beast',
        position: { x: 350, y: 150 },
        level: 41,
        respawnTime: 120,
      },
      {
        id: 'prism_beast_2',
        templateId: 'prism_beast',
        position: { x: 250, y: 100 },
        level: 41,
        respawnTime: 120,
      },
      {
        id: 'crystal_queen',
        templateId: 'crystal_queen',
        position: { x: 350, y: 200 },
        level: 42,
        // Boss doesn't respawn
      },
    ],
    
    chestSpawns: [
      {
        id: 'crystal_chest_1',
        position: { x: 150, y: 150 },
        items: ['light_prism'],
        gold: 600,
        locked: true,
      },
      {
        id: 'crystal_chest_2',
        position: { x: 300, y: 100 },
        items: ['prism_staff', 'crystal_shield', 'elixir'],
        gold: 400,
      },
    ],
    
    npcSpawns: [
      {
        id: 'crystal_scholar',
        npcId: 'scholar_crystal',
        name: 'Crystal Scholar',
        position: { x: 200, y: 250 },
        dialogTreeId: 'cavern_lore',
        sprite: 'mage',
      },
    ],
    
    exits: [
      {
        id: 'to_radiant_sanctum',
        trigger: { x: 180, y: 395, width: 40, height: 5 },
        toArea: 'radiant_sanctum',
        toSpawnPoint: 'from_caverns',
        direction: 'south',
      },
    ],
    
    bgm: 'Thema_real3_mvt',
    lighting: 'day',
  },

  // ============================================================================
  // SECRET DUNGEON - The Void Nexus (level 50-60)
  // ============================================================================
  {
    id: 'dungeon_void_nexus',
    name: 'The Void Nexus',
    type: 'dungeon',
    tilemapPath: 'assets/maps/void_nexus.json',
    tilesetBasePath: 'assets/tilesets/',
    collisionLayer: 'collision',
    
    playerSpawn: { x: 200, y: 350 },
    
    enemySpawns: [
      {
        id: 'void_horror_1',
        templateId: 'void_horror',
        position: { x: 150, y: 300 },
        level: 50,
        respawnTime: 180,
      },
      {
        id: 'void_horror_2',
        templateId: 'void_horror',
        position: { x: 350, y: 280 },
        level: 52,
        respawnTime: 180,
      },
      {
        id: 'reality_tear_1',
        templateId: 'reality_tear',
        position: { x: 200, y: 200 },
        level: 54,
        respawnTime: 240,
      },
      {
        id: 'reality_tear_2',
        templateId: 'reality_tear',
        position: { x: 300, y: 150 },
        level: 56,
        respawnTime: 240,
      },
      {
        id: 'cosmic_abomination_1',
        templateId: 'cosmic_abomination',
        position: { x: 250, y: 100 },
        level: 58,
        respawnTime: 300,
      },
      {
        id: 'void_secret_1',
        templateId: 'secret_monster_1',
        position: { x: 100, y: 150 },
        level: 55,
        respawnTime: 600,
      },
      {
        id: 'void_secret_2',
        templateId: 'secret_monster_2',
        position: { x: 350, y: 100 },
        level: 57,
        respawnTime: 600,
      },
      {
        id: 'void_secret_3',
        templateId: 'secret_monster_3',
        position: { x: 150, y: 250 },
        level: 59,
        respawnTime: 600,
      },
      {
        id: 'void_secret_4',
        templateId: 'secret_monster_4',
        position: { x: 300, y: 250 },
        level: 60,
        respawnTime: 600,
      },
      {
        id: 'void_secret_5',
        templateId: 'secret_monster_5',
        position: { x: 200, y: 50 },
        level: 60,
        respawnTime: 600,
      },
      {
        id: 'void_secret_6',
        templateId: 'secret_monster_6',
        position: { x: 250, y: 50 },
        level: 60,
        respawnTime: 600,
      },
    ],
    
    chestSpawns: [
      {
        id: 'void_chest_1',
        position: { x: 150, y: 150 },
        items: ['void_blade', 'reality_cloak'],
        gold: 1000,
        locked: true,
      },
      {
        id: 'void_chest_2',
        position: { x: 350, y: 200 },
        items: ['cosmic_orb', 'void_armor', 'ultimate_potion'],
        gold: 1000,
        locked: true,
      },
      {
        id: 'void_chest_3',
        position: { x: 250, y: 50 },
        items: ['ultimate_gear', 'prism_of_creation'],
        gold: 2000,
        locked: true,
        keyItem: 'nexus_key',
      },
    ],
    
    npcSpawns: [
      {
        id: 'void_watcher',
        npcId: 'watcher_void',
        name: 'The Void Watcher',
        position: { x: 200, y: 250 },
        dialogTreeId: 'void_lore',
        sprite: 'void_entity',
      },
    ],
    
    exits: [
      {
        id: 'to_nexus',
        trigger: { x: 180, y: 395, width: 40, height: 5 },
        toArea: 'nexus',
        toSpawnPoint: 'from_void_nexus',
        direction: 'south',
      },
    ],
    
    bgm: 'Dungeon_darkfnt3_mvt',
    lighting: 'cave',
  },
];

// Area lookup
export const AREA_BY_ID: Map<string, Area> = new Map(
  AREAS.map(area => [area.id, area])
);

/**
 * Get area by ID
 */
export function getArea(id: string): Area | undefined {
  return AREA_BY_ID.get(id);
}

/**
 * Get all areas
 */
export function getAllAreas(): Area[] {
  return AREAS;
}

/**
 * Get starting area
 */
export function getStartingArea(): Area {
  return AREAS[0];
}
