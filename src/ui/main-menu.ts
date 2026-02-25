/**
 * Main Menu
 * 
 * Title screen with New Game, Continue, Settings, and Quit options.
 * Animated background with game logo and version info.
 */

import { playBGM, playUISound, stopAllGameAudio } from '../audio';
import { hasSave, hasAutoSave } from '../save';
import { HeroId } from '../data/heroes';

interface MainMenuConfig {
  container: HTMLElement;
  onStartGame: (heroId: HeroId) => void;
  onContinueGame: () => void;
  onOpenSettings: () => void;
}

export class MainMenu {
  private container: HTMLElement;
  private config: MainMenuConfig;
  private isVisible: boolean = true;
  private selectedIndex: number = 0;
  private menuItems: Array<{ id: string; label: string; enabled: boolean; action: () => void }> = [];

  private elements: {
    overlay?: HTMLElement;
    menuContainer?: HTMLElement;
    menuItems: HTMLElement[];
    versionInfo?: HTMLElement;
  } = { menuItems: [] };

  constructor(config: MainMenuConfig) {
    this.container = config.container;
    this.config = config;
    this.createUI();
    this.setupMenuItems();
    this.updateMenuDisplay();
    this.startBackgroundMusic();
  }

  private createUI(): void {
    // Overlay with animated background
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'main-menu-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 50%, #0a0a1a 100%);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 5000;
      overflow: hidden;
    `;

    // Animated background particles (CSS)
    const bgAnimation = document.createElement('div');
    bgAnimation.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-image: 
        radial-gradient(circle at 20% 80%, rgba(120, 80, 160, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(80, 120, 160, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 40% 40%, rgba(160, 120, 80, 0.2) 0%, transparent 40%);
      animation: menuBgPulse 8s ease-in-out infinite;
    `;

    const style = document.createElement('style');
    style.textContent = `
      @keyframes menuBgPulse {
        0%, 100% { opacity: 0.5; transform: scale(1); }
        50% { opacity: 0.8; transform: scale(1.05); }
      }
      @keyframes titleGlow {
        0%, 100% { text-shadow: 0 0 20px rgba(255, 215, 0, 0.5); }
        50% { text-shadow: 0 0 40px rgba(255, 215, 0, 0.8), 0 0 60px rgba(255, 215, 0, 0.4); }
      }
    `;
    document.head.appendChild(style);

    // Logo/Title
    const title = document.createElement('h1');
    title.innerHTML = `
      <div style="
        font-size: 64px;
        font-weight: bold;
        background: linear-gradient(180deg, #ffd700 0%, #ffaa00 50%, #cc8800 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        text-shadow: none;
        filter: drop-shadow(0 0 20px rgba(255, 215, 0, 0.5));
        animation: titleGlow 3s ease-in-out infinite;
        letter-spacing: 4px;
        margin-bottom: 10px;
      ">LEGENDS OF</div>
      <div style="
        font-size: 48px;
        font-weight: bold;
        color: #aaaaff;
        text-shadow: 0 0 30px rgba(170, 170, 255, 0.5);
        letter-spacing: 8px;
      ">THE SHATTERED REALMS</div>
    `;
    title.style.cssText = `
      text-align: center;
      margin-bottom: 60px;
      font-family: 'Georgia', serif;
    `;

    // Menu container
    this.elements.menuContainer = document.createElement('div');
    this.elements.menuContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 15px;
      min-width: 300px;
    `;

    // Version info
    this.elements.versionInfo = document.createElement('div');
    this.elements.versionInfo.textContent = 'v1.0.0 - Demo';
    this.elements.versionInfo.style.cssText = `
      position: absolute;
      bottom: 20px;
      right: 20px;
      color: #666;
      font-size: 12px;
      font-family: 'Courier New', monospace;
    `;

    // Assemble
    this.elements.overlay.appendChild(bgAnimation);
    this.elements.overlay.appendChild(title);
    this.elements.overlay.appendChild(this.elements.menuContainer);
    this.elements.overlay.appendChild(this.elements.versionInfo);
    this.container.appendChild(this.elements.overlay);

    // Keyboard navigation
    document.addEventListener('keydown', this.handleKeyDown);
  }

  private setupMenuItems(): void {
    const hasContinue = hasSave(1) || hasSave(2) || hasSave(3) || hasAutoSave();

    this.menuItems = [
      {
        id: 'new',
        label: 'NEW GAME',
        enabled: true,
        action: () => this.startNewGame(),
      },
      {
        id: 'continue',
        label: 'CONTINUE',
        enabled: hasContinue,
        action: () => this.continueGame(),
      },
      {
        id: 'settings',
        label: 'SETTINGS',
        enabled: true,
        action: () => this.openSettings(),
      },
      {
        id: 'quit',
        label: 'QUIT',
        enabled: true,
        action: () => this.quitGame(),
      },
    ];

    // Create menu item elements
    this.menuItems.forEach((item, index) => {
      const el = document.createElement('button');
      el.className = 'menu-item';
      el.style.cssText = `
        padding: 18px 40px;
        background: transparent;
        border: 2px solid ${item.enabled ? '#4a4a6a' : '#333'};
        border-radius: 4px;
        color: ${item.enabled ? (index === this.selectedIndex ? '#ffd700' : '#fff') : '#555'};
        font-size: 20px;
        font-family: 'Courier New', monospace;
        font-weight: bold;
        letter-spacing: 2px;
        cursor: ${item.enabled ? 'pointer' : 'not-allowed'};
        transition: all 0.2s;
        text-transform: uppercase;
        position: relative;
        overflow: hidden;
      `;

      el.textContent = item.label;

      if (item.enabled) {
        el.onmouseenter = () => {
          this.selectedIndex = index;
          this.updateMenuDisplay();
          playUISound('hover');
        };

        el.onmouseleave = () => {
          el.style.background = 'transparent';
        };

        el.onclick = () => {
          playUISound('confirm');
          item.action();
        };
      }

      this.elements.menuItems.push(el);
      this.elements.menuContainer?.appendChild(el);
    });
  }

  private updateMenuDisplay(): void {
    this.elements.menuItems.forEach((el, index) => {
      const item = this.menuItems[index];
      const isSelected = index === this.selectedIndex && item.enabled;

      el.style.borderColor = isSelected ? '#ffd700' : (item.enabled ? '#4a4a6a' : '#333');
      el.style.color = isSelected ? '#ffd700' : (item.enabled ? '#fff' : '#555');
      el.style.background = isSelected ? 'rgba(255, 215, 0, 0.1)' : 'transparent';
      el.style.transform = isSelected ? 'scale(1.05)' : 'scale(1)';
      el.style.boxShadow = isSelected ? '0 0 20px rgba(255, 215, 0, 0.3)' : 'none';
    });
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.isVisible) return;

    const enabledIndices = this.menuItems
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.enabled)
      .map(({ index }) => index);

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        const prevIndex = enabledIndices.indexOf(this.selectedIndex);
        const newPrevIndex = prevIndex > 0 ? prevIndex - 1 : enabledIndices.length - 1;
        this.selectedIndex = enabledIndices[newPrevIndex];
        this.updateMenuDisplay();
        playUISound('hover');
        break;

      case 'ArrowDown':
        e.preventDefault();
        const nextIndex = enabledIndices.indexOf(this.selectedIndex);
        const newNextIndex = nextIndex < enabledIndices.length - 1 ? nextIndex + 1 : 0;
        this.selectedIndex = enabledIndices[newNextIndex];
        this.updateMenuDisplay();
        playUISound('hover');
        break;

      case 'Enter':
      case ' ': // Space
        e.preventDefault();
        const selected = this.menuItems[this.selectedIndex];
        if (selected?.enabled) {
          playUISound('confirm');
          selected.action();
        }
        break;
    }
  };

  private startNewGame(): void {
    this.showHeroSelect();
  }

  private showHeroSelect(): void {
    // Replace menu with hero selection
    const heroContainer = document.createElement('div');
    heroContainer.style.cssText = `
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      max-width: 800px;
    `;

    const heroes: Array<{ id: HeroId; name: string; title: string; element: string }> = [
      { id: HeroId.Kael, name: 'Kael', title: 'The Forgeborn', element: '🔥 Fire' },
      { id: HeroId.Lira, name: 'Lira', title: 'The Tidewalker', element: '💧 Water' },
      { id: HeroId.Finn, name: 'Finn', title: 'The Rootwarden', element: '🌿 Earth' },
      { id: HeroId.Sylas, name: 'Sylas', title: 'The Shadowveil', element: '🌑 Shadow' },
      { id: HeroId.Elara, name: 'Elara', title: 'The Stormdancer', element: '💨 Wind' },
      { id: HeroId.Thorne, name: 'Thorne', title: 'The Sparkwright', element: '⚡ Lightning' },
      { id: HeroId.Mira, name: 'Mira', title: 'The Luminara', element: '✨ Light' },
      { id: HeroId.Draven, name: 'Draven', title: 'The Deathveil', element: '💀 Spirit' },
    ];

    heroes.forEach(hero => {
      const card = document.createElement('button');
      card.style.cssText = `
        padding: 20px;
        background: rgba(255, 255, 255, 0.05);
        border: 2px solid #4a4a6a;
        border-radius: 8px;
        color: #fff;
        cursor: pointer;
        transition: all 0.2s;
        text-align: center;
      `;
      card.innerHTML = `
        <div style="font-size: 24px; margin-bottom: 10px;">${hero.element}</div>
        <div style="font-weight: bold; font-size: 18px;">${hero.name}</div>
        <div style="font-size: 12px; color: #888;">${hero.title}</div>
      `;

      card.onmouseenter = () => {
        card.style.borderColor = '#ffd700';
        card.style.background = 'rgba(255, 215, 0, 0.1)';
        playUISound('hover');
      };

      card.onmouseleave = () => {
        card.style.borderColor = '#4a4a6a';
        card.style.background = 'rgba(255, 255, 255, 0.05)';
      };

      card.onclick = () => {
        playUISound('confirm');
        this.hide();
        this.config.onStartGame(hero.id);
      };

      heroContainer.appendChild(card);
    });

    // Back button
    const backBtn = document.createElement('button');
    backBtn.textContent = '← Back';
    backBtn.style.cssText = `
      margin-top: 30px;
      padding: 12px 30px;
      background: transparent;
      border: 2px solid #4a4a6a;
      border-radius: 4px;
      color: #fff;
      cursor: pointer;
      font-size: 16px;
    `;
    backBtn.onclick = () => {
      playUISound('cancel');
      this.elements.menuContainer!.innerHTML = '';
      this.elements.menuItems = [];
      this.setupMenuItems();
      this.updateMenuDisplay();
    };

    this.elements.menuContainer!.innerHTML = '';
    this.elements.menuContainer!.appendChild(heroContainer);
    this.elements.menuContainer!.appendChild(backBtn);
  }

  private continueGame(): void {
    this.hide();
    this.config.onContinueGame();
  }

  private openSettings(): void {
    this.config.onOpenSettings();
  }

  private quitGame(): void {
    if (confirm('Are you sure you want to quit?')) {
      stopAllGameAudio();
      window.close();
      // Fallback if window.close() doesn't work
      document.body.innerHTML = '<div style="color: white; text-align: center; padding: 50px;">You can close this tab now.</div>';
    }
  }

  private startBackgroundMusic(): void {
    playBGM('assets/audio/bgm/Theme1_mvt.ogg');
  }

  /**
   * Show the main menu
   */
  show(): void {
    if (!this.elements.overlay) return;
    this.isVisible = true;
    this.elements.overlay.style.display = 'flex';
    this.startBackgroundMusic();
  }

  /**
   * Hide the main menu
   */
  hide(): void {
    if (!this.elements.overlay) return;
    this.isVisible = false;
    this.elements.overlay.style.display = 'none';
    stopAllGameAudio();
  }

  /**
   * Check if menu is visible
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Refresh menu (e.g., after save created)
   */
  refresh(): void {
    this.elements.menuContainer!.innerHTML = '';
    this.elements.menuItems = [];
    this.setupMenuItems();
    this.updateMenuDisplay();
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
 * Show intro cinematic/sequence
 */
export async function showIntroSequence(container: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const intro = document.createElement('div');
    intro.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #000;
      color: #fff;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 6000;
      font-family: 'Georgia', serif;
    `;

    const text = document.createElement('div');
    text.style.cssText = `
      text-align: center;
      max-width: 600px;
      line-height: 1.8;
      opacity: 0;
      animation: fadeInOut 8s ease-in-out forwards;
    `;

    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeInOut {
        0% { opacity: 0; transform: translateY(20px); }
        20% { opacity: 1; transform: translateY(0); }
        80% { opacity: 1; transform: translateY(0); }
        100% { opacity: 0; transform: translateY(-20px); }
      }
    `;
    document.head.appendChild(style);

    text.innerHTML = `
      <h2 style="color: #ffd700; margin-bottom: 30px;">The Shattering</h2>
      <p style="font-size: 18px; color: #ccc;">
        Long ago, the Prism of Eternity kept balance across the realms.
        When it shattered, chaos engulfed the world.
      </p>
      <p style="font-size: 18px; color: #ccc; margin-top: 20px;">
        Now, eight heroes must rise to restore what was lost...
      </p>
    `;

    intro.appendChild(text);
    container.appendChild(intro);

    setTimeout(() => {
      intro.remove();
      style.remove();
      resolve();
    }, 8000);
  });
}
