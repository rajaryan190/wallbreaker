import React, { ReactNode } from 'react';
import { View, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import { WallBreakerGameState } from '@expo-monorepo/firebase';
import LeftSidebar from './LeftSidebar';
import RightSidebar from './RightSidebar';

interface MainLayoutProps {
  children: ReactNode;
  onOpenUpgrades?: () => void;
  onOpenGloveSelect?: () => void;
  onOpenDailyChallenges?: () => void;
  onOpenPrestigeUpgrades?: () => void;
  onOpenLeaderboard?: () => void;
  gameState?: WallBreakerGameState | null;
  setGameState?: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  onOpenUpgrades,
  onOpenGloveSelect,
  onOpenDailyChallenges,
  onOpenPrestigeUpgrades,
  onOpenLeaderboard,
  gameState,
  setGameState,
}) => {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  if (isMobile && Platform.OS !== 'web') {
    return (
      <View style={styles.mobileContainer}>
        <View style={styles.mainContentMobile}>{children}</View>
      </View>
    );
  }

  return (
    <View style={styles.containerWeb}>
      <View style={styles.sidebarContainerWeb}>
        <LeftSidebar
          onOpenUpgrades={onOpenUpgrades}
          onOpenGloveSelect={onOpenGloveSelect}
          onOpenDailyChallenges={onOpenDailyChallenges}
        />
      </View>
      <View style={styles.mainContentWeb}>{children}</View>

      <View style={styles.rightSidebarContainerWeb}>
        <RightSidebar 
          gameState={gameState}
          onOpenPrestigeUpgrades={onOpenPrestigeUpgrades}
          onOpenLeaderboard={onOpenLeaderboard}
          setGameState={setGameState}
        />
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
    backgroundColor: '#e0e0e0', 
  },
  sidebarContainerWeb: {
    width: 300,
    backgroundColor: '#ffffff',
    borderRightWidth: 1,
    borderRightColor: '#cccccc',
  },
  mainContentWeb: {
    flex: 1,
  },
  rightSidebarContainerWeb: {
    width: 300,
    backgroundColor: '#f9f9f9',
    borderLeftWidth: 1,
    borderLeftColor: '#cccccc',
  },
});

export default MainLayout;