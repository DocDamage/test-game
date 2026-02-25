/**
 * Parallax Area Integration
 * 
 * Maps areas/regions to parallax backgrounds:
 * - Forest areas use forest parallax
 * - Dungeons use dungeon parallax  
 * - Weather integration
 * - Time of day tinting
 */

import {
  loadParallax,
  applyParallaxWeather,
  setParallaxTint,
  PARALLAX_PRESETS,
  addParallaxPreset,
  type ParallaxConfig,
  type ParallaxLayerConfig,
} from '../systems/render/parallax-system';
import { getCurrentWeather, getLightingColor } from '../systems/world/weather-system';

// Area to parallax mapping
const AREA_PARALLAX_MAP: Record<string, string> = {
  // Forest areas
  'nexus_village': 'forest',
  'nexus_forest': 'forest',
  'nexus_clearing': 'forest',
  'east_road': 'forest',
  'west_road': 'forest',
  
  // Dungeon areas
  'crypt_entrance': 'dungeon',
  'crypt_hall': 'dungeon',
  'crypt_depths': 'dungeon',
  'dungeon_cellar': 'dungeon',
  
  // Ruin areas
  'ancient_ruins': 'ruins',
  'temple_outer': 'ruins',
  'temple_inner': 'ruins',
  
  // Cave areas
  'crystal_caverns': 'cave',
  'cave_entrance': 'cave',
  'cave_depths': 'cave',
  
  // Default
  'default': 'forest',
};

// Current area tracking
let currentAreaParallax: string | null = null;

/**
 * Load parallax for an area
 */
export async function loadAreaParallax(areaId: string): Promise<boolean> {
  const parallaxId = AREA_PARALLAX_MAP[areaId] || AREA_PARALLAX_MAP['default'];
  
  if (currentAreaParallax === parallaxId) {
    return true; // Already loaded
  }
  
  const success = await loadParallax(parallaxId);
  
  if (success) {
    currentAreaParallax = parallaxId;
    
    // Apply time of day tint
    updateParallaxTimeOfDay();
  }
  
  return success;
}

/**
 * Update parallax based on time of day
 */
export function updateParallaxTimeOfDay(): void {
  const lighting = getLightingColor();
  
  // Convert to hex tint
  const r = Math.floor(lighting.r * 255);
  const g = Math.floor(lighting.g * 255);
  const b = Math.floor(lighting.b * 255);
  const tint = (r << 16) | (g << 8) | b;
  
  setParallaxTint(tint, lighting.intensity);
}

/**
 * Update parallax weather effects
 */
export function updateParallaxWeather(): void {
  const weather = getCurrentWeather();
  
  switch (weather) {
    case 1: // Rain
      applyParallaxWeather('rain', 0.5);
      break;
    case 2: // Fog
      applyParallaxWeather('fog', 0.7);
      break;
    case 3: // Storm
      applyParallaxWeather('storm', 0.8);
      break;
    default:
      // Clear weather
      break;
  }
}

/**
 * Get parallax ID for area
 */
export function getAreaParallaxId(areaId: string): string {
  return AREA_PARALLAX_MAP[areaId] || AREA_PARALLAX_MAP['default'];
}

/**
 * Check if area has custom parallax
 */
export function hasCustomParallax(areaId: string): boolean {
  return areaId in AREA_PARALLAX_MAP;
}

/**
 * Register custom area parallax
 */
export function registerAreaParallax(areaId: string, parallaxId: string): void {
  AREA_PARALLAX_MAP[areaId] = parallaxId;
}

/**
 * Create a custom parallax preset for a specific area
 */
export function createAreaParallaxPreset(
  areaId: string,
  basePresetId: string,
  customizations: {
    tint?: number;
    alpha?: number;
    additionalLayers?: ParallaxLayerConfig[];
  }
): void {
  const basePreset = PARALLAX_PRESETS[basePresetId];
  if (!basePreset) return;
  
  // Clone base preset
  const customPreset: ParallaxConfig = {
    ...basePreset,
    id: `custom_${areaId}`,
    name: `${basePreset.name} (Custom)`,
    layers: basePreset.layers.map<ParallaxLayerConfig>((layer) => ({
      ...layer,
      ...(customizations.tint !== undefined ? { tint: customizations.tint } : {}),
      ...(customizations.alpha !== undefined ? { alpha: customizations.alpha } : {}),
    })),
  };
  
  // Add additional layers
  if (customizations.additionalLayers) {
    customPreset.layers.push(...customizations.additionalLayers);
  }
  
  addParallaxPreset(customPreset);
  registerAreaParallax(areaId, customPreset.id);
}

/**
 * Initialize area parallax system
 */
export function initAreaParallax(): void {
  // Add some custom area parallax presets
  
  // Blood moon forest - red tint
  createAreaParallaxPreset(
    'blood_moon_forest',
    'forest',
    {
      tint: 0xff4444,
      alpha: 0.9,
      additionalLayers: [
        {
          id: 'blood_moon',
          texture: 'bg_blood_moon',
          speedX: 0.02,
          speedY: 0.01,
          scale: 0.5,
          alpha: 0.8,
          blendMode: 'add',
        },
      ],
    }
  );
  
  // Haunted dungeon - darker with ghostly mist
  createAreaParallaxPreset(
    'haunted_dungeon',
    'dungeon',
    {
      tint: 0x444466,
      alpha: 0.85,
      additionalLayers: [
        {
          id: 'ghostly_mist',
          texture: 'bg_mist',
          speedX: 0.1,
          speedY: 0.05,
          scale: 1.5,
          alpha: 0.3,
          blendMode: 'add',
          tileX: true,
        },
      ],
    }
  );
}

/**
 * Transition parallax between areas
 */
export async function transitionAreaParallax(
  _fromAreaId: string,
  toAreaId: string,
  _duration: number = 1000
): Promise<void> {
  // Fade out current
  // Would implement fade transition
  
  // Load new
  await loadAreaParallax(toAreaId);
  
  // Fade in
  // Would implement fade transition
}

/**
 * Get current parallax info for debugging
 */
export function getCurrentParallaxInfo(): {
  areaId: string | null;
  parallaxId: string | null;
  weatherApplied: boolean;
} {
  return {
    areaId: currentAreaParallax,
    parallaxId: currentAreaParallax,
    weatherApplied: false, // Would track this
  };
}
