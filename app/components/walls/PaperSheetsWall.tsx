// apps/wallBreaker/app/components/walls/PaperSheetsWall.tsx
import React, { useMemo, useEffect } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

// Correctly import the sprite sheet images
import L11 from '../../assets/Walls/Lvl1/1.png';
import L12 from '../../assets/Walls/Lvl1/2.png';
import L13 from '../../assets/Walls/Lvl1/3.png';
import L14 from '../../assets/Walls/Lvl1/4.png';
import L15 from '../../assets/Walls/Lvl1/5.png';
import L16 from '../../assets/Walls/Lvl1/6.png'; // Corrected the import path

// Create an array of the wall images, ordered from highest HP (least damage) to lowest HP (most damage)
const wallImages = [L11, L12, L13, L14, L15, L16];

interface WallProps {
  currentHp: number;
  maxHp: number;
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string; // Used to reset animations for a new wall
  // baseColor is no longer needed as we are using pre-made images
}

const WALL_WIDTH = 500;
const WALL_HEIGHT = 285;

export const PaperSheetsWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  // Shared value for the entire wall's opacity. Used for fade-in and destruction fade-out.
  const wallOverallOpacity = useSharedValue(1);

  // Memoized calculation to select the correct wall image based on current HP
  const selectedImage = useMemo(() => {
    if (maxHp <= 0) {
      // If maxHp is invalid, show the most damaged state
      return wallImages[wallImages.length - 1];
    }

    const hpFraction = currentHp / maxHp;

    // This formula maps the HP fraction to the correct image index.
    // As HP decreases (hpFraction goes from 1.0 to 0.0), the index increases (from 0 to 5).
    // Example: 100% HP -> (1-1.0)*6 = 0 -> index 0
    // Example: 10% HP  -> (1-0.1)*6 = 5.4 -> floor(5.4) = 5 -> index 5
    const index = Math.floor((1 - hpFraction) * wallImages.length);

    // Clamp the index to ensure it's always within the array bounds, especially for 0 HP.
    const clampedIndex = Math.min(index, wallImages.length - 1);

    return wallImages[clampedIndex];
  }, [currentHp, maxHp]);

  // Animated style for the main wall container to handle opacity changes
  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  // Effect to handle component reset when a new wall appears (identified by wallKey)
  useEffect(() => {
    // When a new wall is introduced, ensure it's fully visible.
    wallOverallOpacity.value = withTiming(1, { duration: 150 });
  }, [wallKey]);

  // Effect to handle the destruction animation
  useEffect(() => {
    if (isDestroying) {
      // When the wall is destroyed, fade it out completely.
      const destructionDuration = 500; // Animation duration in ms
      wallOverallOpacity.value = withTiming(
        0,
        { duration: destructionDuration, easing: Easing.in(Easing.ease) },
        (finished) => {
          // Once the fade-out animation is complete, call the callback function.
          if (finished) {
            runOnJS(onDestructionComplete)();
          }
        }
      );
    }
  }, [isDestroying, onDestructionComplete]);

  return (
    <View style={styles.wallWrapper}>
      {/* The animated container holds the wall image */}
      <Animated.View style={[styles.wallVisualContainer, animatedWallStyle]}>
        <Image
          source={selectedImage}
          style={styles.wallImage}
          resizeMode="contain" // 'contain' ensures the whole image is visible. Use 'cover' or 'stretch' if you prefer.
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
    // Optional: Add a shadow for a bit of depth, similar to your original style
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3, // For Android
  },
  wallImage: {
    width: '100%',
    height: '100%',
  },
});