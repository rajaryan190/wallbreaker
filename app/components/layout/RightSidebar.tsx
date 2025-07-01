

import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { signOutUser } from '@expo-monorepo/firebase';
import { Button } from '@expo-monorepo/ui';

const RightSidebar: React.FC = () => {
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
      
      <View style={styles.unlockedContentSection}>
        <Text style={styles.sectionTitle}>UNLOCKED CONTENT</Text>
        <View style={styles.contentPlaceholder}>
          <Text style={styles.placeholderText}>Your unlocks will appear here.</Text>
        </View>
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
  unlockedContentSection: {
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
  contentPlaceholder: {
    flex: 1, 
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#95a5a6',
    fontSize: 14,
  },
});

export default RightSidebar;