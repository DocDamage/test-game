/**
 * Dialog Data
 * 
 * Contains NPC dialog trees.
 */

import { DialogTree, DialogNode } from '../ui/dialog-box';

// Helper to create dialog tree from nodes
function createDialogTree(nodes: DialogNode[]): DialogTree {
  return new Map(nodes.map(n => [n.id, n]));
}

// Shopkeeper dialog
export const SHOPKEEPER_DIALOG: DialogTree = createDialogTree([
  {
    id: 'start',
    speaker: 'Shopkeeper Thorne',
    text: 'Welcome to my shop, traveler! I have the finest goods in the realm. What can I do for you?',
    choices: [
      { text: 'Show me your wares.', nextNodeId: 'shop', action: () => console.log('Opening shop...') },
      { text: 'Any news?', nextNodeId: 'news' },
      { text: 'I need to go.', nextNodeId: 'exit' },
    ],
  },
  {
    id: 'shop',
    speaker: 'Shopkeeper Thorne',
    text: 'Take a look at my selection. Quality guaranteed or your gold back!',
    choices: [
      { text: 'Buy items', nextNodeId: 'buy' },
      { text: 'Sell items', nextNodeId: 'sell' },
      { text: 'Never mind', nextNodeId: 'start' },
    ],
  },
  {
    id: 'buy',
    speaker: 'Shopkeeper Thorne',
    text: 'Excellent choice! What would you like to purchase?',
    onComplete: () => console.log('Opening buy menu...'),
  },
  {
    id: 'sell',
    speaker: 'Shopkeeper Thorne',
    text: 'Let me see what you have...',
    onComplete: () => console.log('Opening sell menu...'),
  },
  {
    id: 'news',
    speaker: 'Shopkeeper Thorne',
    text: 'They say strange creatures have been spotted in the forest to the east. The mayor is offering a reward for anyone who investigates.',
    choices: [
      { text: 'Tell me more.', nextNodeId: 'quest_info' },
      { text: 'Thanks for the info.', nextNodeId: 'start' },
    ],
  },
  {
    id: 'quest_info',
    speaker: 'Shopkeeper Thorne',
    text: 'The creatures appeared about a week ago. Travelers have gone missing. Be careful if you venture there!',
    choices: [
      { text: 'I\'ll check it out.', nextNodeId: 'accept_quest', action: () => console.log('Quest accepted!') },
      { text: 'Sounds dangerous.', nextNodeId: 'start' },
    ],
  },
  {
    id: 'accept_quest',
    speaker: 'Shopkeeper Thorne',
    text: 'Godspeed, brave adventurer! Come back safely.',
    onComplete: () => console.log('Quest started: Forest Investigation'),
  },
  {
    id: 'exit',
    speaker: 'Shopkeeper Thorne',
    text: 'Safe travels, friend! Come back anytime.',
  },
]);

// Villager dialog
export const VILLAGER_DIALOG: DialogTree = createDialogTree([
  {
    id: 'start',
    speaker: 'Villager Mira',
    text: 'Oh! You startled me. I\'m just tending to my garden.',
    choices: [
      { text: 'Nice garden.', nextNodeId: 'garden' },
      { text: 'Need any help?', nextNodeId: 'help' },
      { text: 'Goodbye.', nextNodeId: 'exit' },
    ],
  },
  {
    id: 'garden',
    speaker: 'Villager Mira',
    text: 'Thank you! These herbs are for the village healer. They have special medicinal properties.',
    choices: [
      { text: 'What kind of herbs?', nextNodeId: 'herbs' },
      { text: 'I should go.', nextNodeId: 'exit' },
    ],
  },
  {
    id: 'herbs',
    speaker: 'Villager Mira',
    text: 'Moonpetal and Dragonroot, mostly. Hard to grow, but worth it for their healing magic.',
    choices: [
      { text: 'Fascinating.', nextNodeId: 'garden' },
    ],
  },
  {
    id: 'help',
    speaker: 'Villager Mira',
    text: 'Actually, I could use some water from the well. Would you mind fetching some?',
    choices: [
      { text: 'Sure, I\'ll help.', nextNodeId: 'accept_help', action: () => console.log('Quest: Fetch Water') },
      { text: 'Sorry, I\'m busy.', nextNodeId: 'busy' },
    ],
  },
  {
    id: 'accept_help',
    speaker: 'Villager Mira',
    text: 'Thank you so much! The well is just down the road.',
  },
  {
    id: 'busy',
    speaker: 'Villager Mira',
    text: 'Oh, that\'s alright. Maybe another time.',
  },
  {
    id: 'exit',
    speaker: 'Villager Mira',
    text: 'Take care! Watch out for the slimes near the forest edge.',
  },
]);

// Quest giver dialog
export const QUEST_GIVER_DIALOG: DialogTree = createDialogTree([
  {
    id: 'start',
    speaker: 'Elder Rowan',
    text: 'Greetings, young adventurer. I sense great potential in you.',
    choices: [
      { text: 'You needed help?', nextNodeId: 'quest' },
      { text: 'Who are you?', nextNodeId: 'intro' },
      { text: 'Farewell.', nextNodeId: 'exit' },
    ],
  },
  {
    id: 'intro',
    speaker: 'Elder Rowan',
    text: 'I am Rowan, elder of this village. I watch over our people and guide those who seek their destiny.',
    choices: [
      { text: 'What destiny?', nextNodeId: 'destiny' },
      { text: 'I see.', nextNodeId: 'start' },
    ],
  },
  {
    id: 'destiny',
    speaker: 'Elder Rowan',
    text: 'The world is changing. Dark forces gather, and heroes must rise to meet them. Perhaps you are one such hero.',
    choices: [
      { text: 'How can I help?', nextNodeId: 'quest' },
    ],
  },
  {
    id: 'quest',
    speaker: 'Elder Rowan',
    text: 'Goblins have taken over the old ruins to the north. They pose a threat to our village. Will you clear them out?',
    choices: [
      { text: 'I\'ll do it.', nextNodeId: 'accept', action: () => console.log('Quest: Goblin Menace') },
      { text: 'I need to prepare.', nextNodeId: 'prepare' },
      { text: 'Find someone else.', nextNodeId: 'refuse' },
    ],
  },
  {
    id: 'accept',
    speaker: 'Elder Rowan',
    text: 'Excellent! Return to me once the goblin leader is defeated. I have a reward waiting for you.',
  },
  {
    id: 'prepare',
    speaker: 'Elder Rowan',
    text: 'Wise decision. Stock up on potions and sharpen your weapons. The goblins are fierce fighters.',
  },
  {
    id: 'refuse',
    speaker: 'Elder Rowan',
    text: 'I understand. The task is dangerous. But remember - with great risk comes great reward.',
  },
  {
    id: 'exit',
    speaker: 'Elder Rowan',
    text: 'May the light guide your path, traveler.',
  },
]);

// Export all dialogs
export const DIALOGS = {
  shopkeeper: SHOPKEEPER_DIALOG,
  villager: VILLAGER_DIALOG,
  quest_giver: QUEST_GIVER_DIALOG,
};
