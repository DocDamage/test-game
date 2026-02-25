/**
 * Notification System
 * 
 * Displays game notifications, alerts, and achievements
 * with various styles and animations.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { getEngine } from '../core/engine';
import { playUISound } from '../audio';

export type NotificationType = 'info' | 'success' | 'warning' | 'danger' | 'achievement' | 'loot' | 'quest';

export interface NotificationOptions {
  type?: NotificationType;
  title?: string;
  message: string;
  icon?: string;
  duration?: number;
  priority?: number;
  sound?: boolean;
  persistent?: boolean;
  actions?: { label: string; callback: () => void }[];
}

interface Notification {
  id: string;
  container: Container;
  options: NotificationOptions;
  createdAt: number;
  duration: number;
  y: number;
  targetY: number;
  alpha: number;
  state: 'entering' | 'displaying' | 'exiting';
}

export class NotificationSystem {
  private container: Container;
  private notifications: Notification[] = [];
  private notificationId = 0;
  private maxNotifications = 5;
  private defaultDuration = 4000;
  private stackHeight = 55;

  constructor() {
    this.container = new Container();
    this.container.zIndex = 2000;
    
    const engine = getEngine();
    if (engine.uiContainer) {
      engine.uiContainer.addChild(this.container);
    }
  }

  /**
   * Show a notification
   */
  notify(options: NotificationOptions): string {
    const id = `notif_${++this.notificationId}`;
    
    // Create notification container
    const notifContainer = new Container();
    
    // Calculate size based on content
    const hasTitle = !!options.title;
    const hasIcon = !!options.icon;
    const height = hasTitle ? 45 : 32;
    
    // Create background
    const bg = new Graphics();
    this.drawBackground(bg, options.type || 'info', height, hasIcon);
    notifContainer.addChild(bg);
    
    // Create icon (if provided)
    if (hasIcon) {
      const iconContainer = new Container();
      iconContainer.position.set(6, height / 2);
      // Icon rendering would go here
      notifContainer.addChild(iconContainer);
    }
    
    // Create title (if provided)
    if (hasTitle) {
      const titleText = new Text({
        text: options.title,
        style: {
          fontFamily: 'Courier New',
          fontSize: 10,
          fontWeight: 'bold',
          fill: this.getTitleColor(options.type),
        },
      });
      titleText.position.set(hasIcon ? 28 : 10, 6);
      notifContainer.addChild(titleText);
    }
    
    // Create message
    const messageText = new Text({
      text: options.message,
      style: {
        fontFamily: 'Courier New',
        fontSize: 8,
        fill: 0xcccccc,
        wordWrap: true,
        wordWrapWidth: 180,
      },
    });
    messageText.position.set(hasIcon ? 28 : 10, hasTitle ? 20 : 8);
    notifContainer.addChild(messageText);
    
    // Add progress bar for duration
    if (!options.persistent) {
      const progressBar = new Graphics();
      progressBar.position.set(0, height - 2);
      notifContainer.addChild(progressBar);
    }
    
    // Set initial position (off-screen right)
    notifContainer.position.set(400, 0);
    notifContainer.alpha = 0;
    
    this.container.addChild(notifContainer);
    
    // Play sound
    if (options.sound !== false) {
      this.playNotificationSound(options.type);
    }
    
    // Create notification object
    const notification: Notification = {
      id,
      container: notifContainer,
      options,
      createdAt: Date.now(),
      duration: options.duration || this.defaultDuration,
      y: 0,
      targetY: 0,
      alpha: 0,
      state: 'entering',
    };
    
    this.notifications.push(notification);
    
    // Remove old notifications if too many
    while (this.notifications.length > this.maxNotifications) {
      this.removeNotification(this.notifications[0].id);
    }
    
    // Recalculate positions
    this.updatePositions();
    
    return id;
  }

  /**
   * Quick notification methods
   */
  info(message: string, title?: string): string {
    return this.notify({ type: 'info', message, title });
  }

  success(message: string, title?: string): string {
    return this.notify({ type: 'success', message, title });
  }

  warning(message: string, title?: string): string {
    return this.notify({ type: 'warning', message, title });
  }

  danger(message: string, title?: string): string {
    return this.notify({ type: 'danger', message, title });
  }

  achievement(title: string, message: string): string {
    return this.notify({
      type: 'achievement',
      title,
      message,
      duration: 6000,
      sound: true,
    });
  }

  loot(itemName: string, count: number = 1): string {
    const message = count > 1 ? `Obtained ${count}x ${itemName}` : `Obtained ${itemName}`;
    return this.notify({
      type: 'loot',
      title: 'New Item',
      message,
      duration: 3500,
    });
  }

  questUpdate(questName: string, status: 'started' | 'updated' | 'completed'): string {
    const titles = {
      started: 'Quest Started',
      updated: 'Quest Updated',
      completed: 'Quest Completed',
    };
    return this.notify({
      type: 'quest',
      title: titles[status],
      message: questName,
      duration: 5000,
    });
  }

  /**
   * Draw notification background
   */
  private drawBackground(bg: Graphics, type: NotificationType, height: number, hasIcon: boolean): void {
    const colors = this.getBackgroundColors(type);
    const width = hasIcon ? 210 : 200;
    
    // Main background
    bg.rect(0, 0, width, height);
    bg.fill({ color: colors.bg, alpha: 0.95 });
    
    // Border
    bg.stroke({ width: 1, color: colors.border });
    
    // Accent line (left side)
    bg.rect(0, 0, 3, height);
    bg.fill({ color: colors.accent });
    
    // Icon background if needed
    if (hasIcon) {
      bg.rect(3, 0, 22, height);
      bg.fill({ color: colors.bg, alpha: 0.7 });
    }
  }

  /**
   * Get colors for notification type
   */
  private getBackgroundColors(type: NotificationType): { bg: number; border: number; accent: number } {
    switch (type) {
      case 'success':
        return { bg: 0x1a2e1a, border: 0x4a7a4a, accent: 0x4caf50 };
      case 'warning':
        return { bg: 0x2e2a1a, border: 0x7a6a4a, accent: 0xff9800 };
      case 'danger':
        return { bg: 0x2e1a1a, border: 0x7a4a4a, accent: 0xf44336 };
      case 'achievement':
        return { bg: 0x2e2a1a, border: 0x7a7044, accent: 0xffd700 };
      case 'loot':
        return { bg: 0x1a1a2e, border: 0x4a4a7a, accent: 0x9c27b0 };
      case 'quest':
        return { bg: 0x1a2a2e, border: 0x4a6a7a, accent: 0x03a9f4 };
      default:
        return { bg: 0x1a1a1a, border: 0x444444, accent: 0x888888 };
    }
  }

  /**
   * Get title text color
   */
  private getTitleColor(type?: NotificationType): number {
    switch (type) {
      case 'success': return 0x4caf50;
      case 'warning': return 0xff9800;
      case 'danger': return 0xf44336;
      case 'achievement': return 0xffd700;
      case 'loot': return 0xce93d8;
      case 'quest': return 0x4fc3f7;
      default: return 0xaaaaaa;
    }
  }

  /**
   * Play notification sound
   */
  private playNotificationSound(type?: NotificationType): void {
    switch (type) {
      case 'achievement':
        playUISound('confirm');
        break;
      case 'loot':
        playUISound('confirm');
        break;
      case 'danger':
        playUISound('cancel');
        break;
      case 'success':
      case 'quest':
        playUISound('confirm');
        break;
      default:
        playUISound('click');
    }
  }

  /**
   * Update notification positions
   */
  private updatePositions(): void {
    let currentY = 10;
    
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const notif = this.notifications[i];
      notif.targetY = currentY;
      currentY += this.stackHeight;
    }
  }

  /**
   * Remove a notification
   */
  removeNotification(id: string): void {
    const index = this.notifications.findIndex(n => n.id === id);
    if (index === -1) return;
    
    const notif = this.notifications[index];
    notif.state = 'exiting';
  }

  /**
   * Update notifications (call in game loop)
   */
  update(deltaTime: number): void {
    const now = Date.now();
    const enterSpeed = 0.15 * deltaTime;
    const exitSpeed = 0.2 * deltaTime;
    const moveSpeed = 0.1 * deltaTime;

    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const notif = this.notifications[i];
      
      // State machine
      switch (notif.state) {
        case 'entering':
          notif.alpha = Math.min(notif.alpha + enterSpeed, 1);
          if (notif.alpha >= 1) {
            notif.state = 'displaying';
          }
          break;
          
        case 'displaying':
          if (!notif.options.persistent && now - notif.createdAt > notif.duration) {
            notif.state = 'exiting';
          }
          
          // Update progress bar
          const progressBar = notif.container.children.find(c => c instanceof Graphics && c.y > 0) as Graphics;
          if (progressBar) {
            const elapsed = now - notif.createdAt;
            const progress = 1 - Math.min(elapsed / notif.duration, 1);
            progressBar.clear();
            progressBar.rect(0, 0, 200 * progress, 2);
            progressBar.fill({ color: 0xffffff, alpha: 0.5 });
          }
          break;
          
        case 'exiting':
          notif.alpha = Math.max(notif.alpha - exitSpeed, 0);
          if (notif.alpha <= 0) {
            this.container.removeChild(notif.container);
            this.notifications.splice(i, 1);
            this.updatePositions();
            continue;
          }
          break;
      }
      
      // Smooth position movement
      const dy = notif.targetY - notif.y;
      if (Math.abs(dy) > 0.5) {
        notif.y += dy * moveSpeed;
      } else {
        notif.y = notif.targetY;
      }
      
      // Apply position and alpha
      notif.container.position.y = notif.y;
      notif.container.alpha = notif.alpha;
      
      // Slide in from right
      const targetX = 190; // Right side of screen
      const currentX = notif.container.position.x;
      if (Math.abs(currentX - targetX) > 0.5) {
        notif.container.position.x += (targetX - currentX) * moveSpeed;
      }
    }
  }

  /**
   * Clear all notifications
   */
  clearAll(): void {
    for (const notif of this.notifications) {
      notif.state = 'exiting';
    }
  }

  /**
   * Get active notification count
   */
  getCount(): number {
    return this.notifications.length;
  }

  /**
   * Destroy the system
   */
  destroy(): void {
    this.clearAll();
    this.container.destroy({ children: true });
  }
}

// Singleton
let notificationInstance: NotificationSystem | null = null;

export function getNotificationSystem(): NotificationSystem {
  if (!notificationInstance) {
    notificationInstance = new NotificationSystem();
  }
  return notificationInstance;
}
