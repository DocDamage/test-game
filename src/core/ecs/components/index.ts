/**
 * Component Index
 * 
 * Exports all ECS components for easy importing.
 */

// Core components
export { Position, setPosition, getPosition, translatePosition } from './position';
export { Velocity } from './velocity';
export { Sprite, setSprite, setSpriteFrame, flipSprite, setSpriteAlpha, rgbToTint, LAYER, ANCHOR } from './sprite';
export { Animation } from './animation';
export { Collider, COLLISION_LAYER, ColliderType, setBoxCollider, setCircleCollider, getColliderBounds, canCollide, isColliding } from './collider';

// Stats components
export { Health, setHealth, getCurrentHealth, getMaxHealth, getHealthPercent, isDead, isInvulnerable, setInvulnerable, takeDamage, heal, revive } from './health';
export { Mana } from './mana';
export { Stats, setStats, getExperienceForLevel, addExperience, recalculateDerivedStats, increaseStat, getLevel, getExperienceProgress } from './stats';

// Gameplay components
export { Combat } from './combat';
export { Player } from './player';
export { AI } from './ai';
export { Input } from './input';
export { Lifetime } from './lifetime';
export { Hitbox, ElementType, setHitbox, setLifetime, canHit, recordHit } from './hitbox';
export { Spellbook } from './spellbook';
export { Inventory } from './inventory';
export { Equipment } from './equipment';
export { 
  StatusEffects, 
  StatusType, 
  StackType, 
  EffectElement,
  MAX_STATUS_EFFECTS,
  initStatusEffects,
  applyStatusEffect,
  removeStatusEffect,
  removeAllDebuffs,
  hasStatusEffect,
  getStatusEffectInfo,
  getTotalDotDamage,
  getTotalHotHealing,
  getShieldAmount,
  damageShield,
  STATUS_EFFECTS,
} from './status-effects';
