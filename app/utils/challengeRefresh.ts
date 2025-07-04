// apps/wallBreaker/app/utils/challengeRefresh.ts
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
}

// Check if challenges need to be refreshed and perform the refresh if needed
export function checkAndRefreshChallenges(
  gameState: WallBreakerGameState,
  currentTime: number = Date.now()
): ChallengeRefreshResult {
  const { dailyChallenges } = gameState;
  
  // Check if refresh is needed
  if (!shouldRefreshChallenges(dailyChallenges.lastRefresh, currentTime)) {
    return { needsRefresh: false };
  }

  console.log('🔄 Refreshing daily challenges...');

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

  // Create updated game state
  const updatedGameState: WallBreakerGameState = {
    ...gameState,
    dailyChallenges: {
      currentSet: activeSetNumber,
      challenges: freshChallenges,
      lastRefresh: currentTime,
    },
    challengeProgress: clearedProgress,
  };

  console.log(`✅ Challenges refreshed! New set: ${activeSetNumber} (${freshChallenges.length} challenges)`);
  
  return {
    needsRefresh: true,
    updatedGameState,
    newChallenges: freshChallenges,
    oldChallenges: dailyChallenges.challenges,
  };
}

// Initialize challenges for new players or players with empty challenge sets
export function initializeChallenges(
  gameState: WallBreakerGameState,
  currentTime: number = Date.now()
): WallBreakerGameState {
  // If already has challenges, don't reinitialize
  if (gameState.dailyChallenges.challenges.length > 0) {
    return gameState;
  }

  console.log('🆕 Initializing daily challenges for new player...');

  // Determine which challenge set should be active
  const activeSetNumber = getActiveChallengeSet(new Date(currentTime));
  const challengeSet = getChallengeSet(activeSetNumber);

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

  return {
    ...gameState,
    dailyChallenges: {
      currentSet: activeSetNumber,
      challenges: freshChallenges,
      lastRefresh: currentTime,
    },
    challengeProgress: initialProgress,
  };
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