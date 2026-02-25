/**
 * Status Effects Component
 * 
 * Manages buffs, debuffs, and persistent effects on entities.
 * Supports DoT (Damage over Time), HoT (Heal over Time), stat modifiers, and more.
 */

import { defineComponent, Types } from 'bitecs';

// Maximum simultaneous status effects per entity
export const MAX_STATUS_EFFECTS = 8;

// Status effect types
export const enum StatusType {
  // Damage over Time
  Poison = 0,      // Damage over time, reduces healing
  Burn = 1,        // Damage over time, can spread
  Bleed = 2,       // Physical damage over time
  
  // Crowd Control
  Stun = 3,        // Cannot move or act
  Freeze = 4,      // Cannot move, increased damage taken
  Slow = 5,        // Reduced movement speed
  Root = 6,        // Cannot move, can still act
  Silence = 7,     // Cannot cast spells
  Blind = 8,       // Reduced accuracy/miss chance
  Fear = 9,        // Run away randomly
  
  // Buffs
  Regen = 10,      // Heal over time
  Haste = 11,      // Increased attack/move speed
  Shield = 12,     // Absorb damage
  Reflect = 13,    // Reflect damage back
  Berserk = 14,    // Increased damage, reduced defense
  Invisible = 15,  // Enemies cannot target
  
  // Debuffs
  Weakness = 16,   // Reduced damage dealt
  Vulnerability = 17, // Increased damage taken
  Curse = 18,      // Reduced stats
}

// Status effect stacking behavior
export const enum StackType {
  None = 0,        // Cannot be reapplied while active
  Refresh = 1,     // Refresh duration
  StackDuration = 2, // Add to remaining duration
  StackIntensity = 3, // Increase effect power
  Independent = 4, // Multiple instances allowed
}

// Element types for visual effects
export const enum EffectElement {
  Physical = 0,
  Fire = 1,
  Ice = 2,
  Lightning = 3,
  Poison = 4,
  Magic = 5,
  Dark = 6,
  Light = 7,
}

export const StatusEffects = defineComponent({
  // Effect slots (parallel arrays for MAX_STATUS_EFFECTS)
  effectTypes: [Types.ui8, MAX_STATUS_EFFECTS],
  effectElements: [Types.ui8, MAX_STATUS_EFFECTS],
  effectPowers: [Types.f32, MAX_STATUS_EFFECTS],    // Damage/heal amount or % modifier
  effectDurations: [Types.f32, MAX_STATUS_EFFECTS], // Remaining time
  effectMaxDurations: [Types.f32, MAX_STATUS_EFFECTS], // Original duration
  effectSources: [Types.eid, MAX_STATUS_EFFECTS],   // Who applied the effect
  effectStacks: [Types.ui8, MAX_STATUS_EFFECTS],    // Stack count
  
  // Active effect count
  activeEffectCount: Types.ui8,
  
  // Special flags
  isStunned: Types.ui8,
  isFrozen: Types.ui8,
  isSlowed: Types.ui8,
  isRooted: Types.ui8,
  isSilenced: Types.ui8,
  isBlind: Types.ui8,
  isInvisible: Types.ui8,
  
  // Stat modifiers (calculated from active effects)
  speedModifier: Types.f32,     // 1.0 = normal, 0.5 = half speed
  damageModifier: Types.f32,    // 1.0 = normal, 1.5 = +50% damage
  defenseModifier: Types.f32,   // 1.0 = normal, 0.5 = half defense
  healingModifier: Types.f32,   // 1.0 = normal, 0.5 = half healing received
  damageTakenModifier: Types.f32, // 1.0 = normal, 1.5 = +50% damage taken
});

// Status effect definition (for data-driven effects)
export interface StatusEffectDef {
  type: StatusType;
  name: string;
  description: string;
  element: EffectElement;
  stackType: StackType;
  maxStacks: number;
  icon: string;
  isDebuff: boolean;
}

// Status effect definitions
export const STATUS_EFFECTS: Record<number, StatusEffectDef> = {
  [StatusType.Poison]: {
    type: StatusType.Poison,
    name: 'Poison',
    description: 'Taking damage over time. Healing reduced.',
    element: EffectElement.Poison,
    stackType: StackType.StackIntensity,
    maxStacks: 5,
    icon: 'status/poison',
    isDebuff: true,
  },
  [StatusType.Burn]: {
    type: StatusType.Burn,
    name: 'Burn',
    description: 'Taking fire damage over time.',
    element: EffectElement.Fire,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/burn',
    isDebuff: true,
  },
  [StatusType.Bleed]: {
    type: StatusType.Bleed,
    name: 'Bleed',
    description: 'Taking physical damage over time.',
    element: EffectElement.Physical,
    stackType: StackType.StackDuration,
    maxStacks: 3,
    icon: 'status/bleed',
    isDebuff: true,
  },
  [StatusType.Stun]: {
    type: StatusType.Stun,
    name: 'Stun',
    description: 'Cannot move or act.',
    element: EffectElement.Physical,
    stackType: StackType.None,
    maxStacks: 1,
    icon: 'status/stun',
    isDebuff: true,
  },
  [StatusType.Freeze]: {
    type: StatusType.Freeze,
    name: 'Frozen',
    description: 'Cannot move. Taking increased damage.',
    element: EffectElement.Ice,
    stackType: StackType.None,
    maxStacks: 1,
    icon: 'status/freeze',
    isDebuff: true,
  },
  [StatusType.Slow]: {
    type: StatusType.Slow,
    name: 'Slow',
    description: 'Movement speed reduced.',
    element: EffectElement.Ice,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/slow',
    isDebuff: true,
  },
  [StatusType.Root]: {
    type: StatusType.Root,
    name: 'Rooted',
    description: 'Cannot move. Can still attack.',
    element: EffectElement.Magic,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/root',
    isDebuff: true,
  },
  [StatusType.Silence]: {
    type: StatusType.Silence,
    name: 'Silenced',
    description: 'Cannot cast spells.',
    element: EffectElement.Magic,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/silence',
    isDebuff: true,
  },
  [StatusType.Blind]: {
    type: StatusType.Blind,
    name: 'Blind',
    description: 'Attack accuracy reduced.',
    element: EffectElement.Dark,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/blind',
    isDebuff: true,
  },
  [StatusType.Fear]: {
    type: StatusType.Fear,
    name: 'Fear',
    description: 'Running away in terror.',
    element: EffectElement.Dark,
    stackType: StackType.None,
    maxStacks: 1,
    icon: 'status/fear',
    isDebuff: true,
  },
  [StatusType.Regen]: {
    type: StatusType.Regen,
    name: 'Regeneration',
    description: 'Healing over time.',
    element: EffectElement.Light,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/regen',
    isDebuff: false,
  },
  [StatusType.Haste]: {
    type: StatusType.Haste,
    name: 'Haste',
    description: 'Attack and movement speed increased.',
    element: EffectElement.Lightning,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/haste',
    isDebuff: false,
  },
  [StatusType.Shield]: {
    type: StatusType.Shield,
    name: 'Shield',
    description: 'Absorbing damage.',
    element: EffectElement.Magic,
    stackType: StackType.StackIntensity,
    maxStacks: 3,
    icon: 'status/shield',
    isDebuff: false,
  },
  [StatusType.Reflect]: {
    type: StatusType.Reflect,
    name: 'Reflect',
    description: 'Reflecting damage back to attackers.',
    element: EffectElement.Magic,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/reflect',
    isDebuff: false,
  },
  [StatusType.Berserk]: {
    type: StatusType.Berserk,
    name: 'Berserk',
    description: 'Damage increased, defense reduced.',
    element: EffectElement.Fire,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/berserk',
    isDebuff: false,
  },
  [StatusType.Invisible]: {
    type: StatusType.Invisible,
    name: 'Invisible',
    description: 'Cannot be targeted by enemies.',
    element: EffectElement.Magic,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/invisible',
    isDebuff: false,
  },
  [StatusType.Weakness]: {
    type: StatusType.Weakness,
    name: 'Weakness',
    description: 'Damage dealt reduced.',
    element: EffectElement.Dark,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/weakness',
    isDebuff: true,
  },
  [StatusType.Vulnerability]: {
    type: StatusType.Vulnerability,
    name: 'Vulnerable',
    description: 'Damage taken increased.',
    element: EffectElement.Dark,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/vulnerability',
    isDebuff: true,
  },
  [StatusType.Curse]: {
    type: StatusType.Curse,
    name: 'Cursed',
    description: 'All stats reduced.',
    element: EffectElement.Dark,
    stackType: StackType.Refresh,
    maxStacks: 1,
    icon: 'status/curse',
    isDebuff: true,
  },
};

/**
 * Initialize status effects component for entity
 */
export function initStatusEffects(eid: number): void {
  StatusEffects.activeEffectCount[eid] = 0;
  StatusEffects.isStunned[eid] = 0;
  StatusEffects.isFrozen[eid] = 0;
  StatusEffects.isSlowed[eid] = 0;
  StatusEffects.isRooted[eid] = 0;
  StatusEffects.isSilenced[eid] = 0;
  StatusEffects.isBlind[eid] = 0;
  StatusEffects.isInvisible[eid] = 0;
  StatusEffects.speedModifier[eid] = 1.0;
  StatusEffects.damageModifier[eid] = 1.0;
  StatusEffects.defenseModifier[eid] = 1.0;
  StatusEffects.healingModifier[eid] = 1.0;
  StatusEffects.damageTakenModifier[eid] = 1.0;
  
  // Clear all effect slots
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    StatusEffects.effectTypes[eid][i] = 0;
    StatusEffects.effectDurations[eid][i] = 0;
  }
}

/**
 * Apply a status effect to an entity
 */
export function applyStatusEffect(
  eid: number,
  type: StatusType,
  power: number,
  duration: number,
  sourceEid: number = 0,
  element: EffectElement = EffectElement.Physical
): boolean {
  const def = STATUS_EFFECTS[type as number];
  if (!def) return false;
  
  // Find existing effect of same type
  let existingSlot = -1;
  let emptySlot = -1;
  
  for (let i = 0; i < StatusEffects.activeEffectCount[eid]; i++) {
    if (StatusEffects.effectTypes[eid][i] === type) {
      existingSlot = i;
      break;
    }
  }
  
  // Find empty slot if needed
  if (existingSlot === -1) {
    for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
      if (StatusEffects.effectTypes[eid][i] === 0) {
        emptySlot = i;
        break;
      }
    }
    
    if (emptySlot === -1) {
      // No room for new effect
      return false;
    }
  }
  
  const slot = existingSlot !== -1 ? existingSlot : emptySlot;
  
  // Apply based on stack type
  if (existingSlot !== -1) {
    switch (def.stackType) {
      case StackType.None:
        return false; // Cannot reapply
        
      case StackType.Refresh:
        StatusEffects.effectDurations[eid][slot] = duration;
        break;
        
      case StackType.StackDuration:
        StatusEffects.effectDurations[eid][slot] += duration;
        break;
        
      case StackType.StackIntensity:
        if (StatusEffects.effectStacks[eid][slot] < def.maxStacks) {
          StatusEffects.effectStacks[eid][slot]++;
          StatusEffects.effectPowers[eid][slot] += power;
        }
        StatusEffects.effectDurations[eid][slot] = duration;
        break;
        
      case StackType.Independent:
        // Add as new effect
        if (emptySlot === -1) return false;
        StatusEffects.effectTypes[eid][emptySlot] = type;
        StatusEffects.effectPowers[eid][emptySlot] = power;
        StatusEffects.effectDurations[eid][emptySlot] = duration;
        StatusEffects.effectMaxDurations[eid][emptySlot] = duration;
        StatusEffects.effectSources[eid][emptySlot] = sourceEid;
        StatusEffects.effectElements[eid][emptySlot] = element;
        StatusEffects.effectStacks[eid][emptySlot] = 1;
        StatusEffects.activeEffectCount[eid]++;
        break;
    }
  } else {
    // New effect
    StatusEffects.effectTypes[eid][slot] = type;
    StatusEffects.effectPowers[eid][slot] = power;
    StatusEffects.effectDurations[eid][slot] = duration;
    StatusEffects.effectMaxDurations[eid][slot] = duration;
    StatusEffects.effectSources[eid][slot] = sourceEid;
    StatusEffects.effectElements[eid][slot] = element;
    StatusEffects.effectStacks[eid][slot] = 1;
    
    if (existingSlot === -1) {
      StatusEffects.activeEffectCount[eid]++;
    }
  }
  
  // Update flags
  updateStatusFlags(eid);
  
  return true;
}

/**
 * Remove a status effect
 */
export function removeStatusEffect(eid: number, slot: number): void {
  if (slot < 0 || slot >= MAX_STATUS_EFFECTS) return;
  if (StatusEffects.effectTypes[eid][slot] === 0) return;
  
  StatusEffects.effectTypes[eid][slot] = 0;
  StatusEffects.effectDurations[eid][slot] = 0;
  StatusEffects.effectPowers[eid][slot] = 0;
  StatusEffects.effectStacks[eid][slot] = 0;
  
  if (StatusEffects.activeEffectCount[eid] > 0) {
    StatusEffects.activeEffectCount[eid]--;
  }
  
  updateStatusFlags(eid);
}

/**
 * Remove all status effects of a specific type
 */
export function removeAllStatusEffectsOfType(eid: number, type: StatusType): void {
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    if (StatusEffects.effectTypes[eid][i] === type) {
      removeStatusEffect(eid, i);
    }
  }
}

/**
 * Remove all debuffs (cleansing)
 */
export function removeAllDebuffs(eid: number): void {
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type !== 0 && STATUS_EFFECTS[type]?.isDebuff) {
      removeStatusEffect(eid, i);
    }
  }
}

/**
 * Check if entity has a specific status effect
 */
export function hasStatusEffect(eid: number, type: StatusType): boolean {
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    if (StatusEffects.effectTypes[eid][i] === type) {
      return true;
    }
  }
  return false;
}

/**
 * Get status effect info
 */
export function getStatusEffectInfo(eid: number, slot: number): {
  type: StatusType;
  duration: number;
  maxDuration: number;
  power: number;
  stacks: number;
  def: StatusEffectDef | null;
} | null {
  if (slot < 0 || slot >= MAX_STATUS_EFFECTS) return null;
  const type = StatusEffects.effectTypes[eid][slot];
  if (type === 0) return null;
  
  return {
    type,
    duration: StatusEffects.effectDurations[eid][slot],
    maxDuration: StatusEffects.effectMaxDurations[eid][slot],
    power: StatusEffects.effectPowers[eid][slot],
    stacks: StatusEffects.effectStacks[eid][slot],
    def: STATUS_EFFECTS[type],
  };
}

/**
 * Update status flags based on active effects
 */
function updateStatusFlags(eid: number): void {
  // Reset flags
  StatusEffects.isStunned[eid] = 0;
  StatusEffects.isFrozen[eid] = 0;
  StatusEffects.isSlowed[eid] = 0;
  StatusEffects.isRooted[eid] = 0;
  StatusEffects.isSilenced[eid] = 0;
  StatusEffects.isBlind[eid] = 0;
  StatusEffects.isInvisible[eid] = 0;
  
  // Reset modifiers
  let speedMod = 1.0;
  let damageMod = 1.0;
  let defenseMod = 1.0;
  let healingMod = 1.0;
  let damageTakenMod = 1.0;
  
  // Calculate from active effects
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === 0) continue;
    
    switch (type) {
      case StatusType.Stun:
        StatusEffects.isStunned[eid] = 1;
        speedMod = 0;
        break;
      case StatusType.Freeze:
        StatusEffects.isFrozen[eid] = 1;
        speedMod = 0;
        damageTakenMod *= 1.5;
        break;
      case StatusType.Slow:
        StatusEffects.isSlowed[eid] = 1;
        speedMod *= 0.5;
        break;
      case StatusType.Root:
        StatusEffects.isRooted[eid] = 1;
        speedMod = 0;
        break;
      case StatusType.Silence:
        StatusEffects.isSilenced[eid] = 1;
        break;
      case StatusType.Blind:
        StatusEffects.isBlind[eid] = 1;
        damageMod *= 0.5;
        break;
      case StatusType.Fear:
        StatusEffects.isStunned[eid] = 1; // Fear acts like stun for control
        break;
      case StatusType.Haste:
        speedMod *= 1.5;
        damageMod *= 1.2;
        break;
      case StatusType.Berserk:
        damageMod *= 1.5;
        defenseMod *= 0.5;
        break;
      case StatusType.Invisible:
        StatusEffects.isInvisible[eid] = 1;
        break;
      case StatusType.Weakness:
        damageMod *= 0.75;
        break;
      case StatusType.Vulnerability:
        damageTakenMod *= 1.25;
        break;
      case StatusType.Curse:
        damageMod *= 0.8;
        defenseMod *= 0.8;
        speedMod *= 0.8;
        break;
      case StatusType.Poison:
        healingMod *= 0.5;
        break;
    }
  }
  
  // Apply calculated modifiers
  StatusEffects.speedModifier[eid] = speedMod;
  StatusEffects.damageModifier[eid] = damageMod;
  StatusEffects.defenseModifier[eid] = defenseMod;
  StatusEffects.healingModifier[eid] = healingMod;
  StatusEffects.damageTakenModifier[eid] = damageTakenMod;
}

/**
 * Get total DoT damage per second
 */
export function getTotalDotDamage(eid: number): number {
  let total = 0;
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === StatusType.Poison || type === StatusType.Burn || type === StatusType.Bleed) {
      total += StatusEffects.effectPowers[eid][i] * StatusEffects.effectStacks[eid][i];
    }
  }
  return total;
}

/**
 * Get total HoT healing per second
 */
export function getTotalHotHealing(eid: number): number {
  let total = 0;
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === StatusType.Regen) {
      total += StatusEffects.effectPowers[eid][i];
    }
  }
  return total;
}

/**
 * Get shield amount
 */
export function getShieldAmount(eid: number): number {
  let total = 0;
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === StatusType.Shield) {
      total += StatusEffects.effectPowers[eid][i];
    }
  }
  return total;
}

/**
 * Damage shield (returns remaining damage)
 */
export function damageShield(eid: number, damage: number): number {
  for (let i = 0; i < MAX_STATUS_EFFECTS; i++) {
    const type = StatusEffects.effectTypes[eid][i];
    if (type === StatusType.Shield) {
      const shield = StatusEffects.effectPowers[eid][i];
      if (shield >= damage) {
        StatusEffects.effectPowers[eid][i] -= damage;
        return 0;
      } else {
        damage -= shield;
        removeStatusEffect(eid, i);
      }
    }
  }
  return damage;
}
