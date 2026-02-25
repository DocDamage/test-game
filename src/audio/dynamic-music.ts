/**
 * Dynamic Music System
 * 
 * Music intensity based on swarm size:
 * - Calm: 1-3 enemies
 * - Tension: 4-10 enemies
 * - Battle: 11+ enemies
 * - Epic: 50+ enemies (choir)
 * - Smooth transitions between layers
 * - Stinger effects for critical moments
 */

import { GameWorld } from '../core/ecs/world';
import { Health } from '../core/ecs/components/health';
import { AI } from '../core/ecs/components/ai';
import { defineQuery } from 'bitecs';

export const enum MusicIntensity {
  Ambient = 0,    // Exploration, no threats
  Calm = 1,       // 1-3 enemies
  Tension = 2,    // 4-10 enemies
  Battle = 3,     // 11-30 enemies
  Epic = 4,       // 31-49 enemies
  Choir = 5,      // 50+ enemies
}

export interface MusicLayer {
  name: string;
  audio: HTMLAudioElement | null;
  volume: number;
  targetVolume: number;
  fadeSpeed: number;
}

export interface MusicStinger {
  name: string;
  trigger: 'combat_start' | 'boss_spawn' | 'critical_health' | 'victory' | 'defeat';
  audio: HTMLAudioElement | null;
}

// Current state
let currentIntensity = MusicIntensity.Ambient;
let targetIntensity = MusicIntensity.Ambient;
let intensityTransition = 0;

// Music layers for each intensity
const musicLayers: Record<MusicIntensity, MusicLayer> = {
  [MusicIntensity.Ambient]: {
    name: 'ambient',
    audio: null,
    volume: 0,
    targetVolume: 0.6,
    fadeSpeed: 0.5,
  },
  [MusicIntensity.Calm]: {
    name: 'calm',
    audio: null,
    volume: 0,
    targetVolume: 0.7,
    fadeSpeed: 0.8,
  },
  [MusicIntensity.Tension]: {
    name: 'tension',
    audio: null,
    volume: 0,
    targetVolume: 0.75,
    fadeSpeed: 1.0,
  },
  [MusicIntensity.Battle]: {
    name: 'battle',
    audio: null,
    volume: 0,
    targetVolume: 0.8,
    fadeSpeed: 1.2,
  },
  [MusicIntensity.Epic]: {
    name: 'epic',
    audio: null,
    volume: 0,
    targetVolume: 0.85,
    fadeSpeed: 1.5,
  },
  [MusicIntensity.Choir]: {
    name: 'choir',
    audio: null,
    volume: 0,
    targetVolume: 0.9,
    fadeSpeed: 2.0,
  },
};

// Stingers
const stingers: MusicStinger[] = [
  { name: 'combat_start', trigger: 'combat_start', audio: null },
  { name: 'boss_spawn', trigger: 'boss_spawn', audio: null },
  { name: 'critical_health', trigger: 'critical_health', audio: null },
  { name: 'victory', trigger: 'victory', audio: null },
  { name: 'defeat', trigger: 'defeat', audio: null },
];

// Configuration
const MUSIC_CONFIG = {
  intensityThresholds: {
    [MusicIntensity.Ambient]: 0,
    [MusicIntensity.Calm]: 1,
    [MusicIntensity.Tension]: 4,
    [MusicIntensity.Battle]: 11,
    [MusicIntensity.Epic]: 31,
    [MusicIntensity.Choir]: 50,
  },
  transitionTime: 2.0, // seconds to transition
  checkInterval: 1.0,  // seconds between checks
  stingerCooldown: 5.0,
};

let lastCheck = 0;
let lastStingerTime = 0;

const aiQuery = defineQuery([AI, Health]);

/**
 * Initialize dynamic music system
 */
export function initDynamicMusic(): void {
  // Would load audio files
  // For now, placeholder
  
  currentIntensity = MusicIntensity.Ambient;
  targetIntensity = MusicIntensity.Ambient;
  
  // Start ambient
  playLayer(MusicIntensity.Ambient);
}

/**
 * Update music system
 */
export function updateDynamicMusic(world: GameWorld, deltaTime: number): void {
  const now = performance.now() / 1000;
  
  // Check enemy count periodically
  if (now - lastCheck >= MUSIC_CONFIG.checkInterval) {
    const enemyCount = countActiveEnemies(world);
    targetIntensity = getIntensityForCount(enemyCount);
    lastCheck = now;
    
    // Trigger stinger on combat start
    if (currentIntensity === MusicIntensity.Ambient && targetIntensity >= MusicIntensity.Calm) {
      playStinger('combat_start');
    }
    
    // Trigger choir stinger
    if (currentIntensity < MusicIntensity.Choir && targetIntensity === MusicIntensity.Choir) {
      playStinger('boss_spawn'); // Use boss stinger for epic moments
    }
  }
  
  // Smooth transition between intensities
  if (currentIntensity !== targetIntensity) {
    intensityTransition += deltaTime / MUSIC_CONFIG.transitionTime;
    
    if (intensityTransition >= 1) {
      currentIntensity = targetIntensity;
      intensityTransition = 0;
      playLayer(currentIntensity);
    }
  }
  
  // Update layer volumes
  updateLayerVolumes(deltaTime);
}

/**
 * Count active enemies
 */
function countActiveEnemies(world: GameWorld): number {
  const agents = aiQuery(world);
  let count = 0;
  
  for (const eid of agents) {
    if (Health.current[eid] > 0) {
      count++;
    }
  }
  
  return count;
}

/**
 * Get intensity for enemy count
 */
function getIntensityForCount(count: number): MusicIntensity {
  if (count >= MUSIC_CONFIG.intensityThresholds[MusicIntensity.Choir]) {
    return MusicIntensity.Choir;
  }
  if (count >= MUSIC_CONFIG.intensityThresholds[MusicIntensity.Epic]) {
    return MusicIntensity.Epic;
  }
  if (count >= MUSIC_CONFIG.intensityThresholds[MusicIntensity.Battle]) {
    return MusicIntensity.Battle;
  }
  if (count >= MUSIC_CONFIG.intensityThresholds[MusicIntensity.Tension]) {
    return MusicIntensity.Tension;
  }
  if (count >= MUSIC_CONFIG.intensityThresholds[MusicIntensity.Calm]) {
    return MusicIntensity.Calm;
  }
  return MusicIntensity.Ambient;
}

/**
 * Play a music layer
 */
function playLayer(intensity: MusicIntensity): void {
  const layer = musicLayers[intensity];
  if (!layer.audio) return;
  
  // Stop all other layers
  for (const other of Object.values(musicLayers)) {
    if (other !== layer && other.audio) {
      other.targetVolume = 0;
    }
  }
  
  // Start this layer
  layer.targetVolume = 0.7;
  if (layer.audio.paused) {
    layer.audio.play();
  }
  
  console.log(`[Music] Now playing: ${layer.name}`);
}

/**
 * Update layer volumes for smooth fading
 */
function updateLayerVolumes(deltaTime: number): void {
  for (const layer of Object.values(musicLayers)) {
    if (!layer.audio) continue;
    
    // Smooth fade to target volume
    const diff = layer.targetVolume - layer.volume;
    if (Math.abs(diff) > 0.01) {
      layer.volume += diff * layer.fadeSpeed * deltaTime;
      layer.audio.volume = Math.max(0, Math.min(1, layer.volume));
    }
    
    // Pause if fully faded out
    if (layer.volume <= 0.01 && layer.targetVolume === 0) {
      layer.audio.pause();
    }
  }
}

/**
 * Play stinger effect
 */
export function playStinger(trigger: MusicStinger['trigger']): void {
  const now = performance.now() / 1000;
  
  // Cooldown check
  if (now - lastStingerTime < MUSIC_CONFIG.stingerCooldown) {
    return;
  }
  
  const stinger = stingers.find(s => s.trigger === trigger);
  if (!stinger || !stinger.audio) return;
  
  stinger.audio.currentTime = 0;
  stinger.audio.play();
  lastStingerTime = now;
  
  console.log(`[Music] Stinger: ${stinger.name}`);
}

/**
 * Force set intensity (for scripted moments)
 */
export function forceIntensity(intensity: MusicIntensity): void {
  targetIntensity = intensity;
  currentIntensity = intensity;
  playLayer(intensity);
}

/**
 * Get current intensity
 */
export function getCurrentMusicIntensity(): MusicIntensity {
  return currentIntensity;
}

/**
 * Get intensity name
 */
export function getIntensityName(intensity: MusicIntensity): string {
  return musicLayers[intensity].name;
}

/**
 * Stop all music
 */
export function stopMusic(): void {
  for (const layer of Object.values(musicLayers)) {
    if (layer.audio) {
      layer.audio.pause();
      layer.audio.currentTime = 0;
      layer.volume = 0;
      layer.targetVolume = 0;
    }
  }
}

/**
 * Set master volume
 */
export function setMusicVolume(volume: number): void {
  for (const layer of Object.values(musicLayers)) {
    if (layer.audio) {
      // Scale current volume
      const ratio = layer.volume / layer.targetVolume || 1;
      layer.targetVolume = volume * 0.7;
      layer.volume = layer.targetVolume * ratio;
    }
  }
}
