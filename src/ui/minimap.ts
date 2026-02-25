/**
 * Minimap UI
 * 
 * Small overview of current area with discovered locations marked.
 * Shows player position, enemies, points of interest.
 */

import { GameWorld } from '../core/ecs/world';
import { Position } from '../core/ecs/components/position';
import { getCurrentArea, getCurrentTilemap } from '../maps/area-manager';
import { getPlayerEntity } from '../maps/area-manager';

interface MinimapConfig {
  container: HTMLElement;
  world: GameWorld;
  size?: number; // Size in pixels
}



export class MinimapUI {
  private container: HTMLElement;

  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private isVisible: boolean = true;
  private discoveredTiles: Set<string> = new Set();


  private readonly size: number;
  private readonly tileSize: number;

  constructor(config: MinimapConfig) {
    this.container = config.container;

    this.size = config.size || 150;
    this.tileSize = 4; // Each tile is 4x4 pixels on minimap
    
    this.createUI();
  }

  private createUI(): void {
    // Container
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: ${this.size + 20}px;
      height: ${this.size + 40}px;
      background: rgba(0, 0, 0, 0.8);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      padding: 10px;
      z-index: 100;
      box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);
    `;

    // Title
    const title = document.createElement('div');
    title.textContent = 'MINIMAP';
    title.style.cssText = `
      color: #888;
      font-size: 10px;
      text-align: center;
      margin-bottom: 5px;
      font-family: 'Courier New', monospace;
      letter-spacing: 1px;
    `;
    wrapper.appendChild(title);

    // Canvas
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.canvas.style.cssText = `
      border: 1px solid #333;
      border-radius: 4px;
      background: #1a1a2e;
    `;
    wrapper.appendChild(this.canvas);

    this.ctx = this.canvas.getContext('2d')!;

    // Toggle button
    const toggleBtn = document.createElement('button');
    toggleBtn.textContent = '−';
    toggleBtn.style.cssText = `
      position: absolute;
      top: 5px;
      right: 5px;
      width: 20px;
      height: 20px;
      background: transparent;
      border: none;
      color: #888;
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
    `;
    toggleBtn.onclick = () => this.toggle();
    wrapper.appendChild(toggleBtn);

    this.container.appendChild(wrapper);
  }

  /**
   * Update minimap (call each frame)
   */
  update(): void {
    if (!this.isVisible) return;

    const tilemap = getCurrentTilemap() as any;
    const area = getCurrentArea();
    const playerEid = getPlayerEntity();

    if (!tilemap || !playerEid) {
      this.clearMap();
      return;
    }

    // Clear canvas
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(0, 0, this.size, this.size);

    // Calculate view bounds
    const mapWidth = tilemap.width || 1;
    const mapHeight = tilemap.height || 1;
    const playerX = Position.x[playerEid];
    const playerY = Position.y[playerEid];

    // Scale factor to fit map in minimap
    const scaleX = this.size / (mapWidth * tilemap.tileWidth);
    const scaleY = this.size / (mapHeight * tilemap.tileHeight);
    const scale = Math.min(scaleX, scaleY);

    // Center on player or show full map
    const showFullMap = mapWidth <= 50 && mapHeight <= 50;
    
    let offsetX = 0;
    let offsetY = 0;

    if (!showFullMap) {
      // Center view on player
      offsetX = playerX * scale - this.size / 2;
      offsetY = playerY * scale - this.size / 2;
    }

    // Draw discovered tiles
    this.drawDiscoveredTiles(tilemap, scale, offsetX, offsetY);

    // Draw points of interest
    this.drawPointsOfInterest(area, scale, offsetX, offsetY);

    // Draw player
    this.drawPlayer(playerX, playerY, scale, offsetX, offsetY);

    // Draw border
    this.ctx.strokeStyle = '#4a4a6a';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(0, 0, this.size, this.size);

    // Discover area around player
    this.discoverArea(playerX, playerY, tilemap.tileWidth, tilemap.tileHeight);
  }

  private drawDiscoveredTiles(tilemap: any, scale: number, offsetX: number, offsetY: number): void {
    for (const key of this.discoveredTiles) {
      const [tx, ty] = key.split(',').map(Number);
      
      const x = tx * this.tileSize * scale - offsetX;
      const y = ty * this.tileSize * scale - offsetY;

      // Skip if outside view
      if (x < -this.tileSize || x > this.size || y < -this.tileSize || y > this.size) continue;

      // Get tile type
      const tile = tilemap.getTile(tx, ty);
      
      if (tile?.collision) {
        this.ctx.fillStyle = '#444';
      } else if (tile?.type === 'water') {
        this.ctx.fillStyle = '#224466';
      } else if (tile?.type === 'lava') {
        this.ctx.fillStyle = '#662222';
      } else {
        this.ctx.fillStyle = '#333';
      }

      this.ctx.fillRect(
        Math.floor(x),
        Math.floor(y),
        Math.ceil(this.tileSize * scale),
        Math.ceil(this.tileSize * scale)
      );
    }
  }

  private drawPointsOfInterest(area: any, scale: number, offsetX: number, offsetY: number): void {
    if (!area) return;

    // Draw exits
    area.exits?.forEach((exit: any) => {
      const x = exit.x * scale - offsetX;
      const y = exit.y * scale - offsetY;

      if (x >= 0 && x <= this.size && y >= 0 && y <= this.size) {
        this.drawMarker(x, y, '#00ff00', 'E');
      }
    });

    // Draw NPCs
    area.npcs?.forEach((npc: any) => {
      const x = npc.x * scale - offsetX;
      const y = npc.y * scale - offsetY;

      if (x >= 0 && x <= this.size && y >= 0 && y <= this.size) {
        this.drawMarker(x, y, '#ffff00', 'N');
      }
    });

    // Draw chests (if tracked)
    area.chests?.forEach((chest: any) => {
      if (!chest.opened) {
        const x = chest.x * scale - offsetX;
        const y = chest.y * scale - offsetY;

        if (x >= 0 && x <= this.size && y >= 0 && y <= this.size) {
          this.drawMarker(x, y, '#ffaa00', 'C');
        }
      }
    });
  }

  private drawPlayer(px: number, py: number, scale: number, offsetX: number, offsetY: number): void {
    const x = px * scale - offsetX;
    const y = py * scale - offsetY;

    // Player dot
    this.ctx.fillStyle = '#00ffff';
    this.ctx.beginPath();
    this.ctx.arc(x, y, 4, 0, Math.PI * 2);
    this.ctx.fill();

    // Direction indicator
    this.ctx.strokeStyle = '#00ffff';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.lineTo(x + 6, y);
    this.ctx.stroke();

    // Vision cone
    this.ctx.fillStyle = 'rgba(0, 255, 255, 0.1)';
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.arc(x, y, 30, -0.5, 0.5);
    this.ctx.closePath();
    this.ctx.fill();
  }

  private drawMarker(x: number, y: number, color: string, label: string): void {
    // Background
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(x, y, 5, 0, Math.PI * 2);
    this.ctx.fill();

    // Label
    this.ctx.fillStyle = '#000';
    this.ctx.font = 'bold 8px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(label, x, y);
  }

  private discoverArea(x: number, y: number, tileWidth: number, tileHeight: number): void {
    const tx = Math.floor(x / tileWidth);
    const ty = Math.floor(y / tileHeight);
    
    const radius = 5; // Discover tiles within 5 tiles

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius) {
          this.discoveredTiles.add(`${tx + dx},${ty + dy}`);
        }
      }
    }
  }

  private clearMap(): void {
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(0, 0, this.size, this.size);
    
    this.ctx.strokeStyle = '#4a4a6a';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(0, 0, this.size, this.size);

    this.ctx.fillStyle = '#666';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('No Map', this.size / 2, this.size / 2);
  }

  /**
   * Mark location as discovered
   */
  markDiscovered(x: number, y: number): void {
    const tx = Math.floor(x / 16); // Assuming 16x16 tiles
    const ty = Math.floor(y / 16);
    this.discoveredTiles.add(`${tx},${ty}`);
  }

  /**
   * Clear discovered tiles (area change)
   */
  clearDiscovered(): void {
    this.discoveredTiles.clear();
  }

  /**
   * Get discovered tiles for save
   */
  getDiscoveredTiles(): string[] {
    return Array.from(this.discoveredTiles);
  }

  /**
   * Load discovered tiles from save
   */
  loadDiscoveredTiles(tiles: string[]): void {
    this.discoveredTiles = new Set(tiles);
  }

  /**
   * Toggle visibility
   */
  toggle(): void {
    this.isVisible = !this.isVisible;
    this.canvas.style.display = this.isVisible ? 'block' : 'none';
  }

  /**
   * Show minimap
   */
  show(): void {
    this.isVisible = true;
    this.canvas.style.display = 'block';
  }

  /**
   * Hide minimap
   */
  hide(): void {
    this.isVisible = false;
    this.canvas.style.display = 'none';
  }

  /**
   * Check if visible
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Destroy minimap
   */
  destroy(): void {
    if (this.canvas.parentElement) {
      this.canvas.parentElement.remove();
    }
  }
}

// Singleton instance
let minimapInstance: MinimapUI | null = null;

export function createMinimap(config: MinimapConfig): MinimapUI {
  if (minimapInstance) {
    minimapInstance.destroy();
  }
  minimapInstance = new MinimapUI(config);
  return minimapInstance;
}

export function getMinimap(): MinimapUI | null {
  return minimapInstance;
}

export function destroyMinimap(): void {
  if (minimapInstance) {
    minimapInstance.destroy();
    minimapInstance = null;
  }
}
