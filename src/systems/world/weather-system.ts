/**
 * Weather & Atmosphere System
 * 
 * Dynamic weather that affects swarm spawns and behavior:
 * - Rain: Increases electric damage, reduces fire
 * - Fog: Reduces visibility, ambush spawns
 * - Blood Moon: Enemy swarms are larger and more aggressive
 * - Storm: Chain lightning spreads between enemies
 * - Snow: Slows movement, ice damage increased
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Stats } from '../../core/ecs/components/stats';
import { defineQuery } from 'bitecs';
import { AI } from '../../core/ecs/components/ai';

export const enum WeatherType {
  Clear = 0,
  Rain = 1,
  Fog = 2,
  Storm = 3,
  Snow = 4,
  BloodMoon = 5,
  Sandstorm = 6,
}

export const enum TimeOfDay {
  Dawn = 0,
  Day = 1,
  Dusk = 2,
  Night = 3,
  Midnight = 4,
}

interface WeatherState {
  current: WeatherType;
  target: WeatherType;
  transition: number; // 0-1
  intensity: number; // 0-1
  duration: number;
  timer: number;
}

interface TimeState {
  hour: number; // 0-23
  minute: number; // 0-59
  day: number;
  timeScale: number; // How fast time passes
}

const weatherState: WeatherState = {
  current: WeatherType.Clear,
  target: WeatherType.Clear,
  transition: 0,
  intensity: 0.5,
  duration: 300, // 5 minutes default
  timer: 0,
};

const timeState: TimeState = {
  hour: 12,
  minute: 0,
  day: 1,
  timeScale: 1, // 1 real second = 1 game minute
};

// Weather effects on gameplay
const WEATHER_EFFECTS = {
  [WeatherType.Clear]: {
    spawnMultiplier: 1.0,
    enemySpeedMod: 1.0,
    visibility: 1.0,
    damageMods: {},
  },
  [WeatherType.Rain]: {
    spawnMultiplier: 1.2,
    enemySpeedMod: 0.9,
    visibility: 0.9,
    damageMods: { fire: 0.8, lightning: 1.3, ice: 1.0 },
    effect: 'wet', // Enemies can be "wet" for lightning chain
  },
  [WeatherType.Fog]: {
    spawnMultiplier: 1.0,
    enemySpeedMod: 1.0,
    visibility: 0.5,
    damageMods: {},
    ambushChance: 0.3, // 30% chance of ambush spawns
  },
  [WeatherType.Storm]: {
    spawnMultiplier: 1.5,
    enemySpeedMod: 1.1,
    visibility: 0.7,
    damageMods: { fire: 0.7, lightning: 1.5, ice: 1.0 },
    chainLightning: true, // Lightning jumps between enemies
    randomStrikes: true,
  },
  [WeatherType.Snow]: {
    spawnMultiplier: 0.9,
    enemySpeedMod: 0.8,
    visibility: 0.8,
    damageMods: { fire: 0.9, ice: 1.3, lightning: 0.9 },
    slowEffect: 0.8,
  },
  [WeatherType.BloodMoon]: {
    spawnMultiplier: 2.0,
    enemySpeedMod: 1.3,
    visibility: 0.85,
    damageMods: { dark: 1.3 },
    swarmSizeBonus: 5, // +5 enemies per swarm
    eliteChance: 0.2, // 20% elite spawn chance
    berserk: true, // Enemies attack everything
  },
  [WeatherType.Sandstorm]: {
    spawnMultiplier: 1.3,
    enemySpeedMod: 1.2,
    visibility: 0.4,
    damageMods: {},
    dotDamage: 1, // Sand cuts
    knockbackResist: 0.5,
  },
};

// Enemy spawn modifiers by time
const TIME_SPAWN_MODS: Record<TimeOfDay, number> = {
  [TimeOfDay.Dawn]: 0.8,
  [TimeOfDay.Day]: 0.7,
  [TimeOfDay.Dusk]: 1.2,
  [TimeOfDay.Night]: 1.5,
  [TimeOfDay.Midnight]: 2.0,
};

// Night-only enemy types
const NIGHT_ENEMIES = ['werewolf', 'vampire', 'ghost', 'shadow'];

/**
 * Initialize weather system
 */
export function initWeather(): void {
  weatherState.current = WeatherType.Clear;
  weatherState.target = WeatherType.Clear;
  weatherState.transition = 0;
  weatherState.timer = 0;
}

/**
 * Update weather and time
 */
export function updateWeather(world: GameWorld, deltaTime: number): void {
  updateTime(deltaTime);
  updateWeatherTransition(deltaTime);
  applyWeatherEffects(world, deltaTime);
}

function updateTime(deltaTime: number): void {
  // Convert deltaTime to game minutes
  const gameMinutes = deltaTime * timeState.timeScale;
  
  timeState.minute += gameMinutes;
  
  while (timeState.minute >= 60) {
    timeState.minute -= 60;
    timeState.hour++;
    
    if (timeState.hour >= 24) {
      timeState.hour = 0;
      timeState.day++;
      onDayChanged();
    }
  }
}

function updateWeatherTransition(deltaTime: number): void {
  const state = weatherState;
  
  // Check if weather should change
  state.timer += deltaTime;
  
  if (state.timer >= state.duration) {
    // Pick new weather
    state.target = selectRandomWeather();
    state.timer = 0;
    state.duration = 180 + Math.random() * 300; // 3-8 minutes
  }
  
  // Transition between weathers
  if (state.current !== state.target) {
    state.transition += deltaTime * 0.5; // 2 second transition
    
    if (state.transition >= 1) {
      state.current = state.target;
      state.transition = 0;
      onWeatherChanged(state.current);
    }
  }
}

function selectRandomWeather(): WeatherType {
  const hour = timeState.hour;
  
  // Blood moon chance at midnight
  if (hour === 0 && Math.random() < 0.1) {
    return WeatherType.BloodMoon;
  }
  
  // Weather probabilities based on time
  type WeatherProb = [number, number, number, number, number, number, number];
  const probs: Record<number, WeatherProb> = {
    0: [0.3, 0.2, 0.2, 0.1, 0.1, 0.09, 0.01], // Night
    6: [0.4, 0.2, 0.2, 0.1, 0.1, 0, 0], // Dawn
    12: [0.5, 0.2, 0.1, 0.1, 0.05, 0, 0.05], // Day
    18: [0.3, 0.2, 0.2, 0.15, 0.1, 0.04, 0.01], // Dusk
  };
  
  const prob = probs[Math.floor(hour / 6) * 6] || probs[12];
  const roll = Math.random();
  let cumulative = 0;
  
  for (let i = 0; i < prob.length; i++) {
    cumulative += prob[i];
    if (roll <= cumulative) return i as WeatherType;
  }
  
  return WeatherType.Clear;
}

function onWeatherChanged(weather: WeatherType): void {
  // Dispatch event for UI/visuals
  const weatherNames = ['Clear', 'Rain', 'Fog', 'Storm', 'Snow', 'BloodMoon', 'Sandstorm'];
  window.dispatchEvent(new CustomEvent('weather:changed', {
    detail: { weather, name: weatherNames[weather] }
  }));
}

function onDayChanged(): void {
  window.dispatchEvent(new CustomEvent('time:daychanged', {
    detail: { day: timeState.day }
  }));
}

function applyWeatherEffects(world: GameWorld, deltaTime: number): void {
  const effects = WEATHER_EFFECTS[weatherState.current];
  
  // Apply storm lightning
  if (weatherState.current === WeatherType.Storm && 'randomStrikes' in effects) {
    if (Math.random() < 0.05 * deltaTime) { // 5% chance per second
      spawnLightningStrike(world);
    }
  }
  
  if (weatherState.current === WeatherType.Sandstorm && 'dotDamage' in effects) {
    // Would apply damage to exposed entities
  }
}

function spawnLightningStrike(_world: GameWorld): void {
  // Random position near player or enemies
  // Would create visual effect and damage
  window.dispatchEvent(new CustomEvent('weather:lightning', {
    detail: { chain: true }
  }));
}

/**
 * Get spawn multiplier for current conditions
 */
export function getSpawnMultiplier(): number {
  const weatherMod = WEATHER_EFFECTS[weatherState.current].spawnMultiplier;
  const timeMod = TIME_SPAWN_MODS[getTimeOfDay()];
  return weatherMod * timeMod;
}

/**
 * Get swarm size bonus
 */
export function getSwarmSizeBonus(): number {
  const effects = WEATHER_EFFECTS[weatherState.current];
  return 'swarmSizeBonus' in effects ? effects.swarmSizeBonus : 0;
}

/**
 * Get elite spawn chance
 */
export function getEliteChance(): number {
  const effects = WEATHER_EFFECTS[weatherState.current];
  return 'eliteChance' in effects ? effects.eliteChance : 0.05;
}

/**
 * Get ambush chance
 */
export function getAmbushChance(): number {
  const effects = WEATHER_EFFECTS[weatherState.current];
  return 'ambushChance' in effects ? effects.ambushChance : 0;
}

/**
 * Get damage modifier for element
 */
export function getDamageModifier(element: string): number {
  const effects = WEATHER_EFFECTS[weatherState.current];
  return effects.damageMods[element as keyof typeof effects.damageMods] || 1.0;
}

/**
 * Check if chain lightning is active
 */
export function isChainLightningActive(): boolean {
  return 'chainLightning' in WEATHER_EFFECTS[weatherState.current];
}

/**
 * Get visibility modifier
 */
export function getVisibility(): number {
  return WEATHER_EFFECTS[weatherState.current].visibility;
}

/**
 * Get current time of day
 */
export function getTimeOfDay(): TimeOfDay {
  const hour = timeState.hour;
  if (hour >= 5 && hour < 8) return TimeOfDay.Dawn;
  if (hour >= 8 && hour < 17) return TimeOfDay.Day;
  if (hour >= 17 && hour < 20) return TimeOfDay.Dusk;
  if (hour >= 0 && hour < 2) return TimeOfDay.Midnight;
  return TimeOfDay.Night;
}

/**
 * Get time string (HH:MM)
 */
export function getTimeString(): string {
  const h = timeState.hour.toString().padStart(2, '0');
  const m = Math.floor(timeState.minute).toString().padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Get current weather
 */
export function getCurrentWeather(): WeatherType {
  return weatherState.current;
}

/**
 * Get weather display name
 */
export function getWeatherName(): string {
  const weatherNames = ['Clear', 'Rain', 'Fog', 'Storm', 'Snow', 'BloodMoon', 'Sandstorm'];
  return weatherNames[weatherState.current];
}

/**
 * Force weather change
 */
export function setWeather(weather: WeatherType, duration: number = 300): void {
  weatherState.target = weather;
  weatherState.duration = duration;
  weatherState.timer = 0;
}

/**
 * Set time
 */
export function setTime(hour: number, minute: number = 0): void {
  timeState.hour = Math.max(0, Math.min(23, hour));
  timeState.minute = Math.max(0, Math.min(59, minute));
}

/**
 * Get night enemy types
 */
export function getNightEnemyTypes(): string[] {
  return isNight() ? NIGHT_ENEMIES : [];
}

/**
 * Check if it's night
 */
export function isNight(): boolean {
  const hour = timeState.hour;
  return hour < 6 || hour >= 20;
}

/**
 * Get time-based lighting color
 */
export function getLightingColor(): { r: number; g: number; b: number; intensity: number } {
  const hour = timeState.hour + timeState.minute / 60;
  if (hour < 0) return { r: 1, g: 1, b: 1, intensity: 1 };
  
  // Dawn (5-8): Purple to orange
  if (hour >= 5 && hour < 8) {
    const t = (hour - 5) / 3;
    return {
      r: 0.8 + t * 0.2,
      g: 0.4 + t * 0.4,
      b: 0.6 - t * 0.3,
      intensity: 0.3 + t * 0.5,
    };
  }
  
  // Day (8-17): Bright white
  if (hour >= 8 && hour < 17) {
    return { r: 1, g: 1, b: 1, intensity: 1 };
  }
  
  // Dusk (17-20): Orange to purple
  if (hour >= 17 && hour < 20) {
    const t = (hour - 17) / 3;
    return {
      r: 1 - t * 0.3,
      g: 1 - t * 0.5,
      b: 1 - t * 0.5,
      intensity: 1 - t * 0.5,
    };
  }
  
  // Night: Dark blue
  return { r: 0.3, g: 0.3, b: 0.6, intensity: 0.2 };
}

/**
 * Apply chain lightning effect
 */
export function applyChainLightning(
  world: GameWorld,
  sourceX: number,
  sourceY: number,
  _damage: number,
  jumps: number = 3
): void {
  if (!isChainLightningActive()) return;
  
  // Find enemies near source
  const entityQuery = defineQuery([Position, AI, Stats]);
  const entities = entityQuery(world);
  
  const hit = new Set<number>();
  let currentX = sourceX;
  let currentY = sourceY;
  
  for (let i = 0; i < jumps; i++) {
    let closest: number | null = null;
    let closestDist = 150;
    
    for (const eid of entities) {
      if (hit.has(eid)) continue;
      
      const dx = Position.x[eid] - currentX;
      const dy = Position.y[eid] - currentY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < closestDist) {
        closestDist = dist;
        closest = eid;
      }
    }
    
    if (closest !== null) {
      hit.add(closest);
      // Damage would be applied here
      
      currentX = Position.x[closest];
      currentY = Position.y[closest];
    } else {
      break;
    }
  }
}
