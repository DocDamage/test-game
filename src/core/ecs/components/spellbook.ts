/**
 * Spellbook Component
 * 
 * Stores known spells and spell slots for magic-using entities.
 * Handles spell cooldowns and quick-slot equipping.
 */

import { defineComponent, Types } from 'bitecs';

// Maximum spells and slots
export const MAX_SPELLS = 32;
export const MAX_SPELL_SLOTS = 4;

export const Spellbook = defineComponent({
  // Known spell IDs (indices into spell data array)
  knownSpells: [Types.ui32, MAX_SPELLS],
  knownSpellCount: Types.ui8,
  
  // Equipped spell slots (quick access)
  equippedSpells: [Types.ui32, MAX_SPELL_SLOTS],
  selectedSlot: Types.ui8,
  
  // Currently casting
  casting: Types.ui8,
  castingSpellId: Types.ui32,
  castTime: Types.f32,
  castProgress: Types.f32,
  
  // Channeling
  channeling: Types.ui8,
  channelingSpellId: Types.ui32,
  channelTime: Types.f32,
  channelProgress: Types.f32,
});

// Spell cooldowns are stored separately due to dynamic nature
export const SpellCooldowns = defineComponent({
  spellId: [Types.ui32, 8], // Track up to 8 spells on cooldown
  remaining: [Types.f32, 8],
  count: Types.ui8,
});

/**
 * Helper functions for Spellbook component
 */
export function setSpellbook(eid: number) {
  // Initialize arrays
  for (let i = 0; i < MAX_SPELLS; i++) {
    Spellbook.knownSpells[eid][i] = 0;
  }
  Spellbook.knownSpellCount[eid] = 0;
  
  // Clear equipped slots
  for (let i = 0; i < MAX_SPELL_SLOTS; i++) {
    Spellbook.equippedSpells[eid][i] = 0;
  }
  Spellbook.selectedSlot[eid] = 0;
  
  // Clear casting state
  Spellbook.casting[eid] = 0;
  Spellbook.castingSpellId[eid] = 0;
  Spellbook.castTime[eid] = 0;
  Spellbook.castProgress[eid] = 0;
  
  Spellbook.channeling[eid] = 0;
  Spellbook.channelingSpellId[eid] = 0;
  Spellbook.channelTime[eid] = 0;
  Spellbook.channelProgress[eid] = 0;
}

export function learnSpell(eid: number, spellId: number): boolean {
  // Check if already known
  for (let i = 0; i < Spellbook.knownSpellCount[eid]; i++) {
    if (Spellbook.knownSpells[eid][i] === spellId) {
      return false; // Already known
    }
  }
  
  // Add spell
  if (Spellbook.knownSpellCount[eid] >= MAX_SPELLS) {
    return false; // Spellbook full
  }
  
  Spellbook.knownSpells[eid][Spellbook.knownSpellCount[eid]] = spellId;
  Spellbook.knownSpellCount[eid]++;
  return true;
}

export function knowsSpell(eid: number, spellId: number): boolean {
  for (let i = 0; i < Spellbook.knownSpellCount[eid]; i++) {
    if (Spellbook.knownSpells[eid][i] === spellId) {
      return true;
    }
  }
  return false;
}

export function equipSpell(eid: number, spellId: number, slot: number): boolean {
  if (slot < 0 || slot >= MAX_SPELL_SLOTS) return false;
  if (!knowsSpell(eid, spellId)) return false;
  
  Spellbook.equippedSpells[eid][slot] = spellId;
  return true;
}

export function unequipSpell(eid: number, slot: number): boolean {
  if (slot < 0 || slot >= MAX_SPELL_SLOTS) return false;
  
  Spellbook.equippedSpells[eid][slot] = 0;
  return true;
}

export function getEquippedSpell(eid: number, slot: number): number {
  if (slot < 0 || slot >= MAX_SPELL_SLOTS) return 0;
  return Spellbook.equippedSpells[eid][slot];
}

export function getSelectedSpell(eid: number): number {
  const slot = Spellbook.selectedSlot[eid];
  return getEquippedSpell(eid, slot);
}

export function selectSpellSlot(eid: number, slot: number): boolean {
  if (slot < 0 || slot >= MAX_SPELL_SLOTS) return false;
  Spellbook.selectedSlot[eid] = slot;
  return true;
}

export function startCasting(eid: number, spellId: number, castTime: number) {
  Spellbook.casting[eid] = 1;
  Spellbook.castingSpellId[eid] = spellId;
  Spellbook.castTime[eid] = castTime;
  Spellbook.castProgress[eid] = 0;
}

export function updateCasting(eid: number, delta: number): boolean {
  if (Spellbook.casting[eid] === 0) return false;
  
  Spellbook.castProgress[eid] += delta;
  
  if (Spellbook.castProgress[eid] >= Spellbook.castTime[eid]) {
    return true; // Cast complete
  }
  return false;
}

export function cancelCasting(eid: number) {
  Spellbook.casting[eid] = 0;
  Spellbook.castingSpellId[eid] = 0;
  Spellbook.castTime[eid] = 0;
  Spellbook.castProgress[eid] = 0;
}

export function isCasting(eid: number): boolean {
  return Spellbook.casting[eid] === 1;
}

export function getCastProgress(eid: number): number {
  if (Spellbook.castTime[eid] <= 0) return 1;
  return Spellbook.castProgress[eid] / Spellbook.castTime[eid];
}
