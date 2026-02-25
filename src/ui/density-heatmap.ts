/**
 * Density Heatmap UI
 * 
 * Visualizes enemy concentration on mini-map:
 * - Red zones = heavy swarm areas
 * - Real-time updates
 * - Predictive paths for migrations
 * - Scout markers for unexplored areas
 * - Click to set waypoints
 */

import { Position } from '../core/ecs/components/position';
import { Health } from '../core/ecs/components/health';
import { AI } from '../core/ecs/components/ai';
import { defineQuery } from 'bitecs';
import { GameWorld } from '../core/ecs/world';

export const enum HeatmapIntensity {
  None = 0,
  Low = 1,      // 1-3 enemies
  Medium = 2,   // 4-8 enemies
  High = 3,     // 9-15 enemies
  Critical = 4, // 16+ enemies
}

export interface HeatmapCell {
  x: number;
  y: number;
  intensity: HeatmapIntensity;
  enemyCount: number;
  lastUpdate: number;
}

export interface PredictedPath {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  intensity: HeatmapIntensity;
  eta: number; // Estimated time of arrival
}

export interface ScoutMarker {
  id: number;
  x: number;
  y: number;
  type: 'swarm' | 'elite' | 'nest' | 'treasure';
  confidence: number; // 0-1, how sure the scout is
  timestamp: number;
}

// Heatmap grid
const HEATMAP_CELL_SIZE = 50;
const heatmapCells = new Map<string, HeatmapCell>(); // key: "x,y"

// Predicted paths
let predictedPaths: PredictedPath[] = [];

// Scout markers
const scoutMarkers = new Map<number, ScoutMarker>();

// Configuration
const HEATMAP_CONFIG = {
  updateInterval: 1, // seconds
  predictionRange: 300,
  decayTime: 30, // seconds before cell clears
  intensityThresholds: {
    [HeatmapIntensity.Low]: 3,
    [HeatmapIntensity.Medium]: 8,
    [HeatmapIntensity.High]: 15,
    [HeatmapIntensity.Critical]: 25,
  },
};

// Colors for intensities
const HEATMAP_COLORS = {
  [HeatmapIntensity.None]: 'transparent',
  [HeatmapIntensity.Low]: 'rgba(255, 255, 0, 0.3)',    // Yellow
  [HeatmapIntensity.Medium]: 'rgba(255, 165, 0, 0.4)', // Orange
  [HeatmapIntensity.High]: 'rgba(255, 0, 0, 0.5)',     // Red
  [HeatmapIntensity.Critical]: 'rgba(128, 0, 128, 0.6)', // Purple
};

const aiQuery = defineQuery([AI, Position, Health]);

/**
 * Update heatmap data
 */
export function updateHeatmap(world: GameWorld, _deltaTime: number): void {
  const now = performance.now() / 1000;
  
  // Clear old cells
  for (const [key, cell] of heatmapCells.entries()) {
    if (now - cell.lastUpdate > HEATMAP_CONFIG.decayTime) {
      heatmapCells.delete(key);
    }
  }
  
  // Count enemies in each cell
  const cellCounts = new Map<string, number>();
  const agents = aiQuery(world);
  
  for (const eid of agents) {
    if (Health.current[eid] <= 0) continue;
    
    const x = Position.x[eid];
    const y = Position.y[eid];
    
    const cellX = Math.floor(x / HEATMAP_CELL_SIZE);
    const cellY = Math.floor(y / HEATMAP_CELL_SIZE);
    const key = `${cellX},${cellY}`;
    
    cellCounts.set(key, (cellCounts.get(key) || 0) + 1);
  }
  
  // Update cells
  for (const [key, count] of cellCounts.entries()) {
    const [cellX, cellY] = key.split(',').map(Number);
    const intensity = getIntensityForCount(count);
    
    heatmapCells.set(key, {
      x: cellX * HEATMAP_CELL_SIZE,
      y: cellY * HEATMAP_CELL_SIZE,
      intensity,
      enemyCount: count,
      lastUpdate: now,
    });
  }
  
  // Update predictions
  updatePredictions(world);
}

/**
 * Get intensity level for enemy count
 */
function getIntensityForCount(count: number): HeatmapIntensity {
  if (count >= HEATMAP_CONFIG.intensityThresholds[HeatmapIntensity.Critical]) {
    return HeatmapIntensity.Critical;
  }
  if (count >= HEATMAP_CONFIG.intensityThresholds[HeatmapIntensity.High]) {
    return HeatmapIntensity.High;
  }
  if (count >= HEATMAP_CONFIG.intensityThresholds[HeatmapIntensity.Medium]) {
    return HeatmapIntensity.Medium;
  }
  if (count >= HEATMAP_CONFIG.intensityThresholds[HeatmapIntensity.Low]) {
    return HeatmapIntensity.Low;
  }
  return HeatmapIntensity.None;
}

/**
 * Update predicted paths
 */
function updatePredictions(_world: GameWorld): void {
  // Simple prediction: find high-density cells and predict movement
  predictedPaths = [];
  
  for (const cell of heatmapCells.values()) {
    if (cell.intensity >= HeatmapIntensity.High) {
      // Predict movement toward nearest high-density cell
      const nearest = findNearestHighDensity(cell);
      if (nearest && distance(cell, nearest) > 100) {
        predictedPaths.push({
          id: predictedPaths.length,
          startX: cell.x,
          startY: cell.y,
          endX: nearest.x,
          endY: nearest.y,
          intensity: cell.intensity,
          eta: 30, // seconds
        });
      }
    }
  }
}

/**
 * Find nearest high-density cell
 */
function findNearestHighDensity(from: HeatmapCell): HeatmapCell | null {
  let nearest: HeatmapCell | null = null;
  let nearestDist = Infinity;
  
  for (const cell of heatmapCells.values()) {
    if (cell === from) continue;
    if (cell.intensity < HeatmapIntensity.High) continue;
    
    const dist = distance(from, cell);
    if (dist < nearestDist && dist > 100) {
      nearestDist = dist;
      nearest = cell;
    }
  }
  
  return nearest;
}

/**
 * Calculate distance between cells
 */
function distance(a: HeatmapCell, b: HeatmapCell): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Add scout marker
 */
export function addScoutMarker(
  x: number,
  y: number,
  type: ScoutMarker['type'],
  confidence: number
): number {
  const id = Date.now();
  
  scoutMarkers.set(id, {
    id,
    x,
    y,
    type,
    confidence,
    timestamp: performance.now(),
  });
  
  return id;
}

/**
 * Get cells in radius
 */
export function getCellsInRadius(centerX: number, centerY: number, radius: number): HeatmapCell[] {
  const result: HeatmapCell[] = [];
  const radiusSq = radius * radius;
  
  for (const cell of heatmapCells.values()) {
    const dx = cell.x - centerX;
    const dy = cell.y - centerY;
    if (dx * dx + dy * dy <= radiusSq) {
      result.push(cell);
    }
  }
  
  return result;
}

/**
 * Get danger level at position
 */
export function getDangerLevel(x: number, y: number): HeatmapIntensity {
  const cellX = Math.floor(x / HEATMAP_CELL_SIZE);
  const cellY = Math.floor(y / HEATMAP_CELL_SIZE);
  const key = `${cellX},${cellY}`;
  
  return heatmapCells.get(key)?.intensity || HeatmapIntensity.None;
}

/**
 * Find safest path (simple - lowest intensity cells)
 */
export function findSafestPath(startX: number, startY: number, endX: number, endY: number): { x: number; y: number }[] {
  // Simplified pathfinding - would use proper algorithm
  return [{ x: startX, y: startY }, { x: endX, y: endY }];
}

/**
 * Get heatmap cells for rendering
 */
export function getHeatmapCells(): HeatmapCell[] {
  return Array.from(heatmapCells.values());
}

/**
 * Get predicted paths
 */
export function getPredictedPaths(): PredictedPath[] {
  return predictedPaths;
}

/**
 * Get scout markers
 */
export function getScoutMarkers(): ScoutMarker[] {
  return Array.from(scoutMarkers.values());
}

/**
 * Clear all heatmap data
 */
export function clearHeatmap(): void {
  heatmapCells.clear();
  predictedPaths = [];
  scoutMarkers.clear();
}

/**
 * Export heatmap colors
 */
export { HEATMAP_COLORS };
