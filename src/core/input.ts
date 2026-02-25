/**
 * Input Manager
 * 
 * Handles keyboard and gamepad input.
 * Provides a clean API for checking input states.
 */

// Key states
interface KeyState {
  pressed: boolean;
  justPressed: boolean;
  justReleased: boolean;
}

// Input manager state
class InputManager {
  private keys: Map<string, KeyState> = new Map();
  
  // Direction input (normalized)
  public axisX: number = 0;
  public axisY: number = 0;
  
  // Action buttons
  public attack: boolean = false;
  public attackJustPressed: boolean = false;
  public spell: boolean = false;
  public spellJustPressed: boolean = false;
  public interact: boolean = false;
  public interactJustPressed: boolean = false;
  public menu: boolean = false;
  public menuJustPressed: boolean = false;
  
  // Movement keys
  private readonly KEY_UP = ['ArrowUp', 'KeyW', 'Numpad8'];
  private readonly KEY_DOWN = ['ArrowDown', 'KeyS', 'Numpad2'];
  private readonly KEY_LEFT = ['ArrowLeft', 'KeyA', 'Numpad4'];
  private readonly KEY_RIGHT = ['ArrowRight', 'KeyD', 'Numpad6'];
  
  // Action keys
  private readonly KEY_ATTACK = ['Space', 'KeyZ', 'KeyJ'];
  private readonly KEY_SPELL = ['KeyX', 'KeyK', 'ShiftLeft'];
  private readonly KEY_INTERACT = ['KeyE', 'Enter', 'KeyC'];
  private readonly KEY_MENU = ['Escape', 'KeyI', 'Tab'];

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.handleKeyUp(e));
    
    // Prevent default for game keys to avoid scrolling
    window.addEventListener('keydown', (e) => {
      if (this.isGameKey(e.code)) {
        e.preventDefault();
      }
    });
  }

  private isGameKey(code: string): boolean {
    return [
      ...this.KEY_UP, ...this.KEY_DOWN, ...this.KEY_LEFT, ...this.KEY_RIGHT,
      ...this.KEY_ATTACK, ...this.KEY_SPELL, ...this.KEY_INTERACT, ...this.KEY_MENU,
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'
    ].includes(code);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const keyState = this.getKeyState(event.code);
    if (!keyState.pressed) {
      keyState.justPressed = true;
    }
    keyState.pressed = true;
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const keyState = this.getKeyState(event.code);
    keyState.pressed = false;
    keyState.justReleased = true;
  }

  private getKeyState(code: string): KeyState {
    if (!this.keys.has(code)) {
      this.keys.set(code, {
        pressed: false,
        justPressed: false,
        justReleased: false,
      });
    }
    return this.keys.get(code)!;
  }

  /**
   * Check if a key is currently held down
   */
  isKeyDown(code: string): boolean {
    return this.getKeyState(code).pressed;
  }

  /**
   * Check if a key was just pressed this frame
   */
  isKeyJustPressed(code: string): boolean {
    return this.getKeyState(code).justPressed;
  }

  /**
   * Check if a key was just released this frame
   */
  isKeyJustReleased(code: string): boolean {
    return this.getKeyState(code).justReleased;
  }

  /**
   * Check if any key in a list is down
   */
  private isAnyKeyDown(codes: string[]): boolean {
    return codes.some(code => this.isKeyDown(code));
  }

  /**
   * Check if any key in a list was just pressed
   */
  private isAnyKeyJustPressed(codes: string[]): boolean {
    return codes.some(code => this.isKeyJustPressed(code));
  }

  /**
   * Update input state - call this once per frame
   */
  update(): void {
    // Update movement axes
    const up = this.isAnyKeyDown(this.KEY_UP);
    const down = this.isAnyKeyDown(this.KEY_DOWN);
    const left = this.isAnyKeyDown(this.KEY_LEFT);
    const right = this.isAnyKeyDown(this.KEY_RIGHT);
    
    this.axisX = 0;
    this.axisY = 0;
    
    if (left) this.axisX -= 1;
    if (right) this.axisX += 1;
    if (up) this.axisY -= 1;
    if (down) this.axisY += 1;
    
    // Normalize diagonal movement
    if (this.axisX !== 0 && this.axisY !== 0) {
      const length = Math.sqrt(this.axisX * this.axisX + this.axisY * this.axisY);
      this.axisX /= length;
      this.axisY /= length;
    }
    
    // Update action buttons
    this.attack = this.isAnyKeyDown(this.KEY_ATTACK);
    this.attackJustPressed = this.isAnyKeyJustPressed(this.KEY_ATTACK);
    
    this.spell = this.isAnyKeyDown(this.KEY_SPELL);
    this.spellJustPressed = this.isAnyKeyJustPressed(this.KEY_SPELL);
    
    this.interact = this.isAnyKeyDown(this.KEY_INTERACT);
    this.interactJustPressed = this.isAnyKeyJustPressed(this.KEY_INTERACT);
    
    this.menu = this.isAnyKeyDown(this.KEY_MENU);
    this.menuJustPressed = this.isAnyKeyJustPressed(this.KEY_MENU);
    
    // Reset justPressed/justReleased states
    for (const keyState of this.keys.values()) {
      keyState.justPressed = false;
      keyState.justReleased = false;
    }
  }

  /**
   * Clean up event listeners
   */
  destroy(): void {
    // Event listeners are automatically cleaned up when window is destroyed
  }
}

// Singleton instance
let inputInstance: InputManager | null = null;

/**
 * Initialize the input manager
 */
export function initInput(): InputManager {
  if (!inputInstance) {
    inputInstance = new InputManager();
  }
  return inputInstance;
}

/**
 * Get the input manager instance
 */
export function getInput(): InputManager {
  if (!inputInstance) {
    throw new Error('Input manager not initialized. Call initInput first.');
  }
  return inputInstance;
}

/**
 * Update input state (call once per frame)
 */
export function updateInput(): void {
  inputInstance?.update();
}

/**
 * Clean up input manager
 */
export function destroyInput(): void {
  inputInstance?.destroy();
  inputInstance = null;
}

export type { InputManager };
