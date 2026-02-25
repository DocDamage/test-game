/**
 * Combat Systems Index
 * 
 * Central export for all combat-related systems.
 */

// Core combat
export {
  combatSystem,
  calculateDamage,
  applyDamage,
  createHitbox,
  createMeleeHitbox,
  clearCombatData,
} from './attack';

// Player combat
export {
  playerCombatSystem,
  canPlayerAttack,
  getCurrentComboStep,
  getComboProgress,
  resetCombo,
  initPlayerCombat,
  performRangedAttack,
  clearPlayerCombat,
} from './player-combat';

// Enemy combat
export {
  enemyCombatSystem,
  setEnemyCombatConfig,
  clearEnemyCombat,
  isEnemyOnCooldown,
  isEnemyWindingUp,
  AttackPattern,
} from './enemy-combat';

// Combat feedback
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
} from './combat-feedback';

// Spell casting
export {
  castSpell,
  getSpellCooldown,
  canCastSpell,
  createProjectile,
  createAreaEffect,
  SpellType,
  SpellEffectType,
} from './spell-casting';

export type {
  SpellDef,
  SpellEffect,
} from './spell-casting';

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
} from './status-effects-system';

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
} from './experience-system';

// Boss System
export {
  bossSystem,
  initBoss,
  isBoss,
  getBossPhase,
  getBossHealthPercent,
  applyWeaknessBonus,
  clearBossSystem,
  getActiveBossCount,
  BossPhase,
  BossAttackPattern,
  BOSS_CONFIGS,
} from './boss-system';

// Equipment Upgrades
export {
  upgradeEquipment,
  getUpgradeCost,
  getUpgradeInfo,
  getTotalUpgradeBonuses,
  getSuccessRateColor,
  getUpgradeSaveData,
  loadUpgradeData,
  clearUpgradeData,
  getUpgradeSuffix,
  MAX_UPGRADE_LEVEL,
} from './equipment-upgrades';

export type {
  UpgradeCost,
} from './equipment-upgrades';

// Skill Tree System
export {
  SkillType,
  SkillCategory,
  SkillTarget,
  COMBAT_SKILLS,
  MAGIC_SKILLS,
  DEFENSE_SKILLS,
  UTILITY_SKILLS,
  ALL_SKILLS,
  initSkills,
  awardSkillPoints,
  getAvailableSkillPoints,
  canLearnSkill,
  learnSkill,
  useSkill,
  updateSkills,
  getSkillNode,
  getPlayerSkills,
  getSkillCooldown,
  isSkillUnlocked,
  getSkillRank,
  clearSkills,
  getSkillSaveData,
  loadSkillData,
} from './skill-tree';

export type {
  Skill,
  SkillNode,
} from './skill-tree';

// Legendary Items
export {
  ItemRarity,
  ProcTrigger,
  LEGENDARY_ITEMS,
  ITEM_SETS,
  equipLegendaryItem,
  unequipLegendaryItem,
  getEquippedLegendaries,
  getActiveSetBonuses,
  triggerProc,
  updateLegendaryItems,
  getLegendaryItem,
  generateLegendaryDrop,
  clearLegendaryItems,
} from './legendary-items';

export type {
  LegendaryEffect,
  SetBonus,
  LegendaryItem,
} from './legendary-items';

// Swarm Bestiary
export {
  EnemyCategory,
  initBestiary,
  registerKill,
  discoverEnemy,
  getBestiaryEntry,
  getDiscoveredEntries,
  getEntriesByCategory,
  getBestiaryProgress,
  checkCompletionRewards,
  getSwarmInfo,
  getAllSwarmTypes,
  getSwarmsForSpawn,
  getWeaknessBonus,
  clearBestiary,
  getBestiarySaveData,
  loadBestiaryData,
} from './swarm-bestiary';

export type {
  SwarmEntry,
  BestiaryProgress,
} from './swarm-bestiary';
