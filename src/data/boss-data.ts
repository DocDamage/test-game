/**
 * Boss Data and Phase Configuration
 * 
 * Defines boss-specific data including phases, phase transitions,
 * special attacks per phase, and minion spawn configurations.
 */

import { EnemyAbility } from './enemies';
import { ElementType } from '../core/ecs/components/hitbox';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Boss phase definition
 */
export interface BossPhase {
  /** Phase number (1-based) */
  phaseNumber: number;
  
  /** Health threshold to enter this phase (0-1, percentage) */
  healthThreshold: number;
  
  /** Display name for the phase */
  name: string;
  
  /** Description of phase behavior changes */
  description: string;
  
  /** Stat multipliers for this phase */
  statModifiers?: {
    attackSpeed?: number;
    damage?: number;
    speed?: number;
    defense?: number;
  };
  
  /** Abilities available in this phase */
  abilities: string[];
  
  /** New abilities gained in this phase */
  newAbilities?: EnemyAbility[];
  
  /** Abilities disabled in this phase */
  disabledAbilities?: string[];
  
  /** Minion spawn configuration */
  minionSpawns?: MinionSpawnConfig[];
  
  /** Phase entry effects */
  entryEffects?: PhaseEffect[];
  
  /** Visual changes */
  visualChanges?: {
    colorTint?: number;
    sprite?: string;
    scale?: number;
    particleEffect?: string;
  };
  
  /** Dialogue on phase entry */
  dialogue?: string[];
}

/**
 * Minion spawn configuration
 */
export interface MinionSpawnConfig {
  /** Enemy template ID to spawn */
  templateId: string;
  
  /** Number of minions to spawn */
  count: number;
  
  /** Spawn interval in seconds (0 = all at once) */
  spawnInterval?: number;
  
  /** Spawn pattern */
  pattern: 'circle' | 'random' | 'line' | 'corners';
  
  /** Spawn radius from boss */
  radius: number;
  
  /** Level offset from boss level */
  levelOffset: number;
  
  /** Maximum concurrent minions of this type */
  maxConcurrent?: number;
  
  /** Respawn dead minions */
  respawn?: boolean;
  
  /** Spawn trigger */
  trigger: 'onPhaseEnter' | 'onHealthInterval' | 'onTimer';
  
  /** Interval for health/timer triggers */
  triggerInterval?: number;
}

/**
 * Phase transition effect
 */
export interface PhaseEffect {
  type: 'heal' | 'shield' | 'damage_aura' | 'knockback' | 'screen_shake' | 'sound' | 'animation';
  value?: number;
  duration?: number;
  radius?: number;
  soundId?: string;
  animationId?: string;
}

/**
 * Boss introduction sequence
 */
export interface BossIntro {
  /** Camera focus duration */
  cameraFocusDuration: number;
  
  /** Initial dialogue */
  dialogue?: string[];
  
  /** Animation to play */
  animation?: string;
  
  /** Delay before combat starts */
  combatStartDelay: number;
  
  /** Music to play */
  music?: string;
  
  /** Spawn effects */
  spawnEffects?: string[];
}

/**
 * Boss defeat configuration
 */
export interface BossDefeat {
  /** Death animation duration */
  deathAnimationDuration: number;
  
  /** Final dialogue */
  dialogue?: string[];
  
  /** Special drops (guaranteed) */
  specialDrops?: Array<{
    itemId: string;
    quantity: number;
  }>;
  
  /** Screen effects */
  screenEffects?: string[];
  
  /** Music transition */
  musicTransition?: {
    fadeOutDuration: number;
    victoryMusic: string;
  };
  
  /** Unlock content */
  unlocks?: {
    areas?: string[];
    quests?: string[];
    achievements?: string[];
  };
}

/**
 * Complete boss configuration
 */
export interface BossConfig {
  /** Boss template ID */
  bossId: string;
  
  /** Boss display name */
  name: string;
  
  /** Total number of phases */
  totalPhases: number;
  
  /** Phase definitions */
  phases: BossPhase[];
  
  /** Introduction sequence */
  intro: BossIntro;
  
  /** Defeat sequence */
  defeat: BossDefeat;
  
  /** Arena boundaries */
  arena?: {
    width: number;
    height: number;
    obstacles?: Array<{
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
    safeZones?: Array<{
      x: number;
      y: number;
      radius: number;
    }>;
  };
  
  /** Environmental hazards */
  hazards?: Array<{
    type: string;
    damage: number;
    interval: number;
    positions: Array<{ x: number; y: number }>;
  }>;
  
  /** Time limit (0 = no limit) */
  timeLimit?: number;
  
  /** Enrage timer (boss becomes stronger after this time) */
  enrageTimer?: number;
  
  /** Enrage stat modifiers */
  enrageModifiers?: {
    damage: number;
    attackSpeed: number;
    speed: number;
  };
}

// ============================================================================
// BOSS CONFIGURATIONS
// ============================================================================

export const BOSS_CONFIGS: Record<string, BossConfig> = {
  // ==========================================================================
  // KING SLIME
  // ==========================================================================
  king_slime: {
    bossId: 'king_slime',
    name: 'King Slime',
    totalPhases: 3,
    
    phases: [
      {
        phaseNumber: 1,
        healthThreshold: 1.0,
        name: 'Bouncy Menace',
        description: 'The King Slime bounces around normally',
        abilities: ['slime_drop', 'body_slam'],
        minionSpawns: [
          {
            templateId: 'green_slime',
            count: 2,
            pattern: 'circle',
            radius: 60,
            levelOffset: -3,
            trigger: 'onHealthInterval',
            triggerInterval: 0.25,
            maxConcurrent: 4,
          },
        ],
      },
      {
        phaseNumber: 2,
        healthThreshold: 0.6,
        name: 'Angry Jiggle',
        description: 'The King Slime moves faster and spawns more minions',
        statModifiers: {
          attackSpeed: 1.3,
          speed: 1.4,
        },
        abilities: ['slime_drop', 'body_slam'],
        newAbilities: [
          {
            name: 'Slime Wave',
            cooldown: 8,
            range: 100,
            damage: 20,
            effect: 'knockback',
            description: 'Sends a wave of slime in all directions',
          },
        ],
        minionSpawns: [
          {
            templateId: 'green_slime',
            count: 3,
            pattern: 'random',
            radius: 80,
            levelOffset: -2,
            trigger: 'onHealthInterval',
            triggerInterval: 0.2,
            maxConcurrent: 6,
          },
          {
            templateId: 'blue_slime',
            count: 1,
            pattern: 'circle',
            radius: 50,
            levelOffset: -1,
            trigger: 'onHealthInterval',
            triggerInterval: 0.3,
            maxConcurrent: 2,
          },
        ],
        entryEffects: [
          { type: 'screen_shake', duration: 0.5 },
          { type: 'sound', soundId: 'slime_growl' },
        ],
        visualChanges: {
          colorTint: 0x66cc33,
          scale: 1.1,
        },
        dialogue: ['The King Slime quivers angrily!'],
      },
      {
        phaseNumber: 3,
        healthThreshold: 0.25,
        name: 'Royal Rage',
        description: 'The King Slime enters a frenzy!',
        statModifiers: {
          attackSpeed: 1.6,
          speed: 1.8,
          damage: 1.3,
        },
        abilities: ['slime_drop', 'body_slam', 'slime_wave'],
        newAbilities: [
          {
            name: 'Royal Summons',
            cooldown: 10,
            range: 100,
            effect: 'summon',
            description: 'Summons a blue and red slime',
          },
        ],
        minionSpawns: [
          {
            templateId: 'blue_slime',
            count: 1,
            pattern: 'circle',
            radius: 60,
            levelOffset: 0,
            trigger: 'onHealthInterval',
            triggerInterval: 0.15,
            maxConcurrent: 3,
          },
          {
            templateId: 'red_slime',
            count: 1,
            pattern: 'circle',
            radius: 60,
            levelOffset: 0,
            trigger: 'onHealthInterval',
            triggerInterval: 0.2,
            maxConcurrent: 2,
          },
        ],
        entryEffects: [
          { type: 'screen_shake', duration: 1.0 },
          { type: 'knockback', radius: 100, value: 150 },
          { type: 'sound', soundId: 'slime_roar' },
        ],
        visualChanges: {
          colorTint: 0xff3333,
          scale: 1.2,
          particleEffect: 'slime_rage',
        },
        dialogue: ['The King Slime is furious!', 'All hail the King!'],
      },
    ],
    
    intro: {
      cameraFocusDuration: 3,
      dialogue: [
        'Bloop bloop...',
        'The King Slime notices you!',
      ],
      animation: 'slime_awaken',
      combatStartDelay: 2,
      music: 'boss_slime',
      spawnEffects: ['slime_bubbles', 'ground_shake'],
    },
    
    defeat: {
      deathAnimationDuration: 3,
      dialogue: ['The King Slime... deflates...', 'Bloop...'],
      specialDrops: [
        { itemId: 'royal_slime_gel', quantity: 5 },
        { itemId: 'slime_crown', quantity: 1 },
      ],
      screenEffects: ['slime_explosion', 'victory_flash'],
      musicTransition: {
        fadeOutDuration: 3,
        victoryMusic: 'victory_boss',
      },
      unlocks: {
        areas: ['slime_cave_depths'],
        achievements: ['defeat_king_slime'],
      },
    },
    
    arena: {
      width: 400,
      height: 300,
      obstacles: [
        { x: -180, y: -130, width: 40, height: 40 },
        { x: 140, y: -130, width: 40, height: 40 },
        { x: -180, y: 90, width: 40, height: 40 },
        { x: 140, y: 90, width: 40, height: 40 },
      ],
    },
  },
  
  // ==========================================================================
  // GOBLIN KING
  // ==========================================================================
  goblin_king: {
    bossId: 'goblin_king',
    name: 'Goblin King',
    totalPhases: 3,
    
    phases: [
      {
        phaseNumber: 1,
        healthThreshold: 1.0,
        name: 'Tribal Chief',
        description: 'The Goblin King fights with his club',
        abilities: ['crushing_blow', 'summon_minions'],
        minionSpawns: [
          {
            templateId: 'goblin_warrior',
            count: 2,
            pattern: 'corners',
            radius: 80,
            levelOffset: -3,
            trigger: 'onPhaseEnter',
          },
        ],
      },
      {
        phaseNumber: 2,
        healthThreshold: 0.65,
        name: 'Warlord',
        description: 'The King calls for reinforcements and uses War Cry',
        statModifiers: {
          attackSpeed: 1.2,
          damage: 1.2,
        },
        abilities: ['crushing_blow', 'summon_minions', 'war_cry'],
        newAbilities: [
          {
            name: 'Spinning Strike',
            cooldown: 6,
            range: 50,
            damage: 30,
            effect: 'aoe',
            description: 'Spins the club in a circle',
          },
        ],
        minionSpawns: [
          {
            templateId: 'goblin_warrior',
            count: 3,
            pattern: 'random',
            radius: 100,
            levelOffset: -2,
            trigger: 'onHealthInterval',
            triggerInterval: 0.2,
            maxConcurrent: 5,
          },
          {
            templateId: 'goblin_archer',
            count: 2,
            pattern: 'corners',
            radius: 120,
            levelOffset: -2,
            trigger: 'onPhaseEnter',
          },
        ],
        entryEffects: [
          { type: 'sound', soundId: 'goblin_warcry' },
          { type: 'animation', animationId: 'war_cry_buff' },
        ],
        dialogue: ['For the King!', 'Minions, to me!'],
      },
      {
        phaseNumber: 3,
        healthThreshold: 0.3,
        name: 'Desperate Ruler',
        description: 'The King fights desperately with everything he has',
        statModifiers: {
          attackSpeed: 1.5,
          damage: 1.5,
          speed: 1.3,
        },
        abilities: ['crushing_blow', 'summon_minions', 'war_cry', 'spinning_strike'],
        minionSpawns: [
          {
            templateId: 'goblin_warrior',
            count: 2,
            pattern: 'random',
            radius: 100,
            levelOffset: -1,
            trigger: 'onTimer',
            triggerInterval: 10,
            respawn: true,
            maxConcurrent: 4,
          },
          {
            templateId: 'goblin_shaman',
            count: 1,
            pattern: 'circle',
            radius: 100,
            levelOffset: -2,
            trigger: 'onHealthInterval',
            triggerInterval: 0.25,
            maxConcurrent: 1,
          },
        ],
        entryEffects: [
          { type: 'heal', value: 100 },
          { type: 'sound', soundId: 'goblin_angry' },
        ],
        visualChanges: {
          colorTint: 0xff4444,
        },
        dialogue: ['You will not take my crown!', 'KILL THEM ALL!'],
      },
    ],
    
    intro: {
      cameraFocusDuration: 4,
      dialogue: [
        'Who dares enter my throne room?',
        'You will make a fine sacrifice!',
        'Minions, prepare for battle!',
      ],
      animation: 'goblin_king_stand',
      combatStartDelay: 3,
      music: 'boss_goblin',
      spawnEffects: ['torch_light', 'drum_beat'],
    },
    
    defeat: {
      deathAnimationDuration: 4,
      dialogue: [
        'My kingdom...',
        'The crown... is yours...',
      ],
      specialDrops: [
        { itemId: 'king_club', quantity: 1 },
        { itemId: 'goblin_crown', quantity: 1 },
      ],
      screenEffects: ['crown_drop', 'goblin_scatter'],
      musicTransition: {
        fadeOutDuration: 4,
        victoryMusic: 'victory_boss',
      },
      unlocks: {
        areas: ['goblin_treasury'],
        achievements: ['defeat_goblin_king'],
      },
    },
    
    arena: {
      width: 500,
      height: 400,
      obstacles: [
        { x: -200, y: -150, width: 30, height: 60 },
        { x: 170, y: -150, width: 30, height: 60 },
        { x: -200, y: 90, width: 30, height: 60 },
        { x: 170, y: 90, width: 30, height: 60 },
        { x: -50, y: -50, width: 100, height: 20 }, // Central platform
      ],
    },
    
    enrageTimer: 300, // 5 minutes
    enrageModifiers: {
      damage: 2.0,
      attackSpeed: 1.5,
      speed: 1.3,
    },
  },
  
  // ==========================================================================
  // LICH
  // ==========================================================================
  lich: {
    bossId: 'lich',
    name: 'Lich',
    totalPhases: 4,
    
    phases: [
      {
        phaseNumber: 1,
        healthThreshold: 1.0,
        name: 'Dark Sorcerer',
        description: 'The Lich casts spells from a distance',
        abilities: ['death_bolt', 'raise_dead'],
        minionSpawns: [
          {
            templateId: 'skeleton',
            count: 3,
            pattern: 'circle',
            radius: 100,
            levelOffset: -5,
            trigger: 'onPhaseEnter',
          },
        ],
      },
      {
        phaseNumber: 2,
        healthThreshold: 0.75,
        name: 'Death Incarnate',
        description: 'The Lich begins draining souls',
        abilities: ['death_bolt', 'raise_dead', 'soul_drain'],
        minionSpawns: [
          {
            templateId: 'skeleton',
            count: 2,
            pattern: 'random',
            radius: 120,
            levelOffset: -4,
            trigger: 'onHealthInterval',
            triggerInterval: 0.15,
            maxConcurrent: 6,
          },
          {
            templateId: 'skeleton_archer',
            count: 2,
            pattern: 'corners',
            radius: 150,
            levelOffset: -4,
            trigger: 'onPhaseEnter',
          },
        ],
        entryEffects: [
          { type: 'sound', soundId: 'lich_laugh' },
          { type: 'damage_aura', radius: 50, value: 5, duration: 5 },
        ],
        dialogue: ['Your soul will sustain me!'],
      },
      {
        phaseNumber: 3,
        healthThreshold: 0.5,
        name: 'Master of Undeath',
        description: 'The Lich unleashes Dark Nova',
        statModifiers: {
          attackSpeed: 1.3,
        },
        abilities: ['death_bolt', 'raise_dead', 'soul_drain', 'dark_nova'],
        newAbilities: [
          {
            name: 'Bone Prison',
            cooldown: 12,
            range: 100,
            effect: 'root',
            duration: 4,
            description: 'Traps the target in bones',
          },
        ],
        minionSpawns: [
          {
            templateId: 'skeleton',
            count: 3,
            pattern: 'random',
            radius: 120,
            levelOffset: -3,
            trigger: 'onTimer',
            triggerInterval: 15,
            respawn: true,
            maxConcurrent: 6,
          },
          {
            templateId: 'ghost',
            count: 1,
            pattern: 'circle',
            radius: 100,
            levelOffset: -3,
            trigger: 'onHealthInterval',
            triggerInterval: 0.2,
            maxConcurrent: 2,
          },
        ],
        entryEffects: [
          { type: 'screen_shake', duration: 1 },
          { type: 'sound', soundId: 'lich_power_up' },
          { type: 'animation', animationId: 'dark_aura' },
        ],
        visualChanges: {
          colorTint: 0xaa44ff,
          particleEffect: 'soul_orbs',
        },
        dialogue: ['I am beyond death!', 'Rise, my minions!'],
      },
      {
        phaseNumber: 4,
        healthThreshold: 0.2,
        name: 'Final Death',
        description: 'The Lich fights desperately, summoning everything',
        statModifiers: {
          attackSpeed: 1.6,
          damage: 1.4,
        },
        abilities: ['death_bolt', 'raise_dead', 'soul_drain', 'dark_nova', 'bone_prison'],
        minionSpawns: [
          {
            templateId: 'skeleton',
            count: 4,
            pattern: 'random',
            radius: 120,
            levelOffset: -2,
            trigger: 'onTimer',
            triggerInterval: 10,
            respawn: true,
            maxConcurrent: 8,
          },
          {
            templateId: 'zombie',
            count: 2,
            pattern: 'line',
            radius: 100,
            levelOffset: -3,
            trigger: 'onTimer',
            triggerInterval: 15,
            respawn: true,
            maxConcurrent: 4,
          },
        ],
        entryEffects: [
          { type: 'heal', value: 200 },
          { type: 'shield', value: 100, duration: 10 },
          { type: 'sound', soundId: 'lich_desperate' },
        ],
        dialogue: ['I will not be destroyed!', 'Death is only the beginning!'],
      },
    ],
    
    intro: {
      cameraFocusDuration: 5,
      dialogue: [
        'Ah... fresh souls...',
        'It has been centuries since I last fed...',
        'Come, let me add you to my collection...',
      ],
      animation: 'lich_rise',
      combatStartDelay: 4,
      music: 'boss_lich',
      spawnEffects: ['candles_light', 'soul_orbs_rise', 'fog_spread'],
    },
    
    defeat: {
      deathAnimationDuration: 5,
      dialogue: [
        'My phylactery...',
        'I will... return...',
        'Death... is not... the end...',
      ],
      specialDrops: [
        { itemId: 'lich_phylactery', quantity: 1 },
        { itemId: 'staff_of_death', quantity: 1 },
        { itemId: 'death_rune', quantity: 5 },
      ],
      screenEffects: ['soul_release', 'phylactery_shatter', 'light_burst'],
      musicTransition: {
        fadeOutDuration: 5,
        victoryMusic: 'victory_major',
      },
      unlocks: {
        areas: ['lich_treasury', 'catacombs_depths'],
        quests: ['hunt_remaining_liches'],
        achievements: ['defeat_lich', 'undead_slayer'],
      },
    },
    
    arena: {
      width: 600,
      height: 450,
      obstacles: [
        { x: -250, y: -180, width: 50, height: 50 },
        { x: 200, y: -180, width: 50, height: 50 },
        { x: -250, y: 130, width: 50, height: 50 },
        { x: 200, y: 130, width: 50, height: 50 },
      ],
      safeZones: [
        { x: -200, y: -130, radius: 30 },
        { x: 150, y: -130, radius: 30 },
        { x: -200, y: 80, radius: 30 },
        { x: 150, y: 80, radius: 30 },
      ],
    },
    
    hazards: [
      {
        type: 'soul_fire',
        damage: 10,
        interval: 2,
        positions: [
          { x: 0, y: 0 },
          { x: -100, y: -100 },
          { x: 100, y: -100 },
          { x: -100, y: 100 },
          { x: 100, y: 100 },
        ],
      },
    ],
    
    timeLimit: 600, // 10 minutes
    enrageTimer: 480, // 8 minutes
    enrageModifiers: {
      damage: 2.5,
      attackSpeed: 1.5,
      speed: 1.0,
    },
  },
  
  // ==========================================================================
  // FOREST GUARDIAN
  // ==========================================================================
  forest_guardian: {
    bossId: 'forest_guardian',
    name: 'Forest Guardian',
    totalPhases: 3,
    
    phases: [
      {
        phaseNumber: 1,
        healthThreshold: 1.0,
        name: 'Ancient Protector',
        description: 'The Guardian defends with root attacks',
        abilities: ['root_bind', 'summon_saplings'],
        minionSpawns: [
          {
            templateId: 'green_slime', // Using as sapling placeholder
            count: 3,
            pattern: 'random',
            radius: 100,
            levelOffset: -5,
            trigger: 'onTimer',
            triggerInterval: 20,
            respawn: true,
            maxConcurrent: 5,
          },
        ],
      },
      {
        phaseNumber: 2,
        healthThreshold: 0.6,
        name: 'Nature\'s Wrath',
        description: 'The Guardian becomes more aggressive',
        statModifiers: {
          damage: 1.3,
          speed: 1.2,
        },
        abilities: ['root_bind', 'summon_saplings', 'natures_wrath'],
        newAbilities: [
          {
            name: 'Thorn Shield',
            cooldown: 15,
            range: 0,
            effect: 'damage_reflect',
            duration: 8,
            description: 'Reflects damage back to attackers',
          },
        ],
        minionSpawns: [
          {
            templateId: 'green_slime',
            count: 5,
            pattern: 'circle',
            radius: 120,
            levelOffset: -4,
            trigger: 'onTimer',
            triggerInterval: 15,
            respawn: true,
            maxConcurrent: 8,
          },
        ],
        entryEffects: [
          { type: 'sound', soundId: 'tree_creak' },
          { type: 'animation', animationId: 'roots_spread' },
        ],
        visualChanges: {
          colorTint: 0x44aa44,
        },
        dialogue: ['The forest rejects you!'],
      },
      {
        phaseNumber: 3,
        healthThreshold: 0.25,
        name: 'Last Stand',
        description: 'The Guardian fights with its last strength',
        statModifiers: {
          damage: 1.6,
          attackSpeed: 1.3,
        },
        abilities: ['root_bind', 'summon_saplings', 'natures_wrath', 'thorn_shield', 'regrowth'],
        entryEffects: [
          { type: 'heal', value: 300 },
          { type: 'sound', soundId: 'forest_awaken' },
        ],
        dialogue: ['You will not pass!', 'For the forest!'],
      },
    ],
    
    intro: {
      cameraFocusDuration: 4,
      dialogue: [
        'The ancient tree stirs...',
        'You disturb the sacred grove...',
        'Leave, or face nature\'s wrath!',
      ],
      animation: 'tree_awaken',
      combatStartDelay: 3,
      music: 'boss_nature',
      spawnEffects: ['leaves_fall', 'roots_move', 'glow_appear'],
    },
    
    defeat: {
      deathAnimationDuration: 4,
      dialogue: [
        'The forest... will remember...',
        'Return... the balance...',
      ],
      specialDrops: [
        { itemId: 'guardian_bark', quantity: 5 },
        { itemId: 'nature_crown', quantity: 1 },
      ],
      screenEffects: ['leaves_spiral', 'light_through_trees'],
      musicTransition: {
        fadeOutDuration: 4,
        victoryMusic: 'victory_nature',
      },
      unlocks: {
        areas: ['heart_of_forest'],
        achievements: ['forest_savior'],
      },
    },
    
    arena: {
      width: 500,
      height: 400,
    },
  },
  
  // ==========================================================================
  // DARK KNIGHT
  // ==========================================================================
  dark_knight: {
    bossId: 'dark_knight',
    name: 'Dark Knight',
    totalPhases: 4,
    
    phases: [
      {
        phaseNumber: 1,
        healthThreshold: 1.0,
        name: 'Fallen Paladin',
        description: 'The Dark Knight fights with sword and shield',
        abilities: ['dark_slash'],
      },
      {
        phaseNumber: 2,
        healthThreshold: 0.75,
        name: 'Cursed Warrior',
        description: 'Activates Armor of Darkness',
        statModifiers: {
          defense: 1.5,
        },
        abilities: ['dark_slash', 'armor_of_darkness'],
        newAbilities: [
          {
            name: 'Shadow Step',
            cooldown: 8,
            range: 150,
            effect: 'teleport',
            description: 'Teleports behind the target',
          },
        ],
        entryEffects: [
          { type: 'sound', soundId: 'armor_activate' },
          { type: 'animation', animationId: 'dark_armor' },
        ],
      },
      {
        phaseNumber: 3,
        healthThreshold: 0.5,
        name: 'Void Touched',
        description: 'Uses shadow magic and cursed ground',
        statModifiers: {
          attackSpeed: 1.3,
          damage: 1.2,
        },
        abilities: ['dark_slash', 'armor_of_darkness', 'shadow_step', 'cursed_ground'],
        entryEffects: [
          { type: 'sound', soundId: 'void_whisper' },
          { type: 'damage_aura', radius: 80, value: 8, duration: 3 },
        ],
        visualChanges: {
          colorTint: 0x442244,
        },
        dialogue: ['The void... calls...'],
      },
      {
        phaseNumber: 4,
        healthThreshold: 0.25,
        name: 'Avatar of Darkness',
        description: 'Unleashes full power with Shadow Charge',
        statModifiers: {
          attackSpeed: 1.5,
          damage: 1.5,
          speed: 1.3,
        },
        abilities: ['dark_slash', 'armor_of_darkness', 'shadow_step', 'cursed_ground', 'shadow_charge'],
        entryEffects: [
          { type: 'heal', value: 200 },
          { type: 'screen_shake', duration: 1.5 },
          { type: 'sound', soundId: 'dark_knight_roar' },
        ],
        visualChanges: {
          colorTint: 0x220022,
          scale: 1.1,
          particleEffect: 'dark_aura',
        },
        dialogue: ['I AM DARKNESS!', 'PERISH!'],
      },
    ],
    
    intro: {
      cameraFocusDuration: 5,
      dialogue: [
        'Another challenger...',
        'I was once like you...',
        'Now, I am only death...',
      ],
      animation: 'knight_stand',
      combatStartDelay: 4,
      music: 'boss_dark_knight',
      spawnEffects: ['darkness_spread', 'sword_clash', 'wind_gust'],
    },
    
    defeat: {
      deathAnimationDuration: 5,
      dialogue: [
        'Finally... peace...',
        'Thank you...',
        'The light... I remember...',
      ],
      specialDrops: [
        { itemId: 'cursed_plate', quantity: 1 },
        { itemId: 'dark_blade', quantity: 1 },
        { itemId: 'dark_rune', quantity: 6 },
      ],
      screenEffects: ['armor_break', 'soul_release', 'light_return'],
      musicTransition: {
        fadeOutDuration: 5,
        victoryMusic: 'victory_redemption',
      },
      unlocks: {
        areas: ['knight_tomb'],
        quests: ['redeem_dark_knight'],
        achievements: ['redeemer', 'defeat_dark_knight'],
      },
    },
    
    arena: {
      width: 500,
      height: 400,
      obstacles: [
        { x: -200, y: -150, width: 40, height: 40 },
        { x: 160, y: -150, width: 40, height: 40 },
        { x: -200, y: 110, width: 40, height: 40 },
        { x: 160, y: 110, width: 40, height: 40 },
      ],
    },
    
    timeLimit: 480, // 8 minutes
    enrageTimer: 360, // 6 minutes
    enrageModifiers: {
      damage: 2.0,
      attackSpeed: 1.5,
      speed: 1.2,
    },
  },
  
  // ==========================================================================
  // DEMON LORD
  // ==========================================================================
  demon_lord: {
    bossId: 'demon_lord',
    name: 'Demon Lord',
    totalPhases: 5,
    
    phases: [
      {
        phaseNumber: 1,
        healthThreshold: 1.0,
        name: 'Lord of Demons',
        description: 'The Demon Lord tests your strength',
        abilities: ['hellfire', 'demon_portal'],
        minionSpawns: [
          {
            templateId: 'fire_spirit',
            count: 3,
            pattern: 'circle',
            radius: 120,
            levelOffset: -10,
            trigger: 'onPhaseEnter',
          },
        ],
      },
      {
        phaseNumber: 2,
        healthThreshold: 0.8,
        name: 'Hellfire',
        description: 'Unleashes more powerful fire attacks',
        statModifiers: {
          damage: 1.2,
        },
        abilities: ['hellfire', 'demon_portal', 'soul_steal'],
        newAbilities: [
          {
            name: 'Meteor Strike',
            cooldown: 10,
            range: 200,
            damage: 60,
            element: ElementType.Fire,
            effect: 'aoe_delayed',
            description: 'Calls down meteors from above',
          },
        ],
        minionSpawns: [
          {
            templateId: 'fire_spirit',
            count: 2,
            pattern: 'random',
            radius: 150,
            levelOffset: -8,
            trigger: 'onTimer',
            triggerInterval: 15,
            respawn: true,
            maxConcurrent: 4,
          },
        ],
        entryEffects: [
          { type: 'sound', soundId: 'demon_laugh' },
          { type: 'screen_shake', duration: 0.5 },
        ],
        dialogue: ['Burn!'],
      },
      {
        phaseNumber: 3,
        healthThreshold: 0.6,
        name: 'Infernal Rage',
        description: 'Enters a rage, increasing all stats',
        statModifiers: {
          attackSpeed: 1.3,
          damage: 1.4,
          speed: 1.2,
        },
        abilities: ['hellfire', 'demon_portal', 'soul_steal', 'meteor_strike', 'infernal_rage'],
        minionSpawns: [
          {
            templateId: 'fire_spirit',
            count: 3,
            pattern: 'random',
            radius: 150,
            levelOffset: -5,
            trigger: 'onTimer',
            triggerInterval: 12,
            respawn: true,
            maxConcurrent: 6,
          },
          {
            templateId: 'dragon_whelp',
            count: 1,
            pattern: 'circle',
            radius: 100,
            levelOffset: -5,
            trigger: 'onHealthInterval',
            triggerInterval: 0.2,
            maxConcurrent: 1,
          },
        ],
        entryEffects: [
          { type: 'sound', soundId: 'demon_roar' },
          { type: 'animation', animationId: 'fire_burst' },
        ],
        visualChanges: {
          colorTint: 0xff0000,
          scale: 1.05,
        },
        dialogue: ['You test my patience!'],
      },
      {
        phaseNumber: 4,
        healthThreshold: 0.35,
        name: 'Abyssal Power',
        description: 'Reveals true power with Abyssal Nova',
        abilities: ['hellfire', 'demon_portal', 'soul_steal', 'meteor_strike', 'infernal_rage', 'abyssal_nova'],
        statModifiers: {
          attackSpeed: 1.5,
          damage: 1.6,
        },
        minionSpawns: [
          {
            templateId: 'dragon_whelp',
            count: 2,
            pattern: 'corners',
            radius: 150,
            levelOffset: -3,
            trigger: 'onTimer',
            triggerInterval: 20,
            respawn: true,
            maxConcurrent: 3,
          },
        ],
        entryEffects: [
          { type: 'screen_shake', duration: 2 },
          { type: 'knockback', radius: 200, value: 200 },
          { type: 'sound', soundId: 'abyss_open' },
        ],
        visualChanges: {
          colorTint: 0x8800ff,
          scale: 1.1,
          particleEffect: 'abyss_energy',
        },
        dialogue: ['Now you see true power!', 'The abyss hungers!'],
      },
      {
        phaseNumber: 5,
        healthThreshold: 0.1,
        name: 'Final Desperation',
        description: 'Fights with everything remaining',
        statModifiers: {
          attackSpeed: 1.8,
          damage: 2.0,
          speed: 1.3,
        },
        abilities: ['hellfire', 'demon_portal', 'soul_steal', 'meteor_strike', 'abyssal_nova'],
        disabledAbilities: ['infernal_rage'], // Already active
        minionSpawns: [
          {
            templateId: 'fire_spirit',
            count: 5,
            pattern: 'random',
            radius: 180,
            levelOffset: -3,
            trigger: 'onTimer',
            triggerInterval: 10,
            respawn: true,
            maxConcurrent: 10,
          },
          {
            templateId: 'dragon_whelp',
            count: 2,
            pattern: 'circle',
            radius: 120,
            levelOffset: -2,
            trigger: 'onTimer',
            triggerInterval: 15,
            respawn: true,
            maxConcurrent: 4,
          },
        ],
        entryEffects: [
          { type: 'heal', value: 500 },
          { type: 'screen_shake', duration: 3 },
          { type: 'sound', soundId: 'demon_final_form' },
        ],
        visualChanges: {
          colorTint: 0xff00ff,
          scale: 1.15,
          particleEffect: 'demon_wings',
        },
        dialogue: ['I WILL NOT FALL!', 'DESTROY THEM ALL!'],
      },
    ],
    
    intro: {
      cameraFocusDuration: 6,
      dialogue: [
        'Ah... a mortal dares enter my realm...',
        'You amuse me, little one...',
        'I shall enjoy breaking you...',
        'Come... let us dance in fire and blood!',
      ],
      animation: 'demon_awaken',
      combatStartDelay: 5,
      music: 'boss_demon_lord',
      spawnEffects: ['hellfire_burst', 'wings_spread', 'ground_crack', 'sky_darken'],
    },
    
    defeat: {
      deathAnimationDuration: 6,
      dialogue: [
        'Impossible...',
        'I am eternal...',
        'I will... return...',
        'This... is not... over...',
      ],
      specialDrops: [
        { itemId: 'demon_horn', quantity: 4 },
        { itemId: 'hellfire_core', quantity: 1 },
        { itemId: 'sword_of_damnation', quantity: 1 },
        { itemId: 'abyssal_fragment', quantity: 2 },
      ],
      screenEffects: ['demon_death', 'abyss_closing', 'light_returns', 'victory_explosion'],
      musicTransition: {
        fadeOutDuration: 6,
        victoryMusic: 'victory_epic',
      },
      unlocks: {
        areas: ['demon_lord_treasury', 'peaceful_lands'],
        quests: ['seal_abyss', 'become_hero'],
        achievements: ['demon_slayer', 'world_savior', 'legendary_hero'],
      },
    },
    
    arena: {
      width: 800,
      height: 600,
      obstacles: [
        { x: -350, y: -250, width: 60, height: 60 },
        { x: 290, y: -250, width: 60, height: 60 },
        { x: -350, y: 190, width: 60, height: 60 },
        { x: 290, y: 190, width: 60, height: 60 },
      ],
    },
    
    hazards: [
      {
        type: 'hellfire_pit',
        damage: 20,
        interval: 1,
        positions: [
          { x: -200, y: -150 },
          { x: 200, y: -150 },
          { x: -200, y: 150 },
          { x: 200, y: 150 },
        ],
      },
    ],
    
    timeLimit: 900, // 15 minutes
    enrageTimer: 720, // 12 minutes
    enrageModifiers: {
      damage: 3.0,
      attackSpeed: 2.0,
      speed: 1.5,
    },
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get boss configuration by boss ID
 */
export function getBossConfig(bossId: string): BossConfig | undefined {
  return BOSS_CONFIGS[bossId];
}

/**
 * Get the current phase for a boss based on health percentage
 */
export function getCurrentPhase(bossId: string, healthPercent: number): BossPhase | undefined {
  const config = getBossConfig(bossId);
  if (!config) return undefined;
  
  // Find the phase matching the health threshold
  // Phases are ordered from highest to lowest threshold
  for (const phase of config.phases) {
    if (healthPercent <= phase.healthThreshold) {
      return phase;
    }
  }
  
  // Default to last phase if health is very low
  return config.phases[config.phases.length - 1];
}

/**
 * Check if boss should transition to a new phase
 */
export function checkPhaseTransition(
  bossId: string, 
  previousHealthPercent: number, 
  currentHealthPercent: number
): BossPhase | undefined {
  const config = getBossConfig(bossId);
  if (!config) return undefined;
  
  // Check each phase threshold
  for (const phase of config.phases) {
    // Transition happens when crossing below the threshold
    if (previousHealthPercent > phase.healthThreshold && 
        currentHealthPercent <= phase.healthThreshold) {
      return phase;
    }
  }
  
  return undefined;
}

/**
 * Get all abilities available in a phase
 */
export function getPhaseAbilities(bossId: string, phaseNumber: number): string[] {
  const config = getBossConfig(bossId);
  if (!config) return [];
  
  const phase = config.phases.find(p => p.phaseNumber === phaseNumber);
  if (!phase) return [];
  
  return phase.abilities.filter(ability => 
    !phase.disabledAbilities?.includes(ability)
  );
}

/**
 * Calculate enraged stats
 */
export function calculateEnragedStats(
  baseStats: { damage: number; attackSpeed: number; speed: number },
  bossId: string
): { damage: number; attackSpeed: number; speed: number } {
  const config = getBossConfig(bossId);
  if (!config?.enrageModifiers) return baseStats;
  
  return {
    damage: baseStats.damage * config.enrageModifiers.damage,
    attackSpeed: baseStats.attackSpeed * config.enrageModifiers.attackSpeed,
    speed: baseStats.speed * config.enrageModifiers.speed,
  };
}

/**
 * Get spawn positions for minions based on pattern
 */
export function getMinionSpawnPositions(
  bossPosition: { x: number; y: number },
  pattern: string,
  count: number,
  radius: number
): Array<{ x: number; y: number }> {
  const positions: Array<{ x: number; y: number }> = [];
  
  switch (pattern) {
    case 'circle':
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        positions.push({
          x: bossPosition.x + Math.cos(angle) * radius,
          y: bossPosition.y + Math.sin(angle) * radius,
        });
      }
      break;
      
    case 'corners':
      const corners = [
        { x: -1, y: -1 },
        { x: 1, y: -1 },
        { x: -1, y: 1 },
        { x: 1, y: 1 },
      ];
      for (let i = 0; i < count; i++) {
        const corner = corners[i % corners.length];
        positions.push({
          x: bossPosition.x + corner.x * radius * 0.7,
          y: bossPosition.y + corner.y * radius * 0.7,
        });
      }
      break;
      
    case 'line':
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * (radius / count);
        positions.push({
          x: bossPosition.x + offset,
          y: bossPosition.y + radius,
        });
      }
      break;
      
    case 'random':
    default:
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * radius;
        positions.push({
          x: bossPosition.x + Math.cos(angle) * dist,
          y: bossPosition.y + Math.sin(angle) * dist,
        });
      }
      break;
  }
  
  return positions;
}

/**
 * Validate all boss configurations
 */
export function validateBossConfigs(): string[] {
  const errors: string[] = [];
  
  for (const [bossId, config] of Object.entries(BOSS_CONFIGS)) {
    // Check phases are properly ordered
    let lastThreshold = 1.0;
    for (const phase of config.phases) {
      if (phase.healthThreshold > lastThreshold) {
        errors.push(`${bossId}: Phase ${phase.phaseNumber} has invalid threshold order`);
      }
      lastThreshold = phase.healthThreshold;
      
      // Check abilities exist
      for (const _ability of phase.abilities) {
        // This would check against a global ability registry
        // For now, we just validate the structure
        void _ability;
      }
    }
    
    // Check arena bounds
    if (config.arena && (config.arena.width <= 0 || config.arena.height <= 0)) {
      errors.push(`${bossId}: Invalid arena dimensions`);
    }
    
    // Check time limits
    if (config.timeLimit && config.timeLimit < 0) {
      errors.push(`${bossId}: Invalid time limit`);
    }
  }
  
  return errors;
}
