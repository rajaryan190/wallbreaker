// apps/wallBreaker/app/components/walls/PlywoodSheetsWall.tsx
import React, { useMemo, useEffect } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

import L61 from '../../assets/Walls/Lvl6/1.png';
import L62 from '../../assets/Walls/Lvl6/2.png';
import L63 from '../../assets/Walls/Lvl6/3.png';
import L64 from '../../assets/Walls/Lvl6/4.png';
import L65 from '../../assets/Walls/Lvl6/5.png';

const wallImages = [L61, L62, L63, L64, L65];

interface WallProps {
  currentHp: number;
  maxHp: number;
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 500;
const WALL_HEIGHT = 285;

export const PlywoodSheetsWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const wallOverallOpacity = useSharedValue(1);

  const selectedImage = useMemo(() => {
    if (maxHp <= 0) {
      return wallImages[wallImages.length - 1];
    }

    const hpFraction = currentHp / maxHp;

    const index = Math.floor((1 - hpFraction) * wallImages.length);

    const clampedIndex = Math.min(index, wallImages.length - 1);

    return wallImages[clampedIndex];
  }, [currentHp, maxHp]);

 
  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  useEffect(() => {
    wallOverallOpacity.value = withTiming(1, { duration: 150 });
  }, [wallKey]);

  useEffect(() => {
    if (isDestroying) {
      const destructionDuration = 500;
      wallOverallOpacity.value = withTiming(
        0,
        { duration: destructionDuration, easing: Easing.in(Easing.ease) },
        (finished) => {
          if (finished) {
            runOnJS(onDestructionComplete)();
          }
        }
      );
    }
  }, [isDestroying, onDestructionComplete]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, animatedWallStyle]}>
        <Image
          source={selectedImage}
          style={styles.wallImage}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: {
    width: WALL_WIDTH,
    height: WALL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wallVisualContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  wallImage: {
    width: '100%',
    height: '100%',
  },
});