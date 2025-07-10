// apps/wallBreaker/app/screens/Game/GameScreen.tsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
  Image,
} from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';
import { useWallBreakerGameState } from '../../hooks/useWallBreakerGameState';
import { useWallBreakerGameLoop } from '../../hooks/useWallBreakerGameLoop';
import MainLayout from '../../components/layout/MainLayout';
import { 
  OwnedGloveData, 
  WallBreakerGameState,
  resetAllUsersPrestigeData,
  getUsersPrestigeDataSummary,
} from '@expo-monorepo/firebase';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated'; // Ensure Animated is imported if used for HP bar
import { Easing } from 'react-native-reanimated'; // Ensure Easing is imported if used

import {
  getWallByLevel,
  getGloveById,
  WallDefinition,
  GloveTypeDefinition,
  WALL_DEFINITIONS,
  GLOVE_TYPE_DEFINITIONS,
  REPAIR_COST_PER_DURABILITY_POINT,
  AUTO_CLICKER_PUNCH_BP_REWARD,
  AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL,
} from '../../constants';
import { UpgradesModalContent, GloveSelectModalContent, DailyChallengesModalContent, PrestigeUpgradesModalContent, LeaderboardModalContent } from '../../components/modals';
import {
  NotificationDisplay,
  AppNotification,
} from '../../components/notifications';


import {
  PaperSheetsWall, CardboardBoxesWall, FoamPaddingWall, CorkBoardsWall, WoodenWall,
  PlywoodSheetsWall, DrywallPanelsWall, BrickWall, ConcreteWall, StoneSlabsWall,
  SteelWall, ReinforcedWall, TitaniumWall, CrystalFormationsWall, LaserShieldedWall,
  AlienAlloyWall, QuantumMatricesWall, TemporalBarriersWall, BlackHoleCoreWall, ChampionsGateWall,
} from '../../components/walls';

import {
  hasDurabilityImmunity,
  getBPMultiplier,
  getAutoClickerDamageMultiplier,
  getCritChanceBonus,
  handleWallLevelProgression,
  canUseTimeWarp,
  activateTimeWarp,
  isTimeWarpActive,
  getTimeWarpRemainingTime,
} from '../../utils/prestigeEffects';

import {
  trackWallDestruction,
  trackDamageDealt,
  trackBPEarned,
  trackManualPunch,
  trackSpeedRun,
  combineChallengeUpdates,
} from '../../utils/challengeTracking';
import { refreshChallengesIfNeeded } from '../../utils/challengeRefresh';

interface PunchImpactResult {
  newWallHp: number;
  newBp: number;
  newOwnedGloveTypes: { [gloveTypeId: string]: OwnedGloveData };
  alertInfo?: { title: string; message: string };
  wallBroken: boolean;
  damageDealt: number; // For challenge tracking
  bpEarned: number; // For challenge tracking
}

const processGlobalPunchImpact = (
  currentGameState: WallBreakerGameState,
  damageDealt: number,
  isManualPunch: boolean
): PunchImpactResult => {
   if (!currentGameState) {
    console.error("CRITICAL: processGlobalPunchImpact called with undefined currentGameState!");
    return {
        newWallHp: 0, newBp: 0,
        newOwnedGloveTypes: {},
        alertInfo: { title: "Critical Error", message: "Game state missing in punch processing." },
        wallBroken: false,
    } as any;
  }

  const wallDef = getWallByLevel(currentGameState.currentWallLevel);
  if (!wallDef) {
    console.error("Internal Error: Current wall definition not found for level:", currentGameState.currentWallLevel);
    return {
      newWallHp: currentGameState.currentWallHp,
      newBp: currentGameState.bp,
      newOwnedGloveTypes: currentGameState.ownedGloveTypes,
      alertInfo: { title: "Error", message: "Internal: Current wall definition not found." },
      wallBroken: false,
    } as any;
  }

  let newWallHp = Math.max(0, currentGameState.currentWallHp - damageDealt);
  let newBp = currentGameState.bp;
  let wallBroken = false;

  if (newWallHp === 0) {
    wallBroken = true;
  }

  if (newWallHp > 0 || (newWallHp === 0 && currentGameState.currentWallHp > 0) ) {
    let bpReward = isManualPunch ? 1 : AUTO_CLICKER_PUNCH_BP_REWARD;
    
    const bpMultiplier = getBPMultiplier(currentGameState);
    bpReward = Math.floor(bpReward * bpMultiplier);
    
    newBp += bpReward;
    
    if (bpMultiplier > 1.0) {
      console.log(`💰 BP reward with prestige bonus: ${bpReward} (x${bpMultiplier.toFixed(2)})`);
    }
  }

  return {
    newWallHp,
    newBp,
    newOwnedGloveTypes: currentGameState.ownedGloveTypes,
    alertInfo: undefined,
    wallBroken,
    damageDealt, 
    bpEarned: (newWallHp > 0 || (newWallHp === 0 && currentGameState.currentWallHp > 0)) 
      ? Math.floor((isManualPunch ? 1 : AUTO_CLICKER_PUNCH_BP_REWARD) * getBPMultiplier(currentGameState))
      : 0,
  };
};


interface GameScreenProps {
  userId: string;
}

export default function GameScreen({ userId }: GameScreenProps) {
  const { gameState, loading, setGameState, saveState } = useWallBreakerGameState(userId);
  const [isUpgradesModalVisible, setUpgradesModalVisible] = useState(false);
  const [isGloveSelectModalVisible, setGloveSelectModalVisible] = useState(false);
  const [isDailyChallengesModalVisible, setDailyChallengesModalVisible] = useState(false);
  const [isPrestigeUpgradesModalVisible, setPrestigeUpgradesModalVisible] = useState(false);
  const [isLeaderboardModalVisible, setLeaderboardModalVisible] = useState(false);

  const [isWallDestroying, setIsWallDestroying] = useState(false);
  const [currentWallDisplayKey, setCurrentWallDisplayKey] = useState<string>('wall-initial-0');

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifiedAffordableGloves, setNotifiedAffordableGloves] = useState<Set<string>>(new Set());




  const addNotification = useCallback((message: string, type: AppNotification['type'] = 'info', duration?: number, icon?: AppNotification['icon']) => {
    const id = `${Date.now()}-${Math.random()}`;
    setNotifications(prev => [{ id, message, type, duration, icon }, ...prev].slice(0, 3));
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications(currentNotifications => currentNotifications.filter(n => n.id !== id));
  }, []);


  useEffect(() => {
    if (gameState) {
        setCurrentWallDisplayKey(`wall-${gameState.currentWallLevel}-${Date.now()}`);
    }
  }, [gameState?.currentWallLevel]);

  // Handle prestige points reset notification
  useEffect(() => {
    if (gameState && (gameState as any)._prestigePointsWereReset) {
      const previousPP = (gameState as any)._previousPrestigePoints;
      addNotification(
        `💎 Daily Reset! Your ${previousPP} Prestige Points and ALL purchased upgrades have been reset. Complete today's challenges to earn new ones!`, 
        'info', 
        10000, 
        'refresh-outline'
      );
      
      console.log(`🔔 Notified user about PP and upgrades reset: ${previousPP} PP → 0, all upgrades cleared`);
      
      // Clear the reset flag to prevent repeated notifications
      delete (gameState as any)._prestigePointsWereReset;
      delete (gameState as any)._previousPrestigePoints;
    }
  }, [gameState, addNotification]);


  const calculateManualPunchDamage = useCallback((): number => {
    if (!gameState || !gameState.equippedGloveTypeId) return 1;
    const gloveDef = getGloveById(gameState.equippedGloveTypeId);
    const playerStats = gameState.ownedGloveTypes[gameState.equippedGloveTypeId];
    if (!gloveDef || !playerStats) return 1;

    if (playerStats.durability !== undefined && playerStats.durability <= 0) {
        return 1;
    }

    let damage = gloveDef.baseDamage;
    damage += (playerStats.damageUpgrades || 0) * (gloveDef.upgradeDamageStep || 0);

    const baseCritChance = (gloveDef.baseCritChance || 0) + ((playerStats.critChanceUpgrades || 0) * (gloveDef.upgradeCritChanceStep || 0));
    const prestigeCritBonus = getCritChanceBonus(gameState);
    const critChanceValue = baseCritChance + prestigeCritBonus;
    const critMultiplier = (gloveDef.baseCritMultiplier || 1);

    if (Math.random() < Math.max(0, Math.min(1, critChanceValue))) {
        damage *= critMultiplier;
        const bonusText = prestigeCritBonus > 0 ? ` (with +${(prestigeCritBonus * 100).toFixed(1)}% prestige bonus)` : '';
        console.log(`💥 CRITICAL HIT!${bonusText}`);
    }

    return Math.max(1, Math.floor(damage));
  }, [gameState]);


  const calculateAutoPunchDamage = useCallback((): number => {
    if (!gameState || !gameState.equippedGloveTypeId || gameState.autoClickerLevel <= 0) {
      console.log('Auto-punch: No gameState, glove, or auto-clicker level:', {
        hasGameState: !!gameState,
        hasEquippedGlove: gameState ? !!gameState.equippedGloveTypeId : false,
        autoClickerLevel: gameState ? gameState.autoClickerLevel : 0
      });
      return 0;
    }

    const gloveDef = getGloveById(gameState.equippedGloveTypeId);
    const playerStats = gameState.ownedGloveTypes[gameState.equippedGloveTypeId];
    if (!gloveDef || !playerStats) {
      console.log('Auto-punch: Missing glove definition or stats:', {
        hasGloveDef: !!gloveDef,
        hasPlayerStats: !!playerStats,
        gloveId: gameState.equippedGloveTypeId
      });
      return 0;
    }

    if (playerStats.durability !== undefined && playerStats.durability <= 0) {
      console.log('Auto-punch: Glove is broken, returning minimal damage');
      return 1;
    }

    let damage = gloveDef.baseDamage * 0.1;
    
    damage += ((playerStats.damageUpgrades || 0) * (gloveDef.upgradeDamageStep || 0)) * 0.1;

    const autoClickerMultiplier = getAutoClickerDamageMultiplier(gameState);
    damage *= autoClickerMultiplier;

    const baseCritChance = (gloveDef.baseCritChance || 0) + ((playerStats.critChanceUpgrades || 0) * (gloveDef.upgradeCritChanceStep || 0));
    const prestigeCritBonus = getCritChanceBonus(gameState);
    const critChanceValue = baseCritChance + prestigeCritBonus;
    const critMultiplier = (gloveDef.baseCritMultiplier || 1);
    
    if (Math.random() < Math.max(0, Math.min(1, critChanceValue))) {
      damage *= critMultiplier;
      const multiplierText = autoClickerMultiplier > 1.0 ? ` (with ${autoClickerMultiplier.toFixed(1)}x prestige multiplier)` : '';
      const bonusText = prestigeCritBonus > 0 ? ` (with +${(prestigeCritBonus * 100).toFixed(1)}% prestige crit bonus)` : '';
      console.log(`⚡💥 AUTO CRITICAL HIT! Damage: ${damage}${multiplierText}${bonusText}`);
    } else if (autoClickerMultiplier > 1.0) {
      console.log(`⚡ Auto-punch with ${autoClickerMultiplier.toFixed(1)}x prestige multiplier! Damage: ${damage}`);
    }

    const finalDamage = Math.max(1, Math.floor(damage));
    console.log(`Auto-punch calculation: Level ${gameState.autoClickerLevel}, Base: ${gloveDef.baseDamage}, Final Damage: ${finalDamage}, Glove: ${gloveDef.name}`);
    
    return finalDamage;
  }, [gameState]);


  const onAutoPunchWallBreak = useCallback(() => {
    console.log(`🎯 onAutoPunchWallBreak called! isWallDestroying: ${isWallDestroying}`);
    if (!isWallDestroying) {
        console.log("✅ Setting isWallDestroying to true");
        setIsWallDestroying(true);
    } else {
        console.log("❌ Wall already destroying, skipping");
    }
  }, [isWallDestroying]);

  useWallBreakerGameLoop({
    gameState,
    setGameState,
    processPunchImpactFn: processGlobalPunchImpact,
    calculateAutoPunchDamageFn: calculateAutoPunchDamage,
    onAutoPunchWallBreak,
  });

  useEffect(() => {
    if (!gameState) return;

    GLOVE_TYPE_DEFINITIONS.forEach(gloveDef => {
      if (gloveDef.cost === 0) return; 
      const isOwned = !!gameState.ownedGloveTypes[gloveDef.id];
      if (isOwned || notifiedAffordableGloves.has(gloveDef.id)) return;

      let isConsideredUnlockedForPurchase = false;
      const unlockingWall = WALL_DEFINITIONS.find(wall => wall.unlocks === gloveDef.id);

      if (unlockingWall) {
        isConsideredUnlockedForPurchase = gameState.currentWallLevel >= unlockingWall.level;
      } else {
        isConsideredUnlockedForPurchase = (gloveDef.id !== 'bare_knuckles' && gloveDef.cost > 0);
      }

      if (isConsideredUnlockedForPurchase && gameState.bp >= gloveDef.cost) {
        addNotification(`Can Afford: ${gloveDef.name}! (${gloveDef.cost} BP)`, 'afford', 5000, 'cash-outline');
        setNotifiedAffordableGloves(prev => new Set(prev).add(gloveDef.id));
      }
    });
  }, [gameState?.bp, gameState?.ownedGloveTypes, gameState?.currentWallLevel, addNotification, notifiedAffordableGloves]);


  if (loading || gameState === null) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#007aff" /></View>;
  }

  const currentWallDefinition: WallDefinition | undefined = getWallByLevel(gameState.currentWallLevel);
  const equippedGloveId = gameState.equippedGloveTypeId;
  const equippedGlovePlayerStats = equippedGloveId ? gameState.ownedGloveTypes[equippedGloveId] : null;
  const equippedGloveDefinition: GloveTypeDefinition | undefined = equippedGloveId ? getGloveById(equippedGloveId) : undefined;


  const handlePunchWall = () => {
    if (!currentWallDefinition || !equippedGloveDefinition || !equippedGlovePlayerStats || isWallDestroying) {
      if (isWallDestroying) console.log("Wall is already destroying, punch ignored.");
       if (!equippedGloveDefinition || !equippedGlovePlayerStats) {
            Alert.alert("No Glove Equipped", "Please select a glove first.");
       } else if (equippedGlovePlayerStats.durability !== undefined && equippedGlovePlayerStats.durability <= 0) {
             Alert.alert("Glove Broken!", `${equippedGloveDefinition.name} is broken. Repair it or select another glove.`);
       }
      return;
    }
    if (equippedGlovePlayerStats.durability !== undefined && equippedGlovePlayerStats.durability <= 0) {
         Alert.alert("Glove Broken!", `${equippedGloveDefinition.name} is broken. Repair it or select another glove.`);
         return;
    }

    const damageDealt = calculateManualPunchDamage();
    let shouldTriggerDestruction = false;

    setGameState(prev => {
      if (!prev) return null;

      let updatedOwnedGloveTypes = { ...prev.ownedGloveTypes };

      // Start timing for speed run challenges if not already started
      let updatedState = { ...prev, ownedGloveTypes: updatedOwnedGloveTypes };
      if (!updatedState.currentWallStartTime) {
        updatedState.currentWallStartTime = Date.now();
        console.log('⏱️ Starting speed run timer for current wall');
      }

      // Apply durability loss only if not immune
      if (prev.equippedGloveTypeId &&
          updatedOwnedGloveTypes[prev.equippedGloveTypeId]) {
        const gloveData = updatedOwnedGloveTypes[prev.equippedGloveTypeId];
        const isDurabilityImmune = hasDurabilityImmunity(prev);
        
        if (gloveData.durability !== undefined && gloveData.durability > 0) {
          if (isDurabilityImmune) {
            console.log('🛡️ Durability immunity active - no durability loss from manual punch');
          } else {
            gloveData.durability = Math.max(0, gloveData.durability - 1);
            console.log(`🥊 Manual punch - durability: ${gloveData.durability}/${equippedGloveDefinition.maxDurability}`);
          }
        }
      }

      const impactResult = processGlobalPunchImpact(
        updatedState,
        damageDealt,
        true
      );

      if (impactResult.wallBroken) {
        shouldTriggerDestruction = true;
      }

      // Apply challenge tracking for manual punch
      let stateWithChallenges = {
        ...updatedState,
        currentWallHp: impactResult.newWallHp,
        bp: impactResult.newBp,
        ownedGloveTypes: updatedOwnedGloveTypes,
      };

      // Track manual punch challenge
      const manualPunchResult = trackManualPunch(stateWithChallenges);
      stateWithChallenges = manualPunchResult.updatedGameState;

      // Track damage dealt challenge
      const damageResult = trackDamageDealt(stateWithChallenges, impactResult.damageDealt);
      stateWithChallenges = damageResult.updatedGameState;

      // Track BP earned challenge
      if (impactResult.bpEarned > 0) {
        const bpResult = trackBPEarned(stateWithChallenges, impactResult.bpEarned);
        stateWithChallenges = bpResult.updatedGameState;
      }

      // Show notifications for completed challenges
      [...manualPunchResult.completedChallenges, ...damageResult.completedChallenges].forEach(challenge => {
        if (challenge.completed) {
          addNotification(`🏆 Challenge Complete! +${challenge.prestigePointsEarned} PP`, 'success', 5000, 'trophy-outline');
        }
      });

      // Auto-save state after challenge tracking
      if (manualPunchResult.completedChallenges.length > 0 || damageResult.completedChallenges.length > 0) {
        console.log('💾 Auto-saving state after challenge updates...');
        saveState(stateWithChallenges).catch(error => {
          console.error('❌ Failed to auto-save after challenge tracking:', error);
        });
      }

      return stateWithChallenges;
    });

    if (shouldTriggerDestruction) {
        setIsWallDestroying(true);
    }
  };

  const handleDestructionAnimationComplete = () => {
    console.log("🎬 handleDestructionAnimationComplete called!");
    let bpAfterReward = 0;
    // --- CORRECTED: Declare variables in the outer scope ---
    let localUnlockedGloveName: string | null = null;
    let localUnlockedGloveCost: number | null = null;
    let localUnlockedGloveId: string | null = null;


    setGameState(prev => {
        if (!prev) return null;

        const wallThatJustBroke = getWallByLevel(prev.currentWallLevel);
        if (!wallThatJustBroke) {
            console.error("Error: Wall definition not found for level:", prev.currentWallLevel, "during destruction complete.");
            return prev;
        }

        let newBp = prev.bp + wallThatJustBroke.rewardBp;
        bpAfterReward = newBp; 
        let newOwnedGloveTypes = { ...prev.ownedGloveTypes };
        let newAutoClickerLevel = prev.autoClickerLevel;
        let nextWallLevel = prev.currentWallLevel + 1;
        let nextWallHp = 0;

        let alertMessages: string[] = [];
        // No need to declare unlockedGloveName/Cost here again


        if (wallThatJustBroke.unlocks) {
            const unlockedFeatureId = wallThatJustBroke.unlocks;
            const potentialGloveUnlock = getGloveById(unlockedFeatureId);

            if (potentialGloveUnlock && !newOwnedGloveTypes[unlockedFeatureId]) {
                const initialGloveData: OwnedGloveData = {
                    level: 1,
                    damageUpgrades: 0,
                    critChanceUpgrades: 0,
                    ...(potentialGloveUnlock.maxDurability !== undefined && potentialGloveUnlock.maxDurability !== Infinity && { durability: potentialGloveUnlock.maxDurability })
                 };
                newOwnedGloveTypes[unlockedFeatureId] = initialGloveData;
                const unlockMsg = `Unlocked: ${potentialGloveUnlock.name}!`;
                alertMessages.push(`${unlockMsg} Check the 'Gloves (Equip/Buy)' menu.`);
                addNotification(unlockMsg, 'unlock', 5000, 'gift-outline');
                // --- Store in outer scope variables ---
                localUnlockedGloveName = potentialGloveUnlock.name;
                localUnlockedGloveCost = potentialGloveUnlock.cost;
                localUnlockedGloveId = potentialGloveUnlock.id;


            } else if (unlockedFeatureId === "shadow_boxer_dummy" && newAutoClickerLevel === 0) {
                 console.log("🎯 UNLOCKING AUTO-CLICKER: Breaking Level 3 wall triggered shadow_boxer_dummy unlock!");
                 newAutoClickerLevel = 1;
                 const autoClickerMsg = `Auto-Clicker Lvl 1 Activated! (${(AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL * newAutoClickerLevel).toFixed(1)} PPS)`;
                 alertMessages.push(autoClickerMsg);
                 alertMessages.push("Upgrade it in the 'Upgrades' menu.");
                 addNotification(autoClickerMsg, 'success', 5000, 'rocket-outline');
                 console.log("✅ Auto-clicker level set to:", newAutoClickerLevel);
            }
        }

        const nextWallDefinition = getWallByLevel(nextWallLevel);
        if (nextWallDefinition) {
            let startingHp = nextWallDefinition.hp;
            nextWallHp = startingHp;

            Alert.alert(
                "Wall Broken!",
                `The ${wallThatJustBroke.name} crumbles!\nAwarded ${wallThatJustBroke.rewardBp} BP.\n${alertMessages.join("\n")}\nPrepare for ${nextWallDefinition.name}.`
            );
        } else {
            nextWallLevel = prev.currentWallLevel;
            nextWallHp = 0;

            Alert.alert(
                "Congratulations!",
                `The ${wallThatJustBroke.name} is defeated!\nAwarded ${wallThatJustBroke.rewardBp} BP.\n${alertMessages.join("\n")}\nYou've broken all defined walls for now!`
            );
        }

        // Handle wall level progression for prestige effects
        const { currentWallStartTime, ...prevWithoutTimer } = prev;
        let finalState: WallBreakerGameState = {
            ...prevWithoutTimer,
            currentWallHp: nextWallHp,
            currentWallLevel: nextWallLevel,
            bp: newBp,
            ownedGloveTypes: newOwnedGloveTypes,
            autoClickerLevel: newAutoClickerLevel,
            // currentWallStartTime is omitted (undefined) for next wall
        };
        
        // Apply wall progression effects (like durability immunity countdown)
        finalState = handleWallLevelProgression(finalState);
        
        // Track speed run challenge if timer was running
        if (prev.currentWallStartTime) {
          const wallBreakTime = (Date.now() - prev.currentWallStartTime) / 1000; // Convert to seconds
          console.log(`⏱️ Wall broken in ${wallBreakTime.toFixed(1)} seconds`);
          const speedRunResult = trackSpeedRun(finalState, wallBreakTime);
          finalState = speedRunResult.updatedGameState;
          
          // Show notification for completed speed run challenge
          speedRunResult.completedChallenges.forEach(challenge => {
            if (challenge.completed) {
              addNotification(`🏆 Speed Challenge Complete! +${challenge.prestigePointsEarned} PP`, 'success', 5000, 'trophy-outline');
            }
          });
        }
        
        // Track wall destruction challenge
        const wallDestroyResult = trackWallDestruction(finalState);
        finalState = wallDestroyResult.updatedGameState;
        
        // Show notification for completed challenges
        wallDestroyResult.completedChallenges.forEach(challenge => {
          if (challenge.completed) {
            addNotification(`🏆 Challenge Complete! +${challenge.prestigePointsEarned} PP`, 'success', 5000, 'trophy-outline');
          }
        });
        
        return finalState;
    });

    // --- Use the outer scope variables here ---
    if (localUnlockedGloveName && localUnlockedGloveCost !== null && bpAfterReward >= localUnlockedGloveCost) {
        addNotification(`Can Afford: ${localUnlockedGloveName}! (${localUnlockedGloveCost} BP)`, 'afford', 5000, 'cash-outline');
        if (localUnlockedGloveId) {
            setNotifiedAffordableGloves(prev => new Set(prev).add(localUnlockedGloveId!));
        }
    }

    console.log("🏁 Setting isWallDestroying to false, destruction complete!");
    setIsWallDestroying(false);
  };


  const handleRepairGlove = () => {
    if (!equippedGloveId || !equippedGloveDefinition || !equippedGlovePlayerStats) {
        Alert.alert("No Glove", "No glove equipped to repair.");
        return;
    }

    const hasDurability = equippedGlovePlayerStats.durability !== undefined;
    const isAlreadyMaxDurability = hasDurability && equippedGlovePlayerStats.durability === equippedGloveDefinition.maxDurability;

    if (!hasDurability) {
        Alert.alert("Cannot Repair", `${equippedGloveDefinition.name} does not require repair.`);
        return;
    }
    if (isAlreadyMaxDurability) {
        Alert.alert("Max Durability", `${equippedGloveDefinition.name} is already at max durability.`);
        return;
    }

    const durabilityToRestore = equippedGloveDefinition.maxDurability - equippedGlovePlayerStats.durability!;
    const costPerPoint = REPAIR_COST_PER_DURABILITY_POINT * (equippedGloveDefinition.repairCostMultiplier ?? 1);
    const repairCost = Math.max(1, Math.floor(durabilityToRestore * costPerPoint));

    if (gameState.bp < repairCost) {
        Alert.alert("Not Enough BP", `Repairing ${equippedGloveDefinition.name} costs ${repairCost} BP. You have ${gameState.bp} BP.`);
        return;
    }

    setGameState(prev => {
        if (!prev || !prev.equippedGloveTypeId) return prev;
        const gloveId = prev.equippedGloveTypeId;
        const currentGloveData = prev.ownedGloveTypes[gloveId];

        const updatedGloveData: OwnedGloveData = { ...currentGloveData };
        updatedGloveData.durability = equippedGloveDefinition.maxDurability;

        return {
            ...prev,
            bp: prev.bp - repairCost,
            ownedGloveTypes: {
                ...prev.ownedGloveTypes,
                [gloveId]: updatedGloveData,
            }
        };
    });
    Alert.alert("Glove Repaired!", `${equippedGloveDefinition.name} has been fully repaired.`);
    addNotification(`${equippedGloveDefinition.name} repaired!`, 'success', 2500, 'hammer-outline');
  };


  const openUpgradesMenu = () => {
    setUpgradesModalVisible(true);
  };
  const openGloveSelectModal = () => { setGloveSelectModalVisible(true); };
  const openDailyChallengesModal = () => { setDailyChallengesModalVisible(true); };
  const openPrestigeUpgradesModal = () => { setPrestigeUpgradesModalVisible(true); };
  const openLeaderboardModal = () => { setLeaderboardModalVisible(true); };

  // Debug function to test challenge tracking
  const testChallengeTracking = () => {
    console.log('🧪 Testing challenge tracking...');
    setGameState(prev => {
      if (!prev) return prev;
      
      console.log('📊 Before test - PP:', prev.prestigePoints, 'Progress:', prev.challengeProgress);
      
      // Test manual punch tracking with multiple punches
      let updatedState = prev;
      for (let i = 0; i < 5; i++) {
        const manualResult = trackManualPunch(updatedState);
        updatedState = manualResult.updatedGameState;
        
        // Show progress for each punch
        const manualPunchProgress = updatedState.challengeProgress['manual_punches_50'] || 0;
        console.log(`👊 Punch ${i + 1}: Progress = ${manualPunchProgress}/50`);
        
        // Show completed challenges
        manualResult.completedChallenges.forEach(challenge => {
          if (challenge.completed) {
            addNotification(`🧪 Challenge Complete! +${challenge.prestigePointsEarned} PP`, 'success', 3000, 'trophy-outline');
          }
        });
      }
      
      console.log('✅ After test - PP:', updatedState.prestigePoints, 'Progress:', updatedState.challengeProgress);
      
      // Save immediately
      saveState(updatedState).then(() => {
        console.log('💾 Test state saved successfully');
      }).catch(error => {
        console.error('❌ Failed to save test state:', error);
      });
      
      return updatedState;
    });
  };

  // Force refresh challenges for testing
  const forceRefreshChallenges = () => {
    console.log('🔄 Force refreshing challenges...');
    setGameState(prev => {
      if (!prev) return prev;
      
      // Force a challenge refresh by setting lastRefresh to 0
      const stateWithOldRefresh = {
        ...prev,
        dailyChallenges: {
          ...prev.dailyChallenges,
          lastRefresh: 0
        }
      };
      
      const refreshedState = refreshChallengesIfNeeded(stateWithOldRefresh);
      
      console.log('🆕 New challenges loaded:', refreshedState.dailyChallenges.challenges.map((c: any) => c.title));
      
      // Save immediately
      saveState(refreshedState).then(() => {
        console.log('💾 Refreshed challenges saved');
        addNotification('🔄 Challenges Refreshed!', 'success', 3000, 'refresh-outline');
      }).catch(error => {
        console.error('❌ Failed to save refreshed challenges:', error);
      });
      
      return refreshedState;
    });
  };

  // Test speed runner functionality
  const testSpeedRunner = () => {
    console.log('🏃‍♂️ Testing speed runner functionality...');
    setGameState(prev => {
      if (!prev) return prev;
      
      console.log('📊 Before speed test - PP:', prev.prestigePoints, 'Progress:', prev.challengeProgress);
      
      // Simulate a fast wall break (30 seconds - should complete the 120s challenge)
      const fastTime = 30; // 30 seconds (well under 2 minutes)
      const speedRunResult = trackSpeedRun(prev, fastTime);
      
      console.log('✅ Speed run result:', speedRunResult.completedChallenges);
      
      // Show completed challenges
      speedRunResult.completedChallenges.forEach(challenge => {
        if (challenge.completed) {
          addNotification(`🏃‍♂️ Speed Test Complete! ${fastTime}s (+${challenge.prestigePointsEarned} PP)`, 'success', 5000, 'flash-outline');
        }
      });
      
      // Now test a slow time (150 seconds - should NOT complete the challenge)
      const slowTime = 150; // 2.5 minutes (over the 2 minute limit)
      const slowSpeedResult = trackSpeedRun(speedRunResult.updatedGameState, slowTime);
      
      const finalState = slowSpeedResult.updatedGameState;
      
      console.log('📈 After speed test - PP:', finalState.prestigePoints, 'Progress:', finalState.challengeProgress);
      
      // Save immediately
      saveState(finalState).then(() => {
        console.log('💾 Speed test state saved');
      }).catch(error => {
        console.error('❌ Failed to save speed test state:', error);
      });
      
      return finalState;
    });
  };

  // Test 24-hour refresh simulation
  const test24HourRefresh = () => {
    console.log('🕐 Testing 24-hour refresh simulation...');
    setGameState(prev => {
      if (!prev) return prev;
      
      const currentTime = Date.now();
      const twentyFiveHoursAgo = currentTime - (25 * 60 * 60 * 1000); // 25 hours ago
      
      console.log('📅 Simulating challenges from 25 hours ago...');
      
      // Set lastRefresh to 25 hours ago to trigger refresh
      const stateWithOldRefresh = {
        ...prev,
        dailyChallenges: {
          ...prev.dailyChallenges,
          lastRefresh: twentyFiveHoursAgo,
        }
      };
      
      const refreshedState = refreshChallengesIfNeeded(stateWithOldRefresh, currentTime);
      
      console.log('🔄 24-hour refresh test result:');
      console.log('  - Should have refreshed:', stateWithOldRefresh.dailyChallenges.lastRefresh !== refreshedState.dailyChallenges.lastRefresh);
      console.log('  - New challenges:', refreshedState.dailyChallenges.challenges.map(c => c.title));
      console.log('  - Last refresh updated:', new Date(refreshedState.dailyChallenges.lastRefresh).toISOString());
      
      addNotification('🕐 24h Refresh Test Complete!', 'success', 3000, 'time-outline');
      
      // Save immediately
      saveState(refreshedState).then(() => {
        console.log('💾 24-hour test state saved');
      }).catch(error => {
        console.error('❌ Failed to save 24-hour test state:', error);
      });
      
      return refreshedState;
    });
  };

  // Reset all users' prestige data for testing
  const resetAllUsersPrestigeDataForTesting = async () => {
    try {
      console.log('🧹 Testing: Resetting ALL users prestige data...');
      addNotification('🧹 Resetting ALL users prestige data...', 'info', 3000, 'refresh-outline');
      
      // Get summary before reset
      const beforeSummary = await getUsersPrestigeDataSummary();
      console.log('📊 Before reset:', beforeSummary);
      
      // Perform the reset
      await resetAllUsersPrestigeData();
      
      // Get summary after reset
      const afterSummary = await getUsersPrestigeDataSummary();
      console.log('📊 After reset:', afterSummary);
      
      addNotification(
        `✅ Reset complete! ${beforeSummary.totalUsers} users affected. Total PP cleared: ${beforeSummary.totalPP}`, 
        'success', 
        8000, 
        'checkmark-circle-outline'
      );
      
      // Refresh current user's state to see the reset
      if (gameState) {
        const updatedState = {
          ...gameState,
          prestigePoints: 0,
          prestigeUpgrades: {}, // Explicitly set to empty object
          durabilityImmunityLevelsRemaining: 0,
          timeWarpActive: false,
          timeWarpUsedToday: false,
        };
        
        // Remove undefined fields to avoid Firebase errors
        delete updatedState.timeWarpStartTime;
        delete updatedState.timeWarpEndTime;
        delete updatedState.timeWarpLastResetDate;
        
        console.log('🔄 Before reset - PP:', gameState.prestigePoints, 'Upgrades:', Object.keys(gameState.prestigeUpgrades || {}));
        console.log('🔄 After reset - PP:', updatedState.prestigePoints, 'Upgrades:', Object.keys(updatedState.prestigeUpgrades || {}));
        
        // Force state update
        setGameState(updatedState);
        
        // Also save to Firebase immediately to ensure persistence
        await saveState(updatedState);
        
        addNotification('🔄 Your data has been reset too! Badges should now be hidden.', 'info', 5000, 'person-outline');
      }
      
    } catch (error) {
      console.error('❌ Failed to reset users prestige data:', error);
      addNotification('❌ Failed to reset prestige data!', 'error', 5000, 'alert-circle-outline');
    }
  };

  // Activate Time Warp ability
  const handleTimeWarpActivation = () => {
    console.log('⏰ Time Warp activation requested...');
    setGameState(prev => {
      if (!prev) return prev;
      
      console.log('📊 Before Time Warp activation:', {
        canUse: canUseTimeWarp(prev),
        ownedUpgrade: prev.prestigeUpgrades['time_warp'] || 0,
        usedToday: prev.timeWarpUsedToday,
        active: isTimeWarpActive(prev)
      });
      
      if (!canUseTimeWarp(prev)) {
        if (!prev.prestigeUpgrades['time_warp'] || prev.prestigeUpgrades['time_warp'] <= 0) {
          addNotification('❌ Time Warp not owned! Purchase it first with Prestige Points.', 'error', 5000, 'lock-closed-outline');
        } else if (prev.timeWarpUsedToday) {
          addNotification('❌ Time Warp already used today! Wait for daily reset.', 'error', 5000, 'time-outline');
        } else if (isTimeWarpActive(prev)) {
          const remainingTime = getTimeWarpRemainingTime(prev);
          const minutes = Math.floor(remainingTime / 60);
          const seconds = remainingTime % 60;
          addNotification(`⏰ Time Warp already active! ${minutes}:${seconds.toString().padStart(2, '0')} remaining.`, 'info', 5000, 'flash-outline');
        } else {
          addNotification('❌ Cannot use Time Warp right now.', 'error', 3000, 'close-circle-outline');
        }
        return prev;
      }
      
      // Activate Time Warp
      const updatedState = activateTimeWarp(prev);
      
      console.log('✅ Time Warp activated!', {
        active: updatedState.timeWarpActive,
        startTime: updatedState.timeWarpStartTime,
        endTime: updatedState.timeWarpEndTime,
        usedToday: updatedState.timeWarpUsedToday
      });
      
                  addNotification('⏰ TIME WARP ACTIVATED! Auto-clicker speed x2 for 3 minutes!', 'success', 8000, 'flash-outline');
      
      // Save immediately
      saveState(updatedState).then(() => {
        console.log('💾 Time Warp state saved');
      }).catch(error => {
        console.error('❌ Failed to save Time Warp state:', error);
      });
      
      return updatedState;
    });
  };


  const handleGloveEquip = (gloveIdToEquip: string) => {
    setGameState(prev => {
      if (!prev) return null;

      if (!prev.ownedGloveTypes[gloveIdToEquip]) {
        console.warn(`Attempted to equip unowned glove: ${gloveIdToEquip}`);
        Alert.alert("Error", "Cannot equip a glove you don't own.");
        return prev;
      }

      const gloveDef = getGloveById(gloveIdToEquip);
      const ownedGloveData = prev.ownedGloveTypes[gloveIdToEquip];
      const updatedOwnedGloveTypes = { ...prev.ownedGloveTypes };

      if (gloveDef && gloveDef.maxDurability !== undefined && gloveDef.maxDurability !== Infinity) {
           if (ownedGloveData.durability === undefined) {
               console.warn(`Glove ${gloveIdToEquip} definition requires durability, but owned data did not have it. Initializing to max (${gloveDef.maxDurability}).`);
               updatedOwnedGloveTypes[gloveIdToEquip] = {
                   ...ownedGloveData,
                   durability: gloveDef.maxDurability
               };
           }
      } else {
           if (ownedGloveData.durability !== undefined) {
               console.warn(`Glove ${gloveIdToEquip} definition does NOT require durability, but owned data had it. Removing durability data.`);
               const { durability, ...restOfOwnedData } = ownedGloveData;
               updatedOwnedGloveTypes[gloveIdToEquip] = restOfOwnedData;
           }
      }

      return {
         ...prev,
         equippedGloveTypeId: gloveIdToEquip,
         ownedGloveTypes: updatedOwnedGloveTypes,
      };
    });
    setGloveSelectModalVisible(false);
    const equippedGlove = getGloveById(gloveIdToEquip);
    if(equippedGlove) addNotification(`Equipped: ${equippedGlove.name}`, 'info', 2000, 'hand-right-outline');
  };

  const handleBuyGlove = (gloveIdToBuy: string) => {
      if (!gameState) {
          Alert.alert("Error", "Game state not loaded.");
          return;
      }

      const gloveDef = getGloveById(gloveIdToBuy);
      if (!gloveDef) {
          Alert.alert("Error", "Glove definition not found.");
          return;
      }

      if (gameState.ownedGloveTypes[gloveIdToBuy]) {
          Alert.alert("Already Owned", `${gloveDef.name} is already in your possession.`);
          return;
      }

      if (gameState.bp < gloveDef.cost) {
          Alert.alert("Not Enough BP", `You need ${gloveDef.cost} BP to buy ${gloveDef.name}. You have ${gameState.bp} BP.`);
          return;
      }

      const wallUnlock = WALL_DEFINITIONS.find(wall => wall.unlocks === gloveIdToBuy);
      if (wallUnlock && gameState.currentWallLevel < wallUnlock.level) {
          Alert.alert("Locked", `${gloveDef.name} is unlocked by breaking the ${wallUnlock.name} (Level ${wallUnlock.level}).`);
          return;
      }

      setGameState(prev => {
          if (!prev) return null;

          const newOwnedGloveTypes = { ...prev.ownedGloveTypes };
          const newGloveData: OwnedGloveData = {
              level: 1,
              damageUpgrades: 0,
              critChanceUpgrades: 0,
              ...(gloveDef.maxDurability !== undefined && gloveDef.maxDurability !== Infinity && { durability: gloveDef.maxDurability })
          };

          newOwnedGloveTypes[gloveIdToBuy] = newGloveData;

          return {
              ...prev,
              bp: prev.bp - gloveDef.cost,
              ownedGloveTypes: newOwnedGloveTypes,
          };
      });

      Alert.alert("Purchase Successful!", `You bought ${gloveDef.name} for ${gloveDef.cost} BP!`);
      addNotification(`Purchased: ${gloveDef.name}!`, 'success', 3000, 'checkmark-circle-outline');
      setNotifiedAffordableGloves(prev => {
        const newSet = new Set(prev);
        newSet.delete(gloveIdToBuy);
        return newSet;
      });
  };


  const displayCritChance = equippedGloveDefinition?.baseCritChance !== undefined && equippedGlovePlayerStats ?
    ((equippedGloveDefinition.baseCritChance || 0) +
      ((equippedGlovePlayerStats.critChanceUpgrades || 0) * (equippedGloveDefinition.upgradeCritChanceStep || 0))
    ) * 100
    : null;


  const currentAutoClickerPPS = (gameState.autoClickerLevel || 0) * AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL;


  const renderCurrentWallComponent = () => {
    if (!currentWallDefinition) return <Text style={styles.wallName}>Loading Wall...</Text>;

    const wallComponentProps = {
      currentHp: gameState.currentWallHp,
      maxHp: currentWallDefinition.hp,
      baseColor: currentWallDefinition.color,
      isDestroying: isWallDestroying,
      onDestructionComplete: handleDestructionAnimationComplete,
      wallKey: currentWallDisplayKey,
    };

    switch (currentWallDefinition.id) {
      case 'paper_sheets':        return <PaperSheetsWall {...wallComponentProps} />;
      case 'cardboard_boxes':     return <CardboardBoxesWall {...wallComponentProps} />;
      case 'foam_padding':        return <FoamPaddingWall {...wallComponentProps} />;
      case 'cork_boards':         return <CorkBoardsWall {...wallComponentProps} />;
      case 'wooden_planks':       return <WoodenWall {...wallComponentProps} />;
      case 'plywood_sheets':      return <PlywoodSheetsWall {...wallComponentProps} />;
      case 'drywall_panels':      return <DrywallPanelsWall {...wallComponentProps} />;
      case 'brick_walls':         return <BrickWall {...wallComponentProps} />;
      case 'concrete_blocks':     return <ConcreteWall {...wallComponentProps} />;
      case 'stone_slabs':         return <StoneSlabsWall {...wallComponentProps} />;
      case 'steel_plates':        return <SteelWall {...wallComponentProps} />;
      case 'reinforced_steel':    return <ReinforcedWall {...wallComponentProps} />;
      case 'titanium_barriers':   return <TitaniumWall {...wallComponentProps} />;
      case 'crystal_formations':  return <CrystalFormationsWall {...wallComponentProps} />;
      case 'energy_shields':      return <LaserShieldedWall {...wallComponentProps} />;
      case 'dimensional_walls':   return <AlienAlloyWall {...wallComponentProps} />;
      case 'quantum_matrices':    return <QuantumMatricesWall {...wallComponentProps} />;
      case 'temporal_barriers':   return <TemporalBarriersWall {...wallComponentProps} />;
      case 'void_constructs':     return <BlackHoleCoreWall {...wallComponentProps} />;
      case 'infinity_gates':      return <ChampionsGateWall {...wallComponentProps} />;
      default:
        console.warn(`No visual component found for wall ID: ${currentWallDefinition.id}. Using fallback.`);
        return (
          <View key={currentWallDisplayKey} style={[styles.fallbackWall, { backgroundColor: currentWallDefinition.color || '#888888' }]}>
            <Text style={styles.wallName}>This is {currentWallDefinition.name}</Text>
            <Text style={styles.wallHpText}>(Fallback Visual for ID: {currentWallDefinition.id})</Text>
          </View>
        );
    }
  };

  return (
    <MainLayout 
      onOpenUpgrades={openUpgradesMenu} 
      onOpenGloveSelect={openGloveSelectModal} 
      onOpenDailyChallenges={openDailyChallengesModal}
      onOpenPrestigeUpgrades={openPrestigeUpgradesModal}
      onOpenLeaderboard={openLeaderboardModal}
      gameState={gameState}
      setGameState={setGameState}
    >
      <View style={styles.gameAreaContainer}>
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Ionicons name="server-outline" size={20} color="#FFD700" style={styles.statIcon} />
            <Text style={styles.statText}>{gameState.bp}</Text>
            {getBPMultiplier(gameState) > 1.0 && (
              <Text style={styles.statBonusText}>×{getBPMultiplier(gameState).toFixed(2)}</Text>
            )}
          </View>
          {currentAutoClickerPPS > 0 && (
            <View style={styles.statItem}>
              <Ionicons name="flash-outline" size={20} color="#FF9500" style={styles.statIcon} />
              <Text style={styles.statTextSmall}>{currentAutoClickerPPS.toFixed(1)} PPS</Text>
              {getAutoClickerDamageMultiplier(gameState) > 1.0 && (
                <Text style={styles.statBonusText}>×{getAutoClickerDamageMultiplier(gameState).toFixed(1)}</Text>
              )}
            </View>
          )}
          {gameState.autoClickerLevel > 0 && (
            <View style={styles.statItem}>
              <Ionicons name="rocket-outline" size={18} color="#00FF00" style={styles.statIcon} />
              <Text style={styles.statTextSmall}>Auto Lv{gameState.autoClickerLevel}</Text>
            </View>
          )}
          {hasDurabilityImmunity(gameState) && (
            <View style={styles.statItem}>
              <Ionicons name="shield-checkmark" size={18} color="#FFD700" style={styles.statIcon} />
              <Text style={styles.statTextSmall}>Iron Armor {gameState.durabilityImmunityLevelsRemaining}</Text>
            </View>
          )}
          {isTimeWarpActive(gameState) && (
            <View style={styles.statItem}>
              <Ionicons name="flash-outline" size={18} color="#FFD700" style={styles.statIcon} />
              <Text style={[styles.statTextSmall, { color: '#FFD700', fontWeight: 'bold' }]}>
                WARP: {Math.floor(getTimeWarpRemainingTime(gameState) / 60)}:{(getTimeWarpRemainingTime(gameState) % 60).toString().padStart(2, '0')}
              </Text>
            </View>
          )}
          <View style={styles.statItem}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#8E8E93" style={styles.statIcon} />
            <Text style={styles.statText}>Lvl {gameState.currentWallLevel}</Text>
          </View>
          <Button
            title="Repair Glove"
            onPress={handleRepairGlove}
            size="small"
            variant="outline"
            style={styles.repairButton}
            disabled={!equippedGloveDefinition || !equippedGlovePlayerStats || equippedGlovePlayerStats.durability === undefined || equippedGlovePlayerStats.durability === equippedGloveDefinition.maxDurability}
          />
          <Button
            title="🧪 Test"
            onPress={() => {
              // Cycle between different test functions
              const testChoice = Math.floor(Date.now() / 5000) % 6; // Change every 5 seconds, now 6 options
              if (testChoice === 0) {
                testChallengeTracking();
              } else if (testChoice === 1) {
                forceRefreshChallenges();
              } else if (testChoice === 2) {
                testSpeedRunner();
              } else if (testChoice === 3) {
                test24HourRefresh();
              } else if (testChoice === 4) {
                handleTimeWarpActivation();
              } else {
                resetAllUsersPrestigeDataForTesting();
              }
            }}
            size="small"
            variant="outline"
            style={[styles.repairButton, { backgroundColor: '#FF6B6B' }]}
          />
          <Button
            title={isTimeWarpActive(gameState) ? 
              `⏰ ${Math.floor(getTimeWarpRemainingTime(gameState) / 60)}:${(getTimeWarpRemainingTime(gameState) % 60).toString().padStart(2, '0')}` :
              canUseTimeWarp(gameState) ? "⏰ TIME WARP" : "⏰ Used"}
            onPress={handleTimeWarpActivation}
            size="small"
            variant={isTimeWarpActive(gameState) ? "primary" : "outline"}
            disabled={!canUseTimeWarp(gameState)}
            style={[
              styles.repairButton, 
              { 
                backgroundColor: isTimeWarpActive(gameState) ? '#FFD700' : 
                                canUseTimeWarp(gameState) ? '#9932CC' : '#666666',
                opacity: canUseTimeWarp(gameState) ? 1.0 : 0.6
              }
            ]}
          />
          <Button
            title="🧹 RESET ALL USERS"
            onPress={resetAllUsersPrestigeDataForTesting}
            size="small"
            variant="outline"
            style={[styles.repairButton, { backgroundColor: '#DC3545', marginTop: 8 }]}
          />
          <Button
            title="🧪 TEST YOUR RESET"
            onPress={() => {
              // Test reset for current user only
              if (gameState) {
                const before = {
                  pp: gameState.prestigePoints,
                  upgrades: Object.keys(gameState.prestigeUpgrades || {}).length
                };
                
                const resetState = {
                  ...gameState,
                  prestigePoints: 0,
                  prestigeUpgrades: {},
                  durabilityImmunityLevelsRemaining: 0,
                  timeWarpActive: false,
                  timeWarpUsedToday: false,
                };
                
                // Remove undefined fields to avoid Firebase errors
                delete resetState.timeWarpStartTime;
                delete resetState.timeWarpEndTime;
                delete resetState.timeWarpLastResetDate;
                
                setGameState(resetState);
                saveState(resetState);
                
                addNotification(
                  `🧪 LOCAL RESET: ${before.pp} PP → 0, ${before.upgrades} upgrades → 0. Check badges!`, 
                  'success', 
                  8000, 
                  'checkmark-circle-outline'
                );
              }
            }}
            size="small"
            variant="outline"
            style={[styles.repairButton, { backgroundColor: '#28A745', marginTop: 4 }]}
          />
        </View>

        {currentWallDefinition && gameState.currentWallHp >= 0 && (
          <View style={styles.hpBarOuterContainer}>
            <View style={styles.hpBarInfo}>
              <Text style={styles.hpBarLabelText}>{currentWallDefinition.name}</Text>
              <Text style={styles.hpBarValueText}>
                {Math.max(0, gameState.currentWallHp)} / {currentWallDefinition.hp} HP
              </Text>
            </View>
            <View style={styles.hpBarBackground}>
              <Animated.View
                style={[
                  styles.hpBarFill,
                  {
                    width: `${Math.max(0, (gameState.currentWallHp / (currentWallDefinition.hp || 1)) * 100)}%`,
                    backgroundColor: gameState.currentWallHp / (currentWallDefinition.hp || 1) > 0.6
                                     ? '#4CAF50'
                                     : gameState.currentWallHp / (currentWallDefinition.hp || 1) > 0.3
                                     ? '#FFC107'
                                     : '#F44336',
                  },
                ]}
              />
            </View>
          </View>
        )}

        <TouchableOpacity
          style={styles.wallDisplayAreaTouchable}
          onPress={handlePunchWall}
          activeOpacity={isWallDestroying ? 1 : 0.8}
          disabled={isWallDestroying || !equippedGloveDefinition || (gameState.currentWallHp <= 0 && !isWallDestroying)}
        >
          {renderCurrentWallComponent()}

          {equippedGloveDefinition?.imageSource && (
            <View style={styles.equippedGloveImageContainer}>
              <Image
                source={equippedGloveDefinition.imageSource}
                style={styles.equippedGloveImage}
                resizeMode="contain"
              />
            </View>
          )}


          {!isWallDestroying && currentWallDefinition && gameState.currentWallHp > 0 && (
            <View style={styles.wallTextOverlay}>
            </View>
          )}
           {isWallDestroying && currentWallDefinition && (
             <View style={styles.wallTextOverlay}>
                <Text style={styles.wallNameTextOverlay}>{currentWallDefinition.name} Destroying...</Text>
             </View>
           )}
           {!isWallDestroying && currentWallDefinition && gameState.currentWallHp <= 0 && (
             <View style={styles.wallTextOverlay}>
                <Text style={styles.wallNameTextOverlay}>{currentWallDefinition.name} Broken!</Text>
             </View>
           )}
        </TouchableOpacity>

        {equippedGloveDefinition && equippedGlovePlayerStats ? (
          <View style={styles.gloveInfo}>
            <Text style={styles.gloveInfoText}>Equipped: {equippedGloveDefinition.name}</Text>
             {equippedGloveDefinition.upgradeDamageStep !== undefined && equippedGloveDefinition.upgradeDamageStep > 0 && (
                 <Text style={styles.gloveInfoText}>
                    Damage: {calculateManualPunchDamage()}
                    (Base: {equippedGloveDefinition.baseDamage} + Upgrades: {(equippedGlovePlayerStats.damageUpgrades || 0) * equippedGloveDefinition.upgradeDamageStep})
                 </Text>
             )}
            {displayCritChance !== null && (<Text style={styles.gloveInfoText}>Crit Chance: {displayCritChance.toFixed(1)}%</Text>)}
             {equippedGlovePlayerStats.durability !== undefined ? (
                <Text style={styles.gloveInfoText}>Durability: {equippedGlovePlayerStats.durability ?? 'N/A'} / {equippedGloveDefinition.maxDurability}</Text>
             ) : (
                 <Text style={styles.gloveInfoText}>Durability: Infinite</Text>
             )}
            {(equippedGlovePlayerStats.durability !== undefined && equippedGlovePlayerStats.durability <= 0) && <Text style={styles.gloveBrokenText}>GLOVE BROKEN! REPAIR IT!</Text>}
          </View>
        ) : (
             <View style={styles.gloveInfo}><Text style={styles.gloveInfoText}>No glove equipped or glove data missing.</Text></View>
        )}

        <NotificationDisplay
            notifications={notifications}
            onDismissNotification={dismissNotification}
        />

        <Modal animationType="fade" transparent={true} visible={isUpgradesModalVisible} onRequestClose={() => setUpgradesModalVisible(false)} >
          <View style={styles.modalOverlay}>
            <UpgradesModalContent
              onClose={() => setUpgradesModalVisible(false)}
              gameState={gameState}
              setGameState={setGameState}
              equippedGloveDef={equippedGloveDefinition}
            />
          </View>
        </Modal>

        <Modal animationType="slide" transparent={true} visible={isGloveSelectModalVisible} onRequestClose={() => setGloveSelectModalVisible(false)} >
          <View style={styles.modalOverlay}>
            <GloveSelectModalContent
              onClose={() => setGloveSelectModalVisible(false)}
              gameState={gameState}
              onGloveEquip={handleGloveEquip}
              onBuyGlove={handleBuyGlove} 
            />
          </View>
        </Modal>

        <Modal animationType="slide" transparent={true} visible={isDailyChallengesModalVisible} onRequestClose={() => setDailyChallengesModalVisible(false)} >
          <View style={styles.modalOverlay}>
            <DailyChallengesModalContent
              onClose={() => setDailyChallengesModalVisible(false)}
              gameState={gameState}
              setGameState={setGameState}
              saveState={saveState}
            />
          </View>
        </Modal>

        <Modal animationType="slide" transparent={true} visible={isPrestigeUpgradesModalVisible} onRequestClose={() => setPrestigeUpgradesModalVisible(false)} >
          <View style={styles.modalOverlay}>
            <PrestigeUpgradesModalContent
              onClose={() => setPrestigeUpgradesModalVisible(false)}
              gameState={gameState}
              setGameState={setGameState}
              saveState={saveState}
            />
          </View>
        </Modal>

        <Modal animationType="slide" transparent={true} visible={isLeaderboardModalVisible} onRequestClose={() => setLeaderboardModalVisible(false)} >
          <View style={styles.modalOverlay}>
            <LeaderboardModalContent
              onClose={() => setLeaderboardModalVisible(false)}
              gameState={gameState}
            />
          </View>
        </Modal>
      </View>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  gameAreaContainer: { flex: 1, flexDirection: 'column', backgroundColor: '#333338' },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderBottomWidth: 1,
    borderBottomColor: '#444',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  statIcon: {
    marginRight: 6,
  },
  statText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  statTextSmall: {
    fontSize: 13,
    color: '#E0E0E0',
    fontWeight: '500',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  statBonusText: {
    fontSize: 11,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginLeft: 4,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  repairButton: {
    borderColor: '#FF9500',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  hpBarOuterContainer: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  hpBarInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  hpBarLabelText: {
    fontSize: 13,
    color: '#E0E0E0',
    fontWeight: '500',
  },
  hpBarValueText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  hpBarBackground: {
    height: 16,
    backgroundColor: '#555555',
    borderRadius: 8,
    overflow: 'hidden',
    width: '100%',
  },
  hpBarFill: {
    height: '100%',
    borderRadius: 8,
  },
  wallDisplayAreaTouchable: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative', 
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
    padding: 0, 
  },
  wallNameTextOverlay: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 4,
    textAlign: 'center',
  },
  wallTextOverlay: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  fallbackWall: {
    width: 250,
    height: 350,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 3,
    borderColor: '#555',
  },
  wallName: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 5, textAlign: 'center' },
  wallHpText: { fontSize: 18, color: '#FFFFFF', textAlign: 'center' },
  gloveInfo: {
    paddingVertical: 10,
    paddingHorizontal:12,
    backgroundColor: 'rgba(0,0,0,0.15)',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: '#555',
  },
  gloveInfoText: {
    fontSize: 13,
    color: '#D0D0D0',
    marginBottom: 2,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
    textAlign:'center'
  },
  gloveBrokenText: {
    color: '#FF6B6B',
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  equippedGloveImageContainer: {
    position: 'absolute',
    bottom: 20,
    left: 0, 
    right: 0, 
    alignItems: 'center', 
    zIndex: 50, 
    padding: 5, 
    // backgroundColor: 'rgba(255,255,255,0.2)', 
    // borderRadius: 10,
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: 2 },
    // shadowOpacity: 0.2,
    // shadowRadius: 3,
    // elevation: 4, 
  },
  equippedGloveImage: {
    width: 200, 
    height: 200, 
    resizeMode: 'contain',
  },
});