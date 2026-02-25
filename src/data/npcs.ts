/**
 * NPC Database - Legends of the Shattered Realms
 * 
 * All NPCs with their dialogs, shops, and quest roles
 */

// Dialog types for NPC conversations
export interface DialogChoice {
  text: string;
  nextNode?: string;
  nextNodeId?: string;
  action?: string | (() => void);
}

export interface DialogNode {
  id: string;
  text: string;
  speaker: string;
  choices?: DialogChoice[];
  isEnd?: boolean;
}

export interface DialogTree {
  id: string;
  nodes: Record<string, DialogNode>;
  startNode: string;
}

export interface NPC {
  id: string;
  name: string;
  sprite: string;
  faction?: string;
  region: string;
  location: { x: number; y: number };
  dialogTreeId: string;
  shopId?: string;
  isQuestGiver: boolean;
  services?: ('shop' | 'inn' | 'heal' | 'save' | 'craft' | 'train')[];
}

// ============================================================================
// NPC DEFINITIONS
// ============================================================================

export const NPCS: Record<string, NPC> = {
  // FIRE REGION NPCS
  forge_master: {
    id: 'forge_master',
    name: 'Forge Master Ironhand',
    sprite: 'blacksmith',
    faction: 'forge_clan',
    region: 'firepeaks',
    location: { x: 150, y: 200 },
    dialogTreeId: 'forge_master_intro',
    shopId: 'legendary_weapons',
    isQuestGiver: true,
    services: ['shop', 'craft'],
  },
  warlord_ignar: {
    id: 'warlord_ignar',
    name: 'Warlord Ignar',
    sprite: 'guard',
    faction: 'forge_clan',
    region: 'firepeaks',
    location: { x: 350, y: 200 },
    dialogTreeId: 'ignar_confrontation',
    isQuestGiver: true,
  },
  kael_sister_ghost: {
    id: 'kael_sister_ghost',
    name: 'Spirit of Kyra',
    sprite: 'elder',
    faction: 'forge_clan',
    region: 'firepeaks',
    location: { x: 300, y: 150 },
    dialogTreeId: 'kyra_recruitment',
    isQuestGiver: true,
  },
  forge_scout: {
    id: 'forge_scout',
    name: 'Forge Scout',
    sprite: 'soldier',
    faction: 'forge_clan',
    region: 'firepeaks',
    location: { x: 100, y: 180 },
    dialogTreeId: 'fire_warning',
    isQuestGiver: false,
  },
  
  // WATER REGION NPCS
  tide_matriarch: {
    id: 'tide_matriarch',
    name: 'Matriarch Coral',
    sprite: 'elder',
    faction: 'tide_covenant',
    region: 'abyssal_depths',
    location: { x: 200, y: 200 },
    dialogTreeId: 'tide_leader_intro',
    shopId: 'potion_master',
    isQuestGiver: true,
    services: ['shop', 'heal'],
  },
  lira_recruit: {
    id: 'lira_recruit',
    name: 'Lira',
    sprite: 'mermaid',
    faction: 'tide_covenant',
    region: 'abyssal_depths',
    location: { x: 300, y: 250 },
    dialogTreeId: 'lira_recruitment',
    isQuestGiver: true,
  },
  
  // EARTH REGION NPCS
  elder_root: {
    id: 'elder_root',
    name: 'Elder Rootweaver',
    sprite: 'elder',
    faction: 'rootwardens',
    region: 'verdant_forests',
    location: { x: 200, y: 200 },
    dialogTreeId: 'rootwarden_leader_intro',
    shopId: 'nature_armor',
    isQuestGiver: true,
    services: ['shop', 'heal'],
  },
  finn_recruit: {
    id: 'finn_recruit',
    name: 'Finn',
    sprite: 'ranger',
    faction: 'rootwardens',
    region: 'verdant_forests',
    location: { x: 150, y: 250 },
    dialogTreeId: 'finn_recruitment',
    isQuestGiver: true,
  },
  
  // SHADOW REGION NPCS
  veil_master: {
    id: 'veil_master',
    name: 'Shadow Master',
    sprite: 'rogue',
    faction: 'veil_guild',
    region: 'forgotten_ruins',
    location: { x: 200, y: 200 },
    dialogTreeId: 'veil_master_intro',
    shopId: 'shadow_gear',
    isQuestGiver: true,
    services: ['shop'],
  },
  elowen: {
    id: 'elowen',
    name: 'Elowen',
    sprite: 'mage',
    faction: 'veil_guild',
    region: 'forgotten_ruins',
    location: { x: 300, y: 250 },
    dialogTreeId: 'elowen_betrayal',
    isQuestGiver: true,
  },
  sylas_recruit: {
    id: 'sylas_recruit',
    name: 'Sylas',
    sprite: 'rogue',
    faction: 'veil_guild',
    region: 'forgotten_ruins',
    location: { x: 300, y: 250 },
    dialogTreeId: 'sylas_recruitment',
    isQuestGiver: true,
  },
  
  // AIR REGION NPCS
  storm_chief: {
    id: 'storm_chief',
    name: 'Chief Thunderfoot',
    sprite: 'bard',
    faction: 'stormdancers',
    region: 'storm_skies',
    location: { x: 200, y: 200 },
    dialogTreeId: 'storm_chief_intro',
    shopId: 'wind_gear',
    isQuestGiver: true,
    services: ['shop'],
  },
  elara_recruit: {
    id: 'elara_recruit',
    name: 'Elara',
    sprite: 'bard',
    faction: 'stormdancers',
    region: 'storm_skies',
    location: { x: 200, y: 200 },
    dialogTreeId: 'elara_recruitment',
    isQuestGiver: true,
  },
  
  // LIGHTNING REGION NPCS
  collective_leader: {
    id: 'collective_leader',
    name: 'Chief Inventor Volta',
    sprite: 'engineer',
    faction: 'thunder_collective',
    region: 'stormforge',
    location: { x: 200, y: 200 },
    dialogTreeId: 'collective_leader_intro',
    shopId: 'gadget_shop',
    isQuestGiver: true,
    services: ['shop', 'craft'],
  },
  thorne_recruit: {
    id: 'thorne_recruit',
    name: 'Thorne',
    sprite: 'engineer',
    faction: 'thunder_collective',
    region: 'stormforge',
    location: { x: 200, y: 250 },
    dialogTreeId: 'thorne_recruitment',
    isQuestGiver: true,
  },
  
  // LIGHT REGION NPCS
  choir_leader: {
    id: 'choir_leader',
    name: 'High Cantor Lumin',
    sprite: 'priest',
    faction: 'radiant_choir',
    region: 'crystal_spires',
    location: { x: 200, y: 200 },
    dialogTreeId: 'choir_leader_intro',
    shopId: 'holy_relics',
    isQuestGiver: true,
    services: ['shop', 'heal'],
  },
  mira_recruit: {
    id: 'mira_recruit',
    name: 'Mira',
    sprite: 'priest',
    faction: 'radiant_choir',
    region: 'crystal_spires',
    location: { x: 300, y: 180 },
    dialogTreeId: 'mira_recruitment',
    isQuestGiver: true,
  },
  
  // SPIRIT REGION NPCS
  deathveil_leader: {
    id: 'deathveil_leader',
    name: 'High Warden Moros',
    sprite: 'necromancer',
    faction: 'deathveil_order',
    region: 'ghostlands',
    location: { x: 200, y: 200 },
    dialogTreeId: 'deathveil_leader_intro',
    shopId: 'spirit_gear',
    isQuestGiver: true,
    services: ['shop'],
  },
  draven_recruit: {
    id: 'draven_recruit',
    name: 'Draven',
    sprite: 'necromancer',
    faction: 'deathveil_order',
    region: 'ghostlands',
    location: { x: 200, y: 250 },
    dialogTreeId: 'draven_recruitment',
    isQuestGiver: true,
  },
  
  // NEXUS NPCS
  elder_sage: {
    id: 'elder_sage',
    name: 'Elder Sage',
    sprite: 'elder',
    region: 'nexus',
    location: { x: 200, y: 150 },
    dialogTreeId: 'main_quest_intro',
    isQuestGiver: true,
    services: ['save'],
  },
  nexus_merchant: {
    id: 'nexus_merchant',
    name: 'Nexus Merchant',
    sprite: 'merchant',
    region: 'nexus',
    location: { x: 300, y: 200 },
    dialogTreeId: 'nexus_shop',
    shopId: 'general_store',
    isQuestGiver: false,
    services: ['shop'],
  },
  nexus_innkeeper: {
    id: 'nexus_innkeeper',
    name: 'Innkeeper',
    sprite: 'merchant',
    region: 'nexus',
    location: { x: 150, y: 250 },
    dialogTreeId: 'nexus_inn',
    isQuestGiver: false,
    services: ['inn', 'heal', 'save'],
  },

  // ============================================================================
  // NEW NPCs - EXPANDED WORLD
  // ============================================================================

  // FIREPEAKS NPCS
  blacksmith_apprentice: {
    id: 'blacksmith_apprentice',
    name: 'Tobin the Apprentice',
    sprite: 'citizen1',
    faction: 'forge_clan',
    region: 'firepeaks',
    location: { x: 180, y: 220 },
    dialogTreeId: 'apprentice_tools',
    isQuestGiver: true,
  },
  lava_miner: {
    id: 'lava_miner',
    name: 'Grunk the Lava Miner',
    sprite: 'citizen2',
    faction: 'forge_clan',
    region: 'firepeaks',
    location: { x: 120, y: 280 },
    dialogTreeId: 'miner_ores',
    isQuestGiver: true,
  },
  fire_priest: {
    id: 'fire_priest',
    name: 'Sister Ember',
    sprite: 'mage3',
    faction: 'forge_clan',
    region: 'firepeaks',
    location: { x: 250, y: 180 },
    dialogTreeId: 'priest_blessing',
    isQuestGiver: true,
    services: ['heal'],
  },

  // ABYSSAL DEPTHS NPCS
  coral_gardener: {
    id: 'coral_gardener',
    name: 'Coralia the Gardener',
    sprite: 'nature2',
    faction: 'tide_covenant',
    region: 'abyssal_depths',
    location: { x: 180, y: 220 },
    dialogTreeId: 'coral_care',
    isQuestGiver: true,
  },
  pearl_diver: {
    id: 'pearl_diver',
    name: 'Deepdelver Nix',
    sprite: 'fighter2',
    faction: 'tide_covenant',
    region: 'abyssal_depths',
    location: { x: 250, y: 300 },
    dialogTreeId: 'pearl_hunt',
    isQuestGiver: true,
  },
  sunken_historian: {
    id: 'sunken_historian',
    name: 'Archivist Murmur',
    sprite: 'reader1',
    faction: 'tide_covenant',
    region: 'abyssal_depths',
    location: { x: 320, y: 180 },
    dialogTreeId: 'ancient_history',
    isQuestGiver: true,
  },

  // VERDANT FORESTS NPCS
  herbalist: {
    id: 'herbalist',
    name: 'Mistress Thyme',
    sprite: 'nature2',
    faction: 'rootwardens',
    region: 'verdant_forests',
    location: { x: 120, y: 180 },
    dialogTreeId: 'herb_knowledge',
    shopId: 'nature_armor',
    isQuestGiver: true,
    services: ['shop'],
  },
  beast_tamer: {
    id: 'beast_tamer',
    name: 'Wildcaller Korr',
    sprite: 'master',
    faction: 'rootwardens',
    region: 'verdant_forests',
    location: { x: 280, y: 220 },
    dialogTreeId: 'tame_beasts',
    isQuestGiver: true,
  },
  druid: {
    id: 'druid',
    name: 'Oakheart Druid',
    sprite: 'mage2',
    faction: 'rootwardens',
    region: 'verdant_forests',
    location: { x: 200, y: 280 },
    dialogTreeId: 'nature_balance',
    isQuestGiver: true,
    services: ['heal'],
  },

  // FORGOTTEN RUINS NPCS
  treasure_hunter: {
    id: 'treasure_hunter',
    name: 'Lucky Jack Digger',
    sprite: 'citizen1',
    faction: 'veil_guild',
    region: 'forgotten_ruins',
    location: { x: 150, y: 150 },
    dialogTreeId: 'treasure_rumor',
    isQuestGiver: true,
  },
  shadow_merchant: {
    id: 'shadow_merchant',
    name: 'Shade Dealer Vex',
    sprite: 'shadow_fighter',
    faction: 'veil_guild',
    region: 'forgotten_ruins',
    location: { x: 350, y: 200 },
    dialogTreeId: 'shadow_deals',
    shopId: 'shadow_gear',
    isQuestGiver: false,
    services: ['shop'],
  },
  ancient_scholar: {
    id: 'ancient_scholar',
    name: 'Professor Dustborn',
    sprite: 'reader2',
    faction: 'veil_guild',
    region: 'forgotten_ruins',
    location: { x: 250, y: 150 },
    dialogTreeId: 'ruin_lore',
    isQuestGiver: true,
  },

  // STORM SKIES NPCS
  sky_sailor: {
    id: 'sky_sailor',
    name: 'Captain Cloudskipper',
    sprite: 'citizen2',
    faction: 'stormdancers',
    region: 'storm_skies',
    location: { x: 150, y: 220 },
    dialogTreeId: 'sky_voyage',
    isQuestGiver: true,
  },
  cloud_farmer: {
    id: 'cloud_farmer',
    name: 'Cirrus Grower',
    sprite: 'nature2',
    faction: 'stormdancers',
    region: 'storm_skies',
    location: { x: 300, y: 250 },
    dialogTreeId: 'cloud_harvest',
    isQuestGiver: true,
  },
  storm_caller: {
    id: 'storm_caller',
    name: 'Tempest Seer',
    sprite: 'mage4',
    faction: 'stormdancers',
    region: 'storm_skies',
    location: { x: 200, y: 150 },
    dialogTreeId: 'storm_ritual',
    isQuestGiver: true,
  },

  // STORMFORGE NPCS
  gearsmith: {
    id: 'gearsmith',
    name: 'Tinker Boltwright',
    sprite: 'master',
    faction: 'thunder_collective',
    region: 'stormforge',
    location: { x: 180, y: 180 },
    dialogTreeId: 'gear_craft',
    shopId: 'gadget_shop',
    isQuestGiver: true,
    services: ['shop', 'craft'],
  },
  automaton_repairer: {
    id: 'automaton_repairer',
    name: 'Fixit Geargrinder',
    sprite: 'citizen2',
    faction: 'thunder_collective',
    region: 'stormforge',
    location: { x: 250, y: 220 },
    dialogTreeId: 'repair_needed',
    isQuestGiver: true,
  },
  lightning_researcher: {
    id: 'lightning_researcher',
    name: 'Doctor Voltz',
    sprite: 'mage1',
    faction: 'thunder_collective',
    region: 'stormforge',
    location: { x: 320, y: 250 },
    dialogTreeId: 'lightning_study',
    isQuestGiver: true,
  },

  // CRYSTAL SPIRES NPCS
  crystal_polisher: {
    id: 'crystal_polisher',
    name: 'Facet Master Jewel',
    sprite: 'citizen1',
    faction: 'radiant_choir',
    region: 'crystal_spires',
    location: { x: 150, y: 220 },
    dialogTreeId: 'crystal_shine',
    isQuestGiver: true,
  },
  light_chanter: {
    id: 'light_chanter',
    name: 'Lumina Chanter',
    sprite: 'mage2',
    faction: 'radiant_choir',
    region: 'crystal_spires',
    location: { x: 280, y: 200 },
    dialogTreeId: 'light_songs',
    isQuestGiver: true,
  },
  prism_scholar: {
    id: 'prism_scholar',
    name: 'Iris Theoretica',
    sprite: 'reader1',
    faction: 'radiant_choir',
    region: 'crystal_spires',
    location: { x: 220, y: 280 },
    dialogTreeId: 'prism_theory',
    isQuestGiver: true,
  },

  // GHOSTLANDS NPCS
  soul_guide: {
    id: 'soul_guide',
    name: 'Guide Beyond',
    sprite: 'evil2',
    faction: 'deathveil_order',
    region: 'ghostlands',
    location: { x: 180, y: 180 },
    dialogTreeId: 'soul_guidance',
    isQuestGiver: true,
  },
  spirit_whisperer: {
    id: 'spirit_whisperer',
    name: 'Whisper Wraith',
    sprite: 'monster2',
    faction: 'deathveil_order',
    region: 'ghostlands',
    location: { x: 250, y: 220 },
    dialogTreeId: 'spirit_talk',
    isQuestGiver: true,
  },
  grave_keeper: {
    id: 'grave_keeper',
    name: 'Keeper of Tombs',
    sprite: 'necromancer',
    faction: 'deathveil_order',
    region: 'ghostlands',
    location: { x: 120, y: 250 },
    dialogTreeId: 'grave_tending',
    isQuestGiver: true,
  },

  // NEXUS NPCS
  nexus_librarian: {
    id: 'nexus_librarian',
    name: 'Archivist Scrollkeep',
    sprite: 'reader2',
    region: 'nexus',
    location: { x: 350, y: 150 },
    dialogTreeId: 'lore_archive',
    isQuestGiver: true,
  },
  training_master: {
    id: 'training_master',
    name: 'Master Trainer Aldric',
    sprite: 'master',
    region: 'nexus',
    location: { x: 100, y: 200 },
    dialogTreeId: 'combat_training',
    isQuestGiver: true,
    services: ['train'],
  },
  wandering_bard: {
    id: 'wandering_bard',
    name: 'Bard Songweaver',
    sprite: 'guildmaster',
    region: 'nexus',
    location: { x: 250, y: 300 },
    dialogTreeId: 'ballad_of_elyria',
    isQuestGiver: true,
  },

  // SECRET/UNIQUE NPCS
  mysterious_stranger: {
    id: 'mysterious_stranger',
    name: 'The Stranger',
    sprite: 'shadow_fighter',
    region: 'nexus',
    location: { x: 50, y: 50 },
    dialogTreeId: 'stranger_quest',
    isQuestGiver: true,
  },
  lost_traveler: {
    id: 'lost_traveler',
    name: 'Lost Traveler Edric',
    sprite: 'citizen1',
    region: 'forgotten_ruins',
    location: { x: 80, y: 300 },
    dialogTreeId: 'help_home',
    isQuestGiver: true,
  },
  ancient_dragon: {
    id: 'ancient_dragon',
    name: 'Old Man Drakon',
    sprite: 'master',
    region: 'firepeaks',
    location: { x: 400, y: 100 },
    dialogTreeId: 'dragon_secret',
    isQuestGiver: true,
  },
  fallen_hero: {
    id: 'fallen_hero',
    name: 'Broken Blade Roland',
    sprite: 'paladin',
    region: 'ghostlands',
    location: { x: 350, y: 300 },
    dialogTreeId: 'hero_regret',
    isQuestGiver: true,
  },
  time_weaver: {
    id: 'time_weaver',
    name: 'Chronos Weaver',
    sprite: 'lich',
    region: 'crystal_spires',
    location: { x: 400, y: 150 },
    dialogTreeId: 'time_quests',
    isQuestGiver: true,
  },
};

// ============================================================================
// DIALOG TREES
// ============================================================================

export const DIALOG_TREES: Record<string, DialogTree> = {
  // Main Quest Intro
  main_quest_intro: {
    id: 'main_quest_intro',
    nodes: {
      start: {
        id: 'start',
        text: 'Welcome, champion. The Prism of Eternity has shattered, and Elyria teeters on the brink of destruction.',
        speaker: 'Elder Sage',
        choices: [
          { text: 'What happened?', nextNode: 'explanation' },
          { text: 'What must I do?', nextNode: 'mission' },
        ],
      },
      explanation: {
        id: 'explanation',
        text: 'The sorcerer Vortheon performed a forbidden ritual, shattering the Prism into 8 elemental shards. Each shard landed in a different region, corrupting the land and spawning monsters.',
        speaker: 'Elder Sage',
        choices: [
          { text: 'How do we fix this?', nextNode: 'mission' },
        ],
      },
      mission: {
        id: 'mission',
        text: 'You must journey to each region and retrieve the shards. Only by reforging the Prism can we seal the Void and restore Elyria. Begin in the Firepeaks - seek out the Forge Clan.',
        speaker: 'Elder Sage',
        choices: [
          { text: 'I accept this quest.', nextNode: 'accept', action: 'accept_quest:main_reforge_prism' },
          { text: 'I need to prepare first.', nextNode: 'prepare' },
        ],
      },
      accept: {
        id: 'accept',
        text: 'May the elements guide you, champion. The fate of Elyria rests in your hands.',
        speaker: 'Elder Sage',
        choices: [],
        isEnd: true,
      },
      prepare: {
        id: 'prepare',
        text: 'Take your time. Speak to the merchant and innkeeper to prepare. Return when you are ready.',
        speaker: 'Elder Sage',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },
  
  // Kael Recruitment
  kyra_recruitment: {
    id: 'kyra_recruitment',
    nodes: {
      start: {
        id: 'start',
        text: 'Brother... you have come. I have waited so long...',
        speaker: 'Spirit of Kyra',
        choices: [
          { text: 'Kyra? Is that really you?', nextNode: 'kyra_story' },
        ],
      },
      kyra_story: {
        id: 'kyra_story',
        text: 'The eruption took my life, but the Prism\'s magic bound my spirit here. I have watched you wander, lost in grief and rage. But now... the Prism calls you to greater purpose.',
        speaker: 'Spirit of Kyra',
        choices: [
          { text: 'I failed to save you.', nextNode: 'forgiveness' },
          { text: 'What must I do?', nextNode: 'purpose' },
        ],
      },
      forgiveness: {
        id: 'forgiveness',
        text: 'You did not fail, Kael. You tried to save me. That is all I could ask. Now let go of your guilt and embrace your destiny.',
        speaker: 'Spirit of Kyra',
        choices: [
          { text: 'I will honor your memory.', nextNode: 'purpose' },
        ],
      },
      purpose: {
        id: 'purpose',
        text: 'The Fire Shard lies in the Crimson Spire. Only you can retrieve it, brother. Take up your sword once more - not for vengeance, but for hope.',
        speaker: 'Spirit of Kyra',
        choices: [
          { text: 'For you, and for Elyria. I will join the champions.', nextNode: 'join', action: 'recruit_hero:kael' },
        ],
      },
      join: {
        id: 'join',
        text: 'Kael the Forgeborn joins your party! His flames will light your way through the darkest depths.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },
  
  // Forge Master
  forge_master_intro: {
    id: 'forge_master_intro',
    nodes: {
      start: {
        id: 'start',
        text: 'Another wanderer seeking weapons? Or have you come about the Shard?',
        speaker: 'Forge Master Ironhand',
        choices: [
          { text: 'I seek the Fire Shard.', nextNode: 'shard_info' },
          { text: 'Show me your wares.', nextNode: 'shop', action: 'open_shop:legendary_weapons' },
        ],
      },
      shard_info: {
        id: 'shard_info',
        text: 'The Shard lies in the Crimson Spire, guarded by Warlord Ignar. He was once our finest smith, but the Shard\'s corruption has made him... something else.',
        speaker: 'Forge Master Ironhand',
        choices: [
          { text: 'How do I defeat him?', nextNode: 'advice' },
          { text: 'I will face him.', nextNode: 'farewell' },
        ],
      },
      advice: {
        id: 'advice',
        text: 'He is vulnerable to water magic - the one element fire cannot consume. Take this permit to enter the Volcano Depths, and may the flames guide you.',
        speaker: 'Forge Master Ironhand',
        choices: [
          { text: 'Thank you.', nextNode: 'reward', action: 'give_item:forge_permit' },
        ],
      },
      reward: {
        id: 'reward',
        text: 'You received the Forge Permit! You can now enter the Volcano Depths.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      farewell: {
        id: 'farewell',
        text: 'Bold words. Here is the permit to enter the Volcano Depths. Do not underestimate Ignar - he wields the fury of a thousand forges.',
        speaker: 'Forge Master Ironhand',
        choices: [
          { text: 'I will not fail.', nextNode: 'reward', action: 'give_item:forge_permit' },
        ],
      },
      shop: {
        id: 'shop',
        text: 'Safe travels, stranger. Return if you need weapons of quality.',
        speaker: 'Forge Master Ironhand',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },
  
  // Add more dialog trees for other NPCs...
  // This is a sample showing the structure

  // ============================================================================
  // SERVICE NPCs
  // ============================================================================

  // Blacksmith Apprentice
  blacksmith_apprentice: {
    id: 'blacksmith_apprentice',
    nodes: {
      start: {
        id: 'start',
        text: '*clang* *clang* Oh! Didn\'t see you there. Master\'s at the Crimson Spire... left me in charge. *nervous laugh*',
        speaker: 'Blacksmith Apprentice',
        choices: [
          { text: 'Can I see your wares?', nextNode: 'shop', action: 'open_shop:apprentice_weapons' },
          { text: 'Where is your master?', nextNode: 'master' },
          { text: 'You look nervous.', nextNode: 'nervous' },
        ],
      },
      master: {
        id: 'master',
        text: 'Forge Master Ironhand went to confront Ignar. That was three days ago. I... I hope he\'s alright.',
        speaker: 'Blacksmith Apprentice',
        choices: [
          { text: 'I\'ll look for him.', nextNode: 'hope' },
          { text: 'Let me see what you have for sale.', nextNode: 'shop', action: 'open_shop:apprentice_weapons' },
        ],
      },
      nervous: {
        id: 'nervous',
        text: 'Is it that obvious? I\'ve only been an apprentice for two months. Never thought I\'d be running the shop alone... with everything happening.',
        speaker: 'Blacksmith Apprentice',
        choices: [
          { text: 'You\'re doing fine.', nextNode: 'encouraged' },
          { text: 'Show me your weapons.', nextNode: 'shop', action: 'open_shop:apprentice_weapons' },
        ],
      },
      hope: {
        id: 'hope',
        text: 'Really? Thank you! Here, take this. It\'s not much, but... it might help. And come back if you need weapons.',
        speaker: 'Blacksmith Apprentice',
        choices: [
          { text: 'Thank you. Stay safe.', nextNode: 'end_gift', action: 'give_item:apprentice_charm' },
        ],
      },
      encouraged: {
        id: 'encouraged',
        text: '*straightens posture* Thanks. I\'ll try to make Master proud. Now, did you need something forged?',
        speaker: 'Blacksmith Apprentice',
        choices: [
          { text: 'Show me your wares.', nextNode: 'shop', action: 'open_shop:apprentice_weapons' },
          { text: 'I\'ll be going now.', nextNode: 'end' },
        ],
      },
      shop: {
        id: 'shop',
        text: 'Come back anytime. And... if you see Master, tell him Haldor is keeping the fires burning.',
        speaker: 'Blacksmith Apprentice',
        choices: [],
        isEnd: true,
      },
      end_gift: {
        id: 'end_gift',
        text: 'You received the Apprentice\'s Lucky Charm! May it bring you fortune in the dark days ahead.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end: {
        id: 'end',
        text: 'Safe travels. And watch your back out there.',
        speaker: 'Blacksmith Apprentice',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },

  // Innkeeper
  innkeeper_dialog: {
    id: 'innkeeper_dialog',
    nodes: {
      start: {
        id: 'start',
        text: 'Welcome, weary traveler. The beds are warm and the ale is... well, it\'s wet. What\'ll it be?',
        speaker: 'Innkeeper Marge',
        choices: [
          { text: 'I need to rest.', nextNode: 'rest', action: 'open_inn:nexus_inn' },
          { text: 'Heard any rumors lately?', nextNode: 'rumors' },
          { text: 'This place seems quiet.', nextNode: 'quiet' },
        ],
      },
      rest: {
        id: 'rest',
        text: 'A room\'ll cost you 10 gold. Breakfast included, though I can\'t promise it\'ll be good.',
        speaker: 'Innkeeper Marge',
        choices: [
          { text: 'I\'ll take it.', nextNode: 'room', action: 'pay_inn:10' },
          { text: 'Maybe later.', nextNode: 'decline' },
        ],
      },
      rumors: {
        id: 'rumors',
        text: 'Oh, plenty. They say the dead walk in the Ghostlands. That something ancient stirs beneath the ruins. And... *lowers voice* ...some say they\'ve seen dragons in the Storm Skies again.',
        speaker: 'Innkeeper Marge',
        choices: [
          { text: 'Dragons? I thought they were extinct.', nextNode: 'dragons' },
          { text: 'What about the ruins?', nextNode: 'ruins' },
          { text: 'Let me rent that room.', nextNode: 'rest' },
        ],
      },
      quiet: {
        id: 'quiet',
        text: '*bitter laugh* Quiet? That\'s one word for it. Used to be packed every night. But since the Shattering... people don\'t travel like they used to.',
        speaker: 'Innkeeper Marge',
        choices: [
          { text: 'Things will get better.', nextNode: 'hope' },
          { text: 'I need to rest.', nextNode: 'rest' },
        ],
      },
      room: {
        id: 'room',
        text: 'Up the stairs, third door on the left. Try not to mind the creaking floorboards. They\'re just... settling.',
        speaker: 'Innkeeper Marge',
        choices: [],
        isEnd: true,
      },
      decline: {
        id: 'decline',
        text: 'Suit yourself. Though you look like you could use some sleep.',
        speaker: 'Innkeeper Marge',
        choices: [],
        isEnd: true,
      },
      dragons: {
        id: 'dragons',
        text: 'That\'s what everyone thought. But Old Man Hemlock swears he saw one in the clouds. "Wings like storm clouds," he said. "Eyes like lightning."',
        speaker: 'Innkeeper Marge',
        choices: [
          { text: 'I\'ll keep my eyes open.', nextNode: 'end' },
          { text: 'Old Man Hemlock sounds mad.', nextNode: 'hemlock' },
        ],
      },
      ruins: {
        id: 'ruins',
        text: 'The Forgotten Ruins used to be a great city. Then the Shadow Guild moved in. Now... well, nobody who goes there comes back the same. If they come back at all.',
        speaker: 'Innkeeper Marge',
        choices: [
          { text: 'I\'ll be careful.', nextNode: 'end' },
        ],
      },
      hope: {
        id: 'hope',
        text: 'You really think so? *sighs* I hope you\'re right, stranger. I really do.',
        speaker: 'Innkeeper Marge',
        choices: [],
        isEnd: true,
      },
      hemlock: {
        id: 'hemlock',
        text: '*chuckles* Oh, he\'s definitely mad. But even madmen sometimes speak truth.',
        speaker: 'Innkeeper Marge',
        choices: [],
        isEnd: true,
      },
      end: {
        id: 'end',
        text: 'Be safe out there. The world\'s gotten darker since the Shattering.',
        speaker: 'Innkeeper Marge',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },

  // Healer
  healer_dialog: {
    id: 'healer_dialog',
    nodes: {
      start: {
        id: 'start',
        text: 'You carry the weight of many wounds, seen and unseen. Come, let me help.',
        speaker: 'Sister Maelis',
        choices: [
          { text: 'Heal my wounds.', nextNode: 'heal', action: 'heal_party:full' },
          { text: 'Do you sell potions?', nextNode: 'shop', action: 'open_shop:healer_potions' },
          { text: 'What do you mean, unseen?', nextNode: 'unseen' },
        ],
      },
      heal: {
        id: 'heal',
        text: 'Close your eyes. Feel the light flow through you, mending what is broken... There. You are whole again.',
        speaker: 'Sister Maelis',
        choices: [
          { text: 'Thank you. How much?', nextNode: 'payment' },
          { text: 'You have a gift.', nextNode: 'gift' },
        ],
      },
      unseen: {
        id: 'unseen',
        text: 'The spirit can wound deeper than any blade. I sense... loss in you. Guilt. These too must be healed, in time.',
        speaker: 'Sister Maelis',
        choices: [
          { text: 'Can you heal a broken spirit?', nextNode: 'spirit' },
          { text: 'I just need physical healing.', nextNode: 'heal', action: 'heal_party:full' },
        ],
      },
      payment: {
        id: 'payment',
        text: 'No charge for those who fight for Elyria. But if you wish to donate, the Light accepts all offerings.',
        speaker: 'Sister Maelis',
        choices: [
          { text: 'I can spare some gold.', nextNode: 'donate', action: 'donate:50' },
          { text: 'Thank you for your kindness.', nextNode: 'end' },
        ],
      },
      gift: {
        id: 'gift',
        text: 'It is not my gift. I am merely a vessel for the Light\'s mercy. Here, take these potions. You\'ll need them where you\'re going.',
        speaker: 'Sister Maelis',
        choices: [
          { text: 'I\'m grateful.', nextNode: 'end_gift', action: 'give_item:blessed_potion' },
        ],
      },
      spirit: {
        id: 'spirit',
        text: 'Not with magic alone. But purpose can heal what medicine cannot. Find your purpose, traveler. That is my prescription.',
        speaker: 'Sister Maelis',
        choices: [
          { text: 'Wise words.', nextNode: 'end' },
        ],
      },
      donate: {
        id: 'donate',
        text: 'May the Light bless your journey. Take this charm as a token of gratitude.',
        speaker: 'Sister Maelis',
        choices: [
          { text: 'Thank you.', nextNode: 'end_charm', action: 'give_item:light_charm' },
        ],
      },
      shop: {
        id: 'shop',
        text: 'May these potions serve you well. And remember - the Light is always with you, even in the darkest depths.',
        speaker: 'Sister Maelis',
        choices: [],
        isEnd: true,
      },
      end_gift: {
        id: 'end_gift',
        text: 'You received a Blessed Potion! It glows with holy light.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_charm: {
        id: 'end_charm',
        text: 'You received a Charm of Light! It pulses with gentle warmth.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end: {
        id: 'end',
        text: 'Go in light, champion. And may your wounds be few.',
        speaker: 'Sister Maelis',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },

  // Gearsmith
  gearsmith_dialog: {
    id: 'gearsmith_dialog',
    nodes: {
      start: {
        id: 'start',
        text: '*sparks fly* Careful! That\'s a live arc-core. Welcome to Thunderworks. Looking for something... electrifying?',
        speaker: 'Gearsmith Zizzle',
        choices: [
          { text: 'Show me your tech gear.', nextNode: 'shop', action: 'open_shop:lightning_gear' },
          { text: 'Is that safe?', nextNode: 'safe' },
          { text: 'What do you make here?', nextNode: 'craft' },
        ],
      },
      safe: {
        id: 'safe',
        text: 'Safe? *laughs* Define "safe." My gear won\'t explode. Usually. Probably. Look, I offer a warranty!',
        speaker: 'Gearsmith Zizzle',
        choices: [
          { text: 'That\'s... reassuring.', nextNode: 'warranty' },
          { text: 'I\'ll browse your wares.', nextNode: 'shop', action: 'open_shop:lightning_gear' },
        ],
      },
      craft: {
        id: 'craft',
        text: 'Thunder-tech! Arc-whips, voltaic blades, spark-shields - you name it. We harness lightning and put it in your hands. The Collective\'s finest work!',
        speaker: 'Gearsmith Zizzle',
        choices: [
          { text: 'Impressive. Let me see.', nextNode: 'shop', action: 'open_shop:lightning_gear' },
          { text: 'Have you had accidents?', nextNode: 'accidents' },
        ],
      },
      warranty: {
        id: 'warranty',
        text: 'Hey, anything that blows up wasn\'t properly calibrated. That\'s user error! *nervous laugh* So, shopping?',
        speaker: 'Gearsmith Zizzle',
        choices: [
          { text: 'Show me your inventory.', nextNode: 'shop', action: 'open_shop:lightning_gear' },
          { text: 'I think I\'ll pass.', nextNode: 'leave' },
        ],
      },
      accidents: {
        id: 'accidents',
        text: '*glances at a scorch mark on the wall* We prefer to call them "unscheduled rapid disassemblies." Learning experiences!',
        speaker: 'Gearsmith Zizzle',
        choices: [
          { text: 'I\'m not sure about this...', nextNode: 'reassure' },
          { text: 'Show me the goods anyway.', nextNode: 'shop', action: 'open_shop:lightning_gear' },
        ],
      },
      reassure: {
        id: 'reassure',
        text: 'Look, I use this stuff myself! *holds up a sparking gauntlet* See? Perfectly... *zap* ...functional! Ow. Mostly functional.',
        speaker: 'Gearsmith Zizzle',
        choices: [
          { text: 'If you say so.', nextNode: 'shop', action: 'open_shop:lightning_gear' },
          { text: 'Good luck with that.', nextNode: 'end' },
        ],
      },
      shop: {
        id: 'shop',
        text: 'Excellent choice! Remember - don\'t use these in water. Or during thunderstorms. Actually, maybe avoid rain too.',
        speaker: 'Gearsmith Zizzle',
        choices: [],
        isEnd: true,
      },
      leave: {
        id: 'leave',
        text: 'Your loss! When you want real power, you know where to find me!',
        speaker: 'Gearsmith Zizzle',
        choices: [],
        isEnd: true,
      },
      end: {
        id: 'end',
        text: 'Hey, if you change your mind, I\'ll be here! Probably. Unless the workshop... never mind. Bye!',
        speaker: 'Gearsmith Zizzle',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },

  // ============================================================================
  // LORE NPCs
  // ============================================================================

  // Ancient Scholar
  ancient_scholar: {
    id: 'ancient_scholar',
    nodes: {
      start: {
        id: 'start',
        text: 'Ah! A seeker of knowledge. Come, come. I have waited decades for someone to ask the right questions.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'Tell me about the ruins.', nextNode: 'ruins' },
          { text: 'What do you know of the Prism?', nextNode: 'prism' },
          { text: 'Why are you here?', nextNode: 'here' },
        ],
      },
      ruins: {
        id: 'ruins',
        text: 'The Forgotten Ruins were once the capital of the Ethereal Kingdom. A magnificent city, until the Void War. The Shadow Guild are merely squatters in its corpse.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'What happened in the Void War?', nextNode: 'void_war' },
          { text: 'Is there treasure there?', nextNode: 'treasure' },
        ],
      },
      prism: {
        id: 'prism',
        text: 'The Prism of Eternity was forged by the First Mages to seal the Void. For a thousand years, it held. Then Vortheon... that fool... thought he could control its power.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'What was he trying to do?', nextNode: 'vortheon' },
          { text: 'Can the Prism be repaired?', nextNode: 'repair' },
        ],
      },
      here: {
        id: 'here',
        text: 'Someone must remember. When the old knowledge dies, we are doomed to repeat the mistakes of history. I am... a guardian of memory.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'Teach me what you know.', nextNode: 'teach' },
          { text: 'That\'s a heavy burden.', nextNode: 'burden' },
        ],
      },
      void_war: {
        id: 'void_war',
        text: 'The Void hungered for our world. The First Mages sacrificed everything to seal it away. The Prism was their legacy... and their prison.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'The prison is breaking.', nextNode: 'breaking' },
        ],
      },
      treasure: {
        id: 'treasure',
        text: '*scoffs* Treasures, yes. Artifacts of immense power. But also guardians - constructs of ancient magic that know no mercy. Are you worthy?',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'I will prove my worth.', nextNode: 'prove' },
        ],
      },
      vortheon: {
        id: 'vortheon',
        text: 'He sought to become a god. To harness all eight elements at once. Instead, he unleashed chaos. Now the Void leaks through the cracks...',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'Where is he now?', nextNode: 'where' },
        ],
      },
      repair: {
        id: 'repair',
        text: 'Yes, but it requires all eight shards and a vessel pure of heart. The Prism... it judges those who would wield it. Vortheon learned this the hard way.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'I will gather the shards.', nextNode: 'quest', action: 'accept_quest:lore_seeker' },
        ],
      },
      teach: {
        id: 'teach',
        text: '*eyes light up* Finally! Take this tome. It contains maps of the ruins, old beyond measure. May it guide you where others have fallen.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'Thank you, scholar.', nextNode: 'end_gift', action: 'give_item:ruins_map' },
        ],
      },
      burden: {
        id: 'burden',
        text: '*nods slowly* Yes. I have watched empires rise and fall. Friends turn to dust. But knowledge... knowledge is eternal.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'You have my respect.', nextNode: 'end' },
        ],
      },
      breaking: {
        id: 'breaking',
        text: 'Then we are running out of time. You must hurry, champion. The longer the Prism remains shattered, the more the Void seeps into our world.',
        speaker: 'Ancient Scholar Valthor',
        choices: [],
        isEnd: true,
      },
      prove: {
        id: 'prove',
        text: 'Words are wind. But I sense strength in you. Take this key - it opens the sealed archives. Find the truth within.',
        speaker: 'Ancient Scholar Valthor',
        choices: [
          { text: 'I will not disappoint you.', nextNode: 'end_key', action: 'give_item:archive_key' },
        ],
      },
      where: {
        id: 'where',
        text: 'Consumed by the very power he sought to control. Or so we hope. Sometimes, in my dreams, I sense him... waiting in the Void.',
        speaker: 'Ancient Scholar Valthor',
        choices: [],
        isEnd: true,
      },
      quest: {
        id: 'quest',
        text: 'Quest Accepted: The Lore Seeker. Find the hidden archives and uncover the truth of the Prism\'s creation.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_gift: {
        id: 'end_gift',
        text: 'You received the Ancient Ruins Map! Hidden passages are now revealed.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_key: {
        id: 'end_key',
        text: 'You received the Archive Key! The sealed library awaits.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end: {
        id: 'end',
        text: 'Return when you learn more, champion. The truth awaits those brave enough to seek it.',
        speaker: 'Ancient Scholar Valthor',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },

  // Sunken Historian
  sunken_historian: {
    id: 'sunken_historian',
    nodes: {
      start: {
        id: 'start',
        text: '*bubbles rise* Ah... a surface dweller who can breathe down here. Remarkable. Tell me, do you know of Atlantis?',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'Atlantis? Never heard of it.', nextNode: 'atlantis' },
          { text: 'The lost city? It\'s real?', nextNode: 'real' },
          { text: 'I\'m looking for the Water Shard.', nextNode: 'shard' },
        ],
      },
      atlantis: {
        id: 'atlantis',
        text: 'Of course not. Your kind has forgotten. Atlantis was the first civilization. Beautiful. Advanced. And now... buried beneath these waves.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'What happened to it?', nextNode: 'sunk' },
          { text: 'Are you from Atlantis?', nextNode: 'origin' },
        ],
      },
      real: {
        id: 'real',
        text: '*sad smile* As real as I am. I was born there, centuries ago, before the Great Sinking. Before the Abyss claimed my home.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'How did you survive?', nextNode: 'survive' },
          { text: 'What caused the sinking?', nextNode: 'cause' },
        ],
      },
      shard: {
        id: 'shard',
        text: 'The Shard fell into the Trench of Whispers. Many have tried to retrieve it. The trench... it does not give up its treasures easily.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'What dangers await?', nextNode: 'dangers' },
          { text: 'Can you guide me?', nextNode: 'guide' },
        ],
      },
      sunk: {
        id: 'sunk',
        text: 'Pride. The Atlanteans sought to control the elements themselves. They created a device... something terrible. The sea itself rose against them.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'What was the device?', nextNode: 'device' },
        ],
      },
      origin: {
        id: 'origin',
        text: 'I am the last true Atlantean. Cursed with immortality, to watch over the ruins of my people. A punishment... or perhaps a duty.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'You\'ve been alone so long...', nextNode: 'alone' },
        ],
      },
      survive: {
        id: 'survive',
        text: 'The Tide Matriarch\'s ancestors found me. Gave me purpose. Now I guard the knowledge of the deep, so that Atlantis is never truly forgotten.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'I\'d like to learn more.', nextNode: 'learn' },
        ],
      },
      cause: {
        id: 'cause',
        text: 'We sought to replace the Prism with our own creation. The Elemental Core. It worked... for a time. Then it demanded too much.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'Is the Core still down there?', nextNode: 'core' },
        ],
      },
      dangers: {
        id: 'dangers',
        text: 'Leviathans. Old as the trench itself. And voices... voices that promise everything you desire. Do not listen. The trench lies.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'I\'ll be careful.', nextNode: 'end_caution' },
        ],
      },
      guide: {
        id: 'guide',
        text: 'Take this charm. It was forged in Atlantis, before the fall. It will light your way when all other lights go out.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'Thank you, historian.', nextNode: 'end_charm', action: 'give_item:atlantean_charm' },
        ],
      },
      device: {
        id: 'device',
        text: 'The Abyssal Engine. It consumed souls to power its magic. Thousands... hundreds of thousands... died to feed it. And still it hungered.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'That\'s monstrous.', nextNode: 'monstrous' },
        ],
      },
      alone: {
        id: 'alone',
        text: 'Time moves differently in the deep. I have learned patience. And hope... hope that one day, someone will restore what was lost.',
        speaker: 'Sunken Historian Nereus',
        choices: [],
        isEnd: true,
      },
      learn: {
        id: 'learn',
        text: 'Then listen well. The Abyss remembers. And if you treat it with respect, it may share its secrets. Here, a token of the old city.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'I\'ll honor your people\'s memory.', nextNode: 'end_token', action: 'give_item:atlantean_coin' },
        ],
      },
      core: {
        id: 'core',
        text: 'Sleeping. Dreaming. Waiting for someone foolish enough to wake it. Promise me, champion - if you find it, leave it be.',
        speaker: 'Sunken Historian Nereus',
        choices: [
          { text: 'I promise.', nextNode: 'end_promise' },
        ],
      },
      monstrous: {
        id: 'monstrous',
        text: 'Yes. We thought ourselves gods. The sea taught us humility. *long pause* Do not make our mistakes, surface dweller.',
        speaker: 'Sunken Historian Nereus',
        choices: [],
        isEnd: true,
      },
      end_caution: {
        id: 'end_caution',
        text: 'Caution may not be enough. But I sense strength in you. The trench awaits.',
        speaker: 'Sunken Historian Nereus',
        choices: [],
        isEnd: true,
      },
      end_charm: {
        id: 'end_charm',
        text: 'You received the Atlantean Light Charm! Its glow pierces the darkest depths.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_token: {
        id: 'end_token',
        text: 'You received an Ancient Atlantean Coin! Merchants may value this greatly.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_promise: {
        id: 'end_promise',
        text: 'Good. Some things should stay buried. Farewell, champion. May the currents guide you.',
        speaker: 'Sunken Historian Nereus',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },

  // Druid
  druid_dialog: {
    id: 'druid_dialog',
    nodes: {
      start: {
        id: 'start',
        text: '*whispering to the trees* Can\'t you hear them screaming? The forest... it\'s dying. And something dark grows in its place.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'What\'s killing the forest?', nextNode: 'corruption' },
          { text: 'Who are you?', nextNode: 'who' },
          { text: 'I don\'t hear anything.', nextNode: 'deaf' },
        ],
      },
      corruption: {
        id: 'corruption',
        text: 'The Blight. It spreads from the Heartwood - a rot that consumes everything it touches. Trees, animals... even druids who venture too close.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'What causes the Blight?', nextNode: 'cause' },
          { text: 'Can it be stopped?', nextNode: 'stop' },
        ],
      },
      who: {
        id: 'who',
        text: 'I am Mosswhisper, last of the Heartwood Circle. I stayed when others fled. Someone must bear witness to the forest\'s pain.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'You\'re brave.', nextNode: 'brave' },
          { text: 'Or foolish.', nextNode: 'foolish' },
        ],
      },
      deaf: {
        id: 'deaf',
        text: 'Most surface-dwellers are deaf to the Green. But you... you could learn. If you\'re willing to open your heart.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'Teach me.', nextNode: 'teach' },
          { text: 'I need to focus on the Blight.', nextNode: 'corruption' },
        ],
      },
      cause: {
        id: 'cause',
        text: 'The Earth Shard fell in the Heartwood. Its power... it\'s twisted. Instead of nurturing, it consumes. The forest cannot withstand such raw elemental force.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I\'ll retrieve the Shard.', nextNode: 'retrieve' },
          { text: 'Is there another way?', nextNode: 'other' },
        ],
      },
      stop: {
        id: 'stop',
        text: 'Perhaps. The Shard must be removed, but... the forest has grown around it. Removing it might kill the Heartwood entirely. A terrible choice.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I\'ll find a way to save both.', nextNode: 'save_both' },
          { text: 'The realm is more important.', nextNode: 'realm' },
        ],
      },
      brave: {
        id: 'brave',
        text: '*small smile* Brave? No. The forest is my family. Would you abandon your family to suffering?',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'Of course not.', nextNode: 'family' },
        ],
      },
      foolish: {
        id: 'foolish',
        text: '*laughs* Perhaps both. Bravery and folly are often the same, seen from different angles.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I meant no offense.', nextNode: 'no_offense' },
        ],
      },
      teach: {
        id: 'teach',
        text: 'Close your eyes. Breathe slowly. Feel the roots beneath your feet, connecting all living things... Do you feel it? The pulse of life?',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I... I think I do!', nextNode: 'success' },
          { text: 'I feel nothing.', nextNode: 'fail' },
        ],
      },
      retrieve: {
        id: 'retrieve',
        text: 'Many have tried. The Blight guards the Shard with... hunger. But you... you feel different. Take this sap. It wards off the rot.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'Thank you, druid.', nextNode: 'end_sap', action: 'give_item:blight_ward' },
        ],
      },
      other: {
        id: 'other',
        text: 'Not that I know. Unless... *eyes widen* The Ancient Seeds! Legend says they can purify any corruption. But they were lost centuries ago.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I\'ll find them.', nextNode: 'quest', action: 'accept_quest:ancient_seeds' },
        ],
      },
      save_both: {
        id: 'save_both',
        text: '*eyes fill with hope* You would try? Then there may be hope after all. Here - take my blessing. The forest will aid you.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I won\'t let you down.', nextNode: 'end_blessing', action: 'give_item:forest_blessing' },
        ],
      },
      realm: {
        id: 'realm',
        text: '*nods sadly* I know. But promise me... promise you\'ll try to minimize the harm. The Heartwood has stood for ten thousand years.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I promise.', nextNode: 'end_promise' },
        ],
      },
      family: {
        id: 'family',
        text: 'Then you understand. Here, take this. The forest offers it freely to one who understands kinship.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I\'m honored.', nextNode: 'end_gift', action: 'give_item:druid_ring' },
        ],
      },
      no_offense: {
        id: 'no_offense',
        text: 'None taken. Now, will you help save my home?',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'I\'ll do what I can.', nextNode: 'end' },
        ],
      },
      success: {
        id: 'success',
        text: 'You have the Gift! Rare for a non-druid. The forest welcomes you, friend.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'Thank you for teaching me.', nextNode: 'end' },
        ],
      },
      fail: {
        id: 'fail',
        text: 'Do not despair. The Green speaks to all in time. Perhaps you are needed for other purposes.',
        speaker: 'Druid Mosswhisper',
        choices: [
          { text: 'Perhaps.', nextNode: 'end' },
        ],
      },
      quest: {
        id: 'quest',
        text: 'Quest Accepted: The Ancient Seeds. Find the lost seeds to purify the Blight without destroying the Heartwood.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_sap: {
        id: 'end_sap',
        text: 'You received Blight Ward Sap! It pulses with protective energy.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_blessing: {
        id: 'end_blessing',
        text: 'You received the Forest\'s Blessing! Nature magic is now more potent for you.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_gift: {
        id: 'end_gift',
        text: 'You received a Druidic Ring! It bears the symbol of the Heartwood Circle.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_promise: {
        id: 'end_promise',
        text: 'Go with the Green, champion. May your path be guided by ancient roots.',
        speaker: 'Druid Mosswhisper',
        choices: [],
        isEnd: true,
      },
      end: {
        id: 'end',
        text: 'The forest watches you now, traveler. May you walk in balance.',
        speaker: 'Druid Mosswhisper',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },

  // Soul Guide
  soul_guide: {
    id: 'soul_guide',
    nodes: {
      start: {
        id: 'start',
        text: 'You stand between worlds, mortal. I see the spirits clustering around you... drawn to your light. And your darkness.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'Who are you?', nextNode: 'who' },
          { text: 'What spirits?', nextNode: 'spirits' },
          { text: 'I need to reach the Ghostlands.', nextNode: 'ghostlands' },
        ],
      },
      who: {
        id: 'who',
        text: 'I guide souls to their rest. Or to their judgment. Some resist... they need convincing. Others... *sad smile* ...they just need someone to listen.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'That sounds lonely.', nextNode: 'lonely' },
          { text: 'Have you guided many souls?', nextNode: 'many' },
        ],
      },
      spirits: {
        id: 'spirits',
        text: 'The dead do not forget, champion. They see in you something... important. A nexus of fate, perhaps. Or merely a sympathetic ear.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'Can you help me speak to them?', nextNode: 'speak' },
          { text: 'I don\'t want this.', nextNode: 'reject' },
        ],
      },
      ghostlands: {
        id: 'ghostlands',
        text: 'The veil is thin there. Too thin. The Spirit Shard has torn holes in the boundary between life and death. You risk much by entering.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'I have no choice.', nextNode: 'no_choice' },
          { text: 'What dangers await?', nextNode: 'dangers' },
        ],
      },
      lonely: {
        id: 'lonely',
        text: 'It was, once. But I have learned that even in death, there is connection. Love transcends the veil, if you know how to listen.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'You speak like someone who loved.', nextNode: 'loved' },
        ],
      },
      many: {
        id: 'many',
        text: 'Thousands. Over centuries. Each soul unique. Each story... precious. I remember them all.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'That\'s a heavy burden.', nextNode: 'burden' },
        ],
      },
      speak: {
        id: 'speak',
        text: 'I can. But beware - spirits speak in riddles, in memories, in dreams. Their words are not always what they seem.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'I\'m ready.', nextNode: 'ready' },
          { text: 'Maybe another time.', nextNode: 'later' },
        ],
      },
      reject: {
        id: 'reject',
        text: 'You cannot refuse your nature, champion. But you can choose how you bear it. Here - this will help you find peace.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'Thank you.', nextNode: 'end_amulet', action: 'give_item:spirit_ward' },
        ],
      },
      no_choice: {
        id: 'no_choice',
        text: 'Choice is an illusion we tell ourselves. Very well. Take this lantern - its flame is drawn from soul-fire. It will light your way in the Ghostlands.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'I\'m grateful.', nextNode: 'end_lantern', action: 'give_item:soul_lantern' },
        ],
      },
      dangers: {
        id: 'dangers',
        text: 'Wraiths that feed on life-force. Lost souls that mistake you for their jailer. And worse... things that have never been alive. Void-touched horrors.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'I\'ll be prepared.', nextNode: 'prepare' },
        ],
      },
      loved: {
        id: 'loved',
        text: '*quietly* I did. He waits for me beyond the veil. Patiently. We will be reunited... when my work is done.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'I hope that day comes soon.', nextNode: 'end_hope' },
        ],
      },
      burden: {
        id: 'burden',
        text: 'It is a privilege, not a burden. To be the last to hear their stories... to ensure they are not forgotten.',
        speaker: 'Soul Guide Moranna',
        choices: [],
        isEnd: true,
      },
      ready: {
        id: 'ready',
        text: '*closes eyes* A spirit approaches... It says... "Beware the one who shattered what was whole. He seeks to shatter again."',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'Vortheon? He\'s alive?', nextNode: 'vortheon' },
        ],
      },
      later: {
        id: 'later',
        text: 'Wisdom is knowing when you are ready. Return when the time is right.',
        speaker: 'Soul Guide Moranna',
        choices: [],
        isEnd: true,
      },
      prepare: {
        id: 'prepare',
        text: 'Take this blessing. It will not stop the dead, but it may turn them aside.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'Thank you, guide.', nextNode: 'end_blessing', action: 'give_item:ghost_ward' },
        ],
      },
      vortheon: {
        id: 'vortheon',
        text: 'The spirit cannot say. But fear radiates from it like cold from winter. Whatever remains of Vortheon... it is unnatural.',
        speaker: 'Soul Guide Moranna',
        choices: [
          { text: 'I\'ll be ready.', nextNode: 'end_warning' },
        ],
      },
      end_amulet: {
        id: 'end_amulet',
        text: 'You received a Spirit Ward Amulet! It pulses with protective energy against undead.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_lantern: {
        id: 'end_lantern',
        text: 'You received the Soul Lantern! Its flame burns with ethereal blue light.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_hope: {
        id: 'end_hope',
        text: '*smiles* As do I, traveler. As do I.',
        speaker: 'Soul Guide Moranna',
        choices: [],
        isEnd: true,
      },
      end_blessing: {
        id: 'end_blessing',
        text: 'You received the Guide\'s Blessing! Spirits will be more inclined to listen to you.',
        speaker: 'System',
        choices: [],
        isEnd: true,
      },
      end_warning: {
        id: 'end_warning',
        text: 'Be cautious, champion. Death is not the end... but it changes those who touch it.',
        speaker: 'Soul Guide Moranna',
        choices: [],
        isEnd: true,
      },
    },
    startNode: 'start',
  },
};

// Shop definitions
export const SHOPS = {
  legendary_weapons: {
    id: 'legendary_weapons',
    name: 'Ironhand Forge',
    items: ['inferno_blade', 'phoenix_blade', 'forge_plate'],
    buyMultiplier: 1.0,
    sellMultiplier: 0.5,
  },
  potion_master: {
    id: 'potion_master',
    name: 'Tide Laboratories',
    items: ['health_potion', 'mana_potion', 'elixir', 'water_breathing_charm'],
    buyMultiplier: 0.9,
    sellMultiplier: 0.6,
  },
  nature_armor: {
    id: 'nature_armor',
    name: 'Grove Nursery',
    items: ['thornproof_armor', 'heartwood_bow', 'herbal_remedy'],
    buyMultiplier: 1.0,
    sellMultiplier: 0.5,
  },
  shadow_gear: {
    id: 'shadow_gear',
    name: 'Black Market',
    items: ['void_dagger', 'cloak_of_eternal_dusk', 'shadow_cloak'],
    buyMultiplier: 1.2,
    sellMultiplier: 0.4,
  },
  wind_gear: {
    id: 'wind_gear',
    name: 'Wind Towers',
    items: ['storm_fan', 'winged_boots'],
    buyMultiplier: 1.0,
    sellMultiplier: 0.5,
  },
  gadget_shop: {
    id: 'gadget_shop',
    name: 'Arc Labs',
    items: ['arc_whip', 'lightning_plate', 'overcharge_core'],
    buyMultiplier: 1.1,
    sellMultiplier: 0.5,
  },
  holy_relics: {
    id: 'holy_relics',
    name: 'Crystal Shrines',
    items: ['holy_staff', 'radiant_plate', 'prism_of_purity'],
    buyMultiplier: 0.9,
    sellMultiplier: 0.7,
  },
  spirit_gear: {
    id: 'spirit_gear',
    name: 'Spirit Vaults',
    items: ['spectral_scythe', 'shroud_of_souls', 'ethereal_amulet'],
    buyMultiplier: 1.0,
    sellMultiplier: 0.5,
  },
  general_store: {
    id: 'general_store',
    name: 'Nexus Trading Post',
    items: ['health_potion', 'mana_potion', 'antidote'],
    buyMultiplier: 1.0,
    sellMultiplier: 0.5,
  },
};

export function getNPC(id: string): NPC | undefined {
  return NPCS[id];
}

export function getDialogTree(id: string): DialogTree | undefined {
  return DIALOG_TREES[id];
}

export function getShop(id: string) {
  return SHOPS[id as keyof typeof SHOPS];
}

export function getNPCsByRegion(region: string): NPC[] {
  return Object.values(NPCS).filter(npc => npc.region === region);
}
