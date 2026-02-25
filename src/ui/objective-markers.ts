/**
 * Objective Markers
 * 
 * Displays quest objective markers on the game screen.
 * Shows arrows pointing to quest targets and markers on NPCs/locations.
 */

import { Quest, QuestObjective, ObjectiveType } from '../quests/quest-system';
import { getQuestManager } from '../quests';
import { getCurrentArea } from '../maps';

interface MarkerPosition {
  x: number;
  y: number;
}



export class ObjectiveMarkerSystem {
  private container: HTMLElement;
  private markers: Map<string, HTMLElement> = new Map();
  private camera: { x: number; y: number } = { x: 0, y: 0 };
  private screenSize: { width: number; height: number } = { width: 0, height: 0 };
  private isEnabled: boolean = true;

  // Marker configuration
  private config = {
    markerSize: 24,
    arrowDistance: 100,
    pulseSpeed: 1000, // ms
  };

  constructor(container: HTMLElement) {
    this.container = container;
    this.createContainer();
    this.updateScreenSize();

    // Update on resize
    window.addEventListener('resize', () => this.updateScreenSize());
  }

  private createContainer(): void {
    this.container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 100;
      overflow: hidden;
    `;
  }

  private updateScreenSize(): void {
    this.screenSize = {
      width: this.container.clientWidth,
      height: this.container.clientHeight,
    };
  }

  /**
   * Update camera position (call every frame)
   */
  updateCamera(cameraX: number, cameraY: number): void {
    this.camera.x = cameraX;
    this.camera.y = cameraY;
    this.updateMarkerPositions();
  }

  /**
   * Refresh all markers based on active quests
   */
  refreshMarkers(): void {
    this.clearMarkers();

    if (!this.isEnabled) return;

    const questManager = getQuestManager();
    const activeQuests = questManager.getActiveQuests();

    for (const quest of activeQuests) {
      if (quest.state !== 'active') continue;

      for (const objective of quest.objectives) {
        if (objective.current >= objective.required) continue;

        const marker = this.createMarkerForObjective(quest, objective);
        if (marker) {
          const key = `${quest.id}_${objective.id}`;
          this.markers.set(key, marker);
          this.container.appendChild(marker);
        }
      }
    }
  }

  private createMarkerForObjective(
    quest: Quest,
    objective: QuestObjective
  ): HTMLElement | null {
    const position = this.getObjectivePosition(objective);
    if (!position) return null;

    const marker = document.createElement('div');
    marker.className = 'objective-marker';

    // Determine marker appearance based on objective type
    const { icon, color } = this.getMarkerStyle(objective.type);

    marker.style.cssText = `
      position: absolute;
      width: ${this.config.markerSize}px;
      height: ${this.config.markerSize}px;
      background: ${color};
      border: 2px solid #fff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      box-shadow: 0 0 10px ${color};
      pointer-events: none;
      transition: transform 0.1s linear;
      z-index: 100;
    `;
    marker.textContent = icon;

    // Add pulsing animation
    marker.animate(
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(1.2)', opacity: 0.8 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      {
        duration: this.config.pulseSpeed,
        iterations: Infinity,
      }
    );

    // Store position data
    (marker as any)._worldPosition = position;
    (marker as any)._questId = quest.id;
    (marker as any)._objectiveId = objective.id;

    return marker;
  }

  private getMarkerStyle(type: ObjectiveType): { icon: string; color: string } {
    switch (type) {
      case ObjectiveType.Talk:
        return { icon: '💬', color: '#4a90d9' };
      case ObjectiveType.Kill:
      case ObjectiveType.Defeat:
        return { icon: '⚔️', color: '#e74c3c' };
      case ObjectiveType.Collect:
        return { icon: '📦', color: '#f39c12' };
      case ObjectiveType.Deliver:
        return { icon: '📮', color: '#9b59b6' };
      case ObjectiveType.Visit:
        return { icon: '📍', color: '#2ecc71' };
      default:
        return { icon: '❓', color: '#95a5a6' };
    }
  }

  private getObjectivePosition(objective: QuestObjective): MarkerPosition | null {
    // Try to find position from various sources

    // 1. Location-based objectives
    if (objective.locationId) {
      return this.getLocationPosition(objective.locationId);
    }

    // 2. NPC objectives
    if (objective.type === ObjectiveType.Talk) {
      return this.getNPCPosition(objective.target);
    }

    // 3. Enemy objectives
    if (objective.type === ObjectiveType.Kill || objective.type === ObjectiveType.Defeat) {
      return this.getEnemySpawnPosition(objective.target);
    }

    return null;
  }

  private getLocationPosition(locationId: string): MarkerPosition | null {
    // Get position from map data
    const area = getCurrentArea();
    if (!area) return null;

    // Look for exit matching location
    const exit = area.exits.find(e => e.toArea === locationId);
    if (exit) {
      return {
        x: exit.trigger.x + exit.trigger.width / 2,
        y: exit.trigger.y + exit.trigger.height / 2,
      };
    }

    return null;
  }

  private getNPCPosition(npcId: string): MarkerPosition | null {
    // Get NPC position from current area
    const area = getCurrentArea();
    if (!area) return null;

    const npc = area.npcSpawns.find(n => n.npcId === npcId);
    if (npc) {
      return npc.position;
    }

    return null;
  }

  private getEnemySpawnPosition(enemyType: string): MarkerPosition | null {
    // Get enemy spawn position from current area
    const area = getCurrentArea();
    if (!area) return null;

    // Find an undefeated enemy of this type
    const enemy = area.enemySpawns.find(e => {
      return e.templateId === enemyType;
      // Could also check if defeated here
    });

    if (enemy) {
      return enemy.position;
    }

    return null;
  }

  /**
   * Update marker screen positions based on camera
   */
  private updateMarkerPositions(): void {
    for (const marker of this.markers.values()) {
      const worldPos = (marker as any)._worldPosition as MarkerPosition;
      if (!worldPos) continue;

      // Convert world to screen coordinates
      const screenX = worldPos.x - this.camera.x + this.screenSize.width / 2;
      const screenY = worldPos.y - this.camera.y + this.screenSize.height / 2;

      // Check if marker is off-screen
      const isOffScreen =
        screenX < 0 ||
        screenX > this.screenSize.width ||
        screenY < 0 ||
        screenY > this.screenSize.height;

      if (isOffScreen) {
        // Show arrow pointing to objective
        this.showEdgeArrow(marker, screenX, screenY);
      } else {
        // Show marker at position
        marker.style.transform = `translate(${screenX - this.config.markerSize / 2}px, ${screenY - this.config.markerSize}px)`;
        marker.style.opacity = '1';
      }
    }
  }

  private showEdgeArrow(
    marker: HTMLElement,
    screenX: number,
    screenY: number
  ): void {
    // Calculate angle to objective
    const centerX = this.screenSize.width / 2;
    const centerY = this.screenSize.height / 2;
    const angle = Math.atan2(screenY - centerY, screenX - centerX);

    // Position arrow at edge of screen
    const distance = this.config.arrowDistance;
    const arrowX = centerX + Math.cos(angle) * distance;
    const arrowY = centerY + Math.sin(angle) * distance;

    // Update marker to show as arrow
    marker.style.transform = `translate(${arrowX - this.config.markerSize / 2}px, ${arrowY - this.config.markerSize / 2}px) rotate(${angle + Math.PI / 2}rad)`;
    marker.style.opacity = '0.8';
  }

  /**
   * Clear all markers
   */
  clearMarkers(): void {
    for (const marker of this.markers.values()) {
      if (marker.parentNode) {
        this.container.removeChild(marker);
      }
    }
    this.markers.clear();
  }

  /**
   * Enable/disable markers
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    this.container.style.display = enabled ? 'block' : 'none';
    if (enabled) {
      this.refreshMarkers();
    } else {
      this.clearMarkers();
    }
  }

  /**
   * Check if markers are enabled
   */
  isMarkerEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Toggle markers on/off
   */
  toggle(): void {
    this.setEnabled(!this.isEnabled);
  }

  /**
   * Destroy the marker system
   */
  destroy(): void {
    this.clearMarkers();
    window.removeEventListener('resize', () => this.updateScreenSize());
  }
}

// ============================================================================
// MINIMAP MARKERS
// ============================================================================

export class MinimapMarkerSystem {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private markers: Map<string, MarkerPosition> = new Map();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  /**
   * Add a marker to the minimap
   */
  addMarker(id: string, position: MarkerPosition, _color: string = '#ffd700'): void {
    this.markers.set(id, position);
  }

  /**
   * Remove a marker
   */
  removeMarker(id: string): void {
    this.markers.delete(id);
  }

  /**
   * Clear all markers
   */
  clearMarkers(): void {
    this.markers.clear();
  }

  /**
   * Render markers on the minimap
   */
  render(
    cameraX: number,
    cameraY: number,
    scale: number = 1
  ): void {
    const ctx = this.ctx;

    for (const pos of this.markers.values()) {
      // Convert world to minimap coordinates
      const mapX = (pos.x - cameraX) * scale + this.canvas.width / 2;
      const mapY = (pos.y - cameraY) * scale + this.canvas.height / 2;

      // Draw marker
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(mapX, mapY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Draw glow
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mapX, mapY, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get distance to nearest quest objective
 */
export function getDistanceToNearestObjective(
  playerX: number,
  playerY: number
): { distance: number; direction: number } | null {
  const questManager = getQuestManager();
  const activeQuests = questManager.getActiveQuests();

  let nearest: { x: number; y: number; dist: number } | null = null;

  for (const quest of activeQuests) {
    for (const objective of quest.objectives) {
      if (objective.current >= objective.required) continue;

      // Get objective position (would need to implement based on objective type)
      // This is a simplified version
      if (objective.locationId) {
        const area = getCurrentArea();
        const exit = area?.exits.find(e => e.toArea === objective.locationId);
        if (exit) {
          const x = exit.trigger.x;
          const y = exit.trigger.y;
          const dist = Math.sqrt((x - playerX) ** 2 + (y - playerY) ** 2);

          if (!nearest || dist < nearest.dist) {
            nearest = { x, y, dist };
          }
        }
      }
    }
  }

  if (!nearest) return null;

  const direction = Math.atan2(nearest.y - playerY, nearest.x - playerX);
  return { distance: nearest.dist, direction };
}
