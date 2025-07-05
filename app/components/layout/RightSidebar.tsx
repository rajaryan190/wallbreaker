

import React from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Alert } from 'react-native';
import { signOutUser, WallBreakerGameState } from '@expo-monorepo/firebase';
import { Button } from '@expo-monorepo/ui';
import { PRESTIGE_UPGRADES } from '../../constants/gameConstants';

interface RightSidebarProps {
  gameState?: WallBreakerGameState | null;
  onOpenPrestigeUpgrades?: () => void;
  onOpenLeaderboard?: () => void;
  setGameState?: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
}

const RightSidebar: React.FC<RightSidebarProps> = ({ 
  gameState, 
  onOpenPrestigeUpgrades, 
  onOpenLeaderboard,
  setGameState
}) => {
  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (e) {
      console.error("Sign out error from right sidebar", e);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.profileSection}>
        <Text style={styles.sidebarTitle}>PROFILE</Text>
        <View style={styles.profileInfo}>
            <Text style={styles.profileText}>User Profile Area</Text>
        </View>
        
        <Button 
            title="Logout" 
            onPress={handleSignOut} 
            variant="secondary" 
            style={styles.logoutButton}
            textStyle={styles.logoutButtonText}
        />
      </View>
      
      <View style={styles.prestigeSection}>
        <Text style={styles.sectionTitle}>PRESTIGE SYSTEM</Text>
        
        <View style={styles.prestigePointsContainer}>
          <Text style={styles.prestigePointsLabel}>💎 Prestige Points</Text>
          <Text style={styles.prestigePointsValue}>
            {gameState?.prestigePoints || 0} PP
          </Text>
        </View>

        <View style={styles.prestigeButtons}>
          <Button 
            title="🛒 Prestige Upgrades" 
            onPress={onOpenPrestigeUpgrades || (() => console.log('Prestige Upgrades clicked'))} 
            variant="outline" 
            style={styles.prestigeButton}
            textStyle={styles.prestigeButtonText}
            disabled={!onOpenPrestigeUpgrades}
          />
          <Button 
            title="🏆 Leaderboard" 
            onPress={onOpenLeaderboard || (() => console.log('Leaderboard clicked'))} 
            variant="outline" 
            style={styles.prestigeButton}
            textStyle={styles.prestigeButtonText}
            disabled={!onOpenLeaderboard}
          />
        </View>

        {gameState && (
          <View style={styles.activeEffectsContainer}>
            <Text style={styles.activeEffectsTitle}>ACTIVE EFFECTS</Text>
            {PRESTIGE_UPGRADES.filter(upgrade => 
              gameState.prestigeUpgrades[upgrade.id] > 0
            ).length > 0 ? (
              <View style={styles.activeEffectsList}>
                {PRESTIGE_UPGRADES.filter(upgrade => 
                  gameState.prestigeUpgrades[upgrade.id] > 0
                ).map(upgrade => (
                  <View key={upgrade.id} style={styles.activeEffect}>
                    <Text style={styles.activeEffectIcon}>{upgrade.icon}</Text>
                    <Text style={styles.activeEffectName}>{upgrade.name}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.noEffectsContainer}>
                <Text style={styles.noEffectsText}>No active upgrades</Text>
                <Text style={styles.noEffectsSubtext}>Complete challenges to earn prestige points!</Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 24,
    display: 'flex',
    flexDirection: 'column',
  },
  profileSection: {
    marginBottom: 30, 
  },
  sidebarTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#2c3e50',
  },
  profileInfo: {
    marginBottom: 20,
    alignItems: 'center',
  },
  profileText: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  logoutButton: {
    width: '100%',
    paddingVertical: 8,
  },
  logoutButtonText: {
    fontSize: 14,
  },
  prestigeSection: {
    flex: 1, 
    display: 'flex',
    flexDirection: 'column',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    color: '#34495e',
    textAlign: 'center',
  },
  prestigePointsContainer: {
    backgroundColor: '#f0f4f8',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  prestigePointsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  prestigePointsValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  debugHint: {
    fontSize: 10,
    color: '#95a5a6',
    marginTop: 2,
    fontStyle: 'italic',
  },
  prestigeButtons: {
    gap: 8,
    marginBottom: 16,
  },
  prestigeButton: {
    width: '100%',
    paddingVertical: 10,
  },
  prestigeButtonText: {
    fontSize: 14,
  },
  activeEffectsContainer: {
    flex: 1,
  },
  activeEffectsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34495e',
    marginBottom: 8,
    textAlign: 'center',
  },
  activeEffectsList: {
    gap: 6,
  },
  activeEffect: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  activeEffectIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  activeEffectName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2E7D32',
    flex: 1,
  },
  noEffectsContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noEffectsText: {
    fontSize: 12,
    color: '#95a5a6',
    marginBottom: 4,
  },
  noEffectsSubtext: {
    fontSize: 10,
    color: '#bdc3c7',
    textAlign: 'center',
  },
});

export default RightSidebar;