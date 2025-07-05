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