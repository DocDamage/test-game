/**
 * Region Audio System
 * 
 * Manages region-specific background music and ambient sounds.
 * Integrates with the area manager to play appropriate audio.
 */

import {
  playBGM,
  stopBGM,
  playSFX,
  loadAudio,
  preloadAudio,
  SFX_PATHS,
  BGM_PATHS,
  playAttackSound,
  playHitSound,
  playSpellSound,
  playUISound,
  playItemPickupSound,
  playFootstepSound,
} from './audio-manager';

// Region-specific BGM tracks
export const REGION_BGM: Record<string, string[]> = {
  firepeaks: [
    'assets/audio/bgm/Dungeon_arb1_mvt.ogg',
    'assets/audio/bgm/Dungeon_arb2_mvt.ogg',
  ],
  abyssal_depths: [
    'assets/audio/bgm/Ship1_mvt.ogg',
    'assets/audio/bgm/Ship2_mvt.ogg',
    'assets/audio/bgm/Ship3_mvt.ogg',
  ],
  verdant_forests: [
    'assets/audio/bgm/Field1_mvt.ogg',
    'assets/audio/bgm/Field2_mvt.ogg',
    'assets/audio/bgm/Theme6_mvt.ogg',
  ],
  forgotten_ruins: [
    'assets/audio/bgm/Dungeon_arb1_mvt.ogg',
    'assets/audio/bgm/Dungeon5_mvt.ogg',
  ],
  storm_skies: [
    'assets/audio/bgm/Field2_mvt.ogg',
    'assets/audio/bgm/Theme5_mvt.ogg',
  ],
  stormforge: [
    'assets/audio/bgm/Dungeon3_mvt.ogg',
    'assets/audio/bgm/Dungeon4_mvt.ogg',
  ],
  crystal_spires: [
    'assets/audio/bgm/Theme3_mvt.ogg',
    'assets/audio/bgm/Theme4_mvt.ogg',
  ],
  ghostlands: [
    'assets/audio/bgm/Dungeon_arb1_mvt.ogg',
    'assets/audio/bgm/Dungeon2_mvt.ogg',
  ],
  nexus: [
    'assets/audio/bgm/Theme1_mvt.ogg',
    'assets/audio/bgm/Town1_mvt.ogg',
  ],
};

// Area type BGM mapping (fallback if region not found)
export const AREA_TYPE_BGM: Record<string, string> = {
  town: BGM_PATHS.town,
  dungeon: BGM_PATHS.dungeon,
  field: BGM_PATHS.town, // Fallback
  cave: BGM_PATHS.dungeon,
  castle: BGM_PATHS.town,
};

// Ambient sounds by region
export const REGION_AMBIENT: Record<string, string> = {
  firepeaks: 'assets/audio/ambient/volcano.ogg',
  abyssal_depths: 'assets/audio/ambient/underwater.ogg',
  verdant_forests: 'assets/audio/ambient/forest.ogg',
  forgotten_ruins: 'assets/audio/ambient/cave.ogg',
  storm_skies: 'assets/audio/ambient/wind.ogg',
  stormforge: 'assets/audio/ambient/machinery.ogg',
  crystal_spires: 'assets/audio/ambient/crystal.ogg',
  ghostlands: 'assets/audio/ambient/ghostly.ogg',
  nexus: 'assets/audio/ambient/town.ogg',
};

// Combat music
export const COMBAT_BGM = 'assets/audio/bgm/Battle1_mvt.ogg';
export const BOSS_BGM = 'assets/audio/bgm/Battle2_mvt.ogg';

// Current audio state
let currentRegion: string = '';
let currentAreaType: string = '';
let isInCombat: boolean = false;
let isAmbientPlaying: boolean = false;
let ambientSource: AudioBufferSourceNode | null = null;
let ambientGainNode: GainNode | null = null;

/**
 * Play region-appropriate BGM
 */
export function playRegionBGM(regionId: string, areaType: string = 'field'): void {
  if (isInCombat) return; // Don't interrupt combat music
  
  currentRegion = regionId;
  currentAreaType = areaType;
  
  // Try region-specific BGM first
  const regionTracks = REGION_BGM[regionId];
  if (regionTracks && regionTracks.length > 0) {
    // Pick a random track from the region
    const track = regionTracks[Math.floor(Math.random() * regionTracks.length)];
    playBGM(track, true);
    return;
  }
  
  // Fallback to area type BGM
  const fallbackTrack = AREA_TYPE_BGM[areaType];
  if (fallbackTrack) {
    playBGM(fallbackTrack, true);
  }
}

/**
 * Start combat music
 */
export function startCombatMusic(isBoss: boolean = false): void {
  if (isInCombat) return;
  
  isInCombat = true;
  const track = isBoss ? BOSS_BGM : COMBAT_BGM;
  playBGM(track, false); // No fade for immediate switch
}

/**
 * End combat music (return to region BGM)
 */
export function endCombatMusic(): void {
  if (!isInCombat) return;
  
  isInCombat = false;
  playRegionBGM(currentRegion, currentAreaType);
}

/**
 * Play ambient sound for region
 */
export async function playAmbientSound(regionId: string): Promise<void> {
  const ambientUrl = REGION_AMBIENT[regionId];
  if (!ambientUrl) return;
  
  // Stop current ambient
  stopAmbientSound();
  
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const buffer = await loadAudio(ambientUrl);
    
    ambientSource = ctx.createBufferSource();
    ambientGainNode = ctx.createGain();
    
    ambientSource.buffer = buffer;
    ambientSource.loop = true;
    ambientGainNode.gain.value = 0.3; // Ambient is subtle
    
    ambientSource.connect(ambientGainNode);
    ambientGainNode.connect(ctx.destination);
    ambientSource.start(0);
    
    isAmbientPlaying = true;
  } catch (err) {
    console.warn('Failed to play ambient sound:', err);
  }
}

/**
 * Stop ambient sound
 */
export function stopAmbientSound(): void {
  if (ambientSource) {
    try {
      ambientSource.stop();
    } catch (e) {
      // Already stopped
    }
    ambientSource = null;
  }
  ambientGainNode = null;
  isAmbientPlaying = false;
}

/**
 * Set ambient volume
 */
export function setAmbientVolume(volume: number): void {
  if (ambientGainNode) {
    ambientGainNode.gain.value = Math.max(0, Math.min(1, volume)) * 0.3;
  }
}

// ============================================================================
// COMBAT SFX
// ============================================================================

/**
 * Play attack sound based on weapon type
 */
export function playWeaponAttack(weaponType: 'sword' | 'spear' | 'bow' | 'staff' | 'dagger' = 'sword'): void {
  const soundMap: Record<string, 'sword' | 'slash' | 'stab'> = {
    sword: 'sword',
    spear: 'stab',
    bow: 'slash',
    staff: 'slash',
    dagger: 'stab',
  };
  playAttackSound(soundMap[weaponType] || 'sword');
}

/**
 * Play damage sound based on damage type
 */
export function playDamageSound(isPlayer: boolean, isCritical: boolean = false): void {
  if (isCritical) {
    playHitSound('critical');
  } else if (isPlayer) {
    playHitSound('player');
  } else {
    playHitSound('enemy');
  }
}

/**
 * Play elemental spell sound
 */
export function playElementalSound(element: 'fire' | 'water' | 'earth' | 'air' | 'light' | 'dark' | 'heal'): void {
  const elementMap: Record<string, 'fire' | 'ice' | 'lightning' | 'heal' | 'neutral'> = {
    fire: 'fire',
    water: 'ice',
    earth: 'neutral',
    air: 'lightning',
    light: 'heal',
    dark: 'neutral',
    heal: 'heal',
  };
  playSpellSound(elementMap[element] || 'neutral');
}

// ============================================================================
// UI SFX
// ============================================================================

export const UISounds = {
  click: () => playUISound('click'),
  hover: () => playUISound('hover'),
  confirm: () => playUISound('confirm'),
  cancel: () => playUISound('cancel'),
  open: () => playUISound('open'),
  close: () => playUISound('close'),
};

// ============================================================================
// ITEM SFX
// ============================================================================

export const ItemSounds = {
  pickup: playItemPickupSound,
  use: () => playSFX(SFX_PATHS.item.use),
  equip: () => playSFX(SFX_PATHS.item.equip),
  openChest: () => playSFX('assets/audio/sfx/chest_open.ogg'),
};

// ============================================================================
// FOOTSTEP SFX
// ============================================================================

let lastFootstepTime = 0;
const FOOTSTEP_INTERVAL = 350; // ms between footsteps

/**
 * Play footstep sound (throttled)
 */
export function playFootstep(surface: 'grass' | 'stone' | 'wood' = 'grass'): void {
  const now = Date.now();
  if (now - lastFootstepTime < FOOTSTEP_INTERVAL) return;
  
  lastFootstepTime = now;
  playFootstepSound(surface);
}

// ============================================================================
// PRELOADING
// ============================================================================

/**
 * Preload all audio for a region
 */
export async function preloadRegionAudio(regionId: string): Promise<void> {
  const urls: string[] = [];
  
  // BGM tracks
  const bgmTracks = REGION_BGM[regionId];
  if (bgmTracks) {
    urls.push(...bgmTracks);
  }
  
  // Ambient
  const ambient = REGION_AMBIENT[regionId];
  if (ambient) {
    urls.push(ambient);
  }
  
  // Combat music
  urls.push(COMBAT_BGM, BOSS_BGM);
  
  await preloadAudio(urls);
}

/**
 * Preload common SFX
 */
export async function preloadCommonSFX(): Promise<void> {
  const urls = [
    ...Object.values(SFX_PATHS.attack),
    ...Object.values(SFX_PATHS.hit),
    ...Object.values(SFX_PATHS.spell),
    ...Object.values(SFX_PATHS.ui),
    ...Object.values(SFX_PATHS.item),
    ...Object.values(SFX_PATHS.footstep),
  ];
  
  await preloadAudio(urls);
}

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

/**
 * Get current audio state
 */
export function getAudioState(): {
  region: string;
  areaType: string;
  inCombat: boolean;
  ambientPlaying: boolean;
} {
  return {
    region: currentRegion,
    areaType: currentAreaType,
    inCombat: isInCombat,
    ambientPlaying: isAmbientPlaying,
  };
}

/**
 * Stop all game audio
 */
export function stopAllGameAudio(): void {
  stopBGM();
  stopAmbientSound();
  isInCombat = false;
}

/**
 * Resume region audio after combat
 */
export function resumeRegionAudio(): void {
  if (currentRegion) {
    playRegionBGM(currentRegion, currentAreaType);
    playAmbientSound(currentRegion);
  }
}
