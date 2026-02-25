/**
 * Storage Module
 * 
 * A wrapper around LocalStorage with error handling and quota management.
 * Provides safe access to persistent storage with fallback for private browsing.
 */

// ============================================================================
// Types
// ============================================================================

export interface StorageResult {
  success: boolean;
  data?: string;
  error?: string;
}

export interface StorageQuota {
  used: number;
  total: number;
  remaining: number;
}

// ============================================================================
// Constants
// ============================================================================

const STORAGE_PREFIX = 'arpg_';
const DEFAULT_QUOTA = 5 * 1024 * 1024; // 5MB default estimate

// Error messages
const ERRORS = {
  UNAVAILABLE: 'LocalStorage is not available',
  FULL: 'Storage quota exceeded',
  PARSE: 'Failed to parse storage data',
  NOT_FOUND: 'Key not found',
  QUOTA_EXCEEDED: 'Storage quota exceeded',
};

// ============================================================================
// Storage Class
// ============================================================================

class Storage {
  private isAvailable: boolean;
  private prefix: string;

  constructor(prefix: string = STORAGE_PREFIX) {
    this.prefix = prefix;
    this.isAvailable = this.checkAvailability();
  }

  // ==========================================================================
  // Core Operations
  // ==========================================================================

  /**
   * Store a value in LocalStorage
   */
  set(key: string, value: string): StorageResult {
    if (!this.isAvailable) {
      return { success: false, error: ERRORS.UNAVAILABLE };
    }

    const fullKey = this.getFullKey(key);

    try {
      localStorage.setItem(fullKey, value);
      return { success: true };
    } catch (error) {
      return this.handleStorageError(error);
    }
  }

  /**
   * Retrieve a value from LocalStorage
   */
  get(key: string): StorageResult {
    if (!this.isAvailable) {
      return { success: false, error: ERRORS.UNAVAILABLE };
    }

    const fullKey = this.getFullKey(key);

    try {
      const value = localStorage.getItem(fullKey);
      if (value === null) {
        return { success: false, error: ERRORS.NOT_FOUND };
      }
      return { success: true, data: value };
    } catch (error) {
      return this.handleStorageError(error);
    }
  }

  /**
   * Remove a value from LocalStorage
   */
  remove(key: string): StorageResult {
    if (!this.isAvailable) {
      return { success: false, error: ERRORS.UNAVAILABLE };
    }

    const fullKey = this.getFullKey(key);

    try {
      localStorage.removeItem(fullKey);
      return { success: true };
    } catch (error) {
      return this.handleStorageError(error);
    }
  }

  /**
   * Check if a key exists in LocalStorage
   */
  has(key: string): boolean {
    if (!this.isAvailable) return false;

    const fullKey = this.getFullKey(key);

    try {
      return localStorage.getItem(fullKey) !== null;
    } catch {
      return false;
    }
  }

  /**
   * Clear all values with the current prefix
   */
  clear(): StorageResult {
    if (!this.isAvailable) {
      return { success: false, error: ERRORS.UNAVAILABLE };
    }

    try {
      const keysToRemove: string[] = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          keysToRemove.push(key);
        }
      }

      for (const key of keysToRemove) {
        localStorage.removeItem(key);
      }

      return { success: true };
    } catch (error) {
      return this.handleStorageError(error);
    }
  }

  // ==========================================================================
  // Object Storage (JSON)
  // ==========================================================================

  /**
   * Store an object as JSON
   */
  setObject<T>(key: string, value: T): StorageResult {
    try {
      const json = JSON.stringify(value);
      return this.set(key, json);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to serialize object',
      };
    }
  }

  /**
   * Retrieve and parse an object
   */
  getObject<T>(key: string): { success: boolean; data?: T; error?: string } {
    const result = this.get(key);
    
    if (!result.success || !result.data) {
      return { success: false, error: result.error };
    }

    try {
      const data = JSON.parse(result.data) as T;
      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : ERRORS.PARSE,
      };
    }
  }

  // ==========================================================================
  // Quota Management
  // ==========================================================================

  /**
   * Get current storage quota information
   */
  getQuota(): StorageQuota {
    if (!this.isAvailable) {
      return { used: 0, total: 0, remaining: 0 };
    }

    try {
      let used = 0;
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          const value = localStorage.getItem(key) ?? '';
          // Estimate: 2 bytes per character (UTF-16)
          used += (key.length + value.length) * 2;
        }
      }

      // Try to get actual quota if available
      const total = this.getEstimatedQuota();
      
      return {
        used,
        total,
        remaining: Math.max(0, total - used),
      };
    } catch {
      return { used: 0, total: DEFAULT_QUOTA, remaining: DEFAULT_QUOTA };
    }
  }

  /**
   * Check if there's enough space for data
   */
  hasSpace(requiredBytes: number): boolean {
    const quota = this.getQuota();
    return quota.remaining >= requiredBytes;
  }

  /**
   * Estimate the size of data in bytes
   */
  estimateSize(data: string): number {
    // UTF-16 encoding: 2 bytes per character
    return data.length * 2;
  }

  /**
   * Get all keys with the current prefix
   */
  getKeys(): string[] {
    if (!this.isAvailable) return [];

    const keys: string[] = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        keys.push(key.substring(this.prefix.length));
      }
    }

    return keys;
  }

  // ==========================================================================
  // Private Helpers
  // ==========================================================================

  private checkAvailability(): boolean {
    try {
      const testKey = `${this.prefix}_test`;
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  private getFullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  private handleStorageError(error: unknown): StorageResult {
    if (error instanceof Error) {
      // Check for quota exceeded errors
      if (
        error.name === 'QuotaExceededError' ||
        error.message.includes('quota') ||
        error.message.includes('exceeded') ||
        error.message.includes('storage')
      ) {
        return { success: false, error: ERRORS.QUOTA_EXCEEDED };
      }
      return { success: false, error: error.message };
    }
    return { success: false, error: 'Unknown storage error' };
  }

  private getEstimatedQuota(): number {
    // Try to get quota from Storage API if available
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      // This is async, so we'll return a default for sync operations
      // The actual quota can be fetched via getQuotaAsync
    }
    
    // Default estimates based on browser
    if (typeof navigator !== 'undefined') {
      const userAgent = navigator.userAgent.toLowerCase();
      
      // Mobile browsers typically have less storage
      if (/mobile|android|iphone|ipad/.test(userAgent)) {
        return 2.5 * 1024 * 1024; // 2.5MB
      }
    }
    
    return DEFAULT_QUOTA;
  }

  // ==========================================================================
  // Async Quota (when available)
  // ==========================================================================

  /**
   * Get storage quota asynchronously (more accurate)
   */
  async getQuotaAsync(): Promise<StorageQuota> {
    if (!this.isAvailable) {
      return { used: 0, total: 0, remaining: 0 };
    }

    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const total = estimate.quota ?? DEFAULT_QUOTA;
        const used = estimate.usage ?? 0;
        
        return {
          used,
          total,
          remaining: Math.max(0, total - used),
        };
      }
    } catch {
      // Fall through to sync version
    }

    return this.getQuota();
  }
}

// ============================================================================
// Export
// ============================================================================

export const storage = new Storage();
export { Storage };
