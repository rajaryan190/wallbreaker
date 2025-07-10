// apps/wallBreaker/app/utils/prestigeEffects.ts
import { WallBreakerGameState } from '@expo-monorepo/firebase';

// Check if durability immunity is active
export const hasDurabilityImmunity = (gameState: WallBreakerGameState): boolean => {
  return (gameState.durabilityImmunityLevelsRemaining || 0) > 0;
};

// Get BP gain multiplier from prestige upgrades
export const getBPMultiplier = (gameState: WallBreakerGameState): number => {
  let multiplier = 1.0;
  
  // Speed Demon: +25% BP gain
  if (gameState.prestigeUpgrades['speed_demon'] > 0) {
    multiplier *= 1.25;
    console.log('💎 Speed Demon active: BP multiplier = 1.25x');
  }
  
  return multiplier;
};

// Get auto-clicker damage multiplier from prestige upgrades
export const getAutoClickerDamageMultiplier = (gameState: WallBreakerGameState): number => {
  let multiplier = 1.0;
  
  // Power Clicker: +50% auto-clicker damage
  if (gameState.prestigeUpgrades['power_clicker'] > 0) {
    multiplier *= 1.5;
    console.log('💎 Power Clicker active: Auto-clicker damage multiplier = 1.5x');
  }
  
  return multiplier;
};

// Get critical hit chance bonus from prestige upgrades
export const getCritChanceBonus = (gameState: WallBreakerGameState): number => {
  let bonus = 0.0;
  
  // Critical Master: +10% crit chance
  if (gameState.prestigeUpgrades['critical_master'] > 0) {
    bonus += 0.1;
    console.log('💎 Critical Master active: Crit chance bonus = +10%');
  }
  
  return bonus;
};

// Get auto-clicker speed multiplier (including Time Warp effect)
export const getAutoClickerSpeedMultiplier = (gameState: WallBreakerGameState): number => {
  let multiplier = 1.0;
  
  // Time Warp: +100% auto-clicker speed when active
  if (isTimeWarpActive(gameState)) {
    multiplier *= 2.0;
    console.log('⏰ Time Warp active: Auto-clicker speed multiplier = 2.0x');
  }
  
  return multiplier;
};

// Check if Time Warp is currently active
export const isTimeWarpActive = (gameState: WallBreakerGameState): boolean => {
  if (!gameState.timeWarpActive || !gameState.timeWarpEndTime) {
    return false;
  }
  
  const currentTime = Date.now();
  const isActive = currentTime < gameState.timeWarpEndTime;
  
  if (!isActive && gameState.timeWarpActive) {
    console.log('⏰ Time Warp effect has expired');
  }
  
  return isActive;
};

// Check if Time Warp can be used today
export const canUseTimeWarp = (gameState: WallBreakerGameState): boolean => {
  // Must own the Time Warp upgrade
  if (!gameState.prestigeUpgrades['time_warp'] || gameState.prestigeUpgrades['time_warp'] <= 0) {
    return false;
  }
  
  // Check if already used today
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
  
  if (gameState.timeWarpUsedToday && gameState.timeWarpLastResetDate === today) {
    return false; // Already used today
  }
  
  // Check if currently active
  if (isTimeWarpActive(gameState)) {
    return false; // Already active
  }
  
  return true;
};

// Get Time Warp remaining duration in seconds
export const getTimeWarpRemainingTime = (gameState: WallBreakerGameState): number => {
  if (!isTimeWarpActive(gameState) || !gameState.timeWarpEndTime) {
    return 0;
  }
  
  const currentTime = Date.now();
  const remainingMs = Math.max(0, gameState.timeWarpEndTime - currentTime);
  return Math.ceil(remainingMs / 1000); // Convert to seconds
};

// Activate Time Warp ability
export const activateTimeWarp = (gameState: WallBreakerGameState): WallBreakerGameState => {
  if (!canUseTimeWarp(gameState)) {
    console.warn('⚠️ Cannot activate Time Warp - conditions not met');
    return gameState;
  }
  
  const currentTime = Date.now();
  const duration = 3 * 60 * 1000; // 3 minutes in milliseconds
  const today = new Date().toISOString().split('T')[0];
  
  console.log('⏰ Activating Time Warp! Duration: 3 minutes');
  
  return {
    ...gameState,
    timeWarpActive: true,
    timeWarpStartTime: currentTime,
    timeWarpEndTime: currentTime + duration,
    timeWarpUsedToday: true,
    timeWarpLastResetDate: today,
  };
};

// Update Time Warp state (call this periodically to clean up expired effects)
export const updateTimeWarpState = (gameState: WallBreakerGameState): WallBreakerGameState => {
  if (!gameState.timeWarpActive) {
    return gameState;
  }
  
  // Check if Time Warp has expired
  if (!isTimeWarpActive(gameState)) {
    console.log('⏰ Time Warp effect has ended');
    return {
      ...gameState,
      timeWarpActive: false,
      timeWarpStartTime: undefined,
      timeWarpEndTime: undefined,
    };
  }
  
  // Reset daily usage if it's a new day
  const today = new Date().toISOString().split('T')[0];
  if (gameState.timeWarpLastResetDate !== today) {
    console.log('🌅 New day - resetting Time Warp daily usage');
    return {
      ...gameState,
      timeWarpUsedToday: false,
      timeWarpLastResetDate: today,
    };
  }
  
  return gameState;
};

// Apply prestige effect when upgrade is purchased
export const applyPrestigeUpgradeEffect = (
  gameState: WallBreakerGameState, 
  upgradeId: string
): WallBreakerGameState => {
  const updatedState = { ...gameState };
  
  // Apply specific effects based on upgrade ID
  switch (upgradeId) {
    case 'iron_endurance':
      // Grant 2 levels of durability immunity
      updatedState.durabilityImmunityLevelsRemaining = 2;
      console.log('🛡️ Iron Endurance activated! Durability immunity for 2 levels.');
      break;
      
    // Other upgrades are passive and don't need immediate state changes
    case 'speed_demon':
      console.log('⚡ Speed Demon activated! +25% BP gain from all sources.');
      break;
      
    case 'power_clicker':
      console.log('🔥 Power Clicker activated! Auto-clicker +50% damage.');
      break;
      
    case 'critical_master':
      console.log('💥 Critical Master activated! +10% crit chance for all gloves.');
      break;
      
    case 'golden_gloves':
      console.log('👑 Golden Gloves activated! Cosmetic effects applied.');
      break;
      
    case 'time_warp':
      console.log('⏰ Time Warp activated! Daily ability unlocked.');
      break;
      
    default:
      console.warn('Unknown prestige upgrade effect:', upgradeId);
  }
  
  return updatedState;
};

// Handle wall level progression (decrease durability immunity counter)
export const handleWallLevelProgression = (gameState: WallBreakerGameState): WallBreakerGameState => {
  const updatedState = { ...gameState };
  
  if (updatedState.durabilityImmunityLevelsRemaining && updatedState.durabilityImmunityLevelsRemaining > 0) {
    updatedState.durabilityImmunityLevelsRemaining -= 1;
    console.log(`🛡️ Durability immunity: ${updatedState.durabilityImmunityLevelsRemaining} levels remaining`);
    
    if (updatedState.durabilityImmunityLevelsRemaining === 0) {
      console.log('🛡️ Durability immunity expired!');
    }
  }
  
  return updatedState;
};

// Check if player has cosmetic golden gloves effect
export const hasGoldenGlovesCosmetic = (gameState: WallBreakerGameState): boolean => {
  return gameState.prestigeUpgrades['golden_gloves'] > 0;
};

// Get summary of all active prestige effects (for debugging and UI display)
export const getActivePrestigeEffectsSummary = (gameState: WallBreakerGameState): string[] => {
  const effects: string[] = [];
  
  // Check each upgrade
  if (gameState.prestigeUpgrades['speed_demon'] > 0) {
    effects.push('⚡ Speed Demon: +25% BP gain');
  }
  
  if (gameState.prestigeUpgrades['power_clicker'] > 0) {
    effects.push('🔥 Power Clicker: +50% auto-clicker damage');
  }
  
  if (gameState.prestigeUpgrades['critical_master'] > 0) {
    effects.push('💥 Critical Master: +10% crit chance');
  }
  
  if (gameState.prestigeUpgrades['iron_endurance'] > 0) {
    const remaining = gameState.durabilityImmunityLevelsRemaining || 0;
    effects.push(`🛡️ Iron Endurance: ${remaining > 0 ? `${remaining} levels immunity remaining` : 'immunity expired'}`);
  }
  
  if (gameState.prestigeUpgrades['golden_gloves'] > 0) {
    effects.push('👑 Golden Gloves: Cosmetic effects active');
  }
  
  if (gameState.prestigeUpgrades['time_warp'] > 0) {
    if (isTimeWarpActive(gameState)) {
      const remaining = getTimeWarpRemainingTime(gameState);
      effects.push(`⏰ Time Warp: ACTIVE (${Math.floor(remaining / 60)}:${(remaining % 60).toString().padStart(2, '0')} remaining)`);
    } else if (canUseTimeWarp(gameState)) {
      effects.push('⏰ Time Warp: Available (3min boost)');
    } else {
      effects.push('⏰ Time Warp: Used today');
    }
  }
  
  return effects;
}; 