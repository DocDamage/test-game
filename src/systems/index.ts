/**
 * Systems Index
 * 
 * Central export for all game systems.
 */

// Render systems
export { 
  spriteRenderSystem, 
  cleanupSprites, 
  registerEntitySprite,
  createPlaceholderTexture,
  shakeSprite,
  flashSpriteWhite,
} from './render/sprite-render';
export { cameraSystem, initCamera, resetCamera, shakeCamera } from './render/camera';

// Parallax Background System
export {
  PARALLAX_PRESETS,
  initParallaxSystem,
  loadParallax,
  updateParallax,
  clearCurrentParallax,
  getCurrentParallaxId,
  isParallaxLoaded,
  getAvailableParallaxPresets,
  addParallaxPreset,
  applyParallaxWeather,
  setParallaxTint,
  destroyParallaxSystem,
} from './render/parallax-system';
export type {
  ParallaxLayer,
  ParallaxConfig,
  ParallaxLayerConfig,
} from './render/parallax-system';
export { 
  animationSystem, 
  playAnimation, 
  stopAnimation, 
  createAnimation,
  addAnimation,
  setAnimationSpeed,
  onAnimationComplete,
  isAnimationPlaying,
  createDirectionalAnimations,
  createFrameRangeAnimation,
} from './render/animation';
export { 
  initParticleSystem,
  createParticleEmitter,
  particleSystem,
  createHitEffect,
  createFireEffect,
  createLevelUpEffect,
  createStatusEffectVisual,
  clearParticles,
  cleanupParticleSystem,
  getActiveParticleCount,
  getActiveEmitterCount,
} from './render/particles';

// Sprite registry and entity setup
export {
  loadHeroSpriteSheet,
  loadEnemySprite,
  loadNPCSpriteSheet,
  loadAllSprites,
  getHeroFrame,
  getHeroAnimationFrames,
  getEnemyFrame,
  getEnemyAnimationFrames,
  getHeroSpriteConfig,
  isSheetLoaded,
  isEnemyLoaded,
  clearAllSprites,
  getLoadingProgress,
  HERO_SPRITE_CONFIGS,
  type SpriteSheetConfig,
  type HeroSpriteConfig,
} from './render/sprite-registry';

export {
  setupHeroSprite,
  setupEnemySprite,
  setupNPCSprite,
  playHeroAnimation,
  playEnemyAnimation,
  setFacingDirection,
  setSpriteVisibility,
  setSpriteAlpha,
  setSpriteTint,
  flashSprite,
  createHeroEntity,
  createEnemyEntity,
  createNPCEntity,
} from './render/entity-sprites';

// Physics systems
export { movementSystem, playerMovementSystem } from './physics/movement';
export { collisionDetectionSystem, getCollisionRect, checkCollision, COLLISION_LAYERS } from './physics/collision';

// Combat systems
export { combatSystem, createHitbox, createMeleeHitbox, clearCombatData } from './combat/attack';
export { spellCastingSystem, castSpell, canCastSpell, getSpellCooldown, getSpellProgress } from './combat/spell-casting';
export type { SpellDef, SpellType, SpellEffectType } from './combat/spell-casting';

// Player & Enemy Combat
export {
  playerCombatSystem,
  canPlayerAttack,
  getCurrentComboStep,
  getComboProgress,
  resetCombo,
  initPlayerCombat,
  performRangedAttack,
  clearPlayerCombat,
} from './combat/player-combat';

export {
  enemyCombatSystem,
  setEnemyCombatConfig,
  clearEnemyCombat,
  isEnemyOnCooldown,
  isEnemyWindingUp,
  AttackPattern,
} from './combat/enemy-combat';

// Combat Feedback
export {
  combatFeedbackSystem,
  showDamageNumber,
  showHealNumber,
  triggerScreenShake,
  getScreenShakeOffset,
  triggerHitStop,
  isInHitStop,
  triggerFlash,
  getFlashOverlay,
  applyKnockback,
  createHitSpark,
  renderDamageNumbers,
  clearCombatFeedback,
  getDamageNumberCount,
} from './combat/combat-feedback';

// Status Effects
export {
  statusEffectsSystem,
  applyEffectFromHit,
  cleanseAllEffects,
  canAct,
  canMove,
  canCast,
  getActiveStatusEffects,
  clearStatusEffectSystem,
} from './combat/status-effects-system';

// Experience & Leveling
export {
  experienceSystem,
  addExperience,
  allocateStatPoint,
  getXPForLevel,
  getXPToNextLevel,
  getLevelProgress,
  getEntityLevel,
  getAvailablePoints,
  getTotalXP,
  consumeLevelUp,
  hasPendingLevelUp,
  initExperience,
  clearExperience,
  getExperienceSaveData,
  loadExperienceData,
  initExperienceSystem,
  getEnemyExperienceReward,
  getQuestExperienceReward,
  EXPERIENCE_TABLE,
  MAX_LEVEL,
} from './combat/experience-system';

// AI systems
export { enemyAISystem, initEnemyAI, setAIState, registerPatrolPath, AIState, BehaviorType } from './ai/enemy-ai';

// Swarm AI
export {
  swarmAISystem,
  initSwarmAI,
  spawnSwarm,
  clearSwarmAI,
} from './ai';

// World Systems
export {
  // Environmental Hazards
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
  
  // Procedural Dungeons
  RoomType,
  generateDungeon,
  getActiveDungeon,
  enterRoom,
  getRoom,
  clearRoom,
  getDungeonProgress,
  clearDungeon,
  
  // Weather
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
} from './world';

// Skill Tree
export {
  SkillType,
  SkillCategory,
  SkillTarget,
  ALL_SKILLS,
  initSkills,
  awardSkillPoints,
  getAvailableSkillPoints,
  canLearnSkill,
  learnSkill,
  useSkill,
  updateSkills,
  getSkillCooldown,
  isSkillUnlocked,
  getSkillRank,
  clearSkills,
} from './combat/skill-tree';

// Legendary Items
export {
  ItemRarity,
  ProcTrigger,
  LEGENDARY_ITEMS,
  equipLegendaryItem,
  unequipLegendaryItem,
  getEquippedLegendaries,
  getActiveSetBonuses,
  triggerProc,
  updateLegendaryItems,
  getLegendaryItem,
  generateLegendaryDrop,
  clearLegendaryItems,
} from './combat/legendary-items';

// Swarm Bestiary
export {
  EnemyCategory,
  initBestiary,
  registerKill,
  discoverEnemy,
  getBestiaryEntry,
  getDiscoveredEntries,
  getBestiaryProgress,
  checkCompletionRewards,
  getSwarmInfo,
  getAllSwarmTypes,
  getWeaknessBonus,
  clearBestiary,
} from './combat/swarm-bestiary';

// Agent Morale System
export {
  AgentEmotion,
  initAgentMorale,
  updateAgentMorale,
  onAgentDeath,
  applyIntimidation,
  getAgentEmotion,
  getAgentMoraleData,
  getSwarmPanicLevel,
  clearAgentMorale,
} from './ai/agent-morale';

// Corpse Explosion System
export {
  createCorpse,
  updateCorpses,
  detonateCorpse,
  castCorpseExplosion,
  burnCorpse,
  attemptReviveCorpse,
  getActiveCorpses,
  getCorpseCount,
  getNearestCorpse,
  autoBurnCorpses,
  getChainPreview,
  clearCorpses,
} from './combat/corpse-explosion';
export type {
  Corpse,
  ExplosionChain,
} from './combat/corpse-explosion';

// Hive Mind Boss System
export {
  type NeuralLink,
  type HiveMindBoss,
  initHiveMindBoss,
  createNeuralLink,
  updateHiveMinds,
  damageNeuralLink,
  onBossDamaged,
  getHiveMind,
  getNeuralLinks,
  clearHiveMinds,
} from './combat/hive-mind-boss';

// Swarm World Events
export {
  SwarmEventType,
  updateSwarmEvents,
  recordEventKill,
  getActiveEvents,
  forceStartEvent,
  clearSwarmEvents,
} from './world/swarm-events';

// Companion Agent Swarm
export {
  CompanionType,
  CompanionCommand,
  initCompanionSwarm,
  summonCompanion,
  updateCompanionSwarm,
  setGlobalCommand,
  setFormation,
  dismissAllCompanions,
  getCompanionCount,
  clearCompanionSwarms,
} from './combat/companion-swarm';

// Defense Placement
export {
  DefenseType,
  type DefenseItem,
  type DefenseBlueprint,
  initDefenseInventory,
  placeDefense,
  placeBlueprint,
  triggerAllDefenses,
  addDefenses,
  getDefenseInventory,
  getPlacedDefenses,
  getBlueprints,
  clearDefenses,
} from './combat/defense-placement';

// Agent Evolution
export {
  EvolutionTrait,
  initAgentEvolution,
  recordEncounterStart,
  recordAgentDamaged,
  recordAgentHitPlayer,
  recordSurvival,
  getAgentEvolution,
  getEvolutionDropBonus,
  getEvolvedAgents,
  clearEvolutionData,
} from './ai/agent-evolution';
export type {
  AgentEvolution,
} from './ai/agent-evolution';

// Sacrifice Mechanics
export {
  SacrificeType,
  type SacrificeTarget,
  updateEnemySacrifices,
  playerBloodSacrifice,
  calculateExecutionDamage,
  getExecutionMultiplier,
  findPriorityTargets,
} from './combat/sacrifice-mechanics';

// Performance Manager
export {
  PerformanceManager,
  SpatialGrid,
  LODManager,
  getPerformanceManager,
  initPerformanceManager,
  DEFAULT_PERFORMANCE_CONFIG,
} from './performance/performance-manager';
export type {
  QualityLevel,
  PerformanceConfig,
  PerformanceMetrics,
} from './performance/performance-manager';
