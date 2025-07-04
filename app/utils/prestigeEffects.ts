// apps/wallBreaker/app/utils/prestigeEffects.ts
import { WallBreakerGameState } from '@expo-monorepo/firebase';

export interface PrestigeEffects {
  bpMultiplier: number; // Speed Demon effect
  autoClickerDamageMultiplier: number; // Power Clicker effect
  critChanceBonus: number; // Critical Master effect
  hasGoldenGloves: boolean; // Golden Gloves cosmetic
  timeWarpActive: boolean; // Time Warp ability
  timeWarpRemaining: number; // Time remaining for Time Warp in ms
}

// Get all active prestige effects from game state
export function getActivePrestigeEffects(gameState: WallBreakerGameState): PrestigeEffects {
  const effects: PrestigeEffects = {
    bpMultiplier: 1.0,
    autoClickerDamageMultiplier: 1.0,
    critChanceBonus: 0.0,
    hasGoldenGloves: false,
    timeWarpActive: false,
    timeWarpRemaining: 0,
  };

  // Check Speed Demon (BP gain multiplier)
  if (gameState.prestigeUpgrades['speed_demon'] > 0) {
    effects.bpMultiplier = 1.25; // +25% BP gain
  }

  // Check Power Clicker (auto-clicker damage multiplier)
  if (gameState.prestigeUpgrades['power_clicker'] > 0) {
    effects.autoClickerDamageMultiplier = 1.5; // +50% auto-clicker damage
  }

  // Check Critical Master (crit chance bonus)
  if (gameState.prestigeUpgrades['critical_master'] > 0) {
    effects.critChanceBonus = 0.1; // +10% crit chance
  }

  // Check Golden Gloves (cosmetic)
  if (gameState.prestigeUpgrades['golden_gloves'] > 0) {
    effects.hasGoldenGloves = true;
  }

  // Check Time Warp (temporary ability)
  // Note: Time Warp implementation would require additional state tracking
  // For now, we'll implement the basic structure
  if (gameState.prestigeUpgrades['time_warp'] > 0) {
    // In a full implementation, you'd track active time warp sessions
    // For now, we'll just note that the ability is available
    effects.timeWarpActive = false; // Would be true during active time warp
    effects.timeWarpRemaining = 0; // Would track remaining time
  }

  return effects;
}

// Apply BP multiplier from prestige effects
export function applyBPMultiplier(baseBP: number, effects: PrestigeEffects): number {
  return Math.floor(baseBP * effects.bpMultiplier);
}

// Apply auto-clicker damage multiplier
export function applyAutoClickerDamageMultiplier(baseDamage: number, effects: PrestigeEffects): number {
  let multiplier = effects.autoClickerDamageMultiplier;
  
  // If Time Warp is active, double the multiplier effect
  if (effects.timeWarpActive) {
    multiplier *= 2.0;
  }
  
  return Math.floor(baseDamage * multiplier);
}

// Apply critical chance bonus
export function applyCritChanceBonus(baseCritChance: number, effects: PrestigeEffects): number {
  return Math.min(1.0, baseCritChance + effects.critChanceBonus); // Cap at 100%
}

// Calculate punch damage with prestige effects
export function calculatePunchDamageWithPrestige(
  baseDamage: number,
  critChance: number,
  critMultiplier: number,
  isAutoClicker: boolean,
  effects: PrestigeEffects
): {
  damage: number;
  isCrit: boolean;
  appliedEffects: string[];
} {
  const appliedEffects: string[] = [];
  let finalDamage = baseDamage;

  // Apply auto-clicker damage multiplier if applicable
  if (isAutoClicker && effects.autoClickerDamageMultiplier > 1.0) {
    finalDamage = applyAutoClickerDamageMultiplier(finalDamage, effects);
    appliedEffects.push(`Power Clicker (+${Math.round((effects.autoClickerDamageMultiplier - 1) * 100)}%)`);
  }

  // Apply critical chance bonus
  const modifiedCritChance = applyCritChanceBonus(critChance, effects);
  if (effects.critChanceBonus > 0) {
    appliedEffects.push(`Critical Master (+${Math.round(effects.critChanceBonus * 100)}% crit)`);
  }

  // Roll for critical hit
  const isCrit = Math.random() < modifiedCritChance;
  if (isCrit) {
    finalDamage = Math.floor(finalDamage * critMultiplier);
    appliedEffects.push(`Critical Hit (${critMultiplier}x)`);
  }

  // Apply Time Warp effects if active
  if (effects.timeWarpActive) {
    appliedEffects.push('Time Warp Active');
  }

  return {
    damage: finalDamage,
    isCrit,
    appliedEffects,
  };
}

// Calculate BP reward with prestige effects
export function calculateBPRewardWithPrestige(baseBP: number, effects: PrestigeEffects): {
  bp: number;
  appliedEffects: string[];
} {
  const appliedEffects: string[] = [];
  let finalBP = baseBP;

  // Apply BP multiplier
  if (effects.bpMultiplier > 1.0) {
    finalBP = applyBPMultiplier(finalBP, effects);
    appliedEffects.push(`Speed Demon (+${Math.round((effects.bpMultiplier - 1) * 100)}% BP)`);
  }

  return {
    bp: finalBP,
    appliedEffects,
  };
}

// Get cosmetic effects for UI
export function getCosmeticEffects(effects: PrestigeEffects): {
  hasGoldenGloves: boolean;
  glowEffect: boolean;
  specialAnimations: string[];
} {
  const specialAnimations: string[] = [];

  if (effects.hasGoldenGloves) {
    specialAnimations.push('golden_glow');
  }

  if (effects.timeWarpActive) {
    specialAnimations.push('time_warp_particles');
  }

  return {
    hasGoldenGloves: effects.hasGoldenGloves,
    glowEffect: effects.hasGoldenGloves || effects.timeWarpActive,
    specialAnimations,
  };
}

// Time Warp ability management
export interface TimeWarpState {
  available: boolean;
  active: boolean;
  remainingTime: number; // in milliseconds
  lastUsed: number; // timestamp
  cooldownRemaining: number; // in milliseconds
}

export function getTimeWarpState(gameState: WallBreakerGameState): TimeWarpState {
  const hasUpgrade = gameState.prestigeUpgrades['time_warp'] > 0;
  
  if (!hasUpgrade) {
    return {
      available: false,
      active: false,
      remainingTime: 0,
      lastUsed: 0,
      cooldownRemaining: 0,
    };
  }

  // In a full implementation, you'd track this in game state
  // For now, return basic availability
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;
  
  // Simplified: assume last used was yesterday for demo
  const lastUsed = now - oneDayMs - 1;
  const cooldownRemaining = Math.max(0, oneDayMs - (now - lastUsed));
  
  return {
    available: hasUpgrade && cooldownRemaining === 0,
    active: false, // Would track active state in real implementation
    remainingTime: 0, // Would track remaining duration
    lastUsed,
    cooldownRemaining,
  };
}

// Activate Time Warp ability
export function activateTimeWarp(gameState: WallBreakerGameState): {
  success: boolean;
  message: string;
  updatedGameState?: WallBreakerGameState;
} {
  const timeWarpState = getTimeWarpState(gameState);
  
  if (!timeWarpState.available) {
    return {
      success: false,
      message: timeWarpState.cooldownRemaining > 0 
        ? `Time Warp on cooldown: ${Math.ceil(timeWarpState.cooldownRemaining / (1000 * 60 * 60))} hours remaining`
        : 'Time Warp upgrade not owned',
    };
  }

  // In a full implementation, you'd update game state to track active time warp
  // For now, just return success
  return {
    success: true,
    message: 'Time Warp activated! Auto-clicker speed doubled for 10 minutes.',
    updatedGameState: gameState, // Would update with time warp tracking
  };
} 