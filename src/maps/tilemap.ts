/**
 * Tilemap System
 * 
 * Handles loading, rendering, and collision detection for tile-based maps.
 * Supports Tiled JSON format and multiple layers.
 */

import { Container, Sprite, Texture, Assets, Rectangle } from 'pixi.js';

// Tilemap data interfaces
export interface TilemapData {
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  layers: TileLayer[];
  tilesets: TilesetData[];
  properties?: Record<string, any>;
}

export interface TileLayer {
  name: string;
  type: 'tilelayer' | 'objectgroup';
  data?: number[]; // For tile layers
  objects?: TileObject[]; // For object layers
  visible: boolean;
  opacity: number;
  parallaxX?: number;
  parallaxY?: number;
}

export interface TileObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: Record<string, any>;
}

export interface TilesetData {
  firstGid: number;
  name: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  tileWidth: number;
  tileHeight: number;
  tileCount: number;
  columns: number;
  margin?: number;
  spacing?: number;
}

// Animated tile definition
interface AnimatedTile {
  tileId: number;
  frames: { tileId: number; duration: number }[];
  currentFrame: number;
  elapsed: number;
}

/**
 * Tilemap class - manages a single tilemap
 */
export class Tilemap {
  data: TilemapData;
  container: Container;
  private tilesetTextures: Map<number, Texture> = new Map();
  private layerContainers: Container[] = [];
  private collisionLayer: boolean[][] = [];
  private animatedTiles: Map<number, AnimatedTile> = new Map();
  private tileSprites: Map<number, Sprite> = new Map(); // For animated tiles
  
  constructor(data: TilemapData) {
    this.data = data;
    this.container = new Container();
    this.container.sortableChildren = true;
  }
  
  /**
   * Load tileset textures
   */
  async loadTilesetTextures(basePath: string = ''): Promise<void> {
    for (const tileset of this.data.tilesets) {
      const texture = await Assets.load<Texture>(basePath + tileset.image);
      
      // Create textures for each tile in the tileset
      for (let i = 0; i < tileset.tileCount; i++) {
        const localId = i;
        const globalId = tileset.firstGid + localId;
        
        const col = localId % tileset.columns;
        const row = Math.floor(localId / tileset.columns);
        
        const margin = tileset.margin || 0;
        const spacing = tileset.spacing || 0;
        
        const x = margin + col * (tileset.tileWidth + spacing);
        const y = margin + row * (tileset.tileHeight + spacing);
        
        const frame = new Rectangle(x, y, tileset.tileWidth, tileset.tileHeight);
        
        const tileTexture = new Texture({
          source: texture.source,
          frame,
        });
        
        this.tilesetTextures.set(globalId, tileTexture);
      }
    }
  }
  
  /**
   * Create the tilemap visuals
   */
  render(): void {
    // Clear existing
    this.container.removeChildren();
    this.layerContainers = [];
    
    let zIndex = 0;
    
    for (const layer of this.data.layers) {
      if (!layer.visible) continue;
      
      const layerContainer = new Container();
      layerContainer.alpha = layer.opacity;
      layerContainer.zIndex = zIndex++;
      
      if (layer.type === 'tilelayer' && layer.data) {
        this.renderTileLayer(layer, layerContainer);
      } else if (layer.type === 'objectgroup' && layer.objects) {
        this.renderObjectLayer(layer, layerContainer);
      }
      
      this.container.addChild(layerContainer);
      this.layerContainers.push(layerContainer);
    }
  }
  
  /**
   * Render a tile layer
   */
  private renderTileLayer(layer: TileLayer, container: Container): void {
    if (!layer.data) return;
    
    for (let y = 0; y < this.data.height; y++) {
      for (let x = 0; x < this.data.width; x++) {
        const index = y * this.data.width + x;
        const gid = layer.data[index];
        
        if (gid === 0) continue; // Empty tile
        
        const texture = this.tilesetTextures.get(gid);
        if (!texture) continue;
        
        const sprite = new Sprite(texture);
        sprite.x = x * this.data.tileWidth;
        sprite.y = y * this.data.tileHeight;
        
        container.addChild(sprite);
        
        // Track for animated tiles
        const animData = this.animatedTiles.get(gid);
        if (animData) {
          this.tileSprites.set(gid, sprite);
        }
      }
    }
  }
  
  /**
   * Render an object layer
   */
  private renderObjectLayer(_layer: TileLayer, _container: Container): void {
    // Object layers are typically invisible, used for spawn points, triggers, etc.
    // We don't render them by default, but could add debug visualization
  }
  
  /**
   * Update animated tiles
   */
  update(deltaTime: number): void {
    for (const [gid, animData] of this.animatedTiles) {
      animData.elapsed += deltaTime * 1000; // Convert to ms
      
      const frame = animData.frames[animData.currentFrame];
      if (animData.elapsed >= frame.duration) {
        animData.elapsed = 0;
        animData.currentFrame = (animData.currentFrame + 1) % animData.frames.length;
        
        // Update texture
        const sprite = this.tileSprites.get(gid);
        if (sprite) {
          const newGid = animData.frames[animData.currentFrame].tileId;
          const newTexture = this.tilesetTextures.get(newGid);
          if (newTexture) {
            sprite.texture = newTexture;
          }
        }
      }
    }
  }
  
  /**
   * Set collision data
   */
  setCollisionLayer(layerName: string): void {
    const layer = this.data.layers.find(l => l.name === layerName);
    if (!layer || !layer.data) return;
    
    this.collisionLayer = [];
    
    for (let y = 0; y < this.data.height; y++) {
      this.collisionLayer[y] = [];
      for (let x = 0; x < this.data.width; x++) {
        const index = y * this.data.width + x;
        this.collisionLayer[y][x] = layer.data[index] !== 0;
      }
    }
  }
  
  /**
   * Check if a tile is solid
   */
  isSolidTile(tx: number, ty: number): boolean {
    if (tx < 0 || tx >= this.data.width || ty < 0 || ty >= this.data.height) {
      return true; // Out of bounds is solid
    }
    return this.collisionLayer[ty]?.[tx] || false;
  }
  
  /**
   * Check if a world position is solid
   */
  isSolidAt(worldX: number, worldY: number): boolean {
    const tilePos = worldToTileWithMap(worldX, worldY, this);
    return this.isSolidTile(tilePos.tx, tilePos.ty);
  }
  
  /**
   * Check if a rectangle collides with solid tiles
   */
  isRectSolid(x: number, y: number, width: number, height: number): boolean {
    const startTile = worldToTileWithMap(x - width / 2, y - height / 2, this);
    const endTile = worldToTileWithMap(x + width / 2, y + height / 2, this);
    
    for (let ty = startTile.ty; ty <= endTile.ty; ty++) {
      for (let tx = startTile.tx; tx <= endTile.tx; tx++) {
        if (this.isSolidTile(tx, ty)) {
          return true;
        }
      }
    }
    
    return false;
  }
  
  /**
   * Get tile at position
   */
  getTileAt(layerIndex: number, tx: number, ty: number): number {
    const layer = this.data.layers[layerIndex];
    if (!layer || !layer.data) return 0;
    
    if (tx < 0 || tx >= this.data.width || ty < 0 || ty >= this.data.height) {
      return 0;
    }
    
    return layer.data[ty * this.data.width + tx];
  }
  
  /**
   * Set tile at position
   */
  setTileAt(layerIndex: number, tx: number, ty: number, gid: number): void {
    const layer = this.data.layers[layerIndex];
    if (!layer || !layer.data) return;
    
    if (tx < 0 || tx >= this.data.width || ty < 0 || ty >= this.data.height) {
      return;
    }
    
    layer.data[ty * this.data.width + tx] = gid;
    
    // Re-render the layer
    this.render();
  }
  
  /**
   * Get object layer data
   */
  getObjectLayer(name: string): TileObject[] | undefined {
    const layer = this.data.layers.find(l => l.name === name);
    return layer?.objects;
  }
  
  /**
   * Get spawn point from object layer
   */
  getSpawnPoint(name: string = 'spawn'): { x: number; y: number } | null {
    for (const layer of this.data.layers) {
      if (layer.objects) {
        const spawn = layer.objects.find(o => o.name === name && o.type === 'spawn');
        if (spawn) {
          return { x: spawn.x, y: spawn.y };
        }
      }
    }
    return null;
  }
  
  /**
   * Update culling based on camera position
   */
  updateCulling(cameraX: number, cameraY: number, viewWidth: number, viewHeight: number): void {
    // Simple culling - hide layers that are far from camera
    // Could be improved to cull individual tiles
    const bounds = this.container.getBounds();
    
    const inView = !(
      bounds.x + bounds.width < cameraX - viewWidth / 2 ||
      bounds.x > cameraX + viewWidth / 2 ||
      bounds.y + bounds.height < cameraY - viewHeight / 2 ||
      bounds.y > cameraY + viewHeight / 2
    );
    
    this.container.visible = inView;
  }
  
  /**
   * Destroy the tilemap
   */
  destroy(): void {
    this.container.destroy();
    this.tilesetTextures.clear();
    this.tileSprites.clear();
  }
}

/**
 * Load a tilemap from a JSON file
 */
export async function loadTilemap(url: string): Promise<TilemapData> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load tilemap: ${url}`);
  }
  
  const data = await response.json();
  return parseTilemap(data);
}

/**
 * Parse Tiled JSON data into our format
 */
export function parseTilemap(data: any): TilemapData {
  const layers: TileLayer[] = data.layers.map((layer: any) => ({
    name: layer.name,
    type: layer.type,
    data: layer.data,
    objects: layer.objects?.map((obj: any) => ({
      id: obj.id,
      name: obj.name,
      type: obj.type,
      x: obj.x,
      y: obj.y,
      width: obj.width,
      height: obj.height,
      properties: obj.properties,
    })),
    visible: layer.visible,
    opacity: layer.opacity,
    parallaxX: layer.parallaxx,
    parallaxY: layer.parallaxy,
  }));
  
  const tilesets: TilesetData[] = data.tilesets.map((ts: any) => ({
    firstGid: ts.firstgid,
    name: ts.name,
    image: ts.image,
    imageWidth: ts.imagewidth,
    imageHeight: ts.imageheight,
    tileWidth: ts.tilewidth,
    tileHeight: ts.tileheight,
    tileCount: ts.tilecount,
    columns: ts.columns,
    margin: ts.margin,
    spacing: ts.spacing,
  }));
  
  return {
    width: data.width,
    height: data.height,
    tileWidth: data.tilewidth,
    tileHeight: data.tileheight,
    layers,
    tilesets,
    properties: data.properties,
  };
}

/**
 * Create a tilemap from data
 */
export async function createTilemap(
  data: TilemapData,
  options?: { basePath?: string; collisionLayer?: string }
): Promise<Tilemap> {
  const tilemap = new Tilemap(data);
  await tilemap.loadTilesetTextures(options?.basePath);
  tilemap.render();
  
  if (options?.collisionLayer) {
    tilemap.setCollisionLayer(options.collisionLayer);
  }
  
  return tilemap;
}

/**
 * Convert world coordinates to tile coordinates
 */
export function worldToTile(x: number, y: number, tileWidth: number, tileHeight: number): { tx: number; ty: number } {
  return {
    tx: Math.floor(x / tileWidth),
    ty: Math.floor(y / tileHeight),
  };
}

/**
 * Convert tile coordinates to world coordinates (center of tile)
 */
export function tileToWorld(tx: number, ty: number, tileWidth: number, tileHeight: number): { x: number; y: number } {
  return {
    x: tx * tileWidth + tileWidth / 2,
    y: ty * tileHeight + tileHeight / 2,
  };
}

/**
 * World to tile using a tilemap instance
 */
export function worldToTileWithMap(x: number, y: number, tilemap: Tilemap): { tx: number; ty: number } {
  return worldToTile(x, y, tilemap.data.tileWidth, tilemap.data.tileHeight);
}

/**
 * Tile to world using a tilemap instance
 */
export function tileToWorldWithMap(tx: number, ty: number, tilemap: Tilemap): { x: number; y: number } {
  return tileToWorld(tx, ty, tilemap.data.tileWidth, tilemap.data.tileHeight);
}

/**
 * Tilemap builder for programmatic creation
 */
export class TilemapBuilder {
  private data: TilemapData;
  private currentLayer = 0;
  
  constructor(width: number, height: number, tileWidth: number = 16, tileHeight: number = 16) {
    this.data = {
      width,
      height,
      tileWidth,
      tileHeight,
      layers: [],
      tilesets: [],
    };
  }
  
  addLayer(name: string, type: 'tilelayer' | 'objectgroup' = 'tilelayer'): this {
    if (type === 'tilelayer') {
      this.data.layers.push({
        name,
        type,
        data: new Array(this.data.width * this.data.height).fill(0),
        visible: true,
        opacity: 1,
      });
    } else {
      this.data.layers.push({
        name,
        type,
        objects: [],
        visible: true,
        opacity: 1,
      });
    }
    this.currentLayer = this.data.layers.length - 1;
    return this;
  }
  
  addTileset(tileset: TilesetData): this {
    this.data.tilesets.push(tileset);
    return this;
  }
  
  setTile(tx: number, ty: number, gid: number, layerIndex: number = this.currentLayer): this {
    const layer = this.data.layers[layerIndex];
    if (layer && layer.data && tx >= 0 && tx < this.data.width && ty >= 0 && ty < this.data.height) {
      layer.data[ty * this.data.width + tx] = gid;
    }
    return this;
  }
  
  fillRect(tx: number, ty: number, width: number, height: number, gid: number, layerIndex: number = this.currentLayer): this {
    for (let y = ty; y < ty + height; y++) {
      for (let x = tx; x < tx + width; x++) {
        this.setTile(x, y, gid, layerIndex);
      }
    }
    return this;
  }
  
  addObject(name: string, type: string, x: number, y: number, width: number = 0, height: number = 0, layerIndex: number = this.currentLayer): this {
    const layer = this.data.layers[layerIndex];
    if (layer && layer.objects) {
      layer.objects.push({
        id: layer.objects.length + 1,
        name,
        type,
        x,
        y,
        width,
        height,
      });
    }
    return this;
  }
  
  build(): TilemapData {
    return this.data;
  }
}
