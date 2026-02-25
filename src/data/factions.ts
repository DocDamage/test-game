/**
 * Faction System - Legends of the Shattered Realms
 * 
 * 8 Factions with reputation system (-100 to +100)
 * Each faction controls a region and has unique rewards, quests, and relationships
 */

import { HeroId } from './heroes';

export enum FactionId {
  ForgeClan = 'forge_clan',
  TideCovenant = 'tide_covenant',
  Rootwardens = 'rootwardens',
  VeilGuild = 'veil_guild',
  Stormdancers = 'stormdancers',
  ThunderCollective = 'thunder_collective',
  RadiantChoir = 'radiant_choir',
  DeathveilOrder = 'deathveil_order',
}

export enum RepTier {
  Despised = 'despised',      // -100 to -25
  Disliked = 'disliked',      // -24 to 0
  Neutral = 'neutral',        // 1 to 24
  Friendly = 'friendly',      // 25 to 49
  Honored = 'honored',        // 50 to 74
  Revered = 'revered',        // 75 to 99
  Exalted = 'exalted',        // 100
}

export interface Faction {
  id: FactionId;
  name: string;
  region: string;
  element: string;
  philosophy: string;
  description: string;
  hero: HeroId;
  rivals: FactionId[];
  allies: FactionId[];
  vendorType: string;
  uniqueRewards: string[];
}

export interface ReputationState {
  factionId: FactionId;
  value: number; // -100 to 100
  fame: number;  // Positive actions
  infamy: number; // Negative actions
}

// ============================================================================
// FACTION DEFINITIONS
// ============================================================================

export const FACTIONS: Record<FactionId, Faction> = {
  [FactionId.ForgeClan]: {
    id: FactionId.ForgeClan,
    name: 'Forge Clan',
    region: 'firepeaks',
    element: 'fire',
    philosophy: 'Militaristic forgers; conquest through flame',
    description: 'Master blacksmiths who channel volcanic fury into legendary weapons. They value strength and honor above all.',
    hero: HeroId.Kael,
    rivals: [FactionId.TideCovenant],
    allies: [FactionId.ThunderCollective, FactionId.Rootwardens],
    vendorType: 'legendary_weapons',
    uniqueRewards: ['inferno_cannon', 'forge_plate_armor', 'phoenix_blade'],
  },
  [FactionId.TideCovenant]: {
    id: FactionId.TideCovenant,
    name: 'Tide Covenant',
    region: 'abyssal_depths',
    element: 'water',
    philosophy: 'Adaptive healers; harmony in flow',
    description: 'Merfolk healers who believe in adaptation and flowing with change. They seek peace through understanding.',
    hero: HeroId.Lira,
    rivals: [FactionId.ForgeClan, FactionId.DeathveilOrder],
    allies: [FactionId.Stormdancers, FactionId.RadiantChoir],
    vendorType: 'potions',
    uniqueRewards: ['trident_of_depths', 'tide_weave_robes', 'ocean_sapphire'],
  },
  [FactionId.Rootwardens]: {
    id: FactionId.Rootwardens,
    name: 'Rootwardens',
    region: 'verdant_forests',
    element: 'earth',
    philosophy: 'Stalwart guardians; rooted defense',
    description: 'Tribal guardians bonded to ancient forests. They protect nature with unwavering resolve.',
    hero: HeroId.Finn,
    rivals: [FactionId.VeilGuild],
    allies: [FactionId.ForgeClan],
    vendorType: 'nature_armor',
    uniqueRewards: ['earthward_shield', 'heartwood_bow', 'grove_blessing'],
  },
  [FactionId.VeilGuild]: {
    id: FactionId.VeilGuild,
    name: 'Veil Guild',
    region: 'forgotten_ruins',
    element: 'shadow',
    philosophy: 'Opportunistic spies; shadows profit',
    description: 'Shadowy thieves and information brokers who operate from the darkness. Secrets are their currency.',
    hero: HeroId.Sylas,
    rivals: [FactionId.Rootwardens, FactionId.RadiantChoir],
    allies: [FactionId.DeathveilOrder],
    vendorType: 'shadow_gear',
    uniqueRewards: ['void_dagger', 'cloak_of_eternal_dusk', 'shadow_walkers'],
  },
  [FactionId.Stormdancers]: {
    id: FactionId.Stormdancers,
    name: 'Stormdancers',
    region: 'storm_skies',
    element: 'air',
    philosophy: 'Free scouts; winds unite',
    description: 'Sky nomads who dance with wind spirits. They value freedom and mobility above all.',
    hero: HeroId.Elara,
    rivals: [FactionId.DeathveilOrder],
    allies: [FactionId.TideCovenant, FactionId.ThunderCollective],
    vendorType: 'wind_gear',
    uniqueRewards: ['storm_fan', 'winged_boots', 'tempest_harp'],
  },
  [FactionId.ThunderCollective]: {
    id: FactionId.ThunderCollective,
    name: 'Thunder Collective',
    region: 'stormforge',
    element: 'lightning',
    philosophy: 'Revolutionary inventors; spark change',
    description: 'Industrial revolutionaries who use arc-powered technology. They seek to electrify the oppressed.',
    hero: HeroId.Thorne,
    rivals: [],
    allies: [FactionId.ForgeClan, FactionId.Stormdancers],
    vendorType: 'gadgets',
    uniqueRewards: ['arc_whip', 'lightning_plate', 'overcharge_core'],
  },
  [FactionId.RadiantChoir]: {
    id: FactionId.RadiantChoir,
    name: 'Radiant Choir',
    region: 'crystal_spires',
    element: 'light',
    philosophy: 'Enlightened diplomats; light reveals',
    description: 'Hymn-weavers who channel healing light. They seek truth and revelation.',
    hero: HeroId.Mira,
    rivals: [FactionId.VeilGuild],
    allies: [FactionId.TideCovenant],
    vendorType: 'holy_relics',
    uniqueRewards: ['holy_staff', 'radiant_plate', 'prism_of_purity'],
  },
  [FactionId.DeathveilOrder]: {
    id: FactionId.DeathveilOrder,
    name: 'Deathveil Order',
    region: 'ghostlands',
    element: 'spirit',
    philosophy: 'Ancestral balancers; death renews',
    description: 'Death-wardens who commune with spirits. They maintain the balance between life and death.',
    hero: HeroId.Draven,
    rivals: [FactionId.TideCovenant, FactionId.Stormdancers],
    allies: [FactionId.VeilGuild],
    vendorType: 'spirit_gear',
    uniqueRewards: ['spectral_scythe', 'shroud_of_souls', 'ethereal_amulet'],
  },
};

// ============================================================================
// REPUTATION SYSTEM
// ============================================================================

export class FactionManager {
  private reputations: Map<FactionId, ReputationState> = new Map();
  
  constructor() {
    // Initialize all factions at neutral
    Object.values(FactionId).forEach(id => {
      this.reputations.set(id, {
        factionId: id,
        value: 0,
        fame: 0,
        infamy: 0,
      });
    });
  }
  
  getReputation(factionId: FactionId): ReputationState {
    return this.reputations.get(factionId) || {
      factionId,
      value: 0,
      fame: 0,
      infamy: 0,
    };
  }
  
  getRepValue(factionId: FactionId): number {
    return this.getReputation(factionId).value;
  }
  
  getRepTier(factionId: FactionId): RepTier {
    const value = this.getRepValue(factionId);
    if (value <= -25) return RepTier.Despised;
    if (value <= 0) return RepTier.Disliked;
    if (value <= 24) return RepTier.Neutral;
    if (value <= 49) return RepTier.Friendly;
    if (value <= 74) return RepTier.Honored;
    if (value <= 99) return RepTier.Revered;
    return RepTier.Exalted;
  }
  
  modifyReputation(factionId: FactionId, amount: number, isPositive: boolean): void {
    const rep = this.getReputation(factionId);
    
    if (isPositive) {
      rep.value = Math.min(100, rep.value + amount);
      rep.fame += amount;
    } else {
      rep.value = Math.max(-100, rep.value - amount);
      rep.infamy += amount;
    }
    
    this.reputations.set(factionId, rep);
    
    // Propagate to rivals/allies
    const faction = FACTIONS[factionId];
    if (isPositive) {
      // Helping a faction hurts rivals
      faction.rivals.forEach(rivalId => {
        this.modifyReputation(rivalId, Math.floor(amount * 0.5), false);
      });
      // Helping a faction helps allies slightly
      faction.allies.forEach(allyId => {
        this.modifyReputation(allyId, Math.floor(amount * 0.3), true);
      });
    }
  }
  
  // Complete a quest for a faction
  completeQuest(factionId: FactionId, questTier: 'minor' | 'medium' | 'major'): void {
    const amounts = { minor: 10, medium: 25, major: 50 };
    this.modifyReputation(factionId, amounts[questTier], true);
  }
  
  // Kill a faction member
  killFactionMember(factionId: FactionId): void {
    this.modifyReputation(factionId, 15, false);
  }
  
  // Check if player can access faction hub
  canAccessHub(factionId: FactionId): boolean {
    return this.getRepValue(factionId) > -25;
  }
  
  // Get price modifier based on reputation
  getPriceModifier(factionId: FactionId): number {
    const tier = this.getRepTier(factionId);
    switch (tier) {
      case RepTier.Despised: return 2.0;
      case RepTier.Disliked: return 2.0;
      case RepTier.Neutral: return 1.0;
      case RepTier.Friendly: return 0.8;
      case RepTier.Honored: return 0.6;
      case RepTier.Revered: return 0.4;
      case RepTier.Exalted: return 0.0; // Free!
    }
  }
  
  // Get combat buff from faction reputation
  getCombatBuff(factionId: FactionId): number {
    const value = this.getRepValue(factionId);
    if (value >= 100) return 0.30; // +30%
    if (value >= 75) return 0.20;  // +20%
    if (value >= 50) return 0.10;  // +10%
    return 0;
  }
  
  // Get lowest reputation faction (for betrayal mechanics)
  getLowestRepFaction(): FactionId | null {
    let lowest = null;
    let lowestValue = 100;
    
    this.reputations.forEach((rep, id) => {
      if (rep.value < lowestValue) {
        lowestValue = rep.value;
        lowest = id;
      }
    });
    
    return lowest;
  }
  
  // Get highest reputation faction
  getHighestRepFaction(): FactionId | null {
    let highest = null;
    let highestValue = -100;
    
    this.reputations.forEach((rep, id) => {
      if (rep.value > highestValue) {
        highestValue = rep.value;
        highest = id;
      }
    });
    
    return highest;
  }
  
  // Calculate alignment (Aggressive/Peaceful/Dark/Light)
  getAlignment(): { aggressive: number; peaceful: number; dark: number; light: number } {
    const aggressive = [FactionId.ForgeClan, FactionId.Rootwardens, FactionId.ThunderCollective]
      .reduce((sum, id) => sum + this.getRepValue(id), 0);
    const peaceful = [FactionId.TideCovenant, FactionId.Stormdancers, FactionId.RadiantChoir]
      .reduce((sum, id) => sum + this.getRepValue(id), 0);
    const dark = [FactionId.VeilGuild, FactionId.DeathveilOrder]
      .reduce((sum, id) => sum + this.getRepValue(id), 0);
    const light = [FactionId.RadiantChoir, FactionId.Rootwardens, FactionId.TideCovenant]
      .reduce((sum, id) => sum + this.getRepValue(id), 0);
    
    return { aggressive, peaceful, dark, light };
  }
  
  // Get dominant alignment
  getDominantAlignment(): 'aggressive' | 'peaceful' | 'dark' | 'light' | 'neutral' {
    const align = this.getAlignment();
    const max = Math.max(align.aggressive, align.peaceful, align.dark, align.light);
    
    if (max === 0) return 'neutral';
    if (max === align.aggressive) return 'aggressive';
    if (max === align.peaceful) return 'peaceful';
    if (max === align.dark) return 'dark';
    return 'light';
  }
  
  // Save/Load
  getSaveData(): ReputationState[] {
    return Array.from(this.reputations.values());
  }
  
  loadSaveData(data: ReputationState[]): void {
    data.forEach(rep => {
      this.reputations.set(rep.factionId, rep);
    });
  }
}

// Singleton instance
let factionManager: FactionManager | null = null;

export function getFactionManager(): FactionManager {
  if (!factionManager) {
    factionManager = new FactionManager();
  }
  return factionManager;
}

export function resetFactionManager(): void {
  factionManager = new FactionManager();
}

// Helper functions
export function getFaction(id: FactionId): Faction {
  return FACTIONS[id];
}

export function getAllFactions(): Faction[] {
  return Object.values(FACTIONS);
}

export function getFactionByHero(heroId: HeroId): Faction | undefined {
  return getAllFactions().find(f => f.hero === heroId);
}

export function getRepTierName(tier: RepTier): string {
  const names: Record<RepTier, string> = {
    [RepTier.Despised]: 'Despised',
    [RepTier.Disliked]: 'Disliked',
    [RepTier.Neutral]: 'Neutral',
    [RepTier.Friendly]: 'Friendly',
    [RepTier.Honored]: 'Honored',
    [RepTier.Revered]: 'Revered',
    [RepTier.Exalted]: 'Exalted',
  };
  return names[tier];
}
