/**
 * Performance Manager
 * 
 * Optimizations for handling large numbers of entities:
 * - Spatial partitioning for collision/AI queries
 * - LOD (Level of Detail) for distant entities
 * - Culling for off-screen entities
 * - Batch updates for expensive operations
 * - Adaptive quality based on FPS
 */

// Performance manager - no external imports needed for core functionality

// Performance configuration
export interface PerformanceConfig {
  targetFPS: number;
  minFPS: number;
  enableLOD: boolean;
  enableCulling: boolean;
  enableBatching: boolean;
  adaptiveQuality: boolean;
  maxEntitiesLOD0: number;
  maxEntitiesLOD1: number;
  maxEntitiesLOD2: number;
  spatialGridSize: number;
  cullMargin: number;
}

export const DEFAULT_PERFORMANCE_CONFIG: PerformanceConfig = {
  targetFPS: 60,
  minFPS: 30,
  enableLOD: true,
  enableCulling: true,
  enableBatching: true,
  adaptiveQuality: true,
  maxEntitiesLOD0: 20,
  maxEntitiesLOD1: 50,
  maxEntitiesLOD2: 100,
  spatialGridSize: 64,
  cullMargin: 50,
};

// Quality levels
export enum QualityLevel {
  Ultra = 0,
  High = 1,
  Medium = 2,
  Low = 3,
}

// Performance metrics
export interface PerformanceMetrics {
  currentFPS: number;
  averageFPS: number;
  frameTime: number;
  entityCount: number;
  visibleEntities: number;
  lodDistribution: [number, number, number, number];
  updateTime: number;
  renderTime: number;
  memoryUsage: number;
}

// Spatial grid cell
interface SpatialCell {
  entities: Set<number>;
  x: number;
  y: number;
}

/**
 * Spatial partitioning for efficient queries
 */
export class SpatialGrid {
  private cellSize: number;
  private cells = new Map<string, SpatialCell>();
  private entityToCell = new Map<number, string>();

  constructor(cellSize: number) {
    this.cellSize = cellSize;
  }

  private getCellKey(x: number, y: number): string {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    return `${cx},${cy}`;
  }

  /**
   * Insert entity into grid
   */
  insert(eid: number, x: number, y: number): void {
    const key = this.getCellKey(x, y);
    
    // Remove from old cell if exists
    this.remove(eid);

    // Get or create cell
    let cell = this.cells.get(key);
    if (!cell) {
      cell = {
        entities: new Set(),
        x: Math.floor(x / this.cellSize),
        y: Math.floor(y / this.cellSize),
      };
      this.cells.set(key, cell);
    }

    cell.entities.add(eid);
    this.entityToCell.set(eid, key);
  }

  /**
   * Remove entity from grid
   */
  remove(eid: number): void {
    const key = this.entityToCell.get(eid);
    if (key) {
      const cell = this.cells.get(key);
      if (cell) {
        cell.entities.delete(eid);
        if (cell.entities.size === 0) {
          this.cells.delete(key);
        }
      }
      this.entityToCell.delete(eid);
    }
  }

  /**
   * Update entity position
   */
  update(eid: number, x: number, y: number): void {
    const currentKey = this.entityToCell.get(eid);
    const newKey = this.getCellKey(x, y);
    
    if (currentKey !== newKey) {
      this.insert(eid, x, y);
    }
  }

  /**
   * Get entities in radius
   */
  queryRadius(x: number, y: number, radius: number): number[] {
    const results: number[] = [];
    // radiusSquared would be used for distance filtering if entity positions were available
    const cellRadius = Math.ceil(radius / this.cellSize);
    const centerCX = Math.floor(x / this.cellSize);
    const centerCY = Math.floor(y / this.cellSize);

    for (let dx = -cellRadius; dx <= cellRadius; dx++) {
      for (let dy = -cellRadius; dy <= cellRadius; dy++) {
        const key = `${centerCX + dx},${centerCY + dy}`;
        const cell = this.cells.get(key);
        
        if (cell) {
          for (const eid of cell.entities) {
            // TODO: Get actual position and check distance
            // For now, include all entities in cells within radius
            results.push(eid);
          }
        }
      }
    }

    return results;
  }

  /**
   * Get entities in rectangle
   */
  queryRect(x: number, y: number, width: number, height: number): number[] {
    const results: number[] = [];
    const startCX = Math.floor(x / this.cellSize);
    const endCX = Math.floor((x + width) / this.cellSize);
    const startCY = Math.floor(y / this.cellSize);
    const endCY = Math.floor((y + height) / this.cellSize);

    for (let cx = startCX; cx <= endCX; cx++) {
      for (let cy = startCY; cy <= endCY; cy++) {
        const key = `${cx},${cy}`;
        const cell = this.cells.get(key);
        
        if (cell) {
          results.push(...cell.entities);
        }
      }
    }

    return results;
  }

  /**
   * Clear all cells
   */
  clear(): void {
    this.cells.clear();
    this.entityToCell.clear();
  }

  /**
   * Get grid statistics
   */
  getStats(): { cellCount: number; entityCount: number; avgDensity: number } {
    let entityCount = 0;
    for (const cell of this.cells.values()) {
      entityCount += cell.entities.size;
    }
    
    const cellCount = this.cells.size;
    
    return {
      cellCount,
      entityCount,
      avgDensity: cellCount > 0 ? entityCount / cellCount : 0,
    };
  }
}

/**
 * LOD (Level of Detail) manager
 */
export class LODManager {
  private entityLOD = new Map<number, QualityLevel>();
  private cameraX = 0;
  private cameraY = 0;

  constructor(_config: PerformanceConfig) {
    // Config stored for potential future use with configurable LOD thresholds
  }

  /**
   * Update camera position
   */
  updateCamera(x: number, y: number): void {
    this.cameraX = x;
    this.cameraY = y;
  }

  /**
   * Calculate LOD for entity based on distance from camera
   */
  calculateLOD(eid: number, entityX: number, entityY: number): QualityLevel {
    const dx = entityX - this.cameraX;
    const dy = entityY - this.cameraY;
    const distanceSquared = dx * dx + dy * dy;

    // Define LOD distance thresholds
    const lod0Distance = 150 * 150;
    const lod1Distance = 300 * 300;
    const lod2Distance = 500 * 500;

    let lod: QualityLevel;
    if (distanceSquared < lod0Distance) {
      lod = QualityLevel.Ultra;
    } else if (distanceSquared < lod1Distance) {
      lod = QualityLevel.High;
    } else if (distanceSquared < lod2Distance) {
      lod = QualityLevel.Medium;
    } else {
      lod = QualityLevel.Low;
    }

    this.entityLOD.set(eid, lod);
    return lod;
  }

  /**
   * Get LOD for entity
   */
  getLOD(eid: number): QualityLevel {
    return this.entityLOD.get(eid) ?? QualityLevel.Ultra;
  }

  /**
   * Check if entity should use reduced AI
   */
  shouldUseReducedAI(eid: number): boolean {
    const lod = this.entityLOD.get(eid);
    return lod === QualityLevel.Low || lod === QualityLevel.Medium;
  }

  /**
   * Check if entity should be rendered
   */
  shouldRender(eid: number): boolean {
    const lod = this.entityLOD.get(eid);
    return lod !== undefined;
  }

  /**
   * Get LOD distribution
   */
  getDistribution(): [number, number, number, number] {
    const dist: [number, number, number, number] = [0, 0, 0, 0];
    
    for (const lod of this.entityLOD.values()) {
      dist[lod]++;
    }
    
    return dist;
  }

  /**
   * Clear all LOD data
   */
  clear(): void {
    this.entityLOD.clear();
  }
}

/**
 * Performance Manager
 */
export class PerformanceManager {
  private config: PerformanceConfig;
  private spatialGrid: SpatialGrid;
  private lodManager: LODManager;
  
  // Metrics
  private frameTimes: number[] = [];
  private lastFrameTime = 0;
  private currentQuality = QualityLevel.Ultra;

  // Culling
  private viewport = { x: 0, y: 0, width: 400, height: 240 };

  constructor(_config: Partial<PerformanceConfig> = {}) {
    this.config = { ...DEFAULT_PERFORMANCE_CONFIG, ..._config };
    this.spatialGrid = new SpatialGrid(this.config.spatialGridSize);
    this.lodManager = new LODManager(this.config);
  }

  /**
   * Update viewport for culling
   */
  updateViewport(cameraX: number, cameraY: number, width: number, height: number): void {
    this.viewport.x = cameraX - width / 2 - this.config.cullMargin;
    this.viewport.y = cameraY - height / 2 - this.config.cullMargin;
    this.viewport.width = width + this.config.cullMargin * 2;
    this.viewport.height = height + this.config.cullMargin * 2;

    this.lodManager.updateCamera(cameraX, cameraY);
  }

  /**
   * Check if entity is visible
   */
  isVisible(x: number, y: number): boolean {
    return x >= this.viewport.x && 
           x <= this.viewport.x + this.viewport.width &&
           y >= this.viewport.y && 
           y <= this.viewport.y + this.viewport.height;
  }

  /**
   * Update entity in spatial grid
   */
  updateEntitySpatial(eid: number, x: number, y: number): void {
    this.spatialGrid.update(eid, x, y);
    
    if (this.config.enableLOD) {
      this.lodManager.calculateLOD(eid, x, y);
    }
  }

  /**
   * Get entities near position
   */
  getNearbyEntities(x: number, y: number, radius: number): number[] {
    return this.spatialGrid.queryRadius(x, y, radius);
  }

  /**
   * Get entities in rectangle
   */
  getEntitiesInRect(x: number, y: number, width: number, height: number): number[] {
    return this.spatialGrid.queryRect(x, y, width, height);
  }

  /**
   * Get LOD for entity
   */
  getEntityLOD(eid: number): QualityLevel {
    return this.lodManager.getLOD(eid);
  }

  /**
   * Should entity use reduced AI?
   */
  useReducedAI(eid: number): boolean {
    return this.lodManager.shouldUseReducedAI(eid);
  }

  /**
   * Should entity be rendered?
   */
  shouldRender(eid: number): boolean {
    return this.lodManager.shouldRender(eid);
  }

  /**
   * Begin frame timing
   */
  beginFrame(): void {
    this.lastFrameTime = performance.now();
  }

  /**
   * Begin update timing
   */
  beginUpdate(): void {
    // Update timing start - can be extended for profiling
  }

  /**
   * End frame timing
   */
  endFrame(): void {
    const now = performance.now();
    const frameTime = now - this.lastFrameTime;
    
    this.frameTimes.push(frameTime);
    if (this.frameTimes.length > 60) {
      this.frameTimes.shift();
    }

    // Adaptive quality adjustment
    if (this.config.adaptiveQuality && this.frameTimes.length >= 30) {
      this.adjustQuality();
    }
  }

  /**
   * Adjust quality based on performance
   */
  private adjustQuality(): void {
    const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    const currentFPS = 1000 / avgFrameTime;

    if (currentFPS < this.config.minFPS && this.currentQuality < QualityLevel.Low) {
      // Reduce quality
      this.currentQuality++;
    } else if (currentFPS > this.config.targetFPS + 10 && this.currentQuality > QualityLevel.Ultra) {
      // Increase quality
      this.currentQuality--;
    }
  }

  /**
   * Get current performance metrics
   */
  getMetrics(): PerformanceMetrics {
    const avgFrameTime = this.frameTimes.length > 0
      ? this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length
      : 0;
    
    const stats = this.spatialGrid.getStats();
    const lodDist = this.lodManager.getDistribution();

    return {
      currentFPS: 1000 / (this.frameTimes[this.frameTimes.length - 1] || 16),
      averageFPS: 1000 / avgFrameTime,
      frameTime: avgFrameTime,
      entityCount: stats.entityCount,
      visibleEntities: lodDist[0] + lodDist[1] + lodDist[2] + lodDist[3],
      lodDistribution: lodDist,
      updateTime: 0, // Set by systems
      renderTime: 0, // Set by renderer
      memoryUsage: 0,
    };
  }

  /**
   * Get current quality level
   */
  getQualityLevel(): QualityLevel {
    return this.currentQuality;
  }

  /**
   * Set quality level manually
   */
  setQualityLevel(level: QualityLevel): void {
    this.currentQuality = level;
  }

  /**
   * Clear all cached data
   */
  clear(): void {
    this.spatialGrid.clear();
    this.lodManager.clear();
    this.frameTimes = [];
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<PerformanceConfig>): void {
    this.config = { ...this.config, ...config };
    
    // Rebuild spatial grid if cell size changed
    if (config.spatialGridSize && config.spatialGridSize !== this.spatialGrid['cellSize']) {
      this.spatialGrid = new SpatialGrid(config.spatialGridSize);
    }
  }
}

// Singleton
let performanceManager: PerformanceManager | null = null;

export function getPerformanceManager(config?: Partial<PerformanceConfig>): PerformanceManager {
  if (!performanceManager) {
    performanceManager = new PerformanceManager(config);
  }
  return performanceManager;
}

export function initPerformanceManager(): void {
  getPerformanceManager();
}
