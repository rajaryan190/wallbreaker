
import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';

interface LeftSidebarProps {
  onOpenUpgrades?: () => void;
  onOpenGloveSelect?: () => void;
  onOpenDailyChallenges?: () => void;
}

const LeftSidebar: React.FC<LeftSidebarProps> = ({ onOpenUpgrades, onOpenGloveSelect, onOpenDailyChallenges }) => {
  const menuItems = [
    { id: 'upgrades', label: 'Upgrades (Gloves)', action: onOpenUpgrades, requiresAuth: true },
    { id: 'change_glove', label: 'Gloves (Equip/Buy)', action: onOpenGloveSelect, requiresAuth: true },
    { id: 'daily_challenges', label: '🏆 Daily Challenges', action: onOpenDailyChallenges, requiresAuth: true },
  ];

  return (
    <ScrollView style={styles.sidebar} contentContainerStyle={styles.sidebarContentContainer}>
      <Text style={styles.sidebarTitle}>MAIN MENU</Text>
      <View style={styles.menuItemsContainer}>
        {menuItems.map((item) => (
          <Button
            key={item.id}
            title={item.label}
            onPress={item.action || (() => console.log(`${item.label} (default action)`))}
            variant="outline"
            style={styles.menuButton}
            textStyle={styles.menuButtonText}
            disabled={
              (item.id === 'upgrades' && !onOpenUpgrades) ||
              (item.id === 'change_glove' && !onOpenGloveSelect) ||
              (item.id === 'daily_challenges' && !onOpenDailyChallenges)
            }
          />
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  sidebarContentContainer: {
    padding: 24, 
    flexGrow: 1,
  },
  sidebarTitle: {
    fontSize: 22, 
    fontWeight: 'bold',
    marginBottom: 30, 
    textAlign: 'center',
    color: '#2c3e50',
  },
  menuItemsContainer: {
    flex: 1,
  },
  menuButton: {
    marginBottom: 16, 
    width: '100%',
    paddingVertical: 12, 
    paddingHorizontal: 16, 
  },
  menuButtonText: {
    fontSize: 16, 
    fontWeight: '500',
  },
});

export default LeftSidebar;