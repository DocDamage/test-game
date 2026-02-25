/**
 * Quest System
 * 
 * Manages all quest-related functionality including tracking, completion,
 * and rewards. Supports multiple quest types with objective-based progression.
 */



// Quest types
export enum QuestType {
  Kill = 'kill',
  Collect = 'collect',
  Delivery = 'delivery',
  Escort = 'escort',
  Explore = 'explore',
  Talk = 'talk',
  Boss = 'boss',
}

// Quest states
export enum QuestState {
  Locked = 'locked',
  Available = 'available',
  Active = 'active',
  Completed = 'completed',
  TurnedIn = 'turned_in',
}

// Objective types
export enum ObjectiveType {
  Kill = 'kill',
  Collect = 'collect',
  Deliver = 'deliver',
  Escort = 'escort',
  Visit = 'visit',
  Talk = 'talk',
  Defeat = 'defeat',
}

// Quest rewards
export interface QuestRewards {
  experience: number;
  gold: number;
  items?: string[];
  spells?: string[];
  reputation?: Record<string, number>;
}

// Quest objective
export interface QuestObjective {
  id: string;
  description: string;
  type: ObjectiveType;
  target: string;
  required: number;
  current: number;
  optional?: boolean;
  locationId?: string;
}

// Quest definition
export interface Quest {
  id: string;
  name: string;
  description: string;
  type: QuestType;
  giver: string;
  prerequisites: string[];
  levelRequirement: number;
  objectives: QuestObjective[];
  rewards: QuestRewards;
  state: QuestState;
  progress: number;
  currentObjective: number;
  timeLimit?: number;
  isMainQuest?: boolean;
}

// Quest save data
export interface QuestSaveData {
  questId: string;
  state: QuestState;
  progress: number;
  currentObjective: number;
  objectives: Array<{
    id: string;
    current: number;
    completed: boolean;
  }>;
}

// Quest events
export interface QuestEvents {
  'quest-started': { questId: string; quest: Quest };
  'quest-updated': { questId: string; quest: Quest; objectiveId: string; progress: number };
  'quest-completed': { questId: string; quest: Quest };
  'quest-turned-in': { questId: string; quest: Quest; rewards: QuestRewards };
  'quest-abandoned': { questId: string; quest: Quest };
  'objective-complete': { questId: string; objectiveId: string; quest: Quest };
  'quest-available': { questId: string; quest: Quest };
}

// Event emitter type
 type EventCallback<T> = (data: T) => void;

class EventEmitter<T extends Record<string, any>> {
  private listeners: Map<keyof T, Set<EventCallback<T[keyof T]>>> = new Map();

  on<K extends keyof T>(event: K, callback: EventCallback<T[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback as EventCallback<T[keyof T]>);
    
    return () => this.off(event, callback);
  }

  off<K extends keyof T>(event: K, callback: EventCallback<T[K]>): void {
    this.listeners.get(event)?.delete(callback as EventCallback<T[keyof T]>);
  }

  emit<K extends keyof T>(event: K, data: T[K]): void {
    this.listeners.get(event)?.forEach(callback => callback(data));
  }

  removeAllListeners(): void {
    this.listeners.clear();
  }
}

// Quest registry
class QuestRegistry {
  private quests: Map<string, Quest> = new Map();

  register(quest: Quest): void {
    this.quests.set(quest.id, { ...quest });
  }

  registerMultiple(quests: Quest[]): void {
    quests.forEach(quest => this.register(quest));
  }

  get(questId: string): Quest | undefined {
    const quest = this.quests.get(questId);
    return quest ? { ...quest } : undefined;
  }

  getAll(): Quest[] {
    return Array.from(this.quests.values()).map(q => ({ ...q }));
  }

  getByType(type: QuestType): Quest[] {
    return this.getAll().filter(q => q.type === type);
  }

  getByGiver(npcId: string): Quest[] {
    return this.getAll().filter(q => q.giver === npcId);
  }

  clear(): void {
    this.quests.clear();
  }
}

// Quest manager
export class QuestManager {
  private registry: QuestRegistry;
  private activeQuests: Map<string, Quest> = new Map();
  private completedQuests: Map<string, Quest> = new Map();
  private turnedInQuests: Set<string> = new Set();
  private playerLevel: number = 1;
  private eventEmitter: EventEmitter<QuestEvents>;

  // Tracking
  private killTrackers: Map<string, Set<string>> = new Map();
  private talkedNPCs: Map<string, Set<string>> = new Map();
  private visitedLocations: Set<string> = new Set();

  constructor() {
    this.registry = new QuestRegistry();
    this.eventEmitter = new EventEmitter<QuestEvents>();
  }

  // Event handling
  on<K extends keyof QuestEvents>(event: K, callback: (data: QuestEvents[K]) => void): () => void {
    return this.eventEmitter.on(event, callback);
  }

  private emit<K extends keyof QuestEvents>(event: K, data: QuestEvents[K]): void {
    this.eventEmitter.emit(event, data);
  }

  // Registration
  registerQuests(quests: Quest[]): void {
    this.registry.registerMultiple(quests);
    this.updateQuestAvailability();
  }

  setPlayerLevel(level: number): void {
    this.playerLevel = level;
    this.updateQuestAvailability();
  }

  // Quest acceptance
  canAcceptQuest(questId: string): boolean {
    const quest = this.registry.get(questId);
    if (!quest) return false;
    if (this.activeQuests.has(questId)) return false;
    if (this.turnedInQuests.has(questId)) return false;
    if (this.playerLevel < quest.levelRequirement) return false;

    for (const prereq of quest.prerequisites) {
      if (!this.turnedInQuests.has(prereq)) return false;
    }

    return true;
  }

  acceptQuest(questId: string): boolean {
    if (!this.canAcceptQuest(questId)) return false;

    const quest = this.registry.get(questId);
    if (!quest) return false;

    const activeQuest: Quest = {
      ...quest,
      state: QuestState.Active,
      progress: 0,
      currentObjective: 0,
      objectives: quest.objectives.map(obj => ({ ...obj, current: 0 })),
    };

    this.activeQuests.set(questId, activeQuest);
    this.initializeQuestTrackers(activeQuest);
    this.emit('quest-started', { questId, quest: activeQuest });

    return true;
  }

  abandonQuest(questId: string): boolean {
    const quest = this.activeQuests.get(questId);
    if (!quest) return false;

    this.activeQuests.delete(questId);
    this.cleanupQuestTrackers(questId);
    this.emit('quest-abandoned', { questId, quest });

    return true;
  }

  // Progress tracking
  private initializeQuestTrackers(quest: Quest): void {
    for (const objective of quest.objectives) {
      if (objective.type === ObjectiveType.Kill || objective.type === ObjectiveType.Defeat) {
        if (!this.killTrackers.has(quest.id)) {
          this.killTrackers.set(quest.id, new Set());
        }
      } else if (objective.type === ObjectiveType.Talk) {
        if (!this.talkedNPCs.has(quest.id)) {
          this.talkedNPCs.set(quest.id, new Set());
        }
      }
    }
  }

  private cleanupQuestTrackers(questId: string): void {
    this.killTrackers.delete(questId);
    this.talkedNPCs.delete(questId);
  }

  updateQuest(questId: string, objectiveId: string, progressDelta: number = 1): boolean {
    const quest = this.activeQuests.get(questId);
    if (!quest) return false;

    const objective = quest.objectives.find(obj => obj.id === objectiveId);
    if (!objective) return false;
    if (objective.current >= objective.required) return false;

    objective.current = Math.min(objective.current + progressDelta, objective.required);

    // Calculate overall progress
    const totalRequired = quest.objectives.reduce((sum, obj) => sum + (obj.optional ? 0 : obj.required), 0);
    const totalCurrent = quest.objectives.reduce((sum, obj) => sum + (obj.optional ? 0 : Math.min(obj.current, obj.required)), 0);
    quest.progress = totalRequired > 0 ? Math.floor((totalCurrent / totalRequired) * 100) : 100;

    this.emit('quest-updated', { questId, quest, objectiveId, progress: objective.current });

    if (objective.current >= objective.required) {
      this.emit('objective-complete', { questId, objectiveId, quest });
      this.checkQuestCompletion(questId);
    }

    return true;
  }

  private checkQuestCompletion(questId: string): void {
    const quest = this.activeQuests.get(questId);
    if (!quest) return;

    const allComplete = quest.objectives.every(obj => obj.optional || obj.current >= obj.required);

    if (allComplete && quest.state !== QuestState.Completed) {
      quest.state = QuestState.Completed;
      this.emit('quest-completed', { questId, quest });
    }
  }

  completeQuest(questId: string): QuestRewards | null {
    const quest = this.activeQuests.get(questId);
    if (!quest || quest.state !== QuestState.Completed) return null;

    quest.state = QuestState.TurnedIn;
    this.activeQuests.delete(questId);
    this.completedQuests.set(questId, quest);
    this.turnedInQuests.add(questId);
    this.cleanupQuestTrackers(questId);

    this.emit('quest-turned-in', { questId, quest, rewards: quest.rewards });
    this.updateQuestAvailability();

    return quest.rewards;
  }

  // Event handlers
  onEnemyKilled(enemyType: string, enemyInstanceId: string): void {
    for (const [questId, quest] of this.activeQuests) {
      for (const objective of quest.objectives) {
        if ((objective.type === ObjectiveType.Kill || objective.type === ObjectiveType.Defeat) &&
            objective.target === enemyType) {
          const tracker = this.killTrackers.get(questId);
          if (tracker && !tracker.has(enemyInstanceId)) {
            tracker.add(enemyInstanceId);
            this.updateQuest(questId, objective.id, 1);
          }
        }
      }
    }
  }

  onItemCollected(itemId: string, quantity: number = 1): void {
    for (const [questId, quest] of this.activeQuests) {
      for (const objective of quest.objectives) {
        if (objective.type === ObjectiveType.Collect && objective.target === itemId) {
          this.updateQuest(questId, objective.id, quantity);
        }
      }
    }
  }

  onLocationVisited(locationId: string): void {
    if (this.visitedLocations.has(locationId)) return;
    this.visitedLocations.add(locationId);

    for (const [questId, quest] of this.activeQuests) {
      for (const objective of quest.objectives) {
        if (objective.type === ObjectiveType.Visit && objective.target === locationId) {
          this.updateQuest(questId, objective.id, 1);
        }
      }
    }
  }

  onNPCInteract(npcId: string): void {
    for (const [questId, quest] of this.activeQuests) {
      for (const objective of quest.objectives) {
        if (objective.type === ObjectiveType.Talk && objective.target === npcId) {
          const talkedSet = this.talkedNPCs.get(questId);
          if (talkedSet && !talkedSet.has(npcId)) {
            talkedSet.add(npcId);
            this.updateQuest(questId, objective.id, 1);
          }
        }
      }
    }
  }

  // Queries
  getActiveQuests(): Quest[] {
    return Array.from(this.activeQuests.values());
  }

  getActiveQuestById(questId: string): Quest | undefined {
    return this.activeQuests.get(questId);
  }

  getCompletedQuests(): Quest[] {
    return Array.from(this.completedQuests.values());
  }

  getAvailableQuests(): Quest[] {
    return this.registry.getAll().filter(quest => {
      if (this.activeQuests.has(quest.id)) return false;
      if (this.turnedInQuests.has(quest.id)) return false;
      return this.canAcceptQuest(quest.id);
    });
  }

  getQuestsForNPC(npcId: string): {
    available: Quest[];
    active: Quest[];
    canComplete: Quest[];
  } {
    const available: Quest[] = [];
    const active: Quest[] = [];
    const canComplete: Quest[] = [];

    for (const quest of this.activeQuests.values()) {
      if (quest.giver === npcId) {
        if (quest.state === QuestState.Completed) {
          canComplete.push(quest);
        } else {
          active.push(quest);
        }
      }
    }

    for (const quest of this.registry.getByGiver(npcId)) {
      if (this.canAcceptQuest(quest.id)) {
        available.push(quest);
      }
    }

    return { available, active, canComplete };
  }

  isQuestActive(questId: string): boolean {
    return this.activeQuests.has(questId);
  }

  isQuestTurnedIn(questId: string): boolean {
    return this.turnedInQuests.has(questId);
  }

  // Save/Load
  getSaveData(): QuestSaveData[] {
    const data: QuestSaveData[] = [];

    for (const [questId, quest] of this.activeQuests) {
      data.push({
        questId,
        state: quest.state,
        progress: quest.progress,
        currentObjective: quest.currentObjective,
        objectives: quest.objectives.map(obj => ({
          id: obj.id,
          current: obj.current,
          completed: obj.current >= obj.required,
        })),
      });
    }

    for (const [questId, quest] of this.completedQuests) {
      data.push({
        questId,
        state: quest.state,
        progress: quest.progress,
        currentObjective: quest.currentObjective,
        objectives: quest.objectives.map(obj => ({
          id: obj.id,
          current: obj.current,
          completed: obj.current >= obj.required,
        })),
      });
    }

    return data;
  }

  loadSaveData(data: QuestSaveData[]): void {
    this.activeQuests.clear();
    this.completedQuests.clear();
    this.turnedInQuests.clear();

    for (const saveData of data) {
      const questTemplate = this.registry.get(saveData.questId);
      if (!questTemplate) continue;

      const quest: Quest = {
        ...questTemplate,
        state: saveData.state,
        progress: saveData.progress,
        currentObjective: saveData.currentObjective,
        objectives: questTemplate.objectives.map((obj, index) => ({
          ...obj,
          current: saveData.objectives[index]?.current ?? 0,
        })),
      };

      if (saveData.state === QuestState.TurnedIn) {
        this.completedQuests.set(saveData.questId, quest);
        this.turnedInQuests.add(saveData.questId);
      } else if (saveData.state === QuestState.Active || saveData.state === QuestState.Completed) {
        this.activeQuests.set(saveData.questId, quest);
        this.initializeQuestTrackers(quest);
      }
    }
  }

  private updateQuestAvailability(): void {
    for (const quest of this.registry.getAll()) {
      if (quest.state === QuestState.Locked && this.canAcceptQuest(quest.id)) {
        this.emit('quest-available', { questId: quest.id, quest });
      }
    }
  }

  // Utility
  getQuestCompletionPercentage(): number {
    const total = this.registry.getAll().length;
    if (total === 0) return 0;
    return Math.floor((this.turnedInQuests.size / total) * 100);
  }

  reset(): void {
    this.activeQuests.clear();
    this.completedQuests.clear();
    this.turnedInQuests.clear();
    this.killTrackers.clear();
    this.talkedNPCs.clear();
    this.visitedLocations.clear();
  }

  destroy(): void {
    this.reset();
    this.registry.clear();
    this.eventEmitter.removeAllListeners();
  }
}

// Quest factory
export class QuestFactory {
  static createKillQuest(
    id: string,
    name: string,
    description: string,
    giver: string,
    enemyType: string,
    requiredKills: number,
    rewards: QuestRewards,
    options?: Partial<Quest>
  ): Quest {
    return {
      id,
      name,
      description,
      type: QuestType.Kill,
      giver,
      prerequisites: options?.prerequisites ?? [],
      levelRequirement: options?.levelRequirement ?? 1,
      objectives: [{
        id: `${id}_obj1`,
        description: `Defeat ${requiredKills} ${enemyType}`,
        type: ObjectiveType.Kill,
        target: enemyType,
        required: requiredKills,
        current: 0,
      }],
      rewards,
      state: QuestState.Available,
      progress: 0,
      currentObjective: 0,
      isMainQuest: options?.isMainQuest ?? false,
      ...options,
    };
  }

  static createCollectQuest(
    id: string,
    name: string,
    description: string,
    giver: string,
    itemId: string,
    requiredAmount: number,
    rewards: QuestRewards,
    options?: Partial<Quest>
  ): Quest {
    return {
      id,
      name,
      description,
      type: QuestType.Collect,
      giver,
      prerequisites: options?.prerequisites ?? [],
      levelRequirement: options?.levelRequirement ?? 1,
      objectives: [{
        id: `${id}_obj1`,
        description: `Collect ${requiredAmount} ${itemId}`,
        type: ObjectiveType.Collect,
        target: itemId,
        required: requiredAmount,
        current: 0,
      }],
      rewards,
      state: QuestState.Available,
      progress: 0,
      currentObjective: 0,
      isMainQuest: options?.isMainQuest ?? false,
      ...options,
    };
  }

  static createDeliveryQuest(
    id: string,
    name: string,
    description: string,
    giver: string,
    recipient: string,
    itemId: string,
    rewards: QuestRewards,
    options?: Partial<Quest>
  ): Quest {
    return {
      id,
      name,
      description,
      type: QuestType.Delivery,
      giver,
      prerequisites: options?.prerequisites ?? [],
      levelRequirement: options?.levelRequirement ?? 1,
      objectives: [{
        id: `${id}_obj1`,
        description: `Deliver ${itemId} to ${recipient}`,
        type: ObjectiveType.Deliver,
        target: itemId,
        required: 1,
        current: 0,
      }],
      rewards,
      state: QuestState.Available,
      progress: 0,
      currentObjective: 0,
      isMainQuest: options?.isMainQuest ?? false,
      ...options,
    };
  }

  static createTalkQuest(
    id: string,
    name: string,
    description: string,
    giver: string,
    targetNPC: string,
    rewards: QuestRewards,
    options?: Partial<Quest>
  ): Quest {
    return {
      id,
      name,
      description,
      type: QuestType.Talk,
      giver,
      prerequisites: options?.prerequisites ?? [],
      levelRequirement: options?.levelRequirement ?? 1,
      objectives: [{
        id: `${id}_obj1`,
        description: `Speak with ${targetNPC}`,
        type: ObjectiveType.Talk,
        target: targetNPC,
        required: 1,
        current: 0,
      }],
      rewards,
      state: QuestState.Available,
      progress: 0,
      currentObjective: 0,
      isMainQuest: options?.isMainQuest ?? false,
      ...options,
    };
  }

  static createExploreQuest(
    id: string,
    name: string,
    description: string,
    giver: string,
    locationId: string,
    rewards: QuestRewards,
    options?: Partial<Quest>
  ): Quest {
    return {
      id,
      name,
      description,
      type: QuestType.Explore,
      giver,
      prerequisites: options?.prerequisites ?? [],
      levelRequirement: options?.levelRequirement ?? 1,
      objectives: [{
        id: `${id}_obj1`,
        description: `Explore ${locationId}`,
        type: ObjectiveType.Visit,
        target: locationId,
        required: 1,
        current: 0,
      }],
      rewards,
      state: QuestState.Available,
      progress: 0,
      currentObjective: 0,
      isMainQuest: options?.isMainQuest ?? false,
      ...options,
    };
  }

  static createBossQuest(
    id: string,
    name: string,
    description: string,
    giver: string,
    bossId: string,
    rewards: QuestRewards,
    options?: Partial<Quest>
  ): Quest {
    return {
      id,
      name,
      description,
      type: QuestType.Boss,
      giver,
      prerequisites: options?.prerequisites ?? [],
      levelRequirement: options?.levelRequirement ?? 1,
      objectives: [{
        id: `${id}_obj1`,
        description: `Defeat ${bossId}`,
        type: ObjectiveType.Defeat,
        target: bossId,
        required: 1,
        current: 0,
      }],
      rewards,
      state: QuestState.Available,
      progress: 0,
      currentObjective: 0,
      isMainQuest: options?.isMainQuest ?? true,
      ...options,
    };
  }
}

// Singleton
let questManagerInstance: QuestManager | null = null;

export function getQuestManager(): QuestManager {
  if (!questManagerInstance) {
    questManagerInstance = new QuestManager();
  }
  return questManagerInstance;
}

export function createQuestManager(): QuestManager {
  return new QuestManager();
}
