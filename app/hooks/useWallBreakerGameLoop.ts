// apps/wallBreaker/app/hooks/useWallBreakerGameLoop.ts
import { useEffect, useRef } from 'react';
import { WallBreakerGameState, OwnedGloveData } from '@expo-monorepo/firebase';
import {
  getWallByLevel,
  getGloveById,
  AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL,
  AUTO_CLICKER_PUNCH_BP_REWARD, // Import this for auto-punch BP reward
} from '../constants';

// Define the interfaces and types needed for this hook, matching GameScreen's expectations
// This interface defines the expected output from the processPunchImpactFn
interface PunchImpactResult {
  newWallHp: number;
  newBp: number;
  // newWallLevel: number; // Not directly changed by a single punch impact, but part of state
  newOwnedGloveTypes: { [gloveTypeId: string]: OwnedGloveData }; // For durability changes
  // newAutoClickerLevel: number; // Not directly changed by a single punch impact
  alertInfo?: { title: string; message: string }; // For any alerts
  wallBroken: boolean; // Indicates if this punch broke the wall
}

// This type defines the signature for the function that processes a punch's impact
type ProcessPunchFn = (
  currentGameState: WallBreakerGameState,
  damageDealt: number,
  isManualPunch: boolean,
) => PunchImpactResult;

// This type defines the signature for the function that calculates auto-punch damage
type CalculateAutoPunchDamageFn = () => number;

// Props for the game loop hook
interface UseWallBreakerGameLoopProps {
  gameState: WallBreakerGameState | null;
  setGameState: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
  processPunchImpactFn: ProcessPunchFn; // Function to apply punch effects
  calculateAutoPunchDamageFn: CalculateAutoPunchDamageFn; // Function to get auto-punch damage
  onAutoPunchWallBreak: () => void; // Callback when auto-punch breaks the wall
}

// Interval for the game loop (e.g., 1000ms = 1 second)
const GAME_LOOP_INTERVAL_MS = 1000;

export function useWallBreakerGameLoop({
  gameState,
  setGameState,
  processPunchImpactFn,
  calculateAutoPunchDamageFn,
  onAutoPunchWallBreak,
}: UseWallBreakerGameLoopProps) {
  const gameLoopIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Only start the loop if gameState is loaded and valid
    if (gameState === null) {
      // Ensure any existing interval is cleared if state becomes null (e.g., user logs out)
      if (gameLoopIntervalRef.current) {
        clearInterval(gameLoopIntervalRef.current);
        gameLoopIntervalRef.current = null;
      }
      return;
    }

    console.log('useWallBreakerGameLoop: Starting game loop...');

    gameLoopIntervalRef.current = setInterval(() => {
      setGameState(prevState => {
        if (!prevState) return null; // Should not happen given the outer check

        let updatedState = { ...prevState };
        const currentWallDef = getWallByLevel(updatedState.currentWallLevel);
        const equippedGloveDef = updatedState.equippedGloveTypeId
          ? getGloveById(updatedState.equippedGloveTypeId)
          : undefined;
        let equippedGlovePlayerStats = updatedState.equippedGloveTypeId
          ? updatedState.ownedGloveTypes[updatedState.equippedGloveTypeId]
          : undefined;

        let wallBrokenThisTick = false;

        // --- Auto-Punching Logic ---
        // Only if auto-clicker level is > 0 and equipped glove is not broken
        if (
          updatedState.autoClickerLevel > 0 &&
          equippedGloveDef &&
          equippedGlovePlayerStats &&
          (equippedGlovePlayerStats.durability === undefined ||
            equippedGlovePlayerStats.durability > 0) // Only punch if glove has infinite durability or not broken
        ) {
          const totalAutoPunchesThisTick =
            updatedState.autoClickerLevel * AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL;

          // Perform multiple auto-punches if punches per second is > 1
          for (let i = 0; i < Math.floor(totalAutoPunchesThisTick); i++) {
            const damageDealt = calculateAutoPunchDamageFn();

            if (damageDealt > 0) {
              // Deduct durability for auto-punches if applicable
              if (
                equippedGlovePlayerStats.durability !== undefined &&
                equippedGlovePlayerStats.durability > 0
              ) {
                equippedGlovePlayerStats.durability = Math.max(
                  0,
                  equippedGlovePlayerStats.durability - 1,
                );
                // Update the state's copy of ownedGloveTypes directly
                updatedState.ownedGloveTypes = {
                  ...updatedState.ownedGloveTypes,
                  [updatedState.equippedGloveTypeId!]: equippedGlovePlayerStats,
                };
              }

              // Process the punch impact. The `processPunchImpactFn` will modify wall HP and BP.
              const impactResult = processPunchImpactFn(
                updatedState, // Pass the current state snapshot including durability changes
                damageDealt,
                false, // isManualPunch = false
              );

              updatedState.currentWallHp = impactResult.newWallHp;
              updatedState.bp = impactResult.newBp;
              // Note: impactResult.newOwnedGloveTypes will be the same as updatedState.ownedGloveTypes here
              // because we are directly modifying and passing `updatedState`.
              // We'll update the `ownedGloveTypes` in the final `updatedState` return.

              if (impactResult.wallBroken && updatedState.currentWallHp <= 0) {
                wallBrokenThisTick = true;
                break; // Stop punching if the wall breaks
              }
            }
          }
        }

        // --- Wall Regeneration Logic ---
        if (currentWallDef && currentWallDef.regeneratesHp && updatedState.currentWallHp > 0) {
          // Regenerate a small percentage of max HP over time
          // Example: 0.1% of max HP per second
          const regenAmount = currentWallDef.hp * 0.001; // Adjust this value as needed
          updatedState.currentWallHp = Math.min(
            currentWallDef.hp,
            updatedState.currentWallHp + regenAmount,
          );
        }

        // --- Execute Callback if Wall Broken by Auto-Punch ---
        if (wallBrokenThisTick) {
          // Run the onAutoPunchWallBreak callback on the main thread
          // We pass currentWallHp <= 0 check to the GameScreen to ensure the animation triggers
          // and the wall advances to the next level.
          onAutoPunchWallBreak();
        }

        return updatedState; // Return the final updated state for the tick
      });
    }, GAME_LOOP_INTERVAL_MS);

    // Cleanup function: Clear the interval when the component unmounts or dependencies change
    return () => {
      console.log('useWallBreakerGameLoop: Cleaning up game loop interval...');
      if (gameLoopIntervalRef.current) {
        clearInterval(gameLoopIntervalRef.current);
        gameLoopIntervalRef.current = null;
      }
    };
    // Dependencies: gameState and the functions, which are stable due to useCallback in GameScreen.
    // The loop should restart if gameState itself becomes null/reloads or relevant definitions change.
  }, [
    gameState,
    setGameState,
    processPunchImpactFn,
    calculateAutoPunchDamageFn,
    onAutoPunchWallBreak,
  ]);
}