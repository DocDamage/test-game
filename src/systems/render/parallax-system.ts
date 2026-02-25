/**
 * Parallax Background System
 * 
 * Multi-layer scrolling backgrounds for depth:
 * - Multiple layers with different scroll speeds
 * - Automatic camera synchronization
 * - Seamless infinite scrolling
 * - Support for both horizontal and vertical parallax
 * - Weather and lighting integration
 */

import { Container, Sprite, Texture, TilingSprite, Graphics } from 'pixi.js';
import { getEngine } from '../../core/engine';

export interface ParallaxLayer {
  id: string;
  sprite: TilingSprite | Sprite;
  speedX: number; // 0 = stationary, 1 = moves with camera, 0.5 = half speed
  speedY: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  tint?: number;
  alpha: number;
  blendMode: 'normal' | 'add' | 'multiply';
}

export interface ParallaxConfig {
  id: string;
  name: string;
  layers: ParallaxLayerConfig[];
  autoScroll?: { x: number; y: number }; // Automatic movement (clouds, etc)
  bounds?: { minX: number; maxX: number; minY: number; maxY: number };
}

export interface ParallaxLayerConfig {
  id: string;
  texture: string;
  speedX: number;
  speedY: number;
  autoScroll?: { x: number; y: number };
  scale?: number;
  alpha?: number;
  tint?: number;
  tileX?: boolean; // Repeat horizontally
  tileY?: boolean; // Repeat vertically
  offsetX?: number;
  offsetY?: number;
  blendMode?: ParallaxLayer['blendMode'];
}

const layerContainers = new Map<string, Container>();

// Default parallax presets
export const PARALLAX_PRESETS: Record<string, ParallaxConfig> = {
  forest: {
    id: 'forest',
    name: 'Mystic Forest',
    layers: [
      {
        id: 'sky',
        texture: 'bg_sky_gradient',
        speedX: 0.0,
        speedY: 0.0,
        scale: 1,
        alpha: 1,
      },
      {
        id: 'clouds',
        texture: 'bg_clouds',
        speedX: 0.05,
        speedY: 0.02,
        scale: 1.2,
        alpha: 0.7,
        tileX: true,
        autoScroll: { x: 0.2, y: 0 },
      },
      {
        id: 'mountains_far',
        texture: 'bg_mountains_far',
        speedX: 0.1,
        speedY: 0.05,
        scale: 1,
        alpha: 0.8,
        tileX: true,
      },
      {
        id: 'mountains_near',
        texture: 'bg_mountains_near',
        speedX: 0.2,
        speedY: 0.1,
        scale: 1,
        alpha: 0.9,
        tileX: true,
      },
      {
        id: 'trees_far',
        texture: 'bg_trees_far',
        speedX: 0.3,
        speedY: 0.15,
        scale: 1,
        alpha: 0.85,
        tileX: true,
      },
      {
        id: 'trees_mid',
        texture: 'bg_trees_mid',
        speedX: 0.5,
        speedY: 0.2,
        scale: 1,
        alpha: 0.9,
        tileX: true,
      },
      {
        id: 'trees_near',
        texture: 'bg_trees_near',
        speedX: 0.7,
        speedY: 0.3,
        scale: 1.1,
        alpha: 0.95,
        tileX: true,
      },
    ],
  },
  
  dungeon: {
    id: 'dungeon',
    name: 'Ancient Dungeon',
    layers: [
      {
        id: 'darkness',
        texture: 'bg_darkness',
        speedX: 0,
        speedY: 0,
        scale: 1,
        alpha: 1,
      },
      {
        id: 'pillars_far',
        texture: 'bg_pillars_far',
        speedX: 0.1,
        speedY: 0.05,
        scale: 0.8,
        alpha: 0.5,
        tileX: true,
      },
      {
        id: 'architecture',
        texture: 'bg_architecture',
        speedX: 0.3,
        speedY: 0.1,
        scale: 1,
        alpha: 0.7,
        tileX: true,
      },
      {
        id: 'chains',
        texture: 'bg_chains',
        speedX: 0.5,
        speedY: 0.2,
        scale: 1,
        alpha: 0.6,
        tileX: true,
        blendMode: 'multiply',
      },
      {
        id: 'torch_glow',
        texture: 'bg_torch_glow',
        speedX: 0.6,
        speedY: 0.3,
        scale: 1.2,
        alpha: 0.4,
        blendMode: 'add',
      },
    ],
  },
  
  ruins: {
    id: 'ruins',
    name: 'Crumbling Ruins',
    layers: [
      {
        id: 'sky_sunset',
        texture: 'bg_sunset_sky',
        speedX: 0,
        speedY: 0,
        scale: 1,
        alpha: 1,
      },
      {
        id: 'ruins_silhouette',
        texture: 'bg_ruins_silhouette',
        speedX: 0.15,
        speedY: 0.08,
        scale: 1,
        alpha: 0.8,
        tileX: true,
      },
      {
        id: 'crumbling_walls',
        texture: 'bg_crumbling_walls',
        speedX: 0.35,
        speedY: 0.15,
        scale: 1,
        alpha: 0.9,
        tileX: true,
      },
      {
        id: 'broken_pillars',
        texture: 'bg_broken_pillars',
        speedX: 0.55,
        speedY: 0.25,
        scale: 1.1,
        alpha: 0.95,
        tileX: true,
      },
    ],
  },
  
  cave: {
    id: 'cave',
    name: 'Crystal Caverns',
    layers: [
      {
        id: 'deep_dark',
        texture: 'bg_cave_dark',
        speedX: 0,
        speedY: 0,
        scale: 1,
        alpha: 1,
      },
      {
        id: 'crystal_glow',
        texture: 'bg_crystal_glow',
        speedX: 0.05,
        speedY: 0.05,
        scale: 1.5,
        alpha: 0.3,
        blendMode: 'add',
        tileX: true,
        tileY: true,
      },
      {
        id: 'rock_formations',
        texture: 'bg_rock_formations',
        speedX: 0.2,
        speedY: 0.15,
        scale: 1,
        alpha: 0.8,
        tileX: true,
      },
      {
        id: 'stalactites',
        texture: 'bg_stalactites',
        speedX: 0.4,
        speedY: 0.25,
        scale: 1.1,
        alpha: 0.9,
        tileX: true,
      },
    ],
  },
};

// Current active parallax
let currentParallaxId: string | null = null;
let parallaxContainer: Container | null = null;

/**
 * Initialize parallax system
 */
export function initParallaxSystem(): void {
  const engine = getEngine();
  if (!engine.gameContainer) return;
  
  // Create container behind game world
  parallaxContainer = new Container();
  parallaxContainer.zIndex = -100; // Behind everything
  parallaxContainer.sortableChildren = true;
  
  engine.gameContainer.addChildAt(parallaxContainer, 0);
}

/**
 * Load and display a parallax background
 */
export async function loadParallax(presetId: string): Promise<boolean> {
  const preset = PARALLAX_PRESETS[presetId];
  if (!preset) return false;
  
  // Clear existing
  clearCurrentParallax();
  
  if (!parallaxContainer) {
    initParallaxSystem();
  }
  
  if (!parallaxContainer) return false;
  
  // Create layer container
  const layersContainer = new Container();
  layersContainer.name = `parallax_${presetId}`;
  parallaxContainer.addChild(layersContainer);
  
  // Create layers (back to front)
  for (const layerConfig of preset.layers) {
    await createParallaxLayer(layerConfig, layersContainer);
  }
  
  layerContainers.set(presetId, layersContainer);
  currentParallaxId = presetId;
  
  return true;
}

/**
 * Create a single parallax layer
 */
async function createParallaxLayer(
  config: ParallaxLayerConfig,
  container: Container
): Promise<void> {
  try {
    // Load texture
    const texture = await loadParallaxTexture(config.texture);
    
    let sprite: TilingSprite | Sprite;
    
    if (config.tileX || config.tileY) {
      // Use tiling sprite for repeating backgrounds
      sprite = new TilingSprite({
        texture,
        width: 400 * (config.scale || 1),
        height: 240 * (config.scale || 1),
      });
    } else {
      // Use regular sprite
      sprite = new Sprite(texture);
    }
    
    // Apply properties
    sprite.scale.set(config.scale || 1);
    sprite.alpha = config.alpha ?? 1;
    sprite.x = config.offsetX || 0;
    sprite.y = config.offsetY || 0;
    
    if (config.tint !== undefined) {
      sprite.tint = config.tint;
    }
    
    if (config.blendMode) {
      sprite.blendMode = config.blendMode;
    }
    
    // Center the sprite
    if (sprite instanceof Sprite) {
      sprite.anchor.set(0.5);
    }
    
    container.addChild(sprite);
    
  } catch (error) {
    console.warn(`Failed to load parallax layer ${config.id}:`, error);
    
    // Create placeholder
    const graphics = new Graphics();
    graphics.rect(0, 0, 400, 240);
    graphics.fill({ color: 0x222222 });
    container.addChild(graphics);
  }
}

/**
 * Load parallax texture
 */
async function loadParallaxTexture(textureId: string): Promise<Texture> {
  // Try to load from assets
  try {
    // Would integrate with asset loader
    // For now, create placeholder texture
    return createPlaceholderTexture(textureId);
  } catch {
    return createPlaceholderTexture(textureId);
  }
}

/**
 * Create placeholder texture
 */
function createPlaceholderTexture(id: string): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;
  
  // Generate gradient based on ID
  const gradient = ctx.createLinearGradient(0, 0, 0, 240);
  
  if (id.includes('sky')) {
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#16213e');
  } else if (id.includes('mountain')) {
    gradient.addColorStop(0, '#0f0f23');
    gradient.addColorStop(1, '#1a1a3e');
  } else if (id.includes('tree')) {
    gradient.addColorStop(0, '#0d1f0d');
    gradient.addColorStop(1, '#1a3d1a');
  } else {
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#0f0f1a');
  }
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 400, 240);
  
  // Add some noise/pattern
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let i = 0; i < 50; i++) {
    const x = Math.random() * 400;
    const y = Math.random() * 240;
    const w = Math.random() * 20 + 5;
    const h = Math.random() * 20 + 5;
    ctx.fillRect(x, y, w, h);
  }
  
  return Texture.from(canvas);
}

/**
 * Update parallax based on camera position
 */
export function updateParallax(cameraX: number, cameraY: number): void {
  if (!currentParallaxId) return;
  
  const container = layerContainers.get(currentParallaxId);
  if (!container) return;
  
  const preset = PARALLAX_PRESETS[currentParallaxId];
  
  // Update each layer
  container.children.forEach((child, index) => {
    const layerConfig = preset.layers[index];
    if (!layerConfig) return;
    
    const sprite = child as Sprite | TilingSprite;
    
    // Calculate parallax position
    const parallaxX = cameraX * layerConfig.speedX;
    const parallaxY = cameraY * layerConfig.speedY;
    
    if (sprite instanceof TilingSprite) {
      // For tiling sprites, adjust tile position
      sprite.tilePosition.x = -parallaxX + (layerConfig.offsetX || 0);
      sprite.tilePosition.y = -parallaxY + (layerConfig.offsetY || 0);
    } else {
      // For regular sprites
      sprite.x = 200 - parallaxX + (layerConfig.offsetX || 0);
      sprite.y = 120 - parallaxY + (layerConfig.offsetY || 0);
    }
  });
}

/**
 * Clear current parallax
 */
export function clearCurrentParallax(): void {
  if (currentParallaxId && parallaxContainer) {
    const container = layerContainers.get(currentParallaxId);
    if (container) {
      parallaxContainer.removeChild(container);
      container.destroy({ children: true });
    }
    layerContainers.delete(currentParallaxId);
    currentParallaxId = null;
  }
}

/**
 * Get current parallax ID
 */
export function getCurrentParallaxId(): string | null {
  return currentParallaxId;
}

/**
 * Check if parallax is loaded
 */
export function isParallaxLoaded(presetId: string): boolean {
  return currentParallaxId === presetId;
}

/**
 * Get available presets
 */
export function getAvailableParallaxPresets(): { id: string; name: string }[] {
  return Object.values(PARALLAX_PRESETS).map(p => ({
    id: p.id,
    name: p.name,
  }));
}

/**
 * Add custom parallax preset
 */
export function addParallaxPreset(config: ParallaxConfig): void {
  PARALLAX_PRESETS[config.id] = config;
}

/**
 * Apply weather effects to parallax
 */
export function applyParallaxWeather(weatherType: string, intensity: number): void {
  if (!currentParallaxId) return;
  
  const container = layerContainers.get(currentParallaxId);
  if (!container) return;
  
  // Modify layer properties based on weather
  container.children.forEach((child, index) => {
    const sprite = child as Sprite;
    
    switch (weatherType) {
      case 'fog':
        sprite.alpha *= (1 - intensity * 0.5);
        break;
      case 'rain':
        if (index > 2) { // Affect foreground layers
          sprite.alpha *= (1 - intensity * 0.2);
        }
        break;
      case 'storm':
        // Darken all layers
        sprite.tint = 0x666699;
        break;
    }
  });
}

/**
 * Set parallax tint (for time of day)
 */
export function setParallaxTint(tint: number, alpha: number = 1): void {
  if (!currentParallaxId) return;
  
  const container = layerContainers.get(currentParallaxId);
  if (!container) return;
  
  container.children.forEach((child) => {
    const sprite = child as Sprite;
    sprite.tint = tint;
    sprite.alpha *= alpha;
  });
}

/**
 * Destroy parallax system
 */
export function destroyParallaxSystem(): void {
  clearCurrentParallax();
  
  if (parallaxContainer) {
    parallaxContainer.destroy({ children: true });
    parallaxContainer = null;
  }
  
  layerContainers.clear();
}
