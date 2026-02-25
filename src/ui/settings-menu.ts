/**
 * Settings Menu
 * 
 * Comprehensive settings for Graphics, Audio, Controls, and Language.
 * Saves to localStorage for persistence.
 */

import { playUISound, setMasterVolume, setMusicVolume, setSFXVolume, setAmbientVolume } from '../audio';

interface GameSettings {
  graphics: {
    pixelPerfect: boolean;
    showFPS: boolean;
    screenShake: boolean;
    brightness: number;
    quality: 'low' | 'medium' | 'high';
  };
  audio: {
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    ambientVolume: number;
    muteWhenInactive: boolean;
  };
  controls: {
    keyMap: Record<string, string>;
    gamepadEnabled: boolean;
    gamepadSensitivity: number;
  };
  language: string;
  accessibility: {
    colorblindMode: 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia';
    highContrast: boolean;
    textSize: 'small' | 'medium' | 'large';
  };
}

const DEFAULT_SETTINGS: GameSettings = {
  graphics: {
    pixelPerfect: true,
    showFPS: false,
    screenShake: true,
    brightness: 100,
    quality: 'high',
  },
  audio: {
    masterVolume: 80,
    musicVolume: 70,
    sfxVolume: 100,
    ambientVolume: 60,
    muteWhenInactive: true,
  },
  controls: {
    keyMap: {
      moveUp: 'w',
      moveDown: 's',
      moveLeft: 'a',
      moveRight: 'd',
      interact: 'e',
      attack: ' ',
      skill: 'q',
      item: 'r',
      pause: 'Escape',
      questLog: 'Tab',
      inventory: 'i',
    },
    gamepadEnabled: true,
    gamepadSensitivity: 50,
  },
  language: 'en',
  accessibility: {
    colorblindMode: 'none',
    highContrast: false,
    textSize: 'medium',
  },
};

const SETTINGS_KEY = 'shattered-realms-settings';

let currentSettings: GameSettings = { ...DEFAULT_SETTINGS };

/**
 * Load settings from localStorage
 */
export function loadSettings(): GameSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      currentSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    }
  } catch {
    currentSettings = { ...DEFAULT_SETTINGS };
  }
  return currentSettings;
}

/**
 * Save settings to localStorage
 */
export function saveSettings(): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(currentSettings));
    applySettings();
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

/**
 * Get current settings
 */
export function getSettings(): GameSettings {
  return currentSettings;
}

/**
 * Update a specific setting
 */
export function updateSetting<T extends keyof GameSettings>(
  category: T,
  key: keyof GameSettings[T],
  value: GameSettings[T][typeof key]
): void {
  (currentSettings[category] as Record<string, unknown>)[key as string] = value;
  saveSettings();
}

/**
 * Apply settings to the game
 */
export function applySettings(): void {
  // Audio
  setMasterVolume(currentSettings.audio.masterVolume / 100);
  setMusicVolume(currentSettings.audio.musicVolume / 100);
  setSFXVolume(currentSettings.audio.sfxVolume / 100);
  setAmbientVolume(currentSettings.audio.ambientVolume / 100);

  // Graphics - brightness filter
  const brightness = currentSettings.graphics.brightness;
  document.body.style.filter = brightness !== 100 ? `brightness(${brightness}%)` : '';

  // Accessibility - colorblind filters
  applyColorblindFilter(currentSettings.accessibility.colorblindMode);

  // Accessibility - text size
  const textSize = currentSettings.accessibility.textSize;
  const root = document.documentElement;
  root.style.setProperty('--ui-scale', textSize === 'small' ? '0.9' : textSize === 'large' ? '1.1' : '1');

  // High contrast
  if (currentSettings.accessibility.highContrast) {
    document.body.classList.add('high-contrast');
  } else {
    document.body.classList.remove('high-contrast');
  }
}

function applyColorblindFilter(mode: GameSettings['accessibility']['colorblindMode']): void {
  const filters: Record<typeof mode, string> = {
    none: '',
    deuteranopia: 'url(#deuteranopia)',
    protanopia: 'url(#protanopia)',
    tritanopia: 'url(#tritanopia)',
  };

  // Remove existing filter SVG
  const existingSvg = document.getElementById('colorblind-filters');
  if (existingSvg) existingSvg.remove();

  if (mode !== 'none') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'colorblind-filters';
    svg.style.cssText = 'position: absolute; width: 0; height: 0;';
    
    svg.innerHTML = `
      <defs>
        <filter id="deuteranopia">
          <feColorMatrix type="matrix" values="0.43 0.72 -0.15 0 0 0.34 0.57 0.09 0 0 -0.02 0.03 1 0 0 0 0 0 1 0"/>
        </filter>
        <filter id="protanopia">
          <feColorMatrix type="matrix" values="0.57 0.43 0 0 0 0.56 0.44 0 0 0 0 0.24 0.76 0 0 0 0 0 1 0"/>
        </filter>
        <filter id="tritanopia">
          <feColorMatrix type="matrix" values="0.95 0.05 0 0 0 0 0.43 0.57 0 0 0 0.48 0.52 0 0 0 0 0 1 0"/>
        </filter>
      </defs>
    `;
    document.body.appendChild(svg);
  }

  const gameCanvas = document.querySelector('canvas');
  if (gameCanvas) {
    gameCanvas.style.filter = filters[mode];
  }
}

interface SettingsMenuConfig {
  container: HTMLElement;
  onClose: () => void;
}

export class SettingsMenu {
  private container: HTMLElement;
  private config: SettingsMenuConfig;
  private isVisible: boolean = false;
  private currentTab: 'graphics' | 'audio' | 'controls' | 'accessibility' = 'graphics';

  private elements: {
    overlay?: HTMLElement;
    tabs?: HTMLElement;
    content?: HTMLElement;
    backButton?: HTMLElement;
  } = {};

  constructor(config: SettingsMenuConfig) {
    this.container = config.container;
    this.config = config;
    this.createUI();
    this.loadSettingsFromStorage();
  }

  private createUI(): void {
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'settings-menu-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.95);
      display: none;
      flex-direction: column;
      z-index: 4500;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      align-items: center;
      padding: 20px 40px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    `;

    const title = document.createElement('h2');
    title.textContent = 'SETTINGS';
    title.style.cssText = `
      font-size: 24px;
      color: #ffd700;
      margin: 0;
      font-weight: bold;
      letter-spacing: 2px;
    `;

    this.elements.backButton = document.createElement('button');
    this.elements.backButton.textContent = '← Back';
    this.elements.backButton.style.cssText = `
      margin-left: auto;
      padding: 10px 20px;
      background: transparent;
      border: 1px solid #4a4a6a;
      border-radius: 4px;
      color: #fff;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s;
    `;
    this.elements.backButton.onmouseenter = () => {
      this.elements.backButton!.style.borderColor = '#ffd700';
      this.elements.backButton!.style.color = '#ffd700';
    };
    this.elements.backButton.onmouseleave = () => {
      this.elements.backButton!.style.borderColor = '#4a4a6a';
      this.elements.backButton!.style.color = '#fff';
    };
    this.elements.backButton.onclick = () => {
      playUISound('cancel');
      this.hide();
      this.config.onClose();
    };

    header.appendChild(title);
    header.appendChild(this.elements.backButton);

    // Tabs
    this.elements.tabs = document.createElement('div');
    this.elements.tabs.style.cssText = `
      display: flex;
      padding: 0 40px;
      gap: 30px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    `;

    const tabs: Array<{ id: 'graphics' | 'audio' | 'controls' | 'accessibility'; label: string; icon: string }> = [
      { id: 'graphics', label: 'Graphics', icon: '🎨' },
      { id: 'audio', label: 'Audio', icon: '🔊' },
      { id: 'controls', label: 'Controls', icon: '🎮' },
      { id: 'accessibility', label: 'Accessibility', icon: '♿' },
    ];

    tabs.forEach(tab => {
      const btn = document.createElement('button');
      btn.style.cssText = `
        padding: 15px 20px;
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        color: ${tab.id === this.currentTab ? '#ffd700' : '#888'};
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.2s;
      `;
      btn.innerHTML = `${tab.icon} ${tab.label}`;
      btn.onclick = () => {
        playUISound('confirm');
        this.switchTab(tab.id);
      };
      btn.dataset.tab = tab.id;
      this.elements.tabs!.appendChild(btn);
    });

    // Content area
    this.elements.content = document.createElement('div');
    this.elements.content.style.cssText = `
      flex: 1;
      padding: 30px 40px;
      overflow-y: auto;
    `;

    // Assemble
    this.elements.overlay.appendChild(header);
    this.elements.overlay.appendChild(this.elements.tabs);
    this.elements.overlay.appendChild(this.elements.content);
    this.container.appendChild(this.elements.overlay);

    // Keyboard handler
    document.addEventListener('keydown', this.handleKeyDown);

    // Render initial tab
    this.renderGraphicsTab();
  }

  private switchTab(tab: typeof this.currentTab): void {
    this.currentTab = tab;

    // Update tab buttons
    this.elements.tabs!.querySelectorAll('button').forEach(btn => {
      const isActive = btn.dataset.tab === tab;
      btn.style.color = isActive ? '#ffd700' : '#888';
      btn.style.borderBottomColor = isActive ? '#ffd700' : 'transparent';
    });

    // Render tab content
    this.elements.content!.innerHTML = '';
    switch (tab) {
      case 'graphics':
        this.renderGraphicsTab();
        break;
      case 'audio':
        this.renderAudioTab();
        break;
      case 'controls':
        this.renderControlsTab();
        break;
      case 'accessibility':
        this.renderAccessibilityTab();
        break;
    }
  }

  private renderGraphicsTab(): void {
    const settings = currentSettings.graphics;
    
    this.addToggle('Pixel Perfect Rendering', settings.pixelPerfect, (v) => {
      updateSetting('graphics', 'pixelPerfect', v);
    });
    
    this.addToggle('Show FPS Counter', settings.showFPS, (v) => {
      updateSetting('graphics', 'showFPS', v);
    });
    
    this.addToggle('Screen Shake Effects', settings.screenShake, (v) => {
      updateSetting('graphics', 'screenShake', v);
    });
    
    this.addSlider('Brightness', settings.brightness, 50, 150, '%', (v) => {
      updateSetting('graphics', 'brightness', v);
    });

    this.addSelect('Quality', settings.quality, [
      { value: 'low', label: 'Low' },
      { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High' },
    ], (v) => {
      updateSetting('graphics', 'quality', v);
    });
  }

  private renderAudioTab(): void {
    const settings = currentSettings.audio;

    this.addSlider('Master Volume', settings.masterVolume, 0, 100, '%', (v) => {
      updateSetting('audio', 'masterVolume', v);
    });

    this.addSlider('Music Volume', settings.musicVolume, 0, 100, '%', (v) => {
      updateSetting('audio', 'musicVolume', v);
    });

    this.addSlider('SFX Volume', settings.sfxVolume, 0, 100, '%', (v) => {
      updateSetting('audio', 'sfxVolume', v);
    });

    this.addSlider('Ambient Volume', settings.ambientVolume, 0, 100, '%', (v) => {
      updateSetting('audio', 'ambientVolume', v);
    });

    this.addToggle('Mute When Inactive', settings.muteWhenInactive, (v) => {
      updateSetting('audio', 'muteWhenInactive', v);
    });
  }

  private renderControlsTab(): void {
    const settings = currentSettings.controls;
    const keyMap = settings.keyMap;

    // Show current bindings
    Object.entries(keyMap).forEach(([action, key]) => {
      const actionName = action.replace(/([A-Z])/g, ' $1').trim();
      this.addKeyBinding(actionName, key, (newKey) => {
        keyMap[action] = newKey;
        updateSetting('controls', 'keyMap', keyMap);
      });
    });

    this.addToggle('Enable Gamepad', settings.gamepadEnabled, (v) => {
      updateSetting('controls', 'gamepadEnabled', v);
    });

    this.addSlider('Gamepad Sensitivity', settings.gamepadSensitivity, 0, 100, '%', (v) => {
      updateSetting('controls', 'gamepadSensitivity', v);
    });

    // Reset button
    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset to Defaults';
    resetBtn.style.cssText = `
      margin-top: 20px;
      padding: 12px 24px;
      background: #333;
      border: 1px solid #555;
      border-radius: 4px;
      color: #fff;
      cursor: pointer;
      font-size: 14px;
    `;
    resetBtn.onclick = () => {
      if (confirm('Reset all controls to default?')) {
        currentSettings.controls.keyMap = { ...DEFAULT_SETTINGS.controls.keyMap };
        saveSettings();
        this.renderControlsTab();
      }
    };
    this.elements.content!.appendChild(resetBtn);
  }

  private renderAccessibilityTab(): void {
    const settings = currentSettings.accessibility;

    this.addSelect('Colorblind Mode', settings.colorblindMode, [
      { value: 'none', label: 'None' },
      { value: 'deuteranopia', label: 'Deuteranopia (Green-Blind)' },
      { value: 'protanopia', label: 'Protanopia (Red-Blind)' },
      { value: 'tritanopia', label: 'Tritanopia (Blue-Blind)' },
    ], (v) => {
      updateSetting('accessibility', 'colorblindMode', v);
    });

    this.addToggle('High Contrast Mode', settings.highContrast, (v) => {
      updateSetting('accessibility', 'highContrast', v);
    });

    this.addSelect('Text Size', settings.textSize, [
      { value: 'small', label: 'Small' },
      { value: 'medium', label: 'Medium' },
      { value: 'large', label: 'Large' },
    ], (v) => {
      updateSetting('accessibility', 'textSize', v);
    });
  }

  // UI Helpers
  private addSettingRow(label: string): HTMLElement {
    const row = document.createElement('div');
    row.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    `;

    const labelEl = document.createElement('span');
    labelEl.textContent = label;
    labelEl.style.cssText = 'color: #fff; font-size: 14px;';

    row.appendChild(labelEl);
    this.elements.content!.appendChild(row);

    return row;
  }

  private addToggle(label: string, value: boolean, onChange: (v: boolean) => void): void {
    const row = this.addSettingRow(label);

    const toggle = document.createElement('button');
    toggle.style.cssText = `
      width: 50px;
      height: 26px;
      background: ${value ? '#4CAF50' : '#333'};
      border: none;
      border-radius: 13px;
      cursor: pointer;
      position: relative;
      transition: background 0.2s;
    `;

    const knob = document.createElement('span');
    knob.style.cssText = `
      position: absolute;
      top: 3px;
      left: ${value ? '27px' : '3px'};
      width: 20px;
      height: 20px;
      background: #fff;
      border-radius: 50%;
      transition: left 0.2s;
    `;

    toggle.appendChild(knob);
    toggle.onclick = () => {
      const newValue = !value;
      playUISound('confirm');
      toggle.style.background = newValue ? '#4CAF50' : '#333';
      knob.style.left = newValue ? '27px' : '3px';
      onChange(newValue);
    };

    row.appendChild(toggle);
  }

  private addSlider(
    label: string,
    value: number,
    min: number,
    max: number,
    unit: string,
    onChange: (v: number) => void
  ): void {
    const row = this.addSettingRow(`${label}: ${value}${unit}`);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = String(min);
    slider.max = String(max);
    slider.value = String(value);
    slider.style.cssText = `
      width: 200px;
      cursor: pointer;
    `;

    slider.oninput = () => {
      const newValue = parseInt(slider.value);
      row.firstElementChild!.textContent = `${label}: ${newValue}${unit}`;
      onChange(newValue);
    };

    row.appendChild(slider);
  }

  private addSelect<T extends string>(
    label: string,
    value: T,
    options: Array<{ value: T; label: string }>,
    onChange: (v: T) => void
  ): void {
    const row = this.addSettingRow(label);

    const select = document.createElement('select');
    select.style.cssText = `
      padding: 8px 12px;
      background: #222;
      border: 1px solid #444;
      border-radius: 4px;
      color: #fff;
      font-size: 14px;
      cursor: pointer;
    `;

    options.forEach(opt => {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = opt.label;
      option.selected = opt.value === value;
      select.appendChild(option);
    });

    select.onchange = () => {
      playUISound('confirm');
      onChange(select.value as T);
    };

    row.appendChild(select);
  }

  private addKeyBinding(label: string, currentKey: string, onChange: (key: string) => void): void {
    const row = this.addSettingRow(label);

    const keyBtn = document.createElement('button');
    keyBtn.textContent = currentKey.toUpperCase();
    keyBtn.style.cssText = `
      padding: 8px 16px;
      background: #222;
      border: 1px solid #444;
      border-radius: 4px;
      color: #fff;
      font-family: monospace;
      cursor: pointer;
      min-width: 80px;
    `;

    keyBtn.onclick = () => {
      keyBtn.textContent = 'Press key...';
      keyBtn.style.borderColor = '#ffd700';

      const handler = (e: KeyboardEvent) => {
        e.preventDefault();
        const key = e.key === ' ' ? 'Space' : e.key;
        keyBtn.textContent = key.toUpperCase();
        keyBtn.style.borderColor = '#444';
        onChange(key);
        document.removeEventListener('keydown', handler);
      };

      document.addEventListener('keydown', handler, { once: true });
    };

    row.appendChild(keyBtn);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.isVisible) return;
    if (e.key === 'Escape') {
      playUISound('cancel');
      this.hide();
      this.config.onClose();
    }
  };

  private loadSettingsFromStorage(): void {
    loadSettings();
  }

  /**
   * Show settings menu
   */
  show(): void {
    if (!this.elements.overlay) return;
    
    this.isVisible = true;
    this.elements.overlay.style.display = 'flex';
    requestAnimationFrame(() => {
      this.elements.overlay!.style.opacity = '1';
    });

    // Re-render current tab to reflect any external changes
    this.switchTab(this.currentTab);
  }

  /**
   * Hide settings menu
   */
  hide(): void {
    if (!this.elements.overlay) return;
    
    this.isVisible = false;
    this.elements.overlay.style.opacity = '0';
    setTimeout(() => {
      this.elements.overlay!.style.display = 'none';
    }, 300);
  }

  /**
   * Check if visible
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Destroy the menu
   */
  destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    if (this.elements.overlay) {
      this.container.removeChild(this.elements.overlay);
    }
  }
}

/**
 * Quick settings panel (for pause menu)
 */
export function createQuickSettings(container: HTMLElement): HTMLElement {
  const panel = document.createElement('div');
  container.appendChild(panel);
  const settings = getSettings();

  // Simple audio controls
  panel.innerHTML = `
    <div style="margin-bottom: 20px;">
      <label style="color: #888; font-size: 12px; display: block; margin-bottom: 5px;">Master Volume</label>
      <input type="range" min="0" max="100" value="${settings.audio.masterVolume}" 
        style="width: 200px;" class="master-vol">
    </div>
    <div style="margin-bottom: 20px;">
      <label style="color: #888; font-size: 12px; display: block; margin-bottom: 5px;">Music Volume</label>
      <input type="range" min="0" max="100" value="${settings.audio.musicVolume}" 
        style="width: 200px;" class="music-vol">
    </div>
  `;

  panel.querySelector('.master-vol')?.addEventListener('input', (e) => {
    const val = parseInt((e.target as HTMLInputElement).value);
    updateSetting('audio', 'masterVolume', val);
  });

  panel.querySelector('.music-vol')?.addEventListener('input', (e) => {
    const val = parseInt((e.target as HTMLInputElement).value);
    updateSetting('audio', 'musicVolume', val);
  });

  return panel;
}
