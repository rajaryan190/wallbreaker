// apps/wallBreaker/app/utils/challengeRefresh.ts

/**
 * DAILY PRESTIGE POINTS SYSTEM
 * =============================
 * 
 * This system implements a daily currency mechanic where:
 * 
 * 1. **Daily Challenges**: Reset every 24 hours with new objectives
 * 2. **Prestige Points (PP)**: Temporary daily currency that resets to 0 every 24 hours
 * 3. **Prestige Upgrades**: Temporary daily purchases that reset every 24 hours
 * 4. **Daily Cycle**: Challenges, PP, and upgrades all reset simultaneously
 * 
 * **How it works:**
 * - Players earn PP by completing daily challenges (2-8 PP per challenge)
 * - PP can be spent on prestige upgrades that provide temporary benefits
 * - Every 24 hours, unused PP are lost, purchased upgrades are reset, and new challenges appear
 * - This creates urgency to complete challenges and spend PP daily
 * 
 * **Benefits:**
 * - Encourages daily engagement
 * - Prevents infinite PP accumulation
 * - Creates "use it or lose it" tension for both PP and upgrades
 * - Balances the prestige upgrade economy
 * - Multiple upgrades can stack for powerful daily combinations
 * 
 * **Reset Timing:**
 * - Checks occur when game state loads
 * - 24-hour timer based on last refresh timestamp
 * - Automatic reset with user notification
 */

import { WallBreakerGameState, DailyChallenge } from '@expo-monorepo/firebase';
import { 
  getChallengeSet, 
  getActiveChallengeSet, 
  shouldRefreshChallenges, 
  getNextRefreshTime 
} from '../constants/gameConstants';

export interface ChallengeRefreshResult {
  needsRefresh: boolean;
  updatedGameState?: WallBreakerGameState;
  newChallenges?: DailyChallenge[];
  oldChallenges?: DailyChallenge[];
  prestigePointsReset?: boolean;
  previousPrestigePoints?: number;
}

// Check if challenges need to be refreshed and perform the refresh if needed
export function checkAndRefreshChallenges(
  gameState: WallBreakerGameState,
  currentTime: number = Date.now()
): ChallengeRefreshResult {
  const { dailyChallenges } = gameState;
  
  // Always refresh if no challenges exist or lastRefresh is 0
  if (dailyChallenges.challenges.length === 0 || dailyChallenges.lastRefresh === 0) {
    console.log('🔄 No challenges found or never refreshed, forcing refresh...');
  } else if (!shouldRefreshChallenges(dailyChallenges.lastRefresh, currentTime)) {
    return { needsRefresh: false };
  }

  console.log('🔄 Refreshing daily challenges and resetting prestige points...');

  // Store previous prestige points for logging
  const previousPrestigePoints = gameState.prestigePoints;

  // Determine which challenge set should be active
  const activeSetNumber = getActiveChallengeSet(new Date(currentTime));
  const newChallengeSet = getChallengeSet(activeSetNumber);

  // Create fresh challenges with reset completion status
  const freshChallenges: DailyChallenge[] = newChallengeSet.map(challenge => ({
    ...challenge,
    completed: false, // Reset completion status
  }));

  // Clear progress for all challenges (new start)
  const clearedProgress: { [challengeId: string]: number } = {};
  freshChallenges.forEach(challenge => {
    clearedProgress[challenge.id] = 0;
  });

  // Create updated game state with RESET PRESTIGE POINTS AND UPGRADES
  const updatedGameState: WallBreakerGameState = {
    ...gameState,
    prestigePoints: 0, // 🔥 RESET PRESTIGE POINTS TO 0 DAILY
    prestigeUpgrades: {}, // 🔥 RESET ALL PURCHASED UPGRADES DAILY
    dailyChallenges: {
      currentSet: activeSetNumber,
      challenges: freshChallenges,
      lastRefresh: currentTime,
    },
    challengeProgress: clearedProgress,
    // Reset prestige effect tracking
    durabilityImmunityLevelsRemaining: 0,
    // Reset Time Warp state
    timeWarpActive: false,
    timeWarpUsedToday: false,
  };
  
  // Remove undefined fields to avoid Firebase errors
  delete updatedGameState.timeWarpStartTime;
  delete updatedGameState.timeWarpEndTime;
  delete updatedGameState.timeWarpLastResetDate;

  console.log(`✅ Daily refresh complete!`);
  console.log(`📋 New challenge set: ${activeSetNumber} (${freshChallenges.length} challenges)`);
  console.log(`💎 Prestige Points reset: ${previousPrestigePoints} → 0`);
  console.log(`🔄 All prestige upgrades reset (daily temporary purchases)`);
  
  return {
    needsRefresh: true,
    updatedGameState,
    newChallenges: freshChallenges,
    oldChallenges: dailyChallenges.challenges,
    prestigePointsReset: true,
    previousPrestigePoints,
  };
}

// Initialize challenges for new players or players with empty challenge sets
export function initializeChallenges(
  gameState: WallBreakerGameState,
  currentTime: number = Date.now()
): WallBreakerGameState {
  // If already has challenges, don't reinitialize
  if (gameState.dailyChallenges.challenges.length > 0) {
    console.log('✅ Challenges already exist, not reinitializing. Current count:', gameState.dailyChallenges.challenges.length);
    console.log('📋 Current challenges:', gameState.dailyChallenges.challenges.map(c => `${c.title} (${c.completed ? 'DONE' : 'PENDING'})`));
    return gameState;
  }

  console.log('🆕 Initializing daily challenges for new player...');

  // Determine which challenge set should be active
  const activeSetNumber = getActiveChallengeSet(new Date(currentTime));
  const challengeSet = getChallengeSet(activeSetNumber);

  console.log('📅 Active challenge set:', activeSetNumber, 'Date:', new Date(currentTime).toLocaleDateString());

  // Create fresh challenges
  const freshChallenges: DailyChallenge[] = challengeSet.map(challenge => ({
    ...challenge,
    completed: false,
  }));

  // Initialize progress tracking
  const initialProgress: { [challengeId: string]: number } = {};
  freshChallenges.forEach(challenge => {
    initialProgress[challenge.id] = 0;
  });

  const initializedState = {
    ...gameState,
    prestigePoints: 0, // Start with 0 prestige points (daily currency)
    dailyChallenges: {
      currentSet: activeSetNumber,
      challenges: freshChallenges,
      lastRefresh: currentTime,
    },
    challengeProgress: initialProgress,
  };
  
  console.log('✅ Daily challenges initialized successfully:', {
    challengeCount: freshChallenges.length,
    setNumber: activeSetNumber,
    challengeIds: freshChallenges.map(c => c.id),
    challengeTitles: freshChallenges.map(c => c.title)
  });
  
  return initializedState;
}

// Get time remaining until next refresh (for UI display)
export function getTimeUntilRefresh(gameState: WallBreakerGameState): {
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
} {
  const nextRefreshTime = getNextRefreshTime(gameState.dailyChallenges.lastRefresh);
  const currentTime = Date.now();
  const timeRemaining = Math.max(0, nextRefreshTime - currentTime);

  const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
  const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

  return {
    hours,
    minutes,
    seconds,
    totalMs: timeRemaining,
  };
}

// Calculate challenge completion statistics
export function getChallengeStats(gameState: WallBreakerGameState): {
  totalChallenges: number;
  completedChallenges: number;
  availablePrestigePoints: number;
  earnedPrestigePoints: number;
  completionPercentage: number;
} {
  const { challenges } = gameState.dailyChallenges;
  
  const totalChallenges = challenges.length;
  const completedChallenges = challenges.filter(c => c.completed).length;
  const availablePrestigePoints = challenges.reduce((sum, c) => sum + c.reward, 0);
  const earnedPrestigePoints = challenges.filter(c => c.completed).reduce((sum, c) => sum + c.reward, 0);
  const completionPercentage = totalChallenges > 0 ? (completedChallenges / totalChallenges) * 100 : 0;

  return {
    totalChallenges,
    completedChallenges,
    availablePrestigePoints,
    earnedPrestigePoints,
    completionPercentage,
  };
}

// Refresh daily challenges if it's time (new day)
export function refreshChallengesIfNeeded(
  gameState: WallBreakerGameState,
  currentTime: number = Date.now()
): WallBreakerGameState {
  console.log('🔄 refreshChallengesIfNeeded called');
  console.log(`📅 Current time: ${new Date(currentTime).toISOString()}`);
  console.log(`📅 Last refresh: ${new Date(gameState.dailyChallenges.lastRefresh).toISOString()}`);
  
  // Validate gameState
  if (!gameState.dailyChallenges) {
    console.warn('⚠️ Invalid gameState: dailyChallenges missing, reinitializing...');
    return initializeChallenges(gameState, currentTime);
  }
  
  // First, initialize challenges if none exist or if there's an error in the structure
  if (!gameState.dailyChallenges.challenges || gameState.dailyChallenges.challenges.length === 0) {
    console.log('🆕 No challenges found, initializing...');
    return initializeChallenges(gameState, currentTime);
  }

  // Check if challenges need refresh (24 hour cycle)
  const needsRefresh = shouldRefreshChallenges(gameState.dailyChallenges.lastRefresh, currentTime);
  console.log(`🔍 Needs refresh: ${needsRefresh}`);
  
  if (!needsRefresh) {
    console.log('✅ No refresh needed, returning existing challenges');
    console.log(`📋 Current challenges: ${gameState.dailyChallenges.challenges.map(c => c.title).join(', ')}`);
    console.log(`💎 Current daily PP: ${gameState.prestigePoints}`);
    return gameState;
  }

  console.log('🔄 Refreshing challenges and resetting prestige points...');

  // Store previous prestige points for logging
  const previousPrestigePoints = gameState.prestigePoints;

  // Get the active challenge set for current day
  const activeSetNumber = getActiveChallengeSet(new Date(currentTime));
  const activeChallenges = getChallengeSet(activeSetNumber);
  
  if (!activeChallenges || activeChallenges.length === 0) {
    console.error('❌ Failed to get active challenges for set', activeSetNumber);
    return gameState; // Return unchanged state if challenge set is invalid
  }
  
  console.log(`📋 Active challenge set: ${activeSetNumber}`);
  console.log(`📋 Challenge count: ${activeChallenges.length}`);
  activeChallenges.forEach((challenge, index) => {
    console.log(`  ${index + 1}. ${challenge.title} (${challenge.id}) - Target: ${challenge.target}`);
  });

  // Preserve prestige points from completed challenges during refresh
  const previousChallenges = gameState.dailyChallenges.challenges || [];
  const completedChallengesCount = previousChallenges.filter(c => c.completed).length;
  console.log(`📊 Previous challenges: ${previousChallenges.length} total, ${completedChallengesCount} completed`);

  const refreshedState: WallBreakerGameState = {
    ...gameState,
    prestigePoints: 0, // 🔥 RESET PRESTIGE POINTS TO 0 DAILY
    prestigeUpgrades: {}, // 🔥 RESET ALL PURCHASED UPGRADES DAILY
    dailyChallenges: {
      currentSet: activeSetNumber,
      challenges: activeChallenges.map(challenge => ({ ...challenge, completed: false })),
      lastRefresh: currentTime,
    },
    challengeProgress: {}, // Reset all progress when challenges refresh
    // Reset prestige effect tracking
    durabilityImmunityLevelsRemaining: 0,
    // Reset Time Warp state
    timeWarpActive: false,
    timeWarpUsedToday: false,
  };
  
  // Remove undefined fields to avoid Firebase errors
  delete refreshedState.timeWarpStartTime;
  delete refreshedState.timeWarpEndTime;
  delete refreshedState.timeWarpLastResetDate;

  console.log('✅ Daily refresh complete!');
  console.log(`📋 New challenges: ${refreshedState.dailyChallenges.challenges.map(c => c.title).join(', ')}`);
  console.log(`💎 Prestige Points reset: ${previousPrestigePoints} → 0`);
  console.log(`🔄 All prestige upgrades reset (daily temporary purchases)`);
  
  return refreshedState;
} 