/**
 * Party System
 * 
 * Manages the hero party with up to 8 characters.
 * Supports switching active hero, shared inventory, individual XP/levels.
 */

import { GameWorld } from './ecs/world';
import { Health } from './ecs/components/health';
import { Mana } from './ecs/components/mana';
import { Position } from './ecs/components/position';
import { HeroId } from '../data/heroes';
import { addExperience, getEntityLevel, initExperience, getExperienceSaveData, loadExperienceData } from '../systems/combat/experience-system';

// Party member data
export interface PartyMember {
  heroId: HeroId;
  name: string;
  level: number;
  currentHP: number;
  maxHP: number;
  currentMP: number;
  maxMP: number;
  isActive: boolean;
  isUnlocked: boolean;
  position: { x: number; y: number };
  // Experience data stored separately
}

// Party state
interface PartyState {
  members: Map<HeroId, PartyMember>;
  activeHeroId: HeroId;
  maxPartySize: number;
}

const partyState: PartyState = {
  members: new Map(),
  activeHeroId: HeroId.Kael,
  maxPartySize: 8,
};

// Hero entity IDs (stored when heroes are spawned)
const heroEntityIds = new Map<HeroId, number>();

// Starting heroes (others unlock through story)
const STARTING_HEROES: HeroId[] = [HeroId.Kael];

// Hero unlock requirements
const HERO_UNLOCKS: Partial<Record<HeroId, { quest?: string; area?: string; level?: number }>> = {
  [HeroId.Lira]: { area: 'tidal_village' },
  [HeroId.Finn]: { area: 'heartwood_grove' },
  [HeroId.Sylas]: { area: 'shadow_haven' },
  [HeroId.Elara]: { area: 'sky_haven' },
  [HeroId.Thorne]: { area: 'stormspire' },
  [HeroId.Mira]: { area: 'luminara' },
  [HeroId.Draven]: { quest: 'spirit_shard_quest' },
};

/**
 * Initialize party system
 */
export function initPartySystem(world: GameWorld): void {
  partyState.members.clear();
  heroEntityIds.clear();

  // Create starting heroes
  for (const heroId of STARTING_HEROES) {
    createPartyMember(world, heroId, true);
  }

  // Create locked hero slots
  for (let i = 0; i < 8; i++) {
    const heroId = i as unknown as HeroId;
    if (!partyState.members.has(heroId)) {
      createPartyMember(world, heroId, false);
    }
  }

  console.log('Party system initialized with', partyState.members.size, 'heroes');
}

/**
 * Create a party member
 */
function createPartyMember(world: GameWorld, heroId: HeroId, isUnlocked: boolean): void {
  const { spawnPlayerEntity } = require('../maps/entity-spawner');
  const { getHero } = require('../data/heroes');

  const heroData = getHero(heroId);
  if (!heroData) return;

  // Spawn entity (initially inactive for locked heroes)
  let entityId = 0;
  if (isUnlocked) {
    entityId = spawnPlayerEntity(world, heroId, 0, 0);
    heroEntityIds.set(heroId, entityId);
    initExperience(entityId);
  }

  const member: PartyMember = {
    heroId,
    name: heroData.name,
    level: 1,
    currentHP: heroData.baseStats.vitality * 10,
    maxHP: heroData.baseStats.vitality * 10,
    currentMP: heroData.baseStats.wisdom * 5,
    maxMP: heroData.baseStats.wisdom * 5,
    isActive: heroId === partyState.activeHeroId,
    isUnlocked,
    position: { x: 0, y: 0 },
  };

  partyState.members.set(heroId, member);
}

/**
 * Switch to a different hero
 */
export function switchHero(_world: GameWorld, heroId: HeroId): boolean {
  const member = partyState.members.get(heroId);
  if (!member || !member.isUnlocked) {
    console.warn(`Hero ${heroId} is not available`);
    return false;
  }

  const currentEntityId = heroEntityIds.get(partyState.activeHeroId);
  const newEntityId = heroEntityIds.get(heroId);

  if (!newEntityId) {
    console.warn(`Hero ${heroId} entity not found`);
    return false;
  }

  // Save current hero position
  if (currentEntityId) {
    const currentMember = partyState.members.get(partyState.activeHeroId)!;
    currentMember.position = {
      x: Position.x[currentEntityId],
      y: Position.y[currentEntityId],
    };
    currentMember.isActive = false;
    currentMember.currentHP = Health.current[currentEntityId];
    currentMember.currentMP = Mana.current[currentEntityId];

    // Hide current hero
    const { setSpriteVisibility } = require('../systems/render/entity-sprites');
    setSpriteVisibility(currentEntityId, false);
  }

  // Position new hero at current hero's location
  if (currentEntityId) {
    Position.x[newEntityId] = Position.x[currentEntityId];
    Position.y[newEntityId] = Position.y[currentEntityId];
  }

  // Show new hero
  const { setSpriteVisibility } = require('../systems/render/entity-sprites');
  setSpriteVisibility(newEntityId, true);

  // Update party state
  partyState.activeHeroId = heroId;
  member.isActive = true;

  // Update player entity reference
  const { setPlayerEntity } = require('../maps/area-manager');
  setPlayerEntity(newEntityId);

  // Dispatch event
  window.dispatchEvent(new CustomEvent('party:switch', {
    detail: { from: partyState.activeHeroId, to: heroId }
  }));

  playSwitchSound();
  return true;
}

/**
 * Unlock a hero
 */
export function unlockHero(world: GameWorld, heroId: HeroId): boolean {
  const member = partyState.members.get(heroId);
  if (!member || member.isUnlocked) return false;

  const { spawnPlayerEntity } = require('../maps/entity-spawner');

  // Spawn the hero entity
  const entityId = spawnPlayerEntity(world, heroId, 0, 0);
  heroEntityIds.set(heroId, entityId);
  initExperience(entityId);

  member.isUnlocked = true;

  // Position at current hero
  const currentEntityId = heroEntityIds.get(partyState.activeHeroId);
  if (currentEntityId) {
    Position.x[entityId] = Position.x[currentEntityId];
    Position.y[entityId] = Position.y[currentEntityId];
  }

  // Hide initially
  const { setSpriteVisibility } = require('../systems/render/entity-sprites');
  setSpriteVisibility(entityId, false);

  window.dispatchEvent(new CustomEvent('party:unlock', {
    detail: { heroId, name: member.name }
  }));

  return true;
}

/**
 * Check if hero can be unlocked
 */
export function canUnlockHero(heroId: HeroId, currentArea: string, completedQuests: string[], playerLevel: number): boolean {
  const requirements = HERO_UNLOCKS[heroId];
  if (!requirements) return true; // No requirements

  if (requirements.area && !currentArea.includes(requirements.area)) {
    return false;
  }

  if (requirements.quest && !completedQuests.includes(requirements.quest)) {
    return false;
  }

  if (requirements.level && playerLevel < requirements.level) {
    return false;
  }

  return true;
}

/**
 * Try to auto-unlock heroes based on progress
 */
export function checkHeroUnlocks(_world: GameWorld, currentArea: string, completedQuests: string[]): HeroId[] {
  const unlocked: HeroId[] = [];
  const playerLevel = getEntityLevel(getActiveHeroEntityId());

  for (let i = 0; i < 8; i++) {
    const heroId = i as unknown as HeroId;
    const member = partyState.members.get(heroId);
    
    if (member && !member.isUnlocked && canUnlockHero(heroId, currentArea, completedQuests, playerLevel)) {
      unlockHero(_world, heroId as HeroId);
      unlocked.push(heroId as HeroId);
    }
  }

  return unlocked;
}

/**
 * Get active hero entity ID
 */
export function getActiveHeroEntityId(): number {
  return heroEntityIds.get(partyState.activeHeroId) || 0;
}

/**
 * Get active hero ID
 */
export function getActiveHeroId(): HeroId {
  return partyState.activeHeroId;
}

/**
 * Get party member info
 */
export function getPartyMember(heroId: HeroId): PartyMember | undefined {
  return partyState.members.get(heroId);
}

/**
 * Get all party members
 */
export function getAllPartyMembers(): PartyMember[] {
  return Array.from(partyState.members.values());
}

/**
 * Get unlocked party members
 */
export function getUnlockedMembers(): PartyMember[] {
  return Array.from(partyState.members.values()).filter(m => m.isUnlocked);
}

/**
 * Add experience to all party members
 */
export function addPartyExperience(_world: GameWorld, amount: number): void {
  // Main hero gets full XP
  const activeEntityId = getActiveHeroEntityId();
  if (activeEntityId) {
    addExperience(activeEntityId, amount);
  }

  // Other unlocked heroes get 50% XP
  for (const [heroId, entityId] of heroEntityIds.entries()) {
    if (heroId !== partyState.activeHeroId && entityId) {
      addExperience(entityId, Math.floor(amount * 0.5));
    }
  }

  // Update stored levels
  for (const [heroId, entityId] of heroEntityIds.entries()) {
    if (entityId) {
      const member = partyState.members.get(heroId);
      if (member) {
        member.level = getEntityLevel(entityId);
      }
    }
  }
}

/**
 * Heal all party members (resting at inn)
 */
export function healAllPartyMembers(): void {
  for (const [heroId, entityId] of heroEntityIds.entries()) {
    if (entityId) {
      Health.current[entityId] = Health.max[entityId];
      Mana.current[entityId] = Mana.max[entityId];
    }

    const member = partyState.members.get(heroId);
    if (member) {
      member.currentHP = member.maxHP;
      member.currentMP = member.maxMP;
    }
  }
}

/**
 * Check if any party member is alive
 */
export function isAnyPartyMemberAlive(): boolean {
  for (const [, entityId] of heroEntityIds.entries()) {
    if (entityId && Health.current[entityId] > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Get party average level
 */
export function getPartyAverageLevel(): number {
  const unlocked = getUnlockedMembers();
  if (unlocked.length === 0) return 1;

  const totalLevel = unlocked.reduce((sum, m) => sum + m.level, 0);
  return Math.floor(totalLevel / unlocked.length);
}

/**
 * Save party data
 */
export function getPartySaveData(): {
  members: Array<{ heroId: HeroId; isUnlocked: boolean; position: { x: number; y: number }; experience: any }>;
  activeHeroId: HeroId;
} {
  return {
    members: Array.from(partyState.members.entries()).map(([heroId, member]) => ({
      heroId,
      isUnlocked: member.isUnlocked,
      position: member.position,
      experience: heroEntityIds.has(heroId) ? getExperienceSaveData(heroEntityIds.get(heroId)!) : null,
    })),
    activeHeroId: partyState.activeHeroId,
  };
}

/**
 * Load party data
 */
export function loadPartySaveData(
  _world: GameWorld,
  data: {
    members: Array<{ heroId: HeroId; isUnlocked: boolean; position: { x: number; y: number }; experience: any }>;
    activeHeroId: HeroId;
  }
): void {
  partyState.activeHeroId = data.activeHeroId;

  for (const memberData of data.members) {
    const member = partyState.members.get(memberData.heroId);
    if (member) {
      member.isUnlocked = memberData.isUnlocked;
      member.position = memberData.position;

      if (member.isUnlocked && memberData.experience) {
        const entityId = heroEntityIds.get(memberData.heroId);
        if (entityId) {
          loadExperienceData(entityId, memberData.experience);
          member.level = getEntityLevel(entityId);
        }
      }
    }
  }
}

/**
 * Play hero switch sound
 */
function playSwitchSound(): void {
  const { playUISound } = require('../audio');
  playUISound('confirm');
}

/**
 * Get hero element affinity
 */
export function getHeroElement(heroId: HeroId): string {
  const elements: string[] = [
    'fire',      // Kael
    'water',     // Lira
    'earth',     // Finn
    'shadow',    // Sylas
    'air',       // Elara
    'lightning', // Thorne
    'light',     // Mira
    'spirit',    // Draven
  ];
  return elements[Number(heroId)] || 'neutral';
}
