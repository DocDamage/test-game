/**
 * Audio Manager
 * 
 * Handles all game audio including BGM and SFX using the Web Audio API.
 * Supports volume control, fading, and audio caching.
 */

// Audio context singleton
let audioContext: AudioContext | null = null;

// Audio cache
const audioCache: Map<string, AudioBuffer> = new Map();

// Volume settings
interface VolumeSettings {
  master: number;
  bgm: number;
  sfx: number;
}

const volumes: VolumeSettings = {
  master: 1.0,
  bgm: 0.7,
  sfx: 0.8,
};

let isMuted = false;

// Current BGM
let currentBGM: {
  source: AudioBufferSourceNode;
  gainNode: GainNode;
  url: string;
} | null = null;

/**
 * Initialize the audio context (must be called after user interaction)
 */
export function initAudio(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
}

/**
 * Get the audio context
 */
export function getAudioContext(): AudioContext {
  if (!audioContext) {
    return initAudio();
  }
  return audioContext;
}

/**
 * Load an audio file
 */
export async function loadAudio(url: string): Promise<AudioBuffer> {
  const cached = audioCache.get(url);
  if (cached) return cached;
  
  const ctx = getAudioContext();
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
  
  audioCache.set(url, audioBuffer);
  return audioBuffer;
}

/**
 * Preload multiple audio files
 */
export async function preloadAudio(urls: string[]): Promise<void> {
  await Promise.all(urls.map(url => loadAudio(url).catch(err => {
    console.warn(`Failed to load audio: ${url}`, err);
  })));
}

/**
 * Play a sound effect
 */
export function playSFX(url: string, volume: number = 1.0): void {
  if (isMuted) return;
  
  const ctx = getAudioContext();
  loadAudio(url).then(buffer => {
    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    
    source.buffer = buffer;
    gainNode.gain.value = volume * volumes.sfx * volumes.master;
    
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    source.start(0);
  }).catch(err => {
    console.warn('Failed to play SFX:', err);
  });
}

/**
 * Play background music with optional fade-in
 */
export function playBGM(url: string, fadeIn: boolean = true): void {
  if (currentBGM && currentBGM.url === url) return;
  
  stopBGM();
  
  const ctx = getAudioContext();
  loadAudio(url).then(buffer => {
    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    
    source.buffer = buffer;
    source.loop = true;
    
    if (fadeIn) {
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(
        volumes.bgm * volumes.master,
        ctx.currentTime + 1.0
      );
    } else {
      gainNode.gain.value = volumes.bgm * volumes.master;
    }
    
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    source.start(0);
    
    currentBGM = { source, gainNode, url };
  }).catch(err => {
    console.warn('Failed to play BGM:', err);
  });
}

/**
 * Stop background music with optional fade-out
 */
export function stopBGM(fadeOut: boolean = true): void {
  if (!currentBGM) return;
  
  const ctx = getAudioContext();
  
  if (fadeOut) {
    currentBGM.gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
    setTimeout(() => {
      currentBGM?.source.stop();
      currentBGM = null;
    }, 500);
  } else {
    currentBGM.source.stop();
    currentBGM = null;
  }
}

/**
 * Set BGM volume (0-1)
 */
export function setBGMVolume(volume: number): void {
  volumes.bgm = Math.max(0, Math.min(1, volume));
  if (currentBGM) {
    currentBGM.gainNode.gain.value = isMuted ? 0 : volumes.bgm * volumes.master;
  }
}

/**
 * Set SFX volume (0-1)
 */
export function setSFXVolume(volume: number): void {
  volumes.sfx = Math.max(0, Math.min(1, volume));
}

/**
 * Set master volume (0-1)
 */
export function setMasterVolume(volume: number): void {
  volumes.master = Math.max(0, Math.min(1, volume));
  if (currentBGM) {
    currentBGM.gainNode.gain.value = isMuted ? 0 : volumes.bgm * volumes.master;
  }
}

/**
 * Mute all audio
 */
export function mute(): void {
  isMuted = true;
  if (currentBGM) {
    currentBGM.gainNode.gain.value = 0;
  }
}

/**
 * Unmute all audio
 */
export function unmute(): void {
  isMuted = false;
  if (currentBGM) {
    currentBGM.gainNode.gain.value = volumes.bgm * volumes.master;
  }
}

/**
 * Toggle mute state
 */
export function toggleMute(): boolean {
  isMuted ? unmute() : mute();
  return isMuted;
}

/**
 * Check if audio is muted
 */
export function getIsMuted(): boolean {
  return isMuted;
}

// Sound effect paths (adjust to match your asset structure)
export const SFX_PATHS = {
  attack: {
    sword: 'assets/audio/sfx/sword.ogg',
    slash: 'assets/audio/sfx/slash.ogg',
    stab: 'assets/audio/sfx/stab.ogg',
  },
  hit: {
    enemy: 'assets/audio/sfx/hit_enemy.ogg',
    player: 'assets/audio/sfx/hit_player.ogg',
    critical: 'assets/audio/sfx/critical.ogg',
  },
  spell: {
    fire: 'assets/audio/sfx/fire.ogg',
    ice: 'assets/audio/sfx/ice.ogg',
    lightning: 'assets/audio/sfx/lightning.ogg',
    heal: 'assets/audio/sfx/heal.ogg',
    neutral: 'assets/audio/sfx/magic.ogg',
  },
  ui: {
    click: 'assets/audio/sfx/click.ogg',
    hover: 'assets/audio/sfx/hover.ogg',
    confirm: 'assets/audio/sfx/confirm.ogg',
    cancel: 'assets/audio/sfx/cancel.ogg',
    open: 'assets/audio/sfx/open.ogg',
    close: 'assets/audio/sfx/close.ogg',
  },
  item: {
    pickup: 'assets/audio/sfx/item_pickup.ogg',
    use: 'assets/audio/sfx/item_use.ogg',
    equip: 'assets/audio/sfx/equip.ogg',
  },
  footstep: {
    grass: 'assets/audio/sfx/footstep_grass.ogg',
    stone: 'assets/audio/sfx/footstep_stone.ogg',
    wood: 'assets/audio/sfx/footstep_wood.ogg',
  },
};

// BGM paths
export const BGM_PATHS = {
  town: 'assets/audio/bgm/town.ogg',
  dungeon: 'assets/audio/bgm/dungeon.ogg',
  battle: 'assets/audio/bgm/battle.ogg',
  boss: 'assets/audio/bgm/boss.ogg',
  victory: 'assets/audio/bgm/victory.ogg',
  gameOver: 'assets/audio/bgm/gameover.ogg',
  menu: 'assets/audio/bgm/menu.ogg',
};

// Helper functions for common sounds
export function playAttackSound(type: 'sword' | 'slash' | 'stab' = 'sword'): void {
  playSFX(SFX_PATHS.attack[type]);
}

export function playHitSound(type: 'enemy' | 'player' | 'critical' = 'enemy'): void {
  playSFX(SFX_PATHS.hit[type]);
}

export function playSpellSound(element: 'fire' | 'ice' | 'lightning' | 'heal' | 'neutral' = 'neutral'): void {
  playSFX(SFX_PATHS.spell[element]);
}

export function playUISound(type: 'click' | 'hover' | 'confirm' | 'cancel' | 'open' | 'close' = 'click'): void {
  playSFX(SFX_PATHS.ui[type], 0.5);
}

export function playItemPickupSound(): void {
  playSFX(SFX_PATHS.item.pickup);
}

export function playItemUseSound(): void {
  playSFX(SFX_PATHS.item.use);
}

export function playEquipSound(): void {
  playSFX(SFX_PATHS.item.equip);
}

export function playFootstepSound(surface: 'grass' | 'stone' | 'wood' = 'grass'): void {
  playSFX(SFX_PATHS.footstep[surface], 0.3);
}

// BGM helpers
export const playBGMTrack = {
  town: () => playBGM(BGM_PATHS.town),
  dungeon: () => playBGM(BGM_PATHS.dungeon),
  battle: () => playBGM(BGM_PATHS.battle),
  boss: () => playBGM(BGM_PATHS.boss),
  victory: () => playBGM(BGM_PATHS.victory),
  gameOver: () => playBGM(BGM_PATHS.gameOver),
  menu: () => playBGM(BGM_PATHS.menu),
};

/**
 * Pause background music (without stopping)
 */
export function pauseBGM(): void {
  if (!currentBGM) return;
  currentBGM.gainNode.gain.linearRampToValueAtTime(0, getAudioContext().currentTime + 0.3);
}

/**
 * Resume background music
 */
export function resumeBGM(): void {
  if (!currentBGM) return;
  currentBGM.gainNode.gain.linearRampToValueAtTime(
    volumes.bgm * volumes.master,
    getAudioContext().currentTime + 0.5
  );
}

/**
 * Alias for setBGMVolume for settings menu
 */
export const setMusicVolume = setBGMVolume;

/**
 * Get audio cache statistics
 */
export function getAudioCacheStats(): { size: number; urls: string[] } {
  return {
    size: audioCache.size,
    urls: Array.from(audioCache.keys()),
  };
}

/**
 * Clear audio cache
 */
export function clearAudioCache(): void {
  audioCache.clear();
}
