// apps/wallBreaker/app/components/modals/PrestigeUpgradesModalContent.tsx

// NOTE: This modal handles prestige upgrade purchases with proper async state management.
// The purchase flow ensures PP is deducted, upgrades are applied, and state is saved to Firebase.

import React from 'react';
import { View, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';
import { WallBreakerGameState } from '@expo-monorepo/firebase';
import { PRESTIGE_UPGRADES, PrestigeUpgrade } from '../../constants/gameConstants';
import { applyPrestigeUpgradeEffect, getActivePrestigeEffectsSummary } from '../../utils/prestigeEffects';

interface PrestigeUpgradesModalContentProps {
  onClose: () => void;
  gameState: WallBreakerGameState | null;
  setGameState: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
  saveState?: (stateToSave: WallBreakerGameState) => Promise<void>;
}

export const PrestigeUpgradesModalContent: React.FC<PrestigeUpgradesModalContentProps> = ({
  onClose,
  gameState,
  setGameState,
  saveState,
}) => {
  if (!gameState) {
    console.log('⚠️ [DEBUG] PrestigeUpgradesModalContent: gameState is null');
    return (
      <View style={styles.modalView}>
        <Text>Loading upgrades...</Text>
        <Button title="Close" onPress={onClose} />
      </View>
    );
  }

  console.log('🔍 [DEBUG] PrestigeUpgradesModalContent rendered with gameState:', {
    pp: gameState.prestigePoints,
    upgrades: gameState.prestigeUpgrades
  });

  const handlePurchaseUpgrade = (upgrade: PrestigeUpgrade) => {
    console.log(`🛒 [DEBUG] ===== PURCHASE BUTTON CLICKED =====`);
    console.log(`🛒 [DEBUG] Upgrade:`, upgrade.name);
    console.log(`🛒 [DEBUG] Cost:`, upgrade.cost);
    console.log(`🛒 [DEBUG] Player PP:`, gameState.prestigePoints);
    console.log(`🛒 [DEBUG] Function called successfully!`);
    
    const currentLevel = gameState.prestigeUpgrades[upgrade.id] || 0;
    
    // Check if already purchased
    if (currentLevel > 0) {
      console.log(`❌ [DEBUG] Already purchased: ${upgrade.name}`);
      alert(`Already Purchased: You already own ${upgrade.name}.`);
      return;
    }

    // Check if player has enough prestige points
    if (gameState.prestigePoints < upgrade.cost) {
      console.log(`❌ [DEBUG] Insufficient PP for ${upgrade.name}: ${gameState.prestigePoints}/${upgrade.cost}`);
      alert(`Insufficient Prestige Points: ${upgrade.name} costs ${upgrade.cost} PP. You have ${gameState.prestigePoints} PP.`);
      return;
    }
    
    console.log(`✅ [DEBUG] Purchase validation passed for ${upgrade.name}`);
    
    // Use browser confirm instead of Alert.alert for web compatibility
    const confirmed = confirm(`Purchase ${upgrade.name} for ${upgrade.cost} PP?\n\n${upgrade.description}`);
    
    if (!confirmed) {
      console.log('❌ [DEBUG] Purchase cancelled by user');
      return;
    }

    console.log(`💳 [DEBUG] Processing purchase for ${upgrade.name}...`);
    
    try {
      console.log(`📝 [DEBUG] Updating game state...`);
      
      // Calculate the new state
      const updatedState = {
        ...gameState,
        prestigePoints: gameState.prestigePoints - upgrade.cost,
        prestigeUpgrades: {
          ...gameState.prestigeUpgrades,
          [upgrade.id]: (gameState.prestigeUpgrades[upgrade.id] || 0) + 1,
        },
      };
      
      console.log(`✅ [DEBUG] State calculated: PP=${updatedState.prestigePoints}, Upgrades:`, updatedState.prestigeUpgrades);
      
      // Apply the prestige effect
      const finalState = applyPrestigeUpgradeEffect(updatedState, upgrade.id);
      console.log(`🎯 [DEBUG] Prestige effect applied for ${upgrade.id}`);
      
      // Update the state in React
      setGameState(finalState);
      console.log(`📱 [DEBUG] React state updated`);
      
      // Save to Firebase if saveState is provided
      if (saveState) {
        console.log(`💾 [DEBUG] Saving to Firebase...`);
        saveState(finalState).then(() => {
          console.log('✅ [DEBUG] Saved to Firebase successfully');
        }).catch((error) => {
          console.error('❌ [DEBUG] Firebase save error:', error);
        });
      } else {
        console.log(`⚠️ [DEBUG] No saveState function provided`);
      }
      
      console.log(`🎉 [DEBUG] Purchase completed successfully for ${upgrade.name}`);
      alert(`Purchase Successful! ${upgrade.name} has been unlocked!\n\n${upgrade.description}`);
    } catch (error) {
      console.error('❌ [DEBUG] Failed to complete purchase:', error);
      alert('Purchase Error: Failed to complete purchase. Please try again.');
    }
  };

  const renderUpgradeCard = (upgrade: PrestigeUpgrade) => {
    const currentLevel = gameState.prestigeUpgrades[upgrade.id] || 0;
    const isPurchased = currentLevel > 0;
    const canAfford = gameState.prestigePoints >= upgrade.cost;

    console.log(`🔍 Rendering upgrade card for ${upgrade.name}:`);
    console.log(`  - Current level: ${currentLevel}`);
    console.log(`  - Is purchased: ${isPurchased}`);
    console.log(`  - Player PP: ${gameState.prestigePoints}, Cost: ${upgrade.cost}`);
    console.log(`  - Can afford: ${canAfford}`);

    return (
      <View key={upgrade.id} style={[styles.upgradeCard, isPurchased && styles.purchasedCard]}>
        <View style={styles.upgradeHeader}>
          <Text style={styles.upgradeIcon}>{upgrade.icon}</Text>
          <View style={styles.upgradeInfo}>
            <Text style={styles.upgradeName}>{upgrade.name}</Text>
            <Text style={styles.upgradeDescription}>{upgrade.description}</Text>
          </View>
          <View style={styles.upgradeStatus}>
            {isPurchased ? (
              <View style={styles.purchasedBadge}>
                <Text style={styles.purchasedText}>OWNED</Text>
              </View>
            ) : (
              <View style={styles.costContainer}>
                <Text style={styles.costText}>{upgrade.cost} PP</Text>
              </View>
            )}
          </View>
        </View>
        
        {!isPurchased && (
          <View style={styles.purchaseButtonContainer}>
            <TouchableOpacity
              style={[
                styles.touchablePurchaseButton,
                !canAfford && styles.touchableDisabledButton
              ]}
              onPress={() => {
                console.log(`🛒 [DEBUG] TouchableOpacity pressed for ${upgrade.name} - canAfford: ${canAfford}`);
                if (canAfford) {
                  handlePurchaseUpgrade(upgrade);
                } else {
                  console.log(`🛒 [DEBUG] Button disabled - not enough PP`);
                  alert(`You need ${upgrade.cost - gameState.prestigePoints} more PP to purchase this upgrade`);
                }
              }}
              disabled={!canAfford}
            >
              <Text style={[
                styles.touchablePurchaseButtonText,
                !canAfford && styles.touchableDisabledButtonText
              ]}>
                {canAfford ? `Purchase - ${upgrade.cost} PP` : `Need ${upgrade.cost - gameState.prestigePoints} more PP`}
              </Text>
            </TouchableOpacity>
            {!canAfford && (
              <Text style={styles.insufficientFundsText}>
                You need {upgrade.cost - gameState.prestigePoints} more PP to purchase this upgrade
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

  const ownedUpgrades = PRESTIGE_UPGRADES.filter(upgrade => 
    gameState.prestigeUpgrades[upgrade.id] > 0
  );
  
  const activeEffects = getActivePrestigeEffectsSummary(gameState);

  return (
    <ScrollView style={styles.modalViewScrollView} contentContainerStyle={styles.modalViewContentContainer}>
      <View style={styles.header}>
        <Text style={styles.modalTitle}>Daily Prestige Upgrades</Text>
        <View style={styles.prestigePointsDisplay}>
          <Text style={styles.prestigePointsLabel}>💎 Available Points:</Text>
          <Text style={styles.prestigePointsValue}>{gameState.prestigePoints} PP</Text>
        </View>
        
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>
            ⚠️ These upgrades are TEMPORARY daily purchases!
          </Text>
          <Text style={styles.warningSubtext}>
            All upgrades reset every 24 hours along with your PP. Multiple upgrades can stack for powerful daily combinations!
          </Text>
        </View>
        
        {activeEffects.length > 0 && (
          <View style={styles.activeEffectsContainer}>
            <Text style={styles.activeEffectsTitle}>🔥 Active Daily Benefits:</Text>
            {activeEffects.map((effect, index) => (
              <Text key={index} style={styles.activeEffectText}>{effect}</Text>
            ))}
          </View>
        )}
        
        {/* Temporary test button for debugging */}
        {__DEV__ && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Button
              title="🧪 Test: Add 5 PP"
              onPress={() => {
                console.log('🧪 [DEBUG] Adding 5 PP for testing');
                setGameState(prev => {
                  if (!prev) return prev;
                  const newState = {
                    ...prev,
                    prestigePoints: prev.prestigePoints + 5,
                  };
                  console.log('🧪 [DEBUG] PP updated:', prev.prestigePoints, '->', newState.prestigePoints);
                  return newState;
                });
              }}
              variant="outline"
              size="small"
            />
            <TouchableOpacity
              style={{
                backgroundColor: '#FF5722',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 8,
                alignItems: 'center',
              }}
              onPress={() => {
                console.log('🧪 [DEBUG] Simple TouchableOpacity test clicked!');
                alert('TouchableOpacity test works!');
              }}
            >
              <Text style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                Test Touch
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: '#4CAF50',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 8,
                alignItems: 'center',
              }}
              onPress={() => {
                console.log('🧪 [DEBUG] Direct state test clicked!');
                setGameState(prev => {
                  if (!prev) return prev;
                  console.log('🧪 [DEBUG] Direct state test - deducting 5 PP and adding Iron Endurance');
                  return {
                    ...prev,
                    prestigePoints: Math.max(0, prev.prestigePoints - 5),
                    prestigeUpgrades: {
                      ...prev.prestigeUpgrades,
                      iron_endurance: 1,
                    },
                    durabilityImmunityLevelsRemaining: 2,
                  };
                });
                alert('Direct state test completed! Check if Iron Endurance appears.');
              }}
            >
              <Text style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                Direct Test
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {ownedUpgrades.length > 0 && (
        <View style={styles.activeEffectsSection}>
          <Text style={styles.sectionTitle}>Active Effects</Text>
          <View style={styles.activeEffectsList}>
            {ownedUpgrades.map(upgrade => (
              <View key={upgrade.id} style={styles.activeEffectItem}>
                <Text style={styles.activeEffectIcon}>{upgrade.icon}</Text>
                <Text style={styles.activeEffectName}>{upgrade.name}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.upgradesSection}>
        <Text style={styles.sectionTitle}>Available Upgrades</Text>
        <View style={styles.upgradesContainer}>
          {PRESTIGE_UPGRADES.map(renderUpgradeCard)}
        </View>
      </View>

      <View style={styles.actionButtons}>
        <Button title="Close" onPress={onClose} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  modalViewScrollView: {
    flex: 1,
  },
  modalViewContentContainer: {
    padding: 20,
    minHeight: '100%',
  },
  modalView: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  prestigePointsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f4f8',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  prestigePointsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginRight: 8,
  },
  prestigePointsValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  warningContainer: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#ffeaa7',
  },
  warningText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#856404',
    textAlign: 'center',
    marginBottom: 8,
  },
  warningSubtext: {
    fontSize: 14,
    color: '#856404',
    textAlign: 'center',
    lineHeight: 20,
  },
  activeEffectsContainer: {
    backgroundColor: '#e8f5e8',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  activeEffectsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2E7D32',
    textAlign: 'center',
    marginBottom: 12,
  },
  activeEffectText: {
    fontSize: 14,
    color: '#2E7D32',
    textAlign: 'center',
    marginBottom: 4,
    fontWeight: '600',
  },
  activeEffectsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  activeEffectsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  activeEffectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  activeEffectIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  activeEffectName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
  },
  upgradesSection: {
    flex: 1,
  },
  upgradesContainer: {
    gap: 12,
    marginBottom: 20,
  },
  upgradeCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  purchasedCard: {
    backgroundColor: '#e8f5e8',
    borderColor: '#4CAF50',
  },
  upgradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  upgradeIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  upgradeInfo: {
    flex: 1,
  },
  upgradeName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  upgradeDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  upgradeStatus: {
    alignItems: 'center',
  },
  purchasedBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  purchasedText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
  },
  costContainer: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  costText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  purchaseButtonContainer: {
    marginTop: 'auto',
  },
  purchaseButton: {
    backgroundColor: '#2196F3',
  },
  disabledButton: {
    backgroundColor: '#cccccc',
    opacity: 0.6,
  },
  actionButtons: {
    marginTop: 'auto',
  },
  insufficientFundsText: {
    fontSize: 12,
    color: '#FF5722',
    marginTop: 8,
    textAlign: 'center',
  },
  touchablePurchaseButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchablePurchaseButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  touchableDisabledButton: {
    backgroundColor: '#cccccc',
    opacity: 0.6,
  },
  touchableDisabledButtonText: {
    color: '#999',
  },
}); 