/**
 * World Systems Index
 * 
 * Environmental and world generation systems.
 */

// Environmental Hazards
export {
  HazardType,
  createHazard,
  createExplosiveBarrel,
  createSpikeTrap,
  createPoisonGas,
  createPressurePlate,
  linkHazards,
  triggerHazard,
  updateHazards,
  spawnTrapRoom,
  clearHazards,
  getHazardCount,
} from './environmental-hazards';



// Procedural Dungeon Generation
export {
  RoomType,
  generateDungeon,
  getActiveDungeon,
  enterRoom,
  getRoom,
  clearRoom,
  getDungeonProgress,
  clearDungeon,
} from './procedural-dungeon';

export type {
  Room,
  Dungeon,
} from './procedural-dungeon';

// Weather System
export {
  WeatherType,
  TimeOfDay,
  initWeather,
  updateWeather,
  getSpawnMultiplier,
  getSwarmSizeBonus,
  getEliteChance,
  getAmbushChance,
  getDamageModifier,
  isChainLightningActive,
  getVisibility,
  getTimeOfDay,
  getTimeString,
  getCurrentWeather,
  getWeatherName,
  setWeather,
  setTime,
  getNightEnemyTypes,
  isNight,
  getLightingColor,
  applyChainLightning,
} from './weather-system';
