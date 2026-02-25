/**
 * Playable Heroes - Legends of the Shattered Realms
 * 
 * 8 elemental champions with unique classes, skill trees, and backstories.
 * Each hero has 3 skill branches: Combat, Utility, Support (40 nodes each)
 */

import { ElementType } from '../core/ecs/components/hitbox';

export enum HeroId {
  Kael = 'kael',
  Lira = 'lira',
  Finn = 'finn',
  Sylas = 'sylas',
  Elara = 'elara',
  Thorne = 'thorne',
  Mira = 'mira',
  Draven = 'draven',
}

export enum HeroClass {
  Warrior = 'warrior',
  Mage = 'mage',
  Ranger = 'ranger',
  Rogue = 'rogue',
  Bard = 'bard',
  Engineer = 'engineer',
  Priest = 'priest',
  Necromancer = 'necromancer',
}

export interface HeroBaseStats {
  strength: number;
  dexterity: number;
  intelligence: number;
  vitality: number;
  wisdom: number;
}

export interface SkillNode {
  id: string;
  name: string;
  description: string;
  cost: number; // Skill points
  tier: 1 | 2 | 3 | 4; // Novice, Adept, Master, Legend
  effect: {
    type: 'damage' | 'heal' | 'buff' | 'utility' | 'passive';
    value: number;
    element?: ElementType;
    duration?: number;
    cooldown?: number;
  };
  prerequisites?: string[];
}

export interface SkillBranch {
  id: string;
  name: string;
  description: string;
  nodes: SkillNode[];
}

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  element: ElementType;
  class: HeroClass;
  sprite: string; // Sprite sheet path
  spriteIndex: number; // Index in Actor4_mvt.png (0-7)
  baseStats: HeroBaseStats;
  description: string;
  backstory: string;
  faction: string;
  homeRegion: string;
  skillBranches: {
    combat: SkillBranch;
    utility: SkillBranch;
    support: SkillBranch;
  };
  gearFocus: string[];
  recruitmentQuest: string;
}

// ============================================================================
// HERO DEFINITIONS
// ============================================================================

export const HEROES: Record<HeroId, HeroDefinition> = {
  [HeroId.Kael]: {
    id: HeroId.Kael,
    name: 'Kael',
    title: 'The Forgeborn',
    element: ElementType.Fire,
    class: HeroClass.Warrior,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 0,
    baseStats: {
      strength: 12,
      dexterity: 8,
      intelligence: 6,
      vitality: 10,
      wisdom: 4,
    },
    description: 'A fire-wreathed warrior exiled from the Forge Clan, wielding a blade forged from his sister\'s memory.',
    backstory: 'Born in the scorching Firepeaks, Kael was the prodigal son of the Forge Clan. During a ritual to attune the clan\'s sacred anvil to the Prism, Vortheon\'s shatter unleashed a cataclysmic eruption, burying his family alive. Emerging scarred and exiled, he wandered as a mercenary until the Prism\'s call awakened him.',
    faction: 'Forge Clan',
    homeRegion: 'firepeaks',
    skillBranches: {
      combat: {
        id: 'inferno_rage',
        name: 'Inferno Rage',
        description: 'Devastating fire-based combat techniques',
        nodes: [
          { id: 'flame_slash', name: 'Flame Slash', description: 'Fire-enhanced sword strike', cost: 1, tier: 1, effect: { type: 'damage', value: 20, element: ElementType.Fire } },
          { id: 'inferno_spin', name: 'Inferno Spin', description: '360° fire AOE attack', cost: 2, tier: 2, effect: { type: 'damage', value: 35, element: ElementType.Fire, cooldown: 8 }, prerequisites: ['flame_slash'] },
          { id: 'blaze_charge', name: 'Blaze Charge', description: 'Fiery charge through enemies', cost: 3, tier: 3, effect: { type: 'damage', value: 50, element: ElementType.Fire, cooldown: 12 }, prerequisites: ['inferno_spin'] },
          { id: 'phoenix_fury', name: 'Phoenix Fury', description: 'Ultimate fire assault; revive once per battle', cost: 5, tier: 4, effect: { type: 'damage', value: 100, element: ElementType.Fire, cooldown: 30 }, prerequisites: ['blaze_charge'] },
        ],
      },
      utility: {
        id: 'lava_surf',
        name: 'Lava Surf',
        description: 'Traverse volcanic terrain with ease',
        nodes: [
          { id: 'lava_walk', name: 'Lava Walk', description: 'Walk on lava without damage', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'wall_melt', name: 'Wall Melt', description: 'Melt ice and metal barriers', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['lava_walk'] },
          { id: 'ember_scout', name: 'Ember Scout', description: 'Fire spirit reveals hidden enemies', cost: 3, tier: 3, effect: { type: 'utility', value: 1, duration: 10 }, prerequisites: ['wall_melt'] },
          { id: 'ash_teleport', name: 'Ash Teleport', description: 'Teleport between ash piles', cost: 4, tier: 4, effect: { type: 'utility', value: 1 }, prerequisites: ['ember_scout'] },
        ],
      },
      support: {
        id: 'forge_heart',
        name: 'Forge Heart',
        description: 'Protect and empower allies',
        nodes: [
          { id: 'fire_resist', name: 'Fire Resistance', description: 'Party +20% fire resistance', cost: 1, tier: 1, effect: { type: 'buff', value: 20 } },
          { id: 'heat_aura', name: 'Heat Aura', description: 'AOE party regeneration', cost: 2, tier: 2, effect: { type: 'heal', value: 5, duration: 5 }, prerequisites: ['fire_resist'] },
          { id: 'rally_blaze', name: 'Rally Blaze', description: '+30% party attack', cost: 3, tier: 3, effect: { type: 'buff', value: 30, duration: 15 }, prerequisites: ['heat_aura'] },
          { id: 'forge_bond', name: 'Forge Bond', description: 'Max bond with Kael grants +50% damage', cost: 5, tier: 4, effect: { type: 'passive', value: 50 }, prerequisites: ['rally_blaze'] },
        ],
      },
    },
    gearFocus: ['heavy_weapons', 'plate_armor'],
    recruitmentQuest: 'forged_in_flames',
  },

  [HeroId.Lira]: {
    id: HeroId.Lira,
    name: 'Lira',
    title: 'The Tidewalker',
    element: ElementType.Water,
    class: HeroClass.Mage,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 1,
    baseStats: {
      strength: 6,
      dexterity: 10,
      intelligence: 12,
      vitality: 8,
      wisdom: 4,
    },
    description: 'A mute merfolk oracle who communicates through water magic, seeking to heal the fractured realms.',
    backstory: 'Deep in the Abyssal Depths, Lira was a merfolk oracle of the Tide Covenant. The Prism\'s shatter sent tsunamis that drowned her underwater city and shattered her voice box. Washed ashore as a "cursed tidewitch," she honed her powers in isolation until the Prism revived her voice.',
    faction: 'Tide Covenant',
    homeRegion: 'abyssal_depths',
    skillBranches: {
      combat: {
        id: 'frozen_wrath',
        name: 'Frozen Wrath',
        description: 'Devastating ice and water magic',
        nodes: [
          { id: 'ice_shard', name: 'Ice Shard', description: 'Ranged freeze that slows enemies', cost: 1, tier: 1, effect: { type: 'damage', value: 15, element: ElementType.Ice } },
          { id: 'tidal_wave', name: 'Tidal Wave', description: 'Knockback wave attack', cost: 2, tier: 2, effect: { type: 'damage', value: 30, element: ElementType.Water, cooldown: 8 }, prerequisites: ['ice_shard'] },
          { id: 'freeze_nova', name: 'Freeze Nova', description: 'AOE freeze all nearby enemies', cost: 3, tier: 3, effect: { type: 'damage', value: 45, element: ElementType.Ice, cooldown: 12 }, prerequisites: ['tidal_wave'] },
          { id: 'abyss_pull', name: 'Abyss Pull', description: 'Pull enemies and shatter them', cost: 5, tier: 4, effect: { type: 'damage', value: 80, element: ElementType.Water, cooldown: 20 }, prerequisites: ['freeze_nova'] },
        ],
      },
      utility: {
        id: 'aquatic_grace',
        name: 'Aquatic Grace',
        description: 'Traverse water and mist',
        nodes: [
          { id: 'swim_dash', name: 'Swim Dash', description: 'Dash through water', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'bubble_lift', name: 'Bubble Lift', description: 'Lift platforms with water bubbles', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['swim_dash'] },
          { id: 'mist_veil', name: 'Mist Veil', description: 'Become invisible in mist', cost: 3, tier: 3, effect: { type: 'utility', value: 1, duration: 10 }, prerequisites: ['bubble_lift'] },
          { id: 'flood_path', name: 'Flood Path', description: 'Create walkable water paths', cost: 4, tier: 4, effect: { type: 'utility', value: 1 }, prerequisites: ['mist_veil'] },
        ],
      },
      support: {
        id: 'tidal_harmony',
        name: 'Tidal Harmony',
        description: 'Heal and protect allies',
        nodes: [
          { id: 'regen_wave', name: 'Regeneration Wave', description: 'Party HP regeneration', cost: 1, tier: 1, effect: { type: 'heal', value: 5, duration: 5 } },
          { id: 'chill_shield', name: 'Chill Shield', description: '+25% water resistance', cost: 2, tier: 2, effect: { type: 'buff', value: 25 }, prerequisites: ['regen_wave'] },
          { id: 'aqua_bond', name: 'Aqua Bond', description: 'Bonds increase water damage', cost: 3, tier: 3, effect: { type: 'passive', value: 20 }, prerequisites: ['chill_shield'] },
          { id: 'tide_harmony', name: 'Tide Harmony', description: 'Party MP regeneration', cost: 5, tier: 4, effect: { type: 'heal', value: 3, duration: 10 }, prerequisites: ['aqua_bond'] },
        ],
      },
    },
    gearFocus: ['staves', 'robes'],
    recruitmentQuest: 'voice_of_the_deep',
  },

  [HeroId.Finn]: {
    id: HeroId.Finn,
    name: 'Finn',
    title: 'The Rootwarden',
    element: ElementType.Earth,
    class: HeroClass.Ranger,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 2,
    baseStats: {
      strength: 8,
      dexterity: 12,
      intelligence: 8,
      vitality: 8,
      wisdom: 4,
    },
    description: 'A guardian of the Verdant Forests, marked by vine tattoos and sworn to purge the thornblight.',
    backstory: 'Guardian of the Verdant Forests, Finn led the Rootwardens until the Prism\'s rupture poisoned the soil, birthing thornblight that withered his groves and killed his betrothed. Branded a harbinger by fearful kin, he lived feral until the Prism\'s light awakened his earthshaker powers.',
    faction: 'Rootwardens',
    homeRegion: 'verdant_forests',
    skillBranches: {
      combat: {
        id: 'quake_sentinel',
        name: 'Quake Sentinel',
        description: 'Earth-shaking ranged combat',
        nodes: [
          { id: 'vine_arrow', name: 'Vine Arrow', description: 'Arrow that climbs and entangles', cost: 1, tier: 1, effect: { type: 'damage', value: 18 } },
          { id: 'quake_shot', name: 'Quake Shot', description: 'Ground AOE arrow', cost: 2, tier: 2, effect: { type: 'damage', value: 32, element: ElementType.Earth, cooldown: 8 }, prerequisites: ['vine_arrow'] },
          { id: 'thorn_barrage', name: 'Thorn Barrage', description: 'Multiple thorn arrows', cost: 3, tier: 3, effect: { type: 'damage', value: 48, cooldown: 12 }, prerequisites: ['quake_shot'] },
          { id: 'earthshaker', name: 'Earthshaker', description: 'Massive quake stuns all enemies', cost: 5, tier: 4, effect: { type: 'damage', value: 90, element: ElementType.Earth, cooldown: 25 }, prerequisites: ['thorn_barrage'] },
        ],
      },
      utility: {
        id: 'nature_stride',
        name: 'Nature Stride',
        description: 'Navigate terrain with nature\'s aid',
        nodes: [
          { id: 'root_bridge', name: 'Root Bridge', description: 'Create bridges from roots', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'dig_tunnel', name: 'Dig Tunnel', description: 'Tunnel through earth', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['root_bridge'] },
          { id: 'vine_grapple', name: 'Vine Grapple', description: 'Grapple to distant points', cost: 3, tier: 3, effect: { type: 'utility', value: 1 }, prerequisites: ['dig_tunnel'] },
          { id: 'stone_form', name: 'Stone Form', description: 'Become invulnerable stone', cost: 4, tier: 4, effect: { type: 'utility', value: 1, duration: 5 }, prerequisites: ['vine_grapple'] },
        ],
      },
      support: {
        id: 'grove_keeper',
        name: 'Grove Keeper',
        description: 'Protect and nurture allies',
        nodes: [
          { id: 'trap_ally', name: 'Trap Ally', description: 'Allies trigger traps safely', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'earth_ward', name: 'Earth Ward', description: '+25% party defense', cost: 2, tier: 2, effect: { type: 'buff', value: 25, duration: 15 }, prerequisites: ['trap_ally'] },
          { id: 'grove_regen', name: 'Grove Regeneration', description: 'Party heal over time', cost: 3, tier: 3, effect: { type: 'heal', value: 8, duration: 10 }, prerequisites: ['earth_ward'] },
          { id: 'root_network', name: 'Root Network', description: 'Shared vision for party', cost: 5, tier: 4, effect: { type: 'passive', value: 1 }, prerequisites: ['grove_regen'] },
        ],
      },
    },
    gearFocus: ['bows', 'leather'],
    recruitmentQuest: 'thornblight_purification',
  },

  [HeroId.Sylas]: {
    id: HeroId.Sylas,
    name: 'Sylas',
    title: 'The Shadowveil',
    element: ElementType.Dark,
    class: HeroClass.Rogue,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 3,
    baseStats: {
      strength: 10,
      dexterity: 14,
      intelligence: 6,
      vitality: 6,
      wisdom: 4,
    },
    description: 'A cursed thief from the Forgotten Ruins, wielding shadows to break free of his eternal dusk curse.',
    backstory: 'In the Forgotten Ruins, Sylas thrived as a shadow-weaving thief until Vortheon\'s cataclysm cursed him with "eternal dusk"—a shadow parasite feeding on light. Imprisoned as a "void spawn," he escaped and seeks a cure while mastering his curse.',
    faction: 'Veil Guild',
    homeRegion: 'forgotten_ruins',
    skillBranches: {
      combat: {
        id: 'phantom_heir',
        name: 'Phantom Heir',
        description: 'Lethal shadow-based attacks',
        nodes: [
          { id: 'backstab', name: 'Backstab', description: '2x damage from behind', cost: 1, tier: 1, effect: { type: 'damage', value: 25 } },
          { id: 'poison_cloud', name: 'Poison Cloud', description: 'DoT AOE poison', cost: 2, tier: 2, effect: { type: 'damage', value: 15, duration: 8, cooldown: 10 }, prerequisites: ['backstab'] },
          { id: 'shadow_clones', name: 'Shadow Clones', description: 'Two clones share damage', cost: 3, tier: 3, effect: { type: 'utility', value: 2, duration: 15, cooldown: 20 }, prerequisites: ['poison_cloud'] },
          { id: 'void_strike', name: 'Void Strike', description: 'Instant kill <50% HP enemies', cost: 5, tier: 4, effect: { type: 'damage', value: 999, cooldown: 30 }, prerequisites: ['shadow_clones'] },
        ],
      },
      utility: {
        id: 'shadow_meld',
        name: 'Shadow Meld',
        description: 'Traverse unseen and unlock secrets',
        nodes: [
          { id: 'teleport_dash', name: 'Teleport Dash', description: 'Short-range teleport', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'lockpick', name: 'Lockpick', description: 'Open locked chests/doors', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['teleport_dash'] },
          { id: 'invis_cloak', name: 'Invisibility Cloak', description: 'Full invisibility', cost: 3, tier: 3, effect: { type: 'utility', value: 1, duration: 15 }, prerequisites: ['lockpick'] },
          { id: 'phase_wall', name: 'Phase Through Walls', description: 'Walk through barriers', cost: 4, tier: 4, effect: { type: 'utility', value: 1, duration: 8 }, prerequisites: ['invis_cloak'] },
        ],
      },
      support: {
        id: 'umbral_tactics',
        name: 'Umbral Tactics',
        description: 'Debuff enemies and aid allies',
        nodes: [
          { id: 'steal_buff', name: 'Steal Buff', description: 'Steal enemy buffs', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'dark_veil', name: 'Dark Veil', description: 'Party stealth', cost: 2, tier: 2, effect: { type: 'utility', value: 1, duration: 10 }, prerequisites: ['steal_buff'] },
          { id: 'curse_link', name: 'Curse Link', description: 'Link enemies to share damage', cost: 3, tier: 3, effect: { type: 'buff', value: 1, duration: 15 }, prerequisites: ['dark_veil'] },
          { id: 'shadow_pact', name: 'Shadow Pact', description: 'Bonds increase shadow damage', cost: 5, tier: 4, effect: { type: 'passive', value: 30 }, prerequisites: ['curse_link'] },
        ],
      },
    },
    gearFocus: ['daggers', 'cloaks'],
    recruitmentQuest: 'curse_of_dusk',
  },

  [HeroId.Elara]: {
    id: HeroId.Elara,
    name: 'Elara',
    title: 'The Stormdancer',
    element: ElementType.Wind,
    class: HeroClass.Bard,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 4,
    baseStats: {
      strength: 7,
      dexterity: 11,
      intelligence: 9,
      vitality: 7,
      wisdom: 6,
    },
    description: 'A sky nomad who dances with wind spirits, proving that winds unite rather than destroy.',
    backstory: 'Sky nomad of the Storm Skies, Elara danced with wind spirits as a tribal performer. The shatter tore her aerial villages from the clouds. Ostracized as "storm-bringer," she roamed as a busker until the Prism awakened her true power.',
    faction: 'Stormdancers',
    homeRegion: 'storm_skies',
    skillBranches: {
      combat: {
        id: 'gale_symphony',
        name: 'Gale Symphony',
        description: 'Wind-based attacks and crowd control',
        nodes: [
          { id: 'wind_slash', name: 'Wind Slash', description: 'Ranged wind blade', cost: 1, tier: 1, effect: { type: 'damage', value: 16, element: ElementType.Wind } },
          { id: 'tornado_kick', name: 'Tornado Kick', description: 'AOE spin attack', cost: 2, tier: 2, effect: { type: 'damage', value: 28, element: ElementType.Wind, cooldown: 8 }, prerequisites: ['wind_slash'] },
          { id: 'gale_burst', name: 'Gale Burst', description: 'Push enemies + damage', cost: 3, tier: 3, effect: { type: 'damage', value: 42, element: ElementType.Wind, cooldown: 12 }, prerequisites: ['tornado_kick'] },
          { id: 'storm_symphony', name: 'Storm Symphony', description: 'Multi-hit storm attack', cost: 5, tier: 4, effect: { type: 'damage', value: 85, element: ElementType.Wind, cooldown: 25 }, prerequisites: ['gale_burst'] },
        ],
      },
      utility: {
        id: 'zephyr_grace',
        name: 'Zephyr Grace',
        description: 'Air traversal and mobility',
        nodes: [
          { id: 'air_jump', name: 'Air Jump', description: 'Double jump', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'glide_wing', name: 'Glide Wing', description: 'Glide long distances', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['air_jump'] },
          { id: 'gust_push', name: 'Gust Push', description: 'Push blocks and enemies', cost: 3, tier: 3, effect: { type: 'utility', value: 1 }, prerequisites: ['glide_wing'] },
          { id: 'zephyr_lift', name: 'Zephyr Lift', description: 'Lift entire party', cost: 4, tier: 4, effect: { type: 'utility', value: 1, duration: 10 }, prerequisites: ['gust_push'] },
        ],
      },
      support: {
        id: 'wind_blessing',
        name: 'Wind Blessing',
        description: 'Speed and empower allies',
        nodes: [
          { id: 'speed_buff', name: 'Speed Buff', description: '+20% party speed', cost: 1, tier: 1, effect: { type: 'buff', value: 20, duration: 15 } },
          { id: 'harmony_song', name: 'Harmony Song', description: 'Party +attack', cost: 2, tier: 2, effect: { type: 'buff', value: 20, duration: 15 }, prerequisites: ['speed_buff'] },
          { id: 'wind_shield', name: 'Wind Shield', description: 'Knockback resistance', cost: 3, tier: 3, effect: { type: 'buff', value: 1, duration: 20 }, prerequisites: ['harmony_song'] },
          { id: 'aerial_bond', name: 'Aerial Bond', description: 'Bonds increase mobility', cost: 5, tier: 4, effect: { type: 'passive', value: 1 }, prerequisites: ['wind_shield'] },
        ],
      },
    },
    gearFocus: ['instruments', 'light_armor'],
    recruitmentQuest: 'lost_melodies',
  },

  [HeroId.Thorne]: {
    id: HeroId.Thorne,
    name: 'Thorne',
    title: 'The Sparkwright',
    element: ElementType.Lightning,
    class: HeroClass.Engineer,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 5,
    baseStats: {
      strength: 9,
      dexterity: 9,
      intelligence: 11,
      vitality: 7,
      wisdom: 4,
    },
    description: 'A revolutionary golemwright from the Stormforge, sparking change through invention.',
    backstory: 'From the Stormforge, Thorne crafted arc-powered automatons until the rupture overloaded forges, electrocuting his apprentices and fusing lightning scars into his body. Leading a rebellion, he was betrayed and buried alive until Prism lightning revived him.',
    faction: 'Thunder Collective',
    homeRegion: 'stormforge',
    skillBranches: {
      combat: {
        id: 'overcharge_network',
        name: 'Overcharge Network',
        description: 'Lightning-based gadget attacks',
        nodes: [
          { id: 'chain_zap', name: 'Chain Zap', description: 'Chain lightning to 3 foes', cost: 1, tier: 1, effect: { type: 'damage', value: 18, element: ElementType.Lightning } },
          { id: 'shock_grenade', name: 'Shock Grenade', description: 'AOE stun explosion', cost: 2, tier: 2, effect: { type: 'damage', value: 32, element: ElementType.Lightning, cooldown: 10 }, prerequisites: ['chain_zap'] },
          { id: 'turret_deploy', name: 'Turret Deploy', description: 'Auto-firing lightning turret', cost: 3, tier: 3, effect: { type: 'damage', value: 25, duration: 20, cooldown: 25 }, prerequisites: ['shock_grenade'] },
          { id: 'overload', name: 'Overload', description: 'Ultimate chain party damage', cost: 5, tier: 4, effect: { type: 'damage', value: 100, element: ElementType.Lightning, cooldown: 30 }, prerequisites: ['turret_deploy'] },
        ],
      },
      utility: {
        id: 'arc_innovation',
        name: 'Arc Innovation',
        description: 'Inventions for traversal and puzzles',
        nodes: [
          { id: 'grapple_hook', name: 'Grapple Hook', description: 'Swing across gaps', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'electrify_metal', name: 'Electrify Metal', description: 'Activate machinery/stun metal', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['grapple_hook'] },
          { id: 'drone_scout', name: 'Drone Scout', description: 'Flying drone reveals area', cost: 3, tier: 3, effect: { type: 'utility', value: 1, duration: 15 }, prerequisites: ['electrify_metal'] },
          { id: 'arc_bridge', name: 'Arc Bridge', description: 'Create energy bridges', cost: 4, tier: 4, effect: { type: 'utility', value: 1 }, prerequisites: ['drone_scout'] },
        ],
      },
      support: {
        id: 'thunder_link',
        name: 'Thunder Link',
        description: 'Empower party with lightning',
        nodes: [
          { id: 'overcharge', name: 'Overcharge', description: '+15% party crit chance', cost: 1, tier: 1, effect: { type: 'buff', value: 15, duration: 15 } },
          { id: 'spark_network', name: 'Spark Network', description: 'Chain heals between allies', cost: 2, tier: 2, effect: { type: 'heal', value: 15 }, prerequisites: ['overcharge'] },
          { id: 'volt_shield', name: 'Volt Shield', description: 'Reflect damage as lightning', cost: 3, tier: 3, effect: { type: 'buff', value: 1, duration: 15 }, prerequisites: ['spark_network'] },
          { id: 'thunder_link', name: 'Thunder Link', description: 'Bonds increase shock damage', cost: 5, tier: 4, effect: { type: 'passive', value: 25 }, prerequisites: ['volt_shield'] },
        ],
      },
    },
    gearFocus: ['gadgets', 'plates'],
    recruitmentQuest: 'spark_of_rebellion',
  },

  [HeroId.Mira]: {
    id: HeroId.Mira,
    name: 'Mira',
    title: 'The Luminara',
    element: ElementType.Light,
    class: HeroClass.Priest,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 6,
    baseStats: {
      strength: 5,
      dexterity: 9,
      intelligence: 13,
      vitality: 9,
      wisdom: 4,
    },
    description: 'A hymn-weaver from the Crystal Spires who illuminates truth and heals the wounded.',
    backstory: 'Crystal Spires\' hymn-weaver, Mira served the Radiant Choir until the Shatter dimmed the spires, silencing her voice. Exiled as a "fallen star," she wandered until the Prism restored her voice. She seeks harmony through illumination.',
    faction: 'Radiant Choir',
    homeRegion: 'crystal_spires',
    skillBranches: {
      combat: {
        id: 'luminous_requiem',
        name: 'Luminous Requiem',
        description: 'Holy light damage and purification',
        nodes: [
          { id: 'light_beam', name: 'Light Beam', description: 'Piercing holy beam', cost: 1, tier: 1, effect: { type: 'damage', value: 17, element: ElementType.Light } },
          { id: 'holy_nova', name: 'Holy Nova', description: 'AOE blind + damage', cost: 2, tier: 2, effect: { type: 'damage', value: 30, element: ElementType.Light, cooldown: 10 }, prerequisites: ['light_beam'] },
          { id: 'reflect_prism', name: 'Reflect Prism', description: 'Reflect projectiles', cost: 3, tier: 3, effect: { type: 'utility', value: 1, duration: 10, cooldown: 15 }, prerequisites: ['holy_nova'] },
          { id: 'radiant_judgment', name: 'Radiant Judgment', description: 'Purify and burst damage', cost: 5, tier: 4, effect: { type: 'damage', value: 95, element: ElementType.Light, cooldown: 25 }, prerequisites: ['reflect_prism'] },
        ],
      },
      utility: {
        id: 'divine_revelation',
        name: 'Divine Revelation',
        description: 'Reveal secrets and traverse light',
        nodes: [
          { id: 'reveal_secrets', name: 'Reveal Secrets', description: 'Show hidden objects', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'light_bridge', name: 'Light Bridge', description: 'Create bridges of light', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['reveal_secrets'] },
          { id: 'purify_corruption', name: 'Purify Corruption', description: 'Clear debuffs and curses', cost: 3, tier: 3, effect: { type: 'utility', value: 1 }, prerequisites: ['light_bridge'] },
          { id: 'divine_sight', name: 'Divine Sight', description: 'Full map reveal', cost: 4, tier: 4, effect: { type: 'utility', value: 1 }, prerequisites: ['purify_corruption'] },
        ],
      },
      support: {
        id: 'eternal_light',
        name: 'Eternal Light',
        description: 'Ultimate healing and protection',
        nodes: [
          { id: 'heal_melody', name: 'Heal Melody', description: 'Strong single-target heal', cost: 1, tier: 1, effect: { type: 'heal', value: 40 } },
          { id: 'buff_hymn', name: 'Buff Hymn', description: '+20% all party stats', cost: 2, tier: 2, effect: { type: 'buff', value: 20, duration: 20 }, prerequisites: ['heal_melody'] },
          { id: 'resurrection', name: 'Resurrection', description: 'Revive fallen ally', cost: 3, tier: 3, effect: { type: 'heal', value: 100 }, prerequisites: ['buff_hymn'] },
          { id: 'eternal_light', name: 'Eternal Light', description: 'Party invulnerability', cost: 5, tier: 4, effect: { type: 'buff', value: 1, duration: 5, cooldown: 60 }, prerequisites: ['resurrection'] },
        ],
      },
    },
    gearFocus: ['staffs', 'holy_gear'],
    recruitmentQuest: 'fallen_star',
  },

  [HeroId.Draven]: {
    id: HeroId.Draven,
    name: 'Draven',
    title: 'The Deathveil',
    element: ElementType.Dark,
    class: HeroClass.Necromancer,
    sprite: 'Actor4_mvt.png',
    spriteIndex: 7,
    baseStats: {
      strength: 11,
      dexterity: 7,
      intelligence: 10,
      vitality: 8,
      wisdom: 4,
    },
    description: 'A death-warden from the Ghostlands who balances life and death through spirit pacts.',
    backstory: 'Ghostlands\' death-warden, Draven communed with ancestors until the Cataclysm unbound wraiths. He slew his possessed order, absorbing spirits into his soul. Hunted as a necromancer, the Prism stabilizes his fractured soul.',
    faction: 'Deathveil Order',
    homeRegion: 'ghostlands',
    skillBranches: {
      combat: {
        id: 'ethereal_legion',
        name: 'Ethereal Legion',
        description: 'Soul draining and summons',
        nodes: [
          { id: 'soul_drain', name: 'Soul Drain', description: 'Lifesteal damage', cost: 1, tier: 1, effect: { type: 'damage', value: 18 } },
          { id: 'ghost_wolf', name: 'Ghost Wolf', description: 'Summon spectral wolf', cost: 2, tier: 2, effect: { type: 'damage', value: 20, duration: 30, cooldown: 20 }, prerequisites: ['soul_drain'] },
          { id: 'possess_foe', name: 'Possess Foe', description: 'Control enemy for 10s', cost: 3, tier: 3, effect: { type: 'utility', value: 1, duration: 10, cooldown: 25 }, prerequisites: ['ghost_wolf'] },
          { id: 'undead_army', name: 'Undead Army', description: 'Summon 5 skeletons', cost: 5, tier: 4, effect: { type: 'damage', value: 40, duration: 45, cooldown: 45 }, prerequisites: ['possess_foe'] },
        ],
      },
      utility: {
        id: 'spirit_walk',
        name: 'Spirit Walk',
        description: 'Phase through obstacles and see spirits',
        nodes: [
          { id: 'phase_gate', name: 'Phase Gate', description: 'Phase through barriers', cost: 1, tier: 1, effect: { type: 'utility', value: 1 } },
          { id: 'spirit_float', name: 'Spirit Float', description: 'Float over pits', cost: 2, tier: 2, effect: { type: 'utility', value: 1 }, prerequisites: ['phase_gate'] },
          { id: 'haunt_vision', name: 'Haunt Vision', description: 'See through walls', cost: 3, tier: 3, effect: { type: 'utility', value: 1, duration: 15 }, prerequisites: ['spirit_float'] },
          { id: 'ethereal_walk', name: 'Ethereal Walk', description: 'No-clip for 15s', cost: 4, tier: 4, effect: { type: 'utility', value: 1, duration: 15 }, prerequisites: ['haunt_vision'] },
        ],
      },
      support: {
        id: 'death_pact',
        name: 'Death Pact',
        description: 'Life, death, and undeath support',
        nodes: [
          { id: 'raise_ally', name: 'Raise Ally', description: 'Temporary revive with 50% HP', cost: 1, tier: 1, effect: { type: 'heal', value: 50 } },
          { id: 'soul_link', name: 'Soul Link', description: 'Share HP between allies', cost: 2, tier: 2, effect: { type: 'buff', value: 1, duration: 20 }, prerequisites: ['raise_ally'] },
          { id: 'death_ward', name: 'Death Ward', description: 'Prevent death once', cost: 3, tier: 3, effect: { type: 'buff', value: 1, duration: 60 }, prerequisites: ['soul_link'] },
          { id: 'necro_pact', name: 'Necro Pact', description: 'Bonds increase summons', cost: 5, tier: 4, effect: { type: 'passive', value: 2 }, prerequisites: ['death_ward'] },
        ],
      },
    },
    gearFocus: ['scythes', 'robes'],
    recruitmentQuest: 'spirit_pact',
  },
};

// Hero synergy combinations
export interface HeroSynergy {
  heroes: [HeroId, HeroId];
  name: string;
  description: string;
  effect: {
    type: 'damage' | 'buff' | 'utility';
    value: number;
    element?: ElementType;
  };
}

export const HERO_SYNERGIES: HeroSynergy[] = [
  { heroes: [HeroId.Kael, HeroId.Lira], name: 'Steam Cloud', description: 'Fire + Water = Steam AOE (blind + slow)', effect: { type: 'damage', value: 50, element: ElementType.Wind } },
  { heroes: [HeroId.Finn, HeroId.Thorne], name: 'Thunder Roots', description: 'Earth + Lightning = Paralysis field', effect: { type: 'buff', value: 25 } },
  { heroes: [HeroId.Sylas, HeroId.Draven], name: 'Shadow Legion', description: 'Shadow + Spirit = Phantom army', effect: { type: 'buff', value: 3 } },
  { heroes: [HeroId.Elara, HeroId.Mira], name: 'Holy Wind', description: 'Air + Light = Purifying gale', effect: { type: 'buff', value: 30 } },
  { heroes: [HeroId.Kael, HeroId.Thorne], name: 'Plasma Forge', description: 'Fire + Lightning = Plasma damage', effect: { type: 'damage', value: 60, element: ElementType.Lightning } },
  { heroes: [HeroId.Lira, HeroId.Finn], name: 'Mudslide', description: 'Water + Earth = Slowing mud', effect: { type: 'damage', value: 40, element: ElementType.Earth } },
  { heroes: [HeroId.Elara, HeroId.Thorne], name: 'Stormcaller', description: 'Air + Lightning = Supercharged storm', effect: { type: 'damage', value: 70, element: ElementType.Lightning } },
  { heroes: [HeroId.Mira, HeroId.Draven], name: 'Soul Light', description: 'Light + Spirit = Purify undead', effect: { type: 'damage', value: 80, element: ElementType.Light } },
];

// Helper functions
export function getHero(id: HeroId): HeroDefinition {
  return HEROES[id];
}

export function getAllHeroes(): HeroDefinition[] {
  return Object.values(HEROES);
}

export function getHeroesByFaction(faction: string): HeroDefinition[] {
  return getAllHeroes().filter(h => h.faction === faction);
}

export function getSynergy(hero1: HeroId, hero2: HeroId): HeroSynergy | undefined {
  return HERO_SYNERGIES.find(s => 
    (s.heroes[0] === hero1 && s.heroes[1] === hero2) ||
    (s.heroes[0] === hero2 && s.heroes[1] === hero1)
  );
}
