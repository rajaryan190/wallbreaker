// apps/wallBreaker/app/components/layout/MainLayout.tsx
import React, { ReactNode } from 'react';
import { View, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import Sidebar from './Sidebar';

interface MainLayoutProps {
  children: ReactNode;
  onOpenUpgrades?: () => void;
  onOpenGloveSelect?: () => void;
  // onOpenBuyGloves?: () => void; // REMOVED: No longer passed from GameScreen
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, onOpenUpgrades, onOpenGloveSelect /*, onOpenBuyGloves */ }) => {
  const { width } = useWindowDimensions();
  const isMobile = width < 768; // Example breakpoint

  if (isMobile && Platform.OS !== 'web') {
    return (
      <View style={styles.mobileContainer}>
        {/* Mobile would typically have a hamburger menu to toggle a drawer for Sidebar content */}
        {/* For now, Sidebar features are not easily accessible on mobile without a drawer */}
        <View style={styles.mainContentMobile}>{children}</View>
        {/* Consider a bottom tab bar or floating action button for mobile access to upgrades/gloves */}
      </View>
    );
  }

  // Web/Tablet layout
  return (
    <View style={styles.containerWeb}>
      <View style={styles.sidebarContainerWeb}>
        <Sidebar onOpenUpgrades={onOpenUpgrades} onOpenGloveSelect={onOpenGloveSelect} /* onOpenBuyGloves={onOpenBuyGloves} */ />
      </View>
      <View style={styles.mainContentWeb}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mobileContainer: {
    flex: 1,
    flexDirection: 'column',
  },
  mainContentMobile: {
    flex: 1,
  },
  containerWeb: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
  },
  sidebarContainerWeb: {
    width: 280,
    backgroundColor: '#ffffff',
    borderRightWidth: 1,
    borderRightColor: '#cccccc',
    padding: 15,
  },
  mainContentWeb: {
    flex: 1,
  },
});

export default MainLayout;