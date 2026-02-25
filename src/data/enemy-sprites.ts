/**
 * Enemy Sprite Mappings
 * 
 * Maps enemy IDs to actual sprite files from MV Trinity Resource Pack
 */

export interface EnemySpriteConfig {
  spriteFile: string;
  frameWidth: number;
  frameHeight: number;
  animations: {
    idle: { row: number; frames: number };
    walk: { row: number; frames: number };
    attack: { row: number; frames: number };
    hurt: { row: number; frames: number };
    die: { row: number; frames: number };
  };
  scale?: number;
  tint?: number;
}

// Map enemy IDs to sprite configurations
export const ENEMY_SPRITES: Record<string, EnemySpriteConfig> = {
  // FIRE REGION
  salamander: {
    spriteFile: 'Sanshouo_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0xff4422,
  },
  fire_spirit: {
    spriteFile: 'YataGarasu_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0xff6600,
  },
  lava_golem: {
    spriteFile: 'Giant_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.5,
    tint: 0xff3300,
  },
  magma_worm: {
    spriteFile: 'Worm_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0xff5522,
  },
  ifrit: {
    spriteFile: 'Daji_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0xff4400,
  },
  magma_beast: {
    spriteFile: 'YamataNoOrochi_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.3,
    tint: 0xff2200,
  },
  flame_wraith: {
    spriteFile: 'HauntedTree_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0xff4422,
  },
  inferno_demon: {
    spriteFile: 'XingTian_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.4,
    tint: 0xff0000,
  },
  flame_sentinel: {
    spriteFile: 'Pharaoh_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0xff6622,
  },
  
  // WATER REGION
  giant_crab: {
    spriteFile: 'GiantCrab_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x22aaff,
  },
  merman: {
    spriteFile: 'Mermaid_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x0088ff,
  },
  drowned_sailor: {
    spriteFile: 'Dullahan_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x446677,
  },
  kraken_spawn: {
    spriteFile: 'Kraken_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.2,
    tint: 0x224488,
  },
  siren: {
    spriteFile: 'Harpy_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x66ccff,
  },
  kraken: {
    spriteFile: 'Kraken_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.8,
    tint: 0x003366,
  },
  leviathan: {
    spriteFile: 'Shenlong_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 2.0,
    tint: 0x004488,
  },
  deep_horror: {
    spriteFile: 'KillerFish_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x112233,
  },
  
  // EARTH REGION
  wolf: {
    spriteFile: 'BakeNeko_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x886644,
  },
  thornling: {
    spriteFile: 'Mandrake_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x448822,
  },
  forest_bear: {
    spriteFile: 'Panda_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.3,
    tint: 0x664422,
  },
  thornbeast: {
    spriteFile: 'HauntedTree_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.2,
    tint: 0x336622,
  },
  corrupted_dryad: {
    spriteFile: 'Dryad_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x442211,
  },
  blight_spreader: {
    spriteFile: 'PoisonToad_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    tint: 0x552211,
  },
  thorn_king: {
    spriteFile: 'YamataNoOrochi_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.5,
    tint: 0x224411,
  },
  corrupted_treant: {
    spriteFile: 'Giant_mvt.png',
    frameWidth: 64,
    frameHeight: 64,
    animations: {
      idle: { row: 0, frames: 3 },
      walk: { row: 1, frames: 4 },
      attack: { row: 2, frames: 4 },
      hurt: { row: 3, frames: 2 },
      die: { row: 3, frames: 4 },
    },
    scale: 1.6,
    tint: 0x443311,
  },
  
  // Add more enemy sprites as needed...
  // This covers the main enemies for Fire, Water, and Earth regions
  // Shadow, Air, Lightning, Light, and Spirit regions would follow same pattern
};

// Helper function to get sprite config
export function getEnemySprite(enemyId: string): EnemySpriteConfig | undefined {
  return ENEMY_SPRITES[enemyId];
}

// Get sprite path for loading
export function getEnemySpritePath(enemyId: string): string {
  const config = ENEMY_SPRITES[enemyId];
  if (!config) return 'sprites/enemies/Monster2_mvt.png'; // Default fallback
  return `sprites/enemies/${config.spriteFile}`;
}
