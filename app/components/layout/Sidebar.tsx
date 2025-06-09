// apps/wallBreaker/app/components/layout/Sidebar.tsx
import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';
import { signOutUser } from '@expo-monorepo/firebase';

interface SidebarProps {
  onOpenUpgrades?: () => void;
  onOpenGloveSelect?: () => void; // This will now open the combined modal
  // onOpenBuyGloves?: () => void; // REMOVED: No longer a separate menu item
}

const Sidebar: React.FC<SidebarProps> = ({ onOpenUpgrades, onOpenGloveSelect /*, onOpenBuyGloves */ }) => {
  const menuItems = [
    { id: 'upgrades', label: 'Upgrades (Gloves)', action: onOpenUpgrades, requiresAuth: true },
    { id: 'change_glove', label: 'Gloves (Equip/Buy)', action: onOpenGloveSelect, requiresAuth: true }, // MODIFIED: Label changed
    // { id: 'buy_gloves', label: 'Buy Gloves', action: onOpenBuyGloves, requiresAuth: true }, // REMOVED: Consolidated
    { id: 'change_theme', label: 'Change Theme/Gloves', action: () => console.log('Change Theme clicked (Not Implemented)'), requiresAuth: true },
    { id: 'multiplayer', label: 'Join Multiplayer', action: () => console.log('Join Multiplayer clicked (Not Implemented)'), requiresAuth: true },
    { id: 'challenges', label: 'Daily Challenges', action: () => console.log('Daily Challenges clicked (Not Implemented)'), requiresAuth: true },
  ];

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (e) {
      console.error("Sign out error from sidebar", e);
    }
  };

  return (
    <ScrollView style={styles.sidebar} contentContainerStyle={styles.sidebarContentContainer}>
      <Text style={styles.sidebarTitle}>MAIN MENU</Text>
      {menuItems.map((item) => (
        <Button
          key={item.id}
          title={item.label}
          onPress={item.action || (() => console.log(`${item.label} (default action)`))}
          variant="outline"
          style={styles.menuButton}
          disabled={
            (item.id === 'upgrades' && !onOpenUpgrades) ||
            (item.id === 'change_glove' && !onOpenGloveSelect)
            // || (item.id === 'buy_gloves' && !onOpenBuyGloves) // REMOVED
          }
        />
      ))}
      <View style={styles.settingsSection}>
        <Text style={styles.sectionTitle}>Settings</Text>
        <Button title="Logout" onPress={handleSignOut} variant="secondary" style={styles.menuButton} />
      </View>
      <View style={styles.profileSection}>
        <Text style={styles.sectionTitle}>PROFILE</Text>
        <Text style={styles.profileText}>User Profile Area</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    flex: 1,
  },
  sidebarContentContainer: {
    paddingBottom: 20,
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#2c3e50',
  },
  menuButton: {
    marginBottom: 12,
    width: '100%',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#34495e',
    marginTop: 10,
  },
  settingsSection: {
    marginTop: 25,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
    paddingTop: 15,
  },
  profileSection: {
    marginTop: 25,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
    paddingTop: 15,
  },
  profileText: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  }
});

export default Sidebar;