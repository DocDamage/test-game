/**
 * Map Loader
 * 
 * Loads Tiled JSON maps and converts them to Area definitions.
 * Handles tileset references, object layers for entities, and map properties.
 */

import { Area, AreaType, EnemySpawn, NPCSpawn, ChestSpawn, AreaExit } from './area-manager';
import { loadTilemap, TilemapData, TileObject } from './tilemap';

// Map type to area type mapping
const MAP_TYPE_TO_AREA_TYPE: Record<string, AreaType> = {
  'field': 'field',
  'town': 'town',
  'dungeon': 'dungeon',
  'cave': 'cave',
  'castle': 'castle',
};

// Region to tileset mapping
export const REGION_TILESETS: Record<string, string> = {
  'firepeaks': 'ashlands_tileset.png',
  'abyssal_depths': 'beach_tileset.png',
  'verdant_forests': 'tf_jungle_tileset.png',
  'forgotten_ruins': 'ruindungeons_sheet_full.png',
  'storm_skies': 'tfsewer_tileset_master.png',
  'stormforge': 'tf_steampunk/tf_steampunk_tileset.png',
  'crystal_spires': 'tf_darkdimension_sheet.png',
  'ghostlands': 'vamps_8_3.png',
  'nexus': 'tf_jungle_tileset.png',
};

// Default spawn point name (for future use)
// const DEFAULT_SPAWN = 'player_spawn';

/**
 * Load a map and create an Area definition from it
 */
export async function loadMapAsArea(mapPath: string): Promise<Area | null> {
  try {
    const tilemapData = await loadTilemap(mapPath);
    return createAreaFromTilemap(tilemapData, mapPath);
  } catch (err) {
    console.error(`Failed to load map: ${mapPath}`, err);
    return null;
  }
}

/**
 * Create an Area definition from tilemap data
 */
export function createAreaFromTilemap(data: TilemapData, mapPath: string): Area {
  // Extract region and area name from path
  // Path format: assets/maps/{region}/{region}_{area}.json
  const pathParts = mapPath.split('/');
  const fileName = pathParts[pathParts.length - 1].replace('.json', '');
  const regionId = pathParts[pathParts.length - 2];
  
  // Get properties from map
  const props = data.properties || {};
  const areaType = MAP_TYPE_TO_AREA_TYPE[props.type] || 'field';
  const areaName = props.name || formatAreaName(fileName);
  // const levelRange = props.level_range || '1-10';
  const bgm = props.bgm || getDefaultBGM(regionId, areaType);
  
  // Get tileset path
  const tilesetFile = REGION_TILESETS[regionId] || 'tf_jungle_tileset.png';
  
  // Parse object layers
  const objects = parseObjectLayers(data);
  
  // Build area definition
  const area: Area = {
    id: fileName,
    name: areaName,
    type: areaType,
    tilemapPath: mapPath,
    tilesetBasePath: `assets/tilesets/${tilesetFile}`,
    collisionLayer: 'collision',
    
    // Spawns
    playerSpawn: objects.playerSpawn || { x: 100, y: 100 },
    enemySpawns: objects.enemies,
    chestSpawns: objects.chests,
    npcSpawns: objects.npcs,
    
    // Exits
    exits: objects.exits,
    
    // Atmosphere
    bgm,
    lighting: props.lighting || getDefaultLighting(areaType),
    ambientColor: props.ambient_color || getDefaultAmbientColor(regionId),
  };
  
  return area;
}

/**
 * Parse all object layers from tilemap
 */
function parseObjectLayers(data: TilemapData): {
  playerSpawn: { x: number; y: number };
  enemies: EnemySpawn[];
  npcs: NPCSpawn[];
  chests: ChestSpawn[];
  exits: AreaExit[];
} {
  const result = {
    playerSpawn: { x: 100, y: 100 },
    enemies: [] as EnemySpawn[],
    npcs: [] as NPCSpawn[],
    chests: [] as ChestSpawn[],
    exits: [] as AreaExit[],
  };
  
  for (const layer of data.layers) {
    if (layer.type !== 'objectgroup' || !layer.objects) continue;
    
    for (const obj of layer.objects) {
      switch (obj.type) {
        case 'spawn':
          if (obj.name === 'player_spawn' || obj.name === 'spawn') {
            result.playerSpawn = { x: obj.x, y: obj.y };
          }
          break;
          
        case 'enemy':
          result.enemies.push(parseEnemySpawn(obj));
          break;
          
        case 'npc':
          result.npcs.push(parseNPCSpawn(obj));
          break;
          
        case 'chest':
          result.chests.push(parseChestSpawn(obj));
          break;
          
        case 'exit':
          result.exits.push(parseExit(obj));
          break;
          
        case 'boss':
          result.enemies.push(parseBossSpawn(obj));
          break;
      }
    }
  }
  
  return result;
}

/**
 * Parse enemy spawn object
 */
function parseEnemySpawn(obj: TileObject): EnemySpawn {
  const props = obj.properties || {};
  
  return {
    id: `enemy_${obj.id}`,
    templateId: props.enemy_id || 'goblin',
    position: { x: obj.x, y: obj.y },
    level: props.level || 1,
    respawnTime: props.respawn_time,
    patrolPath: props.patrol_path,
  };
}

/**
 * Parse boss spawn (special enemy)
 */
function parseBossSpawn(obj: TileObject): EnemySpawn {
  const props = obj.properties || {};
  
  return {
    id: `boss_${obj.id}`,
    templateId: props.enemy_id || 'boss',
    position: { x: obj.x, y: obj.y },
    level: props.level || 10,
    respawnTime: undefined, // Bosses don't respawn
  };
}

/**
 * Parse NPC spawn object
 */
function parseNPCSpawn(obj: TileObject): NPCSpawn {
  const props = obj.properties || {};
  
  return {
    id: `npc_${obj.id}`,
    npcId: props.npc_id || obj.name,
    name: props.name || obj.name || 'Unknown',
    position: { x: obj.x, y: obj.y },
    dialogTreeId: props.dialog_tree,
    shopId: props.shop_id,
    questGiver: props.quest_giver === true,
    sprite: props.sprite || 'npc_default',
  };
}

/**
 * Parse chest spawn object
 */
function parseChestSpawn(obj: TileObject): ChestSpawn {
  const props = obj.properties || {};
  
  // Parse items from string or array
  let items: string[] = [];
  if (props.items) {
    if (typeof props.items === 'string') {
      items = props.items.split(',').map((s: string) => s.trim());
    } else if (Array.isArray(props.items)) {
      items = props.items;
    }
  }
  
  return {
    id: `chest_${obj.id}`,
    position: { x: obj.x, y: obj.y },
    items,
    gold: props.gold || 0,
    locked: props.locked === true,
    keyItem: props.key_item,
  };
}

/**
 * Parse exit object
 */
function parseExit(obj: TileObject): AreaExit {
  const props = obj.properties || {};
  
  return {
    id: `exit_${obj.id}`,
    trigger: {
      x: obj.x,
      y: obj.y,
      width: obj.width,
      height: obj.height,
    },
    toArea: props.to_area || 'nexus_village',
    toSpawnPoint: props.to_spawn || 'from_' + obj.name,
    direction: props.direction || 'south',
    locked: props.locked === true,
    requiredKey: props.required_key,
  };
}

/**
 * Format area name from filename
 */
function formatAreaName(fileName: string): string {
  // Convert snake_case to Title Case
  return fileName
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Get default BGM based on region and area type
 */
function getDefaultBGM(regionId: string, areaType: AreaType): string {
  const bgmMap: Record<string, Record<string, string>> = {
    'firepeaks': {
      'field': 'Dungeon_arb1_mvt',
      'town': 'Town1_mvt',
      'dungeon': 'Dungeon_arb2_mvt',
    },
    'abyssal_depths': {
      'field': 'Ship1_mvt',
      'town': 'Town2_mvt',
      'dungeon': 'Dungeon3_mvt',
    },
    'verdant_forests': {
      'field': 'Field1_mvt',
      'town': 'Town1_mvt',
      'dungeon': 'Dungeon1_mvt',
    },
    'forgotten_ruins': {
      'field': 'Dungeon_arb1_mvt',
      'town': 'Town2_mvt',
      'dungeon': 'Dungeon_arb2_mvt',
    },
    'storm_skies': {
      'field': 'Field2_mvt',
      'town': 'Town3_mvt',
      'dungeon': 'Dungeon2_mvt',
    },
    'stormforge': {
      'field': 'Dungeon3_mvt',
      'town': 'Town3_mvt',
      'dungeon': 'Dungeon_arb2_mvt',
    },
    'crystal_spires': {
      'field': 'Field3_mvt',
      'town': 'Town4_mvt',
      'dungeon': 'Dungeon1_mvt',
    },
    'ghostlands': {
      'field': 'Dungeon_arb1_mvt',
      'town': 'Town5_mvt',
      'dungeon': 'Dungeon_arb2_mvt',
    },
    'nexus': {
      'town': 'Theme1_mvt',
      'dungeon': 'Dungeon5_mvt',
    },
  };
  
  return bgmMap[regionId]?.[areaType] || 'Field1_mvt';
}

/**
 * Get default lighting based on area type
 */
function getDefaultLighting(areaType: AreaType): 'day' | 'night' | 'cave' | 'interior' {
  switch (areaType) {
    case 'town': return 'day';
    case 'dungeon': return 'cave';
    case 'cave': return 'cave';
    case 'castle': return 'interior';
    default: return 'day';
  }
}

/**
 * Get default ambient color based on region
 */
function getDefaultAmbientColor(regionId: string): number {
  const colors: Record<string, number> = {
    'firepeaks': 0xffaa88,
    'abyssal_depths': 0x88aaff,
    'verdant_forests': 0x88ff88,
    'forgotten_ruins': 0x888888,
    'storm_skies': 0xaaaaaa,
    'stormforge': 0xffdd88,
    'crystal_spires': 0xffddff,
    'ghostlands': 0x886688,
    'nexus': 0xffffff,
  };
  
  return colors[regionId] || 0xffffff;
}

/**
 * Load all maps from a region
 */
export async function loadRegionMaps(regionId: string): Promise<Area[]> {
  const mapFiles = getRegionMapFiles(regionId);
  const areas: Area[] = [];
  
  for (const mapFile of mapFiles) {
    const area = await loadMapAsArea(`assets/maps/${regionId}/${mapFile}`);
    if (area) {
      areas.push(area);
    }
  }
  
  return areas;
}

/**
 * Get list of map files for a region
 */
function getRegionMapFiles(regionId: string): string[] {
  const regionMaps: Record<string, string[]> = {
    'firepeaks': [
      'firepeaks_smoldering_path.json',
      'firepeaks_magma_fields.json',
      'firepeaks_forge_city.json',
      'firepeaks_volcano_depths.json',
      'firepeaks_fire_temple.json',
    ],
    'abyssal_depths': [
      'abyssal_coral_shores.json',
      'abyssal_sunken_ruins.json',
      'abyssal_tide_labs.json',
      'abyssal_trench.json',
    ],
    'verdant_forests': [
      'verdant_forest_edge.json',
      'verdant_thornwood.json',
      'verdant_grove_village.json',
      'verdant_heartwood.json',
    ],
    'forgotten_ruins': [
      'ruins_ruins_entrance.json',
      'ruins_shadow_labyrinth.json',
      'ruins_veil_haven.json',
      'ruins_void_depths.json',
    ],
    'storm_skies': [
      'storm_cloud_docks.json',
      'storm_wind_bridges.json',
      'storm_sky_nomad_camp.json',
      'storm_tempest_eye.json',
    ],
    'stormforge': [
      'forge_forge_outskirts.json',
      'forge_factory_district.json',
      'forge_inventors_quarter.json',
      'forge_thunder_core.json',
    ],
    'crystal_spires': [
      'crystal_spires_base.json',
      'crystal_crystal_ascension.json',
      'crystal_radiant_sanctum.json',
      'crystal_prism_nexus.json',
    ],
    'ghostlands': [
      'ghost_misty_border.json',
      'ghost_haunted_moor.json',
      'ghost_soul_rest.json',
      'ghost_etherium.json',
    ],
    'nexus': [
      'nexus_village.json',
      'nexus_void_spire.json',
    ],
  };
  
  return regionMaps[regionId] || [];
}

/**
 * Load all game maps
 */
export async function loadAllGameMaps(): Promise<Area[]> {
  const regions = [
    'firepeaks', 'abyssal_depths', 'verdant_forests', 'forgotten_ruins',
    'storm_skies', 'stormforge', 'crystal_spires', 'ghostlands', 'nexus'
  ];
  
  const allAreas: Area[] = [];
  
  for (const region of regions) {
    const areas = await loadRegionMaps(region);
    allAreas.push(...areas);
  }
  
  return allAreas;
}
