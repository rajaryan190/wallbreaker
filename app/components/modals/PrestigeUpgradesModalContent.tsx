// apps/wallBreaker/app/components/modals/PrestigeUpgradesModalContent.tsx
import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';
import { WallBreakerGameState } from '@expo-monorepo/firebase';
import { PRESTIGE_UPGRADES, PrestigeUpgrade } from '../../constants/gameConstants';

interface PrestigeUpgradesModalContentProps {
  onClose: () => void;
  gameState: WallBreakerGameState;
  setGameState: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
}

export const PrestigeUpgradesModalContent: React.FC<PrestigeUpgradesModalContentProps> = ({
  onClose,
  gameState,
  setGameState,
}) => {
  if (!gameState) {
    return (
      <View style={styles.modalView}>
        <Text>Loading upgrades...</Text>
      </View>
    );
  }

  const handlePurchaseUpgrade = (upgrade: PrestigeUpgrade) => {
    const currentLevel = gameState.prestigeUpgrades[upgrade.id] || 0;
    
    // Check if already purchased (most upgrades are single purchase)
    if (currentLevel > 0) {
      Alert.alert("Already Purchased", `You already own ${upgrade.name}.`);
      return;
    }

    // Check if player has enough prestige points
    if (gameState.prestigePoints < upgrade.cost) {
      Alert.alert(
        "Insufficient Prestige Points", 
        `${upgrade.name} costs ${upgrade.cost} PP. You have ${gameState.prestigePoints} PP.`
      );
      return;
    }

    // Confirm purchase
    Alert.alert(
      "Confirm Purchase",
      `Purchase ${upgrade.name} for ${upgrade.cost} PP?\n\n${upgrade.description}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Purchase",
          onPress: () => {
            setGameState(prev => {
              if (!prev) return prev;
              return {
                ...prev,
                prestigePoints: prev.prestigePoints - upgrade.cost,
                prestigeUpgrades: {
                  ...prev.prestigeUpgrades,
                  [upgrade.id]: (prev.prestigeUpgrades[upgrade.id] || 0) + 1,
                },
              };
            });
            Alert.alert("Purchase Successful!", `${upgrade.name} has been unlocked!`);
          },
        },
      ]
    );
  };

  const renderUpgradeCard = (upgrade: PrestigeUpgrade) => {
    const currentLevel = gameState.prestigeUpgrades[upgrade.id] || 0;
    const isPurchased = currentLevel > 0;
    const canAfford = gameState.prestigePoints >= upgrade.cost;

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
            <Button
              title={`Purchase - ${upgrade.cost} PP`}
              onPress={() => handlePurchaseUpgrade(upgrade)}
              disabled={!canAfford}
              style={[
                styles.purchaseButton,
                !canAfford && styles.disabledButton
              ]}
            />
          </View>
        )}
      </View>
    );
  };

  const ownedUpgrades = PRESTIGE_UPGRADES.filter(upgrade => 
    gameState.prestigeUpgrades[upgrade.id] > 0
  );

  return (
    <ScrollView style={styles.modalViewScrollView} contentContainerStyle={styles.modalViewContentContainer}>
      <View style={styles.header}>
        <Text style={styles.modalTitle}>Prestige Upgrades</Text>
        <View style={styles.prestigePointsDisplay}>
          <Text style={styles.prestigePointsLabel}>💎 Available Points:</Text>
          <Text style={styles.prestigePointsValue}>{gameState.prestigePoints} PP</Text>
        </View>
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
    marginTop: 8,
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
}); 