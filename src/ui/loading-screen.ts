/**
 * Loading Screen
 * 
 * Area transition screens with progress bar, tips, and visual effects.
 * Supports different loading types: fast transitions, long loads, and teleportation.
 */

import { playUISound } from '../audio';

interface LoadingTip {
  category: 'combat' | 'exploration' | 'lore' | 'mechanics';
  text: string;
}

const LOADING_TIPS: LoadingTip[] = [
  // Combat tips
  { category: 'combat', text: 'Use elemental attacks against enemies weak to that element.' },
  { category: 'combat', text: 'Balance your TP usage between attacks and skills.' },
  { category: 'combat', text: 'Defeat enemies to earn experience and level up.' },
  { category: 'combat', text: 'Bosses often have predictable attack patterns.' },
  { category: 'combat', text: 'Keep your health topped up with potions.' },
  { category: 'combat', text: 'Status effects can turn the tide of battle.' },
  
  // Exploration tips
  { category: 'exploration', text: 'Search every corner for hidden treasure chests.' },
  { category: 'exploration', text: 'Talk to NPCs - they might have valuable information.' },
  { category: 'exploration', text: 'Return to previous areas when you gain new abilities.' },
  { category: 'exploration', text: 'Save often at Crystal Shrines.' },
  { category: 'exploration', text: 'Some paths require solving puzzles first.' },
  
  // Lore tips
  { category: 'lore', text: 'The Prism of Eternity shattered into 8 elemental fragments.' },
  { category: 'lore', text: 'Kael Thunderheart forged weapons for the ancient guardians.' },
  { category: 'lore', text: 'The Shadowveil clan protects secrets from the ancient war.' },
  { category: 'lore', text: 'Elemental attunement determines a hero\'s magical abilities.' },
  { category: 'lore', text: 'The Academy Arcanum preserves knowledge from before the Shattering.' },
  
  // Mechanics tips
  { category: 'mechanics', text: 'Press TAB to open your quest log.' },
  { category: 'mechanics', text: 'Press I to manage your inventory.' },
  { category: 'mechanics', text: 'Press ESC to pause the game.' },
  { category: 'mechanics', text: 'Press E to interact with NPCs and objects.' },
  { category: 'mechanics', text: 'Use the Save/Load menu to manage multiple playthroughs.' },
];

interface LoadingScreenConfig {
  container: HTMLElement;
}

export class LoadingScreen {
  private container: HTMLElement;
  private elements: {
    overlay?: HTMLElement;
    title?: HTMLElement;
    subtitle?: HTMLElement;
    progressBar?: HTMLElement;
    progressFill?: HTMLElement;
    progressText?: HTMLElement;
    tipContainer?: HTMLElement;
    tipText?: HTMLElement;
    tipCategory?: HTMLElement;
  } = {};

  private isLoading: boolean = false;
  private currentProgress: number = 0;
  private targetProgress: number = 0;

  constructor(config: LoadingScreenConfig) {
    this.container = config.container;
    this.createUI();
  }

  private createUI(): void {
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'loading-screen-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 50%, #0a0a1a 100%);
      display: none;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 5500;
      opacity: 0;
      transition: opacity 0.5s ease;
    `;

    // Animated background
    const bgAnimation = document.createElement('div');
    bgAnimation.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-image: 
        radial-gradient(circle at 20% 80%, rgba(120, 80, 160, 0.2) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(80, 120, 160, 0.2) 0%, transparent 50%);
      animation: loadingBgPulse 4s ease-in-out infinite;
    `;

    const style = document.createElement('style');
    style.textContent = `
      @keyframes loadingBgPulse {
        0%, 100% { opacity: 0.3; transform: scale(1); }
        50% { opacity: 0.6; transform: scale(1.1); }
      }
      @keyframes progressShine {
        0% { background-position: -200% 0; }
        100% { background-position: 200% 0; }
      }
    `;
    document.head.appendChild(style);

    // Title
    this.elements.title = document.createElement('h2');
    this.elements.title.style.cssText = `
      font-size: 36px;
      color: #fff;
      margin-bottom: 10px;
      font-weight: bold;
      letter-spacing: 2px;
      text-shadow: 0 0 20px rgba(255, 255, 255, 0.3);
    `;

    // Subtitle (area name)
    this.elements.subtitle = document.createElement('p');
    this.elements.subtitle.style.cssText = `
      font-size: 18px;
      color: #aaaaff;
      margin-bottom: 40px;
      font-style: italic;
    `;

    // Progress bar container
    const progressContainer = document.createElement('div');
    progressContainer.style.cssText = `
      width: 400px;
      margin-bottom: 60px;
    `;

    this.elements.progressBar = document.createElement('div');
    this.elements.progressBar.style.cssText = `
      width: 100%;
      height: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      overflow: hidden;
      position: relative;
    `;

    this.elements.progressFill = document.createElement('div');
    this.elements.progressFill.style.cssText = `
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #ffd700, #ffaa00, #ffd700);
      background-size: 200% 100%;
      animation: progressShine 2s linear infinite;
      border-radius: 4px;
      transition: width 0.2s ease-out;
    `;

    this.elements.progressText = document.createElement('div');
    this.elements.progressText.style.cssText = `
      text-align: center;
      color: #888;
      font-size: 12px;
      margin-top: 10px;
      font-family: 'Courier New', monospace;
    `;

    this.elements.progressBar.appendChild(this.elements.progressFill);
    progressContainer.appendChild(this.elements.progressBar);
    progressContainer.appendChild(this.elements.progressText);

    // Tip container
    this.elements.tipContainer = document.createElement('div');
    this.elements.tipContainer.style.cssText = `
      max-width: 500px;
      padding: 20px 30px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      text-align: center;
    `;

    this.elements.tipCategory = document.createElement('div');
    this.elements.tipCategory.style.cssText = `
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #ffd700;
      margin-bottom: 10px;
    `;

    this.elements.tipText = document.createElement('p');
    this.elements.tipText.style.cssText = `
      font-size: 14px;
      color: #ccc;
      line-height: 1.6;
      font-style: italic;
    `;

    this.elements.tipContainer.appendChild(this.elements.tipCategory);
    this.elements.tipContainer.appendChild(this.elements.tipText);

    // Assemble
    this.elements.overlay.appendChild(bgAnimation);
    this.elements.overlay.appendChild(this.elements.title);
    this.elements.overlay.appendChild(this.elements.subtitle);
    this.elements.overlay.appendChild(progressContainer);
    this.elements.overlay.appendChild(this.elements.tipContainer);
    this.container.appendChild(this.elements.overlay);
  }

  /**
   * Show loading screen
   */
  show(title: string, subtitle?: string): void {
    if (!this.elements.overlay) return;

    this.isLoading = true;
    this.currentProgress = 0;
    this.targetProgress = 0;

    // Update text
    this.elements.title!.textContent = title;
    this.elements.subtitle!.textContent = subtitle || '';
    this.elements.subtitle!.style.display = subtitle ? 'block' : 'none';

    // Select random tip
    const tip = this.selectRandomTip();
    this.elements.tipCategory!.textContent = `${tip.category}`;
    this.elements.tipText!.textContent = `💡 ${tip.text}`;

    // Show overlay
    this.elements.overlay.style.display = 'flex';
    requestAnimationFrame(() => {
      this.elements.overlay!.style.opacity = '1';
    });

    // Start progress animation
    this.animateProgress();

    playUISound('open');

    // Dispatch event
    window.dispatchEvent(new CustomEvent('game:loading:start'));
  }

  /**
   * Update loading progress
   */
  setProgress(progress: number): void {
    this.targetProgress = Math.max(0, Math.min(100, progress));
  }

  /**
   * Set loading status text
   */
  setStatus(text: string): void {
    if (this.elements.progressText) {
      this.elements.progressText.textContent = text;
    }
  }

  /**
   * Hide loading screen
   */
  hide(): void {
    if (!this.elements.overlay) return;

    this.isLoading = false;
    
    this.elements.overlay.style.opacity = '0';
    setTimeout(() => {
      this.elements.overlay!.style.display = 'none';
    }, 500);

    // Dispatch event
    window.dispatchEvent(new CustomEvent('game:loading:end'));
  }

  /**
   * Check if loading is active
   */
  isActive(): boolean {
    return this.isLoading;
  }

  /**
   * Transition to an area with loading screen
   */
  async transitionTo(
    areaName: string,
    subtitle: string,
    loadFn: () => Promise<void>,
    duration: number = 2000
  ): Promise<void> {
    return new Promise((resolve) => {
      this.show(areaName, subtitle);

      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += 100 / (duration / 50); // Update every 50ms
        this.setProgress(Math.min(90, progress)); // Cap at 90% until load completes

        // Update status messages
        if (progress < 30) this.setStatus('Initializing...');
        else if (progress < 60) this.setStatus('Loading resources...');
        else if (progress < 80) this.setStatus('Preparing area...');
      }, 50);

      // Perform the actual loading
      loadFn().then(() => {
        clearInterval(progressInterval);
        this.setProgress(100);
        this.setStatus('Complete!');

        setTimeout(() => {
          this.hide();
          resolve();
        }, 500);
      });
    });
  }

  /**
   * Quick transition (for fast area changes)
   */
  async quickTransition(areaName: string): Promise<void> {
    return new Promise((resolve) => {
      this.show('Entering', areaName);

      // Quick progress
      setTimeout(() => this.setProgress(33), 100);
      setTimeout(() => this.setProgress(66), 200);
      setTimeout(() => this.setProgress(100), 300);

      setTimeout(() => {
        this.hide();
        resolve();
      }, 600);
    });
  }

  /**
   * Show death/respawn screen
   */
  async showRespawn(location: string): Promise<void> {
    return new Promise((resolve) => {
      this.show('You Have Fallen', `Respawning at ${location}...`);
      this.elements.tipContainer!.style.display = 'none';

      // Dark red theme
      this.elements.overlay!.style.background = 'linear-gradient(135deg, #1a0a0a 0%, #3e1a1a 50%, #1a0a0a 100%)';

      setTimeout(() => this.setProgress(50), 500);
      setTimeout(() => this.setProgress(100), 1500);

      setTimeout(() => {
        this.elements.tipContainer!.style.display = 'block';
        this.elements.overlay!.style.background = '';
        this.hide();
        resolve();
      }, 2000);
    });
  }

  private selectRandomTip(): LoadingTip {
    const index = Math.floor(Math.random() * LOADING_TIPS.length);
    return LOADING_TIPS[index];
  }

  private animateProgress(): void {
    if (!this.isLoading) return;

    // Smoothly interpolate current progress towards target
    const diff = this.targetProgress - this.currentProgress;
    if (Math.abs(diff) > 0.1) {
      this.currentProgress += diff * 0.1;
      
      if (this.elements.progressFill) {
        this.elements.progressFill.style.width = `${this.currentProgress}%`;
      }
      
      if (this.elements.progressText) {
        this.elements.progressText.textContent = `${Math.round(this.currentProgress)}%`;
      }
    }

    requestAnimationFrame(() => this.animateProgress());
  }

  /**
   * Add a custom tip
   */
  addTip(category: LoadingTip['category'], text: string): void {
    LOADING_TIPS.push({ category, text });
  }

  /**
   * Destroy the loading screen
   */
  destroy(): void {
    this.isLoading = false;
    if (this.elements.overlay) {
      this.container.removeChild(this.elements.overlay);
    }
  }
}

/**
 * Simple area transition helper
 */
export async function showAreaTransition(
  container: HTMLElement,
  fromArea: string,
  toArea: string
): Promise<void> {
  const screen = new LoadingScreen({ container });
  
  return new Promise((resolve) => {
    screen.transitionTo(
      toArea,
      `Traveling from ${fromArea}...`,
      async () => {
        // Simulate some work
        await new Promise(r => setTimeout(r, 1000));
      },
      2000
    ).then(() => {
      screen.destroy();
      resolve();
    });
  });
}
