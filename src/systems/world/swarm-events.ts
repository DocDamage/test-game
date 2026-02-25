/**
 * Swarm World Events
 * 
 * Dynamic agent-based world events:
 * - "The Migration": Massive enemy columns crossing the map
 * - "Brood Awakening": All nests activate simultaneously
 * - "Blood Moon Rising": Night enemies swarm during day
 * - "Village Defense": Protect settlement from waves
 * - Agent groups have goals (food, migration, territory)
 */

import { GameWorld } from '../../core/ecs/world';
import { AI, AIState, setState } from '../../core/ecs/components/ai';
import { playUISound } from '../../audio';
import { triggerScreenShake } from '../combat/combat-feedback';
import { isNight } from './weather-system';

export const enum SwarmEventType {
  Migration = 0,      // Enemies moving across map
  BroodAwakening = 1, // All nests spawn
  BloodMoon = 2,      // Night enemies during day
  VillageDefense = 3, // Defend location
  PlagueSwarm = 4,    // Diseased enemies spread
  EliteHunt = 5,      // Rare elite spawns
  TreasureHunt = 6,   // Enemies guard loot
}

export interface SwarmEvent {
  id: number;
  type: SwarmEventType;
  name: string;
  description: string;
  
  // Timing
  startTime: number;
  duration: number;
  isActive: boolean;
  
  // Location
  centerX: number;
  centerY: number;
  radius: number;
  
  // Spawn data
  spawnGroups: SpawnGroup[];
  totalSpawned: number;
  maxSpawns: number;
  
  // Objectives
  objectives: EventObjective[];
  
  // Rewards
  rewardXP: number;
  rewardGold: number;
  rewardItems: string[];
}

export interface SpawnGroup {
  id: number;
  agentType: string;
  count: number;
  spawnRate: number; // per second
  lastSpawn: number;
  spawnPoints: { x: number; y: number }[];
  behavior: 'migrate' | 'defend' | 'hunt' | 'patrol';
  targetX?: number;
  targetY?: number;
}

export interface EventObjective {
  type: 'survive' | 'kill_count' | 'protect' | 'escort';
  target: number;
  current: number;
  completed: boolean;
}

// Active events
const activeEvents = new Map<number, SwarmEvent>();
let nextEventId = 1;

// Event scheduling
let lastEventTime = 0;
const minEventInterval = 300; // 5 minutes

// Configuration
const EVENT_CONFIG: Record<SwarmEventType, {
  name: string;
  description: string;
  minDuration: number;
  maxDuration: number;
  minAgents: number;
  maxAgents: number;
  rewardMultiplier: number;
}> = {
  [SwarmEventType.Migration]: {
    name: "The Great Migration",
    description: "A massive column of creatures is crossing the region",
    minDuration: 180,
    maxDuration: 300,
    minAgents: 50,
    maxAgents: 100,
    rewardMultiplier: 1.5,
  },
  [SwarmEventType.BroodAwakening]: {
    name: "Brood Awakening",
    description: "All monster nests have activated simultaneously",
    minDuration: 240,
    maxDuration: 360,
    minAgents: 80,
    maxAgents: 150,
    rewardMultiplier: 2.0,
  },
  [SwarmEventType.BloodMoon]: {
    name: "Blood Moon Rising",
    description: "Night creatures swarm during daylight",
    minDuration: 120,
    maxDuration: 180,
    minAgents: 40,
    maxAgents: 80,
    rewardMultiplier: 1.8,
  },
  [SwarmEventType.VillageDefense]: {
    name: "Village Under Siege",
    description: "Defend the settlement from waves of attackers",
    minDuration: 300,
    maxDuration: 600,
    minAgents: 100,
    maxAgents: 200,
    rewardMultiplier: 2.5,
  },
  [SwarmEventType.PlagueSwarm]: {
    name: "Plague Swarm",
    description: "Diseased creatures spread corruption",
    minDuration: 200,
    maxDuration: 400,
    minAgents: 60,
    maxAgents: 120,
    rewardMultiplier: 2.0,
  },
  [SwarmEventType.EliteHunt]: {
    name: "Elite Hunt",
    description: "Powerful rare creatures have appeared",
    minDuration: 60,
    maxDuration: 120,
    minAgents: 5,
    maxAgents: 15,
    rewardMultiplier: 3.0,
  },
  [SwarmEventType.TreasureHunt]: {
    name: "Treasure Guardians",
    description: "Valuable loot is guarded by fierce creatures",
    minDuration: 90,
    maxDuration: 180,
    minAgents: 20,
    maxAgents: 40,
    rewardMultiplier: 2.0,
  },
};

/**
 * Check and spawn random world events
 */
export function updateSwarmEvents(world: GameWorld, deltaTime: number): void {
  const now = performance.now() / 1000;

  // Try to start new event
  if (activeEvents.size === 0 && now - lastEventTime > minEventInterval) {
    if (Math.random() < 0.3 * deltaTime) { // 30% chance per second after cooldown
      attemptStartEvent(world);
    }
  }

  // Update active events
  for (const event of activeEvents.values()) {
    if (!event.isActive) continue;

    const age = now - event.startTime;

    // Spawn agents
    updateSpawnGroups(world, event, deltaTime);

    // Check objectives
    checkObjectives(event);

    // End event if duration exceeded
    if (age > event.duration) {
      endEvent(event, 'timeout');
    }

    // End if all objectives completed
    if (event.objectives.every(o => o.completed)) {
      endEvent(event, 'success');
    }
  }
}

/**
 * Attempt to start a new event
 */
function attemptStartEvent(_world: GameWorld): void {
  const now = performance.now() / 1000;
  
  // Select event type based on conditions
  let possibleEvents = [SwarmEventType.Migration, SwarmEventType.EliteHunt, SwarmEventType.TreasureHunt];
  
  if (isNight()) {
    possibleEvents.push(SwarmEventType.BloodMoon);
  }
  
  // Random selection
  const eventType = possibleEvents[Math.floor(Math.random() * possibleEvents.length)];
  const config = EVENT_CONFIG[eventType];

  // Create event
  const event: SwarmEvent = {
    id: nextEventId++,
    type: eventType,
    name: config.name,
    description: config.description,
    startTime: now,
    duration: config.minDuration + Math.random() * (config.maxDuration - config.minDuration),
    isActive: true,
    centerX: 0, // Would be based on player location
    centerY: 0,
    radius: 500,
    spawnGroups: createSpawnGroups(eventType, config),
    totalSpawned: 0,
    maxSpawns: config.minAgents + Math.floor(Math.random() * (config.maxAgents - config.minAgents)),
    objectives: createObjectives(eventType),
    rewardXP: 0,
    rewardGold: 0,
    rewardItems: [],
  };

  // Calculate rewards
  event.rewardXP = event.maxSpawns * 25 * config.rewardMultiplier;
  event.rewardGold = event.maxSpawns * 10 * config.rewardMultiplier;

  activeEvents.set(event.id, event);
  lastEventTime = now;

  // Announce event
  announceEvent(event);
}

/**
 * Create spawn groups for event
 */
function createSpawnGroups(eventType: SwarmEventType, config: typeof EVENT_CONFIG[SwarmEventType]): SpawnGroup[] {
  const groups: SpawnGroup[] = [];
  
  switch (eventType) {
    case SwarmEventType.Migration:
      // Create a column of migrating enemies
      for (let i = 0; i < 5; i++) {
        groups.push({
          id: i,
          agentType: ['wolf', 'bear', 'boar'][Math.floor(Math.random() * 3)],
          count: Math.floor(config.maxAgents / 5),
          spawnRate: 2,
          lastSpawn: 0,
          spawnPoints: [{ x: -500 + i * 200, y: -1000 }],
          behavior: 'migrate',
          targetX: -500 + i * 200,
          targetY: 1000,
        });
      }
      break;

    case SwarmEventType.BroodAwakening:
      // Multiple nests
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        groups.push({
          id: i,
          agentType: ['spider', 'insect', 'larva'][Math.floor(Math.random() * 3)],
          count: Math.floor(config.maxAgents / 8),
          spawnRate: 1.5,
          lastSpawn: 0,
          spawnPoints: [{ x: Math.cos(angle) * 400, y: Math.sin(angle) * 400 }],
          behavior: 'defend',
        });
      }
      break;

    case SwarmEventType.VillageDefense:
      // Waves from multiple directions
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        groups.push({
          id: i,
          agentType: ['goblin', 'orc', 'wolf'][Math.floor(Math.random() * 3)],
          count: Math.floor(config.maxAgents / 4),
          spawnRate: 3,
          lastSpawn: 0,
          spawnPoints: [{ x: Math.cos(angle) * 600, y: Math.sin(angle) * 600 }],
          behavior: 'hunt',
          targetX: 0,
          targetY: 0,
        });
      }
      break;

    default:
      // Single group
      groups.push({
        id: 0,
        agentType: 'generic',
        count: config.maxAgents,
        spawnRate: 1,
        lastSpawn: 0,
        spawnPoints: [{ x: 0, y: 0 }],
        behavior: 'patrol',
      });
  }

  return groups;
}

/**
 * Create objectives for event
 */
function createObjectives(eventType: SwarmEventType): EventObjective[] {
  switch (eventType) {
    case SwarmEventType.VillageDefense:
      return [
        { type: 'survive', target: 300, current: 0, completed: false },
        { type: 'kill_count', target: 50, current: 0, completed: false },
      ];
    case SwarmEventType.EliteHunt:
      return [
        { type: 'kill_count', target: 5, current: 0, completed: false },
      ];
    default:
      return [
        { type: 'kill_count', target: 20, current: 0, completed: false },
      ];
  }
}

/**
 * Update spawn groups
 */
function updateSpawnGroups(_world: GameWorld, event: SwarmEvent, _deltaTime: number): void {
  const now = performance.now() / 1000;

  for (const group of event.spawnGroups) {
    // Check spawn timer
    if (now - group.lastSpawn < 1 / group.spawnRate) continue;
    if (event.totalSpawned >= event.maxSpawns) continue;

    // Spawn agents
    const spawnCount = Math.min(3, group.count);
    for (let i = 0; i < spawnCount; i++) {
      // Would spawn actual entity here
      // const eid = spawnEntity(group.agentType, spawnPoint.x + randomOffset(), spawnPoint.y + randomOffset());
      
      // Apply behavior
      // if (eid) {
      //   applyAgentBehavior(eid, group);
      // }
      
      event.totalSpawned++;
      group.count--;
    }

    group.lastSpawn = now;
  }
}

/**
 * Apply behavior to spawned agent
 */
export function applyAgentBehavior(eid: number, group: SpawnGroup): void {
  switch (group.behavior) {
    case 'migrate':
      if (group.targetX !== undefined && group.targetY !== undefined) {
        // Set migration target
        AI.state[eid] = AIState.Patrol;
      }
      break;
    case 'hunt':
      setState(eid, AIState.Chase);
      break;
    case 'defend':
      setState(eid, AIState.Idle);
      break;
    case 'patrol':
      setState(eid, AIState.Patrol);
      break;
  }
}

/**
 * Check and update objectives
 */
function checkObjectives(event: SwarmEvent): void {
  for (const objective of event.objectives) {
    if (objective.completed) continue;

    switch (objective.type) {
      case 'survive':
        objective.current = performance.now() / 1000 - event.startTime;
        if (objective.current >= objective.target) {
          objective.completed = true;
        }
        break;
      // kill_count would be updated from combat system
    }
  }
}

/**
 * End an event
 */
function endEvent(event: SwarmEvent, reason: 'success' | 'timeout' | 'failed'): void {
  event.isActive = false;

  // Grant rewards if success
  if (reason === 'success') {
    grantRewards(event);
  }

  // Notify
  window.dispatchEvent(new CustomEvent('swarm_event:ended', {
    detail: { eventId: event.id, reason, rewards: reason === 'success' ? event : null }
  }));

  // Clean up after delay
  setTimeout(() => {
    activeEvents.delete(event.id);
  }, 5000);
}

/**
 * Grant event rewards
 */
function grantRewards(event: SwarmEvent): void {
  // Would add to player inventory
  window.dispatchEvent(new CustomEvent('swarm_event:rewards', {
    detail: {
      xp: event.rewardXP,
      gold: event.rewardGold,
      items: event.rewardItems,
    }
  }));
}

/**
 * Announce event start
 */
function announceEvent(event: SwarmEvent): void {
  playUISound('open');
  triggerScreenShake(0.3, 0.5);

  window.dispatchEvent(new CustomEvent('swarm_event:started', {
    detail: {
      id: event.id,
      name: event.name,
      description: event.description,
      duration: event.duration,
    }
  }));
}

/**
 * Record kill for objective tracking
 */
export function recordEventKill(eventId: number): void {
  const event = activeEvents.get(eventId);
  if (!event) return;

  for (const objective of event.objectives) {
    if (objective.type === 'kill_count' && !objective.completed) {
      objective.current++;
      if (objective.current >= objective.target) {
        objective.completed = true;
      }
    }
  }
}

/**
 * Get active events
 */
export function getActiveEvents(): SwarmEvent[] {
  return Array.from(activeEvents.values()).filter(e => e.isActive);
}

/**
 * Force start an event (for testing/debug)
 */
export function forceStartEvent(_eventType: SwarmEventType): SwarmEvent | null {
  // Would create and start event immediately
  return null;
}

/**
 * Clear all events
 */
export function clearSwarmEvents(): void {
  activeEvents.clear();
}
