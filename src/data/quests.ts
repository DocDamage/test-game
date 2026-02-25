/**
 * Quest Data
 * 
 * Contains all quest definitions for the game.
 */

import { Quest, QuestFactory, QuestRewards } from '../quests';

// Sample rewards
const smallReward: QuestRewards = { experience: 50, gold: 25 };
const mediumReward: QuestRewards = { experience: 150, gold: 75, items: ['health_potion'] };
const largeReward: QuestRewards = { experience: 500, gold: 200, items: ['steel_longsword', 'elixir'] };
// const bossReward: QuestRewards = { experience: 1000, gold: 500, items: ['dragon_scale_armor'], spells: ['fireball'] };

// All quests
export const QUESTS: Quest[] = [
  // Goblin Menace - Kill quest
  QuestFactory.createKillQuest(
    'goblin_menace',
    'Goblin Menace',
    'Goblins have been attacking travelers on the forest road. Defeat 5 goblins to make the area safer.',
    'elder_rowan',
    'goblin',
    5,
    mediumReward,
    { levelRequirement: 1, isMainQuest: false }
  ),

  // Lost Amulet - Boss quest
  QuestFactory.createBossQuest(
    'lost_amulet',
    'The Lost Amulet',
    'The Elder\'s amulet was stolen by the Cave Troll. Defeat the troll and retrieve it.',
    'elder_rowan',
    'cave_troll',
    { experience: 300, gold: 150, items: ['ancient_amulet'] },
    { levelRequirement: 3, prerequisites: ['goblin_menace'] }
  ),

  // Herb Gathering - Collect quest
  QuestFactory.createCollectQuest(
    'herb_gathering',
    'Herb Gathering',
    'The village healer needs 10 green herbs for her potions.',
    'villager_mira',
    'green_herb',
    10,
    smallReward,
    { levelRequirement: 1 }
  ),

  // Delivery for Thorne - Delivery quest
  QuestFactory.createDeliveryQuest(
    'delivery_thorne',
    'Delivery for Thorne',
    'Take this package to Shopkeeper Thorne in the castle town.',
    'villager_mira',
    'shopkeeper_thorne',
    'delivery_package',
    { experience: 75, gold: 50, reputation: { thorne: 10 } },
    { levelRequirement: 1 }
  ),

  // Forest Investigation - Explore quest
  QuestFactory.createExploreQuest(
    'forest_investigation',
    'Forest Investigation',
    'Investigate the strange occurrences in the Whispering Woods.',
    'elder_rowan',
    'whispering_woods_depths',
    mediumReward,
    { levelRequirement: 2, isMainQuest: true }
  ),

  // Wolf Hunter - Kill quest
  QuestFactory.createKillQuest(
    'wolf_hunter',
    'Wolf Hunter',
    'The wolf pack has grown too bold. Thin their numbers by defeating 3 wolves.',
    'shopkeeper_thorne',
    'wolf',
    3,
    smallReward,
    { levelRequirement: 2 }
  ),

  // Secret of the Ruins - Talk quest
  QuestFactory.createTalkQuest(
    'secret_ruins',
    'Secret of the Ruins',
    'Speak with the Hermit in the Whispering Woods about the ancient ruins.',
    'elder_rowan',
    'hermit',
    { experience: 100, gold: 0, spells: ['spark'] },
    { levelRequirement: 2, prerequisites: ['forest_investigation'] }
  ),

  // The Missing Merchant - Boss quest
  QuestFactory.createBossQuest(
    'missing_merchant',
    'The Missing Merchant',
    'A merchant has gone missing near the goblin camp. Defeat the Goblin King to rescue him.',
    'shopkeeper_thorne',
    'goblin_king',
    largeReward,
    { levelRequirement: 5, prerequisites: ['goblin_menace', 'wolf_hunter'], isMainQuest: true }
  ),

  // ============================================
  // MAIN STORY QUESTS (3)
  // ============================================

  // The Shattered Path - Collect quest (Main Story)
  QuestFactory.createCollectQuest(
    'the_shattered_path',
    'The Shattered Path',
    'Ancient shards of power have scattered across the realm. Collect 7 shard fragments to piece together the path to Vortheon\'s lair.',
    'archivist_vega',
    'shard_fragment',
    7,
    { experience: 800, gold: 300, items: ['shard_compass'] },
    { levelRequirement: 8, prerequisites: ['missing_merchant'], isMainQuest: true }
  ),

  // Vortheon's Legacy - Talk/Investigation quest (Main Story)
  QuestFactory.createTalkQuest(
    'vortheons_legacy',
    'Vortheon\'s Legacy',
    'Seek out the Elder Sage in the mountain sanctuary to learn the dark history of Vortheon and his forbidden magic.',
    'archivist_vega',
    'elder_sage',
    { experience: 600, gold: 200, spells: ['arcane_ward'] },
    { levelRequirement: 10, prerequisites: ['the_shattered_path'], isMainQuest: true }
  ),

  // The Final Confrontation - Boss quest (Main Story)
  QuestFactory.createBossQuest(
    'the_final_confrontation',
    'The Final Confrontation',
    'The time has come. Face Vortheon in his obsidian citadel and end his reign of terror forever.',
    'elder_sage',
    'vortheon',
    { experience: 5000, gold: 2000, items: ['vortheons_bane', 'crown_of_victory'], spells: ['meteor_storm'] },
    { levelRequirement: 15, prerequisites: ['vortheons_legacy', 'dragons_hoard'], isMainQuest: true }
  ),

  // ============================================
  // SIDE QUESTS - KILL (3)
  // ============================================

  // Pest Control - Kill quest
  QuestFactory.createKillQuest(
    'pest_control',
    'Pest Control',
    'The fields are overrun with slimes that are devouring the crops. Eliminate 10 slimes to protect the harvest.',
    'farmer_bramble',
    'slime',
    10,
    { experience: 80, gold: 40, items: ['slime_jar'] },
    { levelRequirement: 1 }
  ),

  // Wolf Pack Alpha - Kill quest
  QuestFactory.createKillQuest(
    'wolf_pack_alpha',
    'Wolf Pack Alpha',
    'A dire wolf has been leading attacks on the outlying farms. Slay the beast to disperse its pack.',
    'hunter_garrick',
    'dire_wolf',
    1,
    { experience: 200, gold: 100, items: ['dire_wolf_pelt'] },
    { levelRequirement: 4, prerequisites: ['wolf_hunter'] }
  ),

  // The Nesting Horror - Kill quest
  QuestFactory.createKillQuest(
    'the_nesting_horror',
    'The Nesting Horror',
    'A giant spider queen has established a nest in the abandoned silver mine. Destroy her before the infestation spreads.',
    'mining_foreman_dolgan',
    'giant_spider_queen',
    1,
    { experience: 400, gold: 200, items: ['spider_silk_robe', 'antidote_vial'] },
    { levelRequirement: 6 }
  ),

  // ============================================
  // SIDE QUESTS - COLLECT (3)
  // ============================================

  // Rare Herbs - Collect quest
  QuestFactory.createCollectQuest(
    'rare_herbs',
    'Rare Herbs',
    'The royal alchemist seeks 5 moonpetals for a potion of great importance. They only bloom under the full moon in the enchanted grove.',
    'royal_alchemist_sylas',
    'moonpetal',
    5,
    { experience: 250, gold: 150, items: ['potion_of_clarity'] },
    { levelRequirement: 4 }
  ),

  // Ancient Relics - Collect quest
  QuestFactory.createCollectQuest(
    'ancient_relics',
    'Ancient Relics',
    'The Archaeological Society needs 3 stone tablets from the old ruins for translation. Handle them with care.',
    'scholar_elara',
    'stone_tablet',
    3,
    { experience: 300, gold: 180, reputation: { scholars: 15 } },
    { levelRequirement: 5, prerequisites: ['forest_investigation'] }
  ),

  // Crystal Harvest - Collect quest
  QuestFactory.createCollectQuest(
    'crystal_harvest',
    'Crystal Harvest',
    'The mage academy requires 10 magic crystals for their research. The crystals can be found in the crystal caves to the north.',
    'mage_apprentice_lira',
    'magic_crystal',
    10,
    { experience: 350, gold: 200, items: ['mana_crystal'], spells: ['crystal_shards'] },
    { levelRequirement: 6 }
  ),

  // ============================================
  // SIDE QUESTS - DELIVERY (2)
  // ============================================

  // Urgent Message - Delivery quest
  QuestFactory.createDeliveryQuest(
    'urgent_message',
    'Urgent Message',
    'A coded message must reach Captain Aldric in Riverwatch immediately. Do not open it - the contents are for military eyes only.',
    'commander_ironheart',
    'captain_aldric',
    'sealed_message',
    { experience: 150, gold: 100, reputation: { riverwatch_guard: 10 } },
    { levelRequirement: 3 }
  ),

  // Precious Cargo - Delivery quest
  QuestFactory.createDeliveryQuest(
    'precious_cargo',
    'Precious Cargo',
    'Deliver this fragile ancient vase to the museum curator in the capital. It is irreplaceable - avoid combat at all costs!',
    'antiquities_dealer_marco',
    'museum_curator_ysabel',
    'fragile_vase',
    { experience: 200, gold: 300, items: ['curators_token'] },
    { levelRequirement: 5 }
  ),

  // ============================================
  // SIDE QUESTS - EXPLORE (2)
  // ============================================

  // The Hidden Grove - Explore quest
  QuestFactory.createExploreQuest(
    'the_hidden_grove',
    'The Hidden Grove',
    'Legends speak of a secret forest area where the oldest trees whisper secrets of the world. Find this mystical place.',
    'druid_circle_keeper',
    'mystic_grove_heart',
    { experience: 400, gold: 150, items: ['druidic_blessing_charm'], spells: ['natures_embrace'] },
    { levelRequirement: 6, prerequisites: ['forest_investigation'] }
  ),

  // Lost Ruins - Explore quest
  QuestFactory.createExploreQuest(
    'lost_ruins',
    'Lost Ruins',
    'An ancient temple has been discovered deep in the jungle. Be the first to set foot in its halls in a thousand years.',
    'explorer_barnaby',
    'ancient_temple_inner_sanctum',
    { experience: 500, gold: 250, items: ['ancient_map_fragment', 'temple_relic'] },
    { levelRequirement: 7, prerequisites: ['ancient_relics'] }
  ),

  // ============================================
  // SIDE QUESTS - BOSS (2)
  // ============================================

  // The Cursed Knight - Boss quest
  QuestFactory.createBossQuest(
    'the_cursed_knight',
    'The Cursed Knight',
    'Sir Malachar, once the kingdom\'s greatest champion, has fallen to dark magic. Free his soul by defeating his corrupted form.',
    'gravekeeper_mordechai',
    'cursed_knight_malachar',
    { experience: 1200, gold: 600, items: ['malachars_blade', 'cursed_armor_fragment'] },
    { levelRequirement: 9, prerequisites: ['secret_ruins'] }
  ),

  // Dragon's Hoard - Boss quest
  QuestFactory.createBossQuest(
    'dragons_hoard',
    'Dragon\'s Hoard',
    'A young dragon whelp has claimed an abandoned gold mine. Defeat it before it grows powerful enough to threaten the region.',
    'bounty_master_korvus',
    'dragon_whelp',
    { experience: 2000, gold: 1000, items: ['whelp_scale_armor', 'dragon_tooth_dagger'] },
    { levelRequirement: 12, prerequisites: ['the_cursed_knight'] }
  ),

  // ============================================
  // SECRET QUESTS (2)
  // ============================================

  // The Timekeeper's Riddle - Talk quest (Secret)
  QuestFactory.createTalkQuest(
    'the_timekeepers_riddle',
    'The Timekeeper\'s Riddle',
    'You found a strange sundial that whispers riddles. Solve the Timekeeper\'s riddle by speaking the answer to the Mysterious Stranger who appears only at twilight.',
    'mysterious_stranger',
    'timekeeper_ghost',
    { experience: 1000, gold: 500, items: ['chronos_pocket_watch'], spells: ['time_warp'] },
    { levelRequirement: 8, isMainQuest: false }
  ),

  // A Deal with Darkness - Talk quest (Secret / Moral Choice)
  QuestFactory.createTalkQuest(
    'a_deal_with_darkness',
    'A Deal with Darkness',
    'A shadowy figure offers great power... at a price. Will you embrace the darkness or reject its temptation? Your choice will echo through eternity.',
    'shadow_merchant',
    'abyssal_entity',
    { experience: 1500, gold: 0, items: ['soul_pact_seal'], spells: ['dark_pact', 'soul_drain'] },
    { levelRequirement: 10, isMainQuest: false }
  ),
];

// Quest lookup
export const QUEST_BY_ID: Map<string, Quest> = new Map(
  QUESTS.map(quest => [quest.id, quest])
);

/**
 * Get quest by ID
 */
export function getQuest(id: string): Quest | undefined {
  return QUEST_BY_ID.get(id);
}

/**
 * Get all quests
 */
export function getAllQuests(): Quest[] {
  return QUESTS;
}

/**
 * Get main story quests
 */
export function getMainQuests(): Quest[] {
  return QUESTS.filter(q => q.isMainQuest);
}

/**
 * Get side quests
 */
export function getSideQuests(): Quest[] {
  return QUESTS.filter(q => !q.isMainQuest);
}

/**
 * Get quests by giver NPC
 */
export function getQuestsByGiver(npcId: string): Quest[] {
  return QUESTS.filter(q => q.giver === npcId);
}
