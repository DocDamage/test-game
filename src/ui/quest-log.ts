/**
 * Quest Log UI
 * 
 * Displays active and completed quests with their objectives.
 * Shows quest details, rewards, and progress.
 */

import { Quest, QuestState, QuestObjective, QuestRewards } from '../quests/quest-system';
import { getQuestManager } from '../quests';
import { playUISound } from '../audio/audio-manager';

interface QuestLogConfig {
  container: HTMLElement;
  onClose?: () => void;
}

export class QuestLogUI {
  private container: HTMLElement;
  private onClose?: () => void;
  private isVisible: boolean = false;
  private activeTab: 'active' | 'completed' = 'active';
  private selectedQuestId: string | null = null;

  private elements: {
    overlay?: HTMLElement;
    panel?: HTMLElement;
    tabActive?: HTMLElement;
    tabCompleted?: HTMLElement;
    questList?: HTMLElement;
    questDetail?: HTMLElement;
  } = {};

  constructor(config: QuestLogConfig) {
    this.container = config.container;
    this.onClose = config.onClose;
    this.createUI();
  }

  /**
   * Create the quest log UI elements
   */
  private createUI(): void {
    // Overlay
    this.elements.overlay = document.createElement('div');
    this.elements.overlay.className = 'quest-log-overlay';
    this.elements.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.7);
      display: none;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    `;

    // Panel
    this.elements.panel = document.createElement('div');
    this.elements.panel.className = 'quest-log-panel';
    this.elements.panel.style.cssText = `
      width: 800px;
      height: 600px;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      border: 2px solid #4a4a6a;
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      color: #fff;
      font-family: 'Courier New', monospace;
      box-shadow: 0 0 30px rgba(0, 0, 0, 0.5);
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      padding: 20px;
      border-bottom: 2px solid #4a4a6a;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const title = document.createElement('h2');
    title.textContent = 'QUEST LOG';
    title.style.cssText = `
      margin: 0;
      color: #ffd700;
      font-size: 24px;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    `;

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = `
      background: none;
      border: none;
      color: #fff;
      font-size: 24px;
      cursor: pointer;
      padding: 5px 10px;
    `;
    closeBtn.onclick = () => this.hide();

    header.appendChild(title);
    header.appendChild(closeBtn);

    // Tabs
    const tabs = document.createElement('div');
    tabs.style.cssText = `
      display: flex;
      border-bottom: 1px solid #4a4a6a;
    `;

    this.elements.tabActive = this.createTab('Active Quests', 'active');
    this.elements.tabCompleted = this.createTab('Completed', 'completed');

    tabs.appendChild(this.elements.tabActive);
    tabs.appendChild(this.elements.tabCompleted);

    // Content area
    const content = document.createElement('div');
    content.style.cssText = `
      flex: 1;
      display: flex;
      overflow: hidden;
    `;

    // Quest list
    this.elements.questList = document.createElement('div');
    this.elements.questList.style.cssText = `
      width: 300px;
      border-right: 1px solid #4a4a6a;
      overflow-y: auto;
      padding: 10px;
    `;

    // Quest detail
    this.elements.questDetail = document.createElement('div');
    this.elements.questDetail.style.cssText = `
      flex: 1;
      padding: 20px;
      overflow-y: auto;
    `;

    content.appendChild(this.elements.questList);
    content.appendChild(this.elements.questDetail);

    // Assemble
    this.elements.panel.appendChild(header);
    this.elements.panel.appendChild(tabs);
    this.elements.panel.appendChild(content);
    this.elements.overlay.appendChild(this.elements.panel);
    this.container.appendChild(this.elements.overlay);

    // Keyboard handler
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isVisible) {
        this.hide();
      }
    });
  }

  private createTab(label: string, tab: 'active' | 'completed'): HTMLElement {
    const tabEl = document.createElement('button');
    tabEl.textContent = label;
    tabEl.style.cssText = `
      flex: 1;
      padding: 15px;
      background: transparent;
      border: none;
      border-bottom: 3px solid transparent;
      color: #888;
      font-size: 16px;
      cursor: pointer;
      transition: all 0.2s;
    `;

    tabEl.onclick = () => {
      playUISound('click');
      this.switchTab(tab);
    };

    return tabEl;
  }

  /**
   * Switch between active/completed tabs
   */
  private switchTab(tab: 'active' | 'completed'): void {
    this.activeTab = tab;
    this.selectedQuestId = null;
    this.updateTabs();
    this.refreshQuestList();
    this.clearQuestDetail();
  }

  private updateTabs(): void {
    const active = this.elements.tabActive!;
    const completed = this.elements.tabCompleted!;

    if (this.activeTab === 'active') {
      active.style.borderBottomColor = '#ffd700';
      active.style.color = '#ffd700';
      completed.style.borderBottomColor = 'transparent';
      completed.style.color = '#888';
    } else {
      active.style.borderBottomColor = 'transparent';
      active.style.color = '#888';
      completed.style.borderBottomColor = '#4a4a';
      completed.style.color = '#aaa';
    }
  }

  /**
   * Refresh the quest list
   */
  private refreshQuestList(): void {
    if (!this.elements.questList) return;

    const questManager = getQuestManager();
    const quests = this.activeTab === 'active'
      ? questManager.getActiveQuests()
      : questManager.getCompletedQuests();

    this.elements.questList.innerHTML = '';

    if (quests.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = this.activeTab === 'active'
        ? 'No active quests'
        : 'No completed quests';
      empty.style.cssText = `
        text-align: center;
        color: #666;
        padding: 40px 20px;
      `;
      this.elements.questList.appendChild(empty);
      return;
    }

    quests.forEach(quest => {
      const item = this.createQuestListItem(quest);
      this.elements.questList!.appendChild(item);
    });
  }

  private createQuestListItem(quest: Quest): HTMLElement {
    const item = document.createElement('div');
    item.className = 'quest-list-item';
    item.style.cssText = `
      padding: 15px;
      margin-bottom: 8px;
      background: ${quest.id === this.selectedQuestId ? '#2a2a4a' : 'rgba(255, 255, 255, 0.05)'};
      border-radius: 4px;
      cursor: pointer;
      transition: background 0.2s;
      border-left: 3px solid ${quest.isMainQuest ? '#ffd700' : '#4a4a6a'};
    `;

    const name = document.createElement('div');
    name.textContent = quest.name;
    name.style.cssText = `
      font-weight: bold;
      margin-bottom: 5px;
      color: ${quest.isMainQuest ? '#ffd700' : '#fff'};
    `;

    const progress = document.createElement('div');
    progress.style.cssText = `
      font-size: 12px;
      color: #888;
    `;

    if (quest.state === QuestState.Completed) {
      progress.textContent = '✓ Completed';
      progress.style.color = '#4caf50';
    } else {
      progress.textContent = `${quest.progress}% Complete`;
    }

    item.appendChild(name);
    item.appendChild(progress);

    item.onclick = () => {
      playUISound('click');
      this.selectQuest(quest);
    };

    item.onmouseenter = () => {
      if (quest.id !== this.selectedQuestId) {
        item.style.background = 'rgba(255, 255, 255, 0.1)';
      }
    };

    item.onmouseleave = () => {
      if (quest.id !== this.selectedQuestId) {
        item.style.background = 'rgba(255, 255, 255, 0.05)';
      }
    };

    return item;
  }

  /**
   * Select a quest to show details
   */
  private selectQuest(quest: Quest): void {
    this.selectedQuestId = quest.id;
    this.refreshQuestList(); // Update selection highlight
    this.showQuestDetail(quest);
  }

  /**
   * Show quest details
   */
  private showQuestDetail(quest: Quest): void {
    if (!this.elements.questDetail) return;

    const container = this.elements.questDetail;
    container.innerHTML = '';

    // Header
    const header = document.createElement('div');
    header.style.marginBottom = '20px';

    const title = document.createElement('h3');
    title.textContent = quest.name;
    title.style.cssText = `
      margin: 0 0 10px 0;
      color: ${quest.isMainQuest ? '#ffd700' : '#fff'};
      font-size: 20px;
    `;

    const type = document.createElement('span');
    type.textContent = quest.isMainQuest ? '★ Main Quest' : 'Side Quest';
    type.style.cssText = `
      font-size: 12px;
      color: ${quest.isMainQuest ? '#ffd700' : '#888'};
    `;

    header.appendChild(title);
    header.appendChild(type);
    container.appendChild(header);

    // Description
    const desc = document.createElement('p');
    desc.textContent = quest.description;
    desc.style.cssText = `
      color: #ccc;
      line-height: 1.6;
      margin-bottom: 25px;
    `;
    container.appendChild(desc);

    // Objectives
    const objectivesTitle = document.createElement('h4');
    objectivesTitle.textContent = 'Objectives';
    objectivesTitle.style.cssText = `
      color: #ffd700;
      margin: 0 0 15px 0;
      font-size: 16px;
    `;
    container.appendChild(objectivesTitle);

    const objectivesList = document.createElement('ul');
    objectivesList.style.cssText = `
      list-style: none;
      padding: 0;
      margin: 0 0 25px 0;
    `;

    quest.objectives.forEach(obj => {
      const li = this.createObjectiveItem(obj);
      objectivesList.appendChild(li);
    });

    container.appendChild(objectivesList);

    // Rewards
    const rewardsTitle = document.createElement('h4');
    rewardsTitle.textContent = 'Rewards';
    rewardsTitle.style.cssText = `
      color: #ffd700;
      margin: 0 0 15px 0;
      font-size: 16px;
    `;
    container.appendChild(rewardsTitle);

    const rewards = this.createRewardsSection(quest.rewards);
    container.appendChild(rewards);

    // Action button (for completed quests)
    if (quest.state === QuestState.Completed) {
      const turnInBtn = document.createElement('button');
      turnInBtn.textContent = 'Turn In Quest';
      turnInBtn.style.cssText = `
        margin-top: 25px;
        padding: 12px 30px;
        background: #4caf50;
        border: none;
        border-radius: 4px;
        color: #fff;
        font-size: 16px;
        cursor: pointer;
        transition: background 0.2s;
      `;
      turnInBtn.onmouseenter = () => turnInBtn.style.background = '#45a049';
      turnInBtn.onmouseleave = () => turnInBtn.style.background = '#4caf50';
      turnInBtn.onclick = () => this.turnInQuest(quest.id);
      container.appendChild(turnInBtn);
    }
  }

  private createObjectiveItem(obj: QuestObjective): HTMLElement {
    const li = document.createElement('li');
    li.style.cssText = `
      padding: 10px 0;
      border-bottom: 1px solid #3a3a4a;
      display: flex;
      align-items: center;
    `;

    const checkbox = document.createElement('span');
    const isComplete = obj.current >= obj.required;
    checkbox.textContent = isComplete ? '☑' : '☐';
    checkbox.style.cssText = `
      margin-right: 10px;
      color: ${isComplete ? '#4caf50' : '#666'};
      font-size: 18px;
    `;

    const text = document.createElement('span');
    text.textContent = obj.description;
    text.style.cssText = `
      flex: 1;
      color: ${isComplete ? '#888' : '#fff'};
      text-decoration: ${isComplete ? 'line-through' : 'none'};
    `;

    const progress = document.createElement('span');
    progress.textContent = `${obj.current}/${obj.required}`;
    progress.style.cssText = `
      color: ${isComplete ? '#4caf50' : '#ffd700'};
      font-size: 14px;
    `;

    li.appendChild(checkbox);
    li.appendChild(text);
    li.appendChild(progress);

    return li;
  }

  private createRewardsSection(rewards: QuestRewards): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = `
      background: rgba(255, 215, 0, 0.1);
      border-radius: 4px;
      padding: 15px;
    `;

    const items: string[] = [];
    items.push(`${rewards.experience} XP`);
    items.push(`${rewards.gold} Gold`);

    if (rewards.items) {
      rewards.items.forEach(item => items.push(item.replace(/_/g, ' ')));
    }

    if (rewards.spells) {
      rewards.spells.forEach(spell => items.push(`Spell: ${spell}`));
    }

    items.forEach((item, index) => {
      const row = document.createElement('div');
      row.textContent = `• ${item}`;
      row.style.cssText = `
        color: #ffd700;
        padding: 5px 0;
        ${index < items.length - 1 ? 'border-bottom: 1px solid rgba(255, 215, 0, 0.2);' : ''}
      `;
      container.appendChild(row);
    });

    return container;
  }

  private clearQuestDetail(): void {
    if (this.elements.questDetail) {
      this.elements.questDetail.innerHTML = `
        <div style="
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: #666;
        ">
          Select a quest to view details
        </div>
      `;
    }
  }

  private turnInQuest(questId: string): void {
    const questManager = getQuestManager();
    const rewards = questManager.completeQuest(questId);

    if (rewards) {
      playUISound('confirm');
      this.refreshQuestList();
      this.clearQuestDetail();
      this.selectedQuestId = null;

      // Could show a reward popup here
      console.log('Quest turned in! Rewards:', rewards);
    }
  }

  /**
   * Show the quest log
   */
  show(): void {
    if (!this.elements.overlay) return;

    playUISound('open');
    this.isVisible = true;
    this.elements.overlay.style.display = 'flex';
    this.switchTab('active');

    // Add animation
    requestAnimationFrame(() => {
      if (this.elements.panel) {
        this.elements.panel.style.opacity = '0';
        this.elements.panel.style.transform = 'scale(0.9)';
        this.elements.panel.style.transition = 'all 0.2s ease-out';

        requestAnimationFrame(() => {
          if (this.elements.panel) {
            this.elements.panel.style.opacity = '1';
            this.elements.panel.style.transform = 'scale(1)';
          }
        });
      }
    });
  }

  /**
   * Hide the quest log
   */
  hide(): void {
    if (!this.elements.overlay) return;

    playUISound('close');
    this.isVisible = false;
    this.elements.overlay.style.display = 'none';
    this.onClose?.();
  }

  /**
   * Toggle visibility
   */
  toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * Check if quest log is visible
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Destroy the quest log UI
   */
  destroy(): void {
    if (this.elements.overlay) {
      this.container.removeChild(this.elements.overlay);
    }
    this.elements = {};
  }
}

// ============================================================================
// QUEST NOTIFICATION
// ============================================================================

/**
 * Show a quest notification popup
 */
export function showQuestNotification(
  type: 'started' | 'updated' | 'completed',
  questName: string
): void {
  const container = document.body;

  const notification = document.createElement('div');
  notification.className = 'quest-notification';

  const icons: Record<string, string> = {
    started: '📜',
    updated: '📝',
    completed: '✓',
  };

  const colors: Record<string, string> = {
    started: '#ffd700',
    updated: '#4a90d9',
    completed: '#4caf50',
  };

  const titles: Record<string, string> = {
    started: 'Quest Started',
    updated: 'Quest Updated',
    completed: 'Quest Completed',
  };

  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    border: 2px solid ${colors[type]};
    border-radius: 8px;
    padding: 20px;
    color: #fff;
    font-family: 'Courier New', monospace;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
    z-index: 2000;
    min-width: 250px;
    animation: slideIn 0.3s ease-out;
  `;

  const icon = document.createElement('span');
  icon.textContent = icons[type];
  icon.style.cssText = `
    font-size: 24px;
    margin-right: 10px;
  `;

  const content = document.createElement('div');
  content.style.display = 'inline-block';

  const title = document.createElement('div');
  title.textContent = titles[type];
  title.style.cssText = `
    color: ${colors[type]};
    font-weight: bold;
    font-size: 14px;
    margin-bottom: 5px;
  `;

  const name = document.createElement('div');
  name.textContent = questName;
  name.style.fontSize = '16px';

  content.appendChild(title);
  content.appendChild(name);

  notification.appendChild(icon);
  notification.appendChild(content);

  // Add animation style
  if (!document.getElementById('quest-notification-style')) {
    const style = document.createElement('style');
    style.id = 'quest-notification-style';
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  container.appendChild(notification);
  playUISound(type === 'completed' ? 'confirm' : 'open');

  // Auto remove
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => {
      if (notification.parentNode) {
        container.removeChild(notification);
      }
    }, 300);
  }, 4000);
}
