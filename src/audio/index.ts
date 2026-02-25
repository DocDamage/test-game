/**
 * Audio Module
 * 
 * Central export for all audio functionality.
 */

// Audio Manager
export {
  initAudio,
  getAudioContext,
  loadAudio,
  preloadAudio,
  playSFX,
  playBGM,
  stopBGM,
  pauseBGM,
  resumeBGM,
  setBGMVolume,
  setSFXVolume,
  setMasterVolume,
  mute,
  unmute,
  toggleMute,
  getIsMuted,
  SFX_PATHS,
  BGM_PATHS,
  playAttackSound,
  playHitSound,
  playSpellSound,
  playUISound,
  playItemPickupSound,
  playItemUseSound,
  playEquipSound,
  playFootstepSound,
  playBGMTrack,
  getAudioCacheStats,
  clearAudioCache,
} from './audio-manager';

// Region Audio
export {
  REGION_BGM,
  AREA_TYPE_BGM,
  REGION_AMBIENT,
  COMBAT_BGM,
  BOSS_BGM,
  playRegionBGM,
  startCombatMusic,
  endCombatMusic,
  playAmbientSound,
  stopAmbientSound,
  setAmbientVolume,
  playWeaponAttack,
  playDamageSound,
  playElementalSound,
  UISounds,
  ItemSounds,
  playFootstep,
  preloadRegionAudio,
  preloadCommonSFX,
  getAudioState,
  stopAllGameAudio,
  resumeRegionAudio,
} from './region-audio';

// Dynamic Music System
export {
  MusicIntensity,
  initDynamicMusic,
  updateDynamicMusic,
  playStinger,
  forceIntensity,
  getCurrentMusicIntensity,
  getIntensityName,
  stopMusic,
  setMusicVolume,
} from './dynamic-music';
