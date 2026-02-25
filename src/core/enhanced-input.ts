/**
 * Enhanced Input System
 * 
 * Key binding configuration, gamepad support, and context-sensitive actions.
 * Provides a unified input API that works with keyboard, mouse, and gamepad.
 */

import { getInteractionTarget, canInteract, InteractionType } from './interaction-system';

// ============================================================================
// TYPES & CONFIGURATION
// ============================================================================

export interface KeyBinding {
  keys: string[];
  gamepadButton?: number;
  displayName: string;
  category: 'movement' | 'combat' | 'ui' | 'system';
}

export interface InputAction {
  pressed: boolean;
  justPressed: boolean;
  justReleased: boolean;
  value: number; // For analog inputs (0-1)
}

export type ActionName = 
  | 'moveUp' | 'moveDown' | 'moveLeft' | 'moveRight'
  | 'attack' | 'spell' | 'interact' | 'dodge'
  | 'menu' | 'inventory' | 'map' | 'questLog'
  | 'pause' | 'quickSlot1' | 'quickSlot2' | 'quickSlot3' | 'quickSlot4';

// Default key bindings
const DEFAULT_BINDINGS: Record<ActionName, KeyBinding> = {
  moveUp: { keys: ['ArrowUp', 'KeyW', 'Numpad8'], displayName: 'Move Up', category: 'movement' },
  moveDown: { keys: ['ArrowDown', 'KeyS', 'Numpad2'], displayName: 'Move Down', category: 'movement' },
  moveLeft: { keys: ['ArrowLeft', 'KeyA', 'Numpad4'], displayName: 'Move Left', category: 'movement' },
  moveRight: { keys: ['ArrowRight', 'KeyD', 'Numpad6'], displayName: 'Move Right', category: 'movement' },
  attack: { keys: ['Space', 'KeyZ', 'KeyJ'], gamepadButton: 2, displayName: 'Attack', category: 'combat' },
  spell: { keys: ['KeyX', 'KeyK', 'ShiftLeft'], gamepadButton: 3, displayName: 'Spell', category: 'combat' },
  interact: { keys: ['KeyE', 'Enter', 'KeyC'], gamepadButton: 0, displayName: 'Interact', category: 'system' },
  dodge: { keys: ['KeyQ', 'AltLeft', 'ControlLeft'], gamepadButton: 1, displayName: 'Dodge', category: 'combat' },
  menu: { keys: ['Escape', 'Tab'], gamepadButton: 9, displayName: 'Menu', category: 'ui' },
  inventory: { keys: ['KeyI'], gamepadButton: 4, displayName: 'Inventory', category: 'ui' },
  map: { keys: ['KeyM'], displayName: 'Map', category: 'ui' },
  questLog: { keys: ['KeyL'], displayName: 'Quest Log', category: 'ui' },
  pause: { keys: ['Escape', 'KeyP'], gamepadButton: 9, displayName: 'Pause', category: 'system' },
  quickSlot1: { keys: ['Digit1'], displayName: 'Quick Slot 1', category: 'combat' },
  quickSlot2: { keys: ['Digit2'], displayName: 'Quick Slot 2', category: 'combat' },
  quickSlot3: { keys: ['Digit3'], displayName: 'Quick Slot 3', category: 'combat' },
  quickSlot4: { keys: ['Digit4'], displayName: 'Quick Slot 4', category: 'combat' },
};

// ============================================================================
// INPUT STATE
// ============================================================================

export class EnhancedInputManager {
  private bindings: Map<ActionName, KeyBinding> = new Map();
  private actions: Map<ActionName, InputAction> = new Map();
  private keyStates: Map<string, { pressed: boolean; justPressed: boolean; justReleased: boolean }> = new Map();
  
  // Gamepad state
  private gamepadIndex: number | null = null;
  private gamepadConnected = false;
  
  // Context action
  private contextAction: { type: InteractionType; label: string } | null = null;
  private contextActionPrompt: HTMLElement | null = null;
  
  // Mouse state
  public mouseX = 0;
  public mouseY = 0;
  public mousePressed = false;
  public mouseJustPressed = false;
  
  // Analog stick values
  public leftStickX = 0;
  public leftStickY = 0;
  public rightStickX = 0;
  public rightStickY = 0;
  
  // Deadzone for analog sticks
  private readonly STICK_DEADZONE = 0.15;
  
  // Callbacks (reserved for future use)
  // private onActionPressed: ((action: ActionName) => void) | null = null;

  constructor() {
    this.loadBindings();
    this.initActions();
    this.setupEventListeners();
    this.setupGamepad();
  }

  private loadBindings(): void {
    // Load from localStorage or use defaults
    const saved = localStorage.getItem('keyBindings');
    const bindings = saved ? JSON.parse(saved) : DEFAULT_BINDINGS;
    
    for (const [action, binding] of Object.entries(bindings)) {
      this.bindings.set(action as ActionName, binding as KeyBinding);
    }
  }

  private initActions(): void {
    for (const action of Object.keys(DEFAULT_BINDINGS) as ActionName[]) {
      this.actions.set(action, {
        pressed: false,
        justPressed: false,
        justReleased: false,
        value: 0,
      });
    }
  }

  private setupEventListeners(): void {
    // Keyboard events
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.handleKeyUp(e));
    
    // Mouse events
    window.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    window.addEventListener('mousedown', (e) => this.handleMouseDown(e));
    window.addEventListener('mouseup', (e) => this.handleMouseUp(e));
    
    // Prevent default for game keys
    window.addEventListener('keydown', (e) => {
      if (this.isGameKey(e.code)) {
        e.preventDefault();
      }
    });
  }

  private setupGamepad(): void {
    window.addEventListener('gamepadconnected', (e) => {
      console.log('Gamepad connected:', e.gamepad.id);
      this.gamepadIndex = e.gamepad.index;
      this.gamepadConnected = true;
    });
    
    window.addEventListener('gamepaddisconnected', (e) => {
      console.log('Gamepad disconnected:', e.gamepad.id);
      if (this.gamepadIndex === e.gamepad.index) {
        this.gamepadIndex = null;
        this.gamepadConnected = false;
      }
    });
  }

  private isGameKey(code: string): boolean {
    for (const binding of this.bindings.values()) {
      if (binding.keys.includes(code)) return true;
    }
    return false;
  }

  // ============================================================================
  // KEYBOARD HANDLING
  // ============================================================================

  private handleKeyDown(event: KeyboardEvent): void {
    const state = this.getKeyState(event.code);
    if (!state.pressed) {
      state.justPressed = true;
    }
    state.pressed = true;
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const state = this.getKeyState(event.code);
    state.pressed = false;
    state.justReleased = true;
  }

  private getKeyState(code: string) {
    if (!this.keyStates.has(code)) {
      this.keyStates.set(code, { pressed: false, justPressed: false, justReleased: false });
    }
    return this.keyStates.get(code)!;
  }

  // ============================================================================
  // MOUSE HANDLING
  // ============================================================================

  private handleMouseMove(event: MouseEvent): void {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  private handleMouseDown(event: MouseEvent): void {
    if (event.button === 0) {
      this.mousePressed = true;
      this.mouseJustPressed = true;
    }
  }

  private handleMouseUp(event: MouseEvent): void {
    if (event.button === 0) {
      this.mousePressed = false;
    }
  }

  // ============================================================================
  // GAMEPAD HANDLING
  // ============================================================================

  private updateGamepad(): void {
    if (!this.gamepadConnected || this.gamepadIndex === null) return;
    
    const gamepad = navigator.getGamepads()[this.gamepadIndex];
    if (!gamepad) return;
    
    // Update analog sticks
    this.leftStickX = this.applyDeadzone(gamepad.axes[0]);
    this.leftStickY = this.applyDeadzone(gamepad.axes[1]);
    this.rightStickX = this.applyDeadzone(gamepad.axes[2]);
    this.rightStickY = this.applyDeadzone(gamepad.axes[3]);
    
    // Update button states
    for (const [action, binding] of this.bindings.entries()) {
      if (binding.gamepadButton !== undefined) {
        const button = gamepad.buttons[binding.gamepadButton];
        const pressed = button.pressed;
        const value = button.value;
        
        const actionState = this.actions.get(action)!;
        if (pressed && !actionState.pressed) {
          actionState.justPressed = true;
        }
        if (!pressed && actionState.pressed) {
          actionState.justReleased = true;
        }
        actionState.pressed = pressed;
        actionState.value = value;
      }
    }
  }

  private applyDeadzone(value: number): number {
    if (Math.abs(value) < this.STICK_DEADZONE) return 0;
    return value;
  }

  // ============================================================================
  // ACTION UPDATES
  // ============================================================================

  private updateActions(): void {
    for (const [action, binding] of this.bindings.entries()) {
      const actionState = this.actions.get(action)!;
      
      // Check keyboard keys
      let pressed = false;
      let justPressed = false;
      let justReleased = false;
      
      for (const key of binding.keys) {
        const keyState = this.getKeyState(key);
        if (keyState.pressed) pressed = true;
        if (keyState.justPressed) justPressed = true;
        if (keyState.justReleased) justReleased = true;
      }
      
      // Don't override gamepad state if already set
      if (!actionState.pressed && pressed) {
        actionState.justPressed = justPressed;
      }
      if (actionState.pressed && !pressed) {
        actionState.justReleased = justReleased;
      }
      if (!binding.gamepadButton) {
        actionState.pressed = pressed;
      }
    }
  }

  // ============================================================================
  // CONTEXT ACTIONS
  // ============================================================================

  private updateContextAction(playerId: number): void {
    const canDoInteraction = canInteract(playerId);
    
    if (canDoInteraction) {
      const target = getInteractionTarget();
      if (target) {
        const label = this.getContextLabel(target.type);
        
        if (!this.contextAction || this.contextAction.type !== target.type) {
          this.contextAction = { type: target.type, label };
          this.showContextPrompt(label);
        }
      }
    } else {
      if (this.contextAction) {
        this.contextAction = null;
        this.hideContextPrompt();
      }
    }
  }

  private getContextLabel(type: InteractionType): string {
    switch (type) {
      case 'npc': return 'Talk';
      case 'chest': return 'Open';
      case 'door': return 'Enter';
      case 'sign': return 'Read';
      case 'collectible': return 'Pick up';
      default: return 'Interact';
    }
  }

  private showContextPrompt(label: string): void {
    this.hideContextPrompt();
    
    const prompt = document.createElement('div');
    prompt.id = 'context-action-prompt';
    prompt.style.cssText = `
      position: fixed;
      bottom: 180px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      border: 2px solid #888;
      border-radius: 4px;
      padding: 8px 16px;
      color: #fff;
      font-family: 'Courier New', monospace;
      font-size: 14px;
      z-index: 100;
      display: flex;
      align-items: center;
      gap: 8px;
      animation: contextPulse 1.5s infinite;
    `;
    
    const key = document.createElement('span');
    key.textContent = this.getDisplayKey('interact');
    key.style.cssText = `
      background: #444;
      padding: 2px 8px;
      border-radius: 4px;
      font-weight: bold;
    `;
    
    const text = document.createElement('span');
    text.textContent = label;
    
    prompt.appendChild(key);
    prompt.appendChild(text);
    
    // Add animation
    const style = document.createElement('style');
    style.id = 'context-style';
    style.textContent = `
      @keyframes contextPulse {
        0%, 100% { opacity: 1; transform: translateX(-50%) scale(1); }
        50% { opacity: 0.8; transform: translateX(-50%) scale(1.05); }
      }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(prompt);
    this.contextActionPrompt = prompt;
  }

  private hideContextPrompt(): void {
    if (this.contextActionPrompt) {
      this.contextActionPrompt.remove();
      this.contextActionPrompt = null;
    }
    const style = document.getElementById('context-style');
    if (style) style.remove();
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  /**
   * Update input system - call once per frame
   */
  update(playerId: number): void {
    this.updateGamepad();
    this.updateActions();
    this.updateContextAction(playerId);
    
    // Reset just pressed/released states
    for (const state of this.keyStates.values()) {
      state.justPressed = false;
      state.justReleased = false;
    }
    
    for (const action of this.actions.values()) {
      action.justPressed = false;
      action.justReleased = false;
    }
    
    this.mouseJustPressed = false;
  }

  /**
   * Check if an action is currently held
   */
  isPressed(action: ActionName): boolean {
    return this.actions.get(action)?.pressed || false;
  }

  /**
   * Check if an action was just pressed this frame
   */
  isJustPressed(action: ActionName): boolean {
    return this.actions.get(action)?.justPressed || false;
  }

  /**
   * Check if an action was just released this frame
   */
  isJustReleased(action: ActionName): boolean {
    return this.actions.get(action)?.justReleased || false;
  }

  /**
   * Get analog value for an action (for triggers)
   */
  getValue(action: ActionName): number {
    return this.actions.get(action)?.value || 0;
  }

  /**
   * Get movement vector from keys or analog stick
   */
  getMovementVector(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    
    // Keyboard
    if (this.isPressed('moveLeft')) x -= 1;
    if (this.isPressed('moveRight')) x += 1;
    if (this.isPressed('moveUp')) y -= 1;
    if (this.isPressed('moveDown')) y += 1;
    
    // Gamepad analog (takes precedence if non-zero)
    if (this.leftStickX !== 0 || this.leftStickY !== 0) {
      x = this.leftStickX;
      y = this.leftStickY;
    }
    
    // Normalize
    const length = Math.sqrt(x * x + y * y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    
    return { x, y };
  }

  /**
   * Get display key for an action
   */
  getDisplayKey(action: ActionName): string {
    const binding = this.bindings.get(action);
    if (!binding) return '?';
    
    const key = binding.keys[0];
    return this.formatKeyName(key);
  }

  private formatKeyName(key: string): string {
    return key
      .replace('Key', '')
      .replace('Arrow', '▼')
      .replace('Up', '↑')
      .replace('Down', '↓')
      .replace('Left', '←')
      .replace('Right', '→')
      .replace('Space', 'SPC')
      .replace('Enter', '↵')
      .replace('Escape', 'ESC')
      .replace('ShiftLeft', 'SHIFT')
      .replace('ControlLeft', 'CTRL')
      .replace('AltLeft', 'ALT')
      .replace('Numpad', 'N');
  }

  /**
   * Remap a key binding
   */
  remapKey(action: ActionName, newKeys: string[]): void {
    const binding = this.bindings.get(action);
    if (binding) {
      binding.keys = newKeys;
      this.saveBindings();
    }
  }

  /**
   * Reset all bindings to defaults
   */
  resetToDefaults(): void {
    for (const [action, binding] of Object.entries(DEFAULT_BINDINGS)) {
      this.bindings.set(action as ActionName, { ...binding });
    }
    this.saveBindings();
  }

  private saveBindings(): void {
    const data: Record<string, KeyBinding> = {};
    for (const [action, binding] of this.bindings.entries()) {
      data[action] = binding;
    }
    localStorage.setItem('keyBindings', JSON.stringify(data));
  }

  /**
   * Get all bindings for settings menu
   */
  getAllBindings(): Record<ActionName, KeyBinding> {
    const result: Partial<Record<ActionName, KeyBinding>> = {};
    for (const [action, binding] of this.bindings.entries()) {
      result[action] = binding;
    }
    return result as Record<ActionName, KeyBinding>;
  }

  /**
   * Check if gamepad is connected
   */
  isGamepadConnected(): boolean {
    return this.gamepadConnected;
  }

  /**
   * Get gamepad info
   */
  getGamepadInfo(): string | null {
    if (!this.gamepadConnected || this.gamepadIndex === null) return null;
    const gamepad = navigator.getGamepads()[this.gamepadIndex];
    return gamepad ? gamepad.id : null;
  }

  /**
   * Set callback for action press (reserved for future use)
   */
  // setActionCallback(callback: (action: ActionName) => void): void {
  //   this.onActionPressed = callback;
  // }

  /**
   * Clean up
   */
  destroy(): void {
    this.hideContextPrompt();
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let inputManager: EnhancedInputManager | null = null;

export function initEnhancedInput(): EnhancedInputManager {
  if (!inputManager) {
    inputManager = new EnhancedInputManager();
  }
  return inputManager;
}

export function getEnhancedInput(): EnhancedInputManager {
  if (!inputManager) {
    throw new Error('Enhanced input not initialized');
  }
  return inputManager;
}

export function updateEnhancedInput(playerId: number): void {
  inputManager?.update(playerId);
}

export function destroyEnhancedInput(): void {
  inputManager?.destroy();
  inputManager = null;
}

// Re-export types

