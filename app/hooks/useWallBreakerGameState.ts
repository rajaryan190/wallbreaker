import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import {
  getWallBreakerGameState,
  saveWallBreakerGameState,
  WallBreakerGameState,
  DEFAULT_WALLBREAKER_GAME_STATE // This is imported from the shared firebase package
} from '@expo-monorepo/firebase';
import { refreshChallengesIfNeeded } from '../utils/challengeRefresh';

export interface UseWallBreakerGameStateResult {
  gameState: WallBreakerGameState | null;
  loading: boolean;
  setGameState: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
  saveState: (state?: WallBreakerGameState) => Promise<void>;
}

export function useWallBreakerGameState(userId: string | null): UseWallBreakerGameStateResult {
  const [gameState, setGameState] = useState<WallBreakerGameState | null>(null);
  const [loading, setLoading] = useState(true);

  const saveState = useCallback(async (state?: WallBreakerGameState) => {
    if (!userId) return;
    const stateToSave = state || gameState;
    if (stateToSave) {
      await saveWallBreakerGameState(userId, stateToSave);
    }
  }, [userId, gameState]);

  useEffect(() => {
    if (!userId) {
      setGameState(null);
      setLoading(false);
      return;
    }

    // console.log('useWallBreakerGameState: Fetching game state for userId:', userId); // Can be noisy

    const load = async () => {
      try {
        const state = await getWallBreakerGameState(userId); // This will handle the bp -> srp transition if needed
        
        // Fix: Check if wall HP is incorrectly 0 and reset it
        if (state.currentWallHp <= 0) {
          console.log('🔧 Fixing corrupted wall HP. Current:', state.currentWallHp, 'Level:', state.currentWallLevel);
          // Import getWallByLevel to get the correct HP for current level
          const { getWallByLevel } = await import('../constants');
          const currentWallDef = getWallByLevel(state.currentWallLevel);
          if (currentWallDef) {
            state.currentWallHp = currentWallDef.hp;
            console.log('✅ Fixed wall HP to:', state.currentWallHp, 'for', currentWallDef.name);
            // Save the fixed state immediately
            await saveWallBreakerGameState(userId, state);
          }
        }
        
        // Refresh daily challenges if needed (and reset prestige points)
        console.log('🔄 About to refresh challenges if needed...');
        console.log('📊 Current state challenges count:', state.dailyChallenges.challenges.length);
        console.log('💎 Current prestige points:', state.prestigePoints);
        
        const stateWithRefreshedChallenges = refreshChallengesIfNeeded(state);
        if (stateWithRefreshedChallenges !== state) {
          console.log('🔄 Daily challenges refreshed');
          
          // Check if prestige points were reset
          if (state.prestigePoints > 0 && stateWithRefreshedChallenges.prestigePoints === 0) {
            console.log(`💎 PRESTIGE POINTS RESET: ${state.prestigePoints} → 0 (daily refresh)`);
            
            // Show user notification about the reset
            // Note: This would need to be passed to the game screen to show notifications
            // For now, we'll just log it and the GameScreen can check for this
            (stateWithRefreshedChallenges as any)._prestigePointsWereReset = true;
            (stateWithRefreshedChallenges as any)._previousPrestigePoints = state.prestigePoints;
          }
          
          await saveWallBreakerGameState(userId, stateWithRefreshedChallenges);
          setGameState(stateWithRefreshedChallenges);
        } else {
          console.log('✅ No challenge refresh needed');
          setGameState(stateWithRefreshedChallenges);
        }
        
        // Additional logging for debugging
        console.log('✅ Game state loaded - challenges:', stateWithRefreshedChallenges.dailyChallenges.challenges.length, 'prestige points:', stateWithRefreshedChallenges.prestigePoints);
      } catch (error) {
        console.error('Failed to load game state:', error);
        setGameState(null);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [userId]);

  useEffect(() => {
    let saveIntervalId: NodeJS.Timeout | undefined;
    if (gameState !== null && userId) {
      saveIntervalId = setInterval(() => {
        if (gameState) { // Ensure gameState is not null before saving
            // console.log('useWallBreakerGameState: Periodic save...'); // Can be noisy
            saveState(gameState);
        }
      }, 5000); // Save every 5 seconds to prevent loss of progress
    }
    return () => {
      if (saveIntervalId !== undefined) {
        clearInterval(saveIntervalId);
      }
    };
  }, [gameState, userId, saveState]);

  return { gameState, loading, setGameState, saveState };
}