/**
 * Quests Module
 * 
 * Central export for all quest functionality.
 */

// Quest System
export {
  QuestManager,
  QuestFactory,
  QuestType,
  QuestState,
  ObjectiveType,
  getQuestManager,
  createQuestManager,
  type Quest,
  type QuestRewards,
  type QuestObjective,
  type QuestSaveData,
  type QuestEvents,
} from './quest-system';

// Quest Data
export { QUESTS } from '../data/quests';
