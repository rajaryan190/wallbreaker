// apps/wallBreaker/app/utils/challengeTracking.ts
import { WallBreakerGameState, ChallengeType, DailyChallenge } from '@expo-monorepo/firebase';

export interface ChallengeUpdate {
  challengeId: string;
  progressAdded: number;
  completed: boolean;
  prestigePointsEarned: number;
}

export interface ChallengeTrackingResult {
  updatedGameState: WallBreakerGameState;
  completedChallenges: ChallengeUpdate[];
}

// Track progress for a specific challenge type
export function trackChallengeProgress(
  gameState: WallBreakerGameState,
  challengeType: ChallengeType,
  value: number
): ChallengeTrackingResult {
  console.log(`🎯 trackChallengeProgress called: type=${challengeType}, value=${value}`);
  console.log(`📊 Current challenges:`, gameState.dailyChallenges.challenges.length);
  console.log(`📈 Current progress state:`, gameState.challengeProgress);
  
  const updatedGameState = { ...gameState };
  const completedChallenges: ChallengeUpdate[] = [];

  // Find active challenges of the specified type
  const relevantChallenges = updatedGameState.dailyChallenges.challenges.filter(
    challenge => challenge.type === challengeType && !challenge.completed
  );

  console.log(`🔍 Found ${relevantChallenges.length} relevant challenges for type ${challengeType}`);
  relevantChallenges.forEach(challenge => {
    console.log(`  - ${challenge.title} (${challenge.id}): progress ${gameState.challengeProgress[challenge.id] || 0}/${challenge.target}`);
  });

  for (const challenge of relevantChallenges) {
    const currentProgress = updatedGameState.challengeProgress[challenge.id] || 0;
    const newProgress = Math.min(currentProgress + value, challenge.target);
    
    console.log(`📝 Updating challenge ${challenge.title}: ${currentProgress} + ${value} = ${newProgress}/${challenge.target}`);
    
    // Update progress
    updatedGameState.challengeProgress = {
      ...updatedGameState.challengeProgress,
      [challenge.id]: newProgress,
    };

    // Check if challenge is completed
    if (newProgress >= challenge.target && !challenge.completed) {
      // Mark challenge as completed
      const challengeIndex = updatedGameState.dailyChallenges.challenges.findIndex(
        c => c.id === challenge.id
      );
      if (challengeIndex !== -1) {
        updatedGameState.dailyChallenges.challenges[challengeIndex] = {
          ...challenge,
          completed: true,
        };
      }

      // Award prestige points
      updatedGameState.prestigePoints += challenge.reward;

      // Track completion
      completedChallenges.push({
        challengeId: challenge.id,
        progressAdded: value,
        completed: true,
        prestigePointsEarned: challenge.reward,
      });

      console.log(`🏆 Challenge completed: ${challenge.title} (+${challenge.reward} PP) - Total PP: ${updatedGameState.prestigePoints}`);
    } else if (value > 0) {
      // Track progress update
      completedChallenges.push({
        challengeId: challenge.id,
        progressAdded: value,
        completed: false,
        prestigePointsEarned: 0,
      });
      
      console.log(`📊 Progress updated for ${challenge.title}: ${newProgress}/${challenge.target}`);
    }
  }

  console.log(`✅ trackChallengeProgress complete: ${completedChallenges.length} challenge updates`);
  return {
    updatedGameState,
    completedChallenges,
  };
}

// Track wall destruction
export function trackWallDestruction(gameState: WallBreakerGameState): ChallengeTrackingResult {
  return trackChallengeProgress(gameState, ChallengeType.WALL_DESTRUCTION, 1);
}

// Track damage dealing
export function trackDamageDealt(gameState: WallBreakerGameState, damage: number): ChallengeTrackingResult {
  return trackChallengeProgress(gameState, ChallengeType.DAMAGE_DEALING, damage);
}

// Track auto-clicker usage (in seconds)
export function trackAutoClickerUsage(gameState: WallBreakerGameState, seconds: number): ChallengeTrackingResult {
  return trackChallengeProgress(gameState, ChallengeType.AUTO_CLICKER_USAGE, seconds);
}

// Track BP accumulation
export function trackBPEarned(gameState: WallBreakerGameState, bpAmount: number): ChallengeTrackingResult {
  return trackChallengeProgress(gameState, ChallengeType.BP_ACCUMULATION, bpAmount);
}

// Track manual punches
export function trackManualPunch(gameState: WallBreakerGameState): ChallengeTrackingResult {
  console.log('👊 trackManualPunch called - tracking precision strikes');
  return trackChallengeProgress(gameState, ChallengeType.PRECISION_STRIKES, 1);
}

// Track speed running (wall break time)
export function trackSpeedRun(gameState: WallBreakerGameState, timeInSeconds: number): ChallengeTrackingResult {
  console.log(`⏱️ trackSpeedRun called: time=${timeInSeconds.toFixed(1)}s`);
  
  // Speed runner challenge is completed if time is under the target
  const speedChallenges = gameState.dailyChallenges.challenges.filter(
    challenge => challenge.type === ChallengeType.SPEED_RUNNER && !challenge.completed
  );

  console.log(`🔍 Found ${speedChallenges.length} speed runner challenges`);
  speedChallenges.forEach(challenge => {
    console.log(`  - ${challenge.title}: target ≤ ${challenge.target}s, actual: ${timeInSeconds.toFixed(1)}s`);
  });

  if (speedChallenges.length === 0) {
    return { updatedGameState: gameState, completedChallenges: [] };
  }

  const updatedGameState = { ...gameState };
  const completedChallenges: ChallengeUpdate[] = [];

  for (const challenge of speedChallenges) {
    // Update progress to show the best time achieved (lower is better for speed challenges)
    const currentBestTime = updatedGameState.challengeProgress[challenge.id] || challenge.target + 1;
    const newBestTime = Math.min(currentBestTime, timeInSeconds);
    
    updatedGameState.challengeProgress = {
      ...updatedGameState.challengeProgress,
      [challenge.id]: newBestTime,
    };

    // Check if challenge is completed (time is under the target)
    if (timeInSeconds <= challenge.target) {
      // Mark challenge as completed
      const challengeIndex = updatedGameState.dailyChallenges.challenges.findIndex(
        c => c.id === challenge.id
      );
      if (challengeIndex !== -1) {
        updatedGameState.dailyChallenges.challenges[challengeIndex] = {
          ...challenge,
          completed: true,
        };
      }

      // Award prestige points
      updatedGameState.prestigePoints += challenge.reward;

      // Track completion
      completedChallenges.push({
        challengeId: challenge.id,
        progressAdded: 1,
        completed: true,
        prestigePointsEarned: challenge.reward,
      });

      console.log(`🏆 Speed Run completed: ${challenge.title} in ${timeInSeconds.toFixed(1)}s (target: ≤${challenge.target}s) (+${challenge.reward} PP)`);
    } else {
      // Track progress update (even if not completed)
      completedChallenges.push({
        challengeId: challenge.id,
        progressAdded: 0,
        completed: false,
        prestigePointsEarned: 0,
      });
      
      console.log(`📊 Speed run progress: ${challenge.title} best time: ${newBestTime.toFixed(1)}s (target: ≤${challenge.target}s)`);
    }
  }

  return {
    updatedGameState,
    completedChallenges,
  };
}

// Combine multiple challenge updates
export function combineChallengeUpdates(
  initialState: WallBreakerGameState,
  ...trackingFunctions: ((state: WallBreakerGameState) => ChallengeTrackingResult)[]
): ChallengeTrackingResult {
  let currentState = initialState;
  const allCompletedChallenges: ChallengeUpdate[] = [];

  for (const trackingFn of trackingFunctions) {
    const result = trackingFn(currentState);
    currentState = result.updatedGameState;
    allCompletedChallenges.push(...result.completedChallenges);
  }

  return {
    updatedGameState: currentState,
    completedChallenges: allCompletedChallenges,
  };
} 