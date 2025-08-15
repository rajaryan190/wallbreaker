import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing, runOnJS, withSequence, withDelay } from 'react-native-reanimated';
import { Text } from '@expo-monorepo/ui';

interface FloatingDamageNumberProps {
  id: string;
  value: number;
  x: number;
  y: number;
  isCritical?: boolean;
  onAnimationComplete: (id: string) => void;
}

const FloatingDamageNumber: React.FC<FloatingDamageNumberProps> = ({
  id,
  value,
  x,
  y,
  isCritical = false,
  onAnimationComplete,
}) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    // Start animation sequence: Fade in -> Move up & Scale slightly -> Fade out
    opacity.value = withSequence(
        withTiming(1, { duration: 150, easing: Easing.linear }), // Fade in
        withDelay(300, withTiming(1, { duration: 500 })),       // Hold opacity
        withTiming(0, { duration: 400, easing: Easing.linear })  // Fade out
    );

    translateY.value = withSequence(
        withTiming(0, { duration: 150 }), // Hold initial position
        withTiming(-40, { duration: 800, easing: Easing.out(Easing.ease) }) // Move up
    );

     scale.value = withSequence(
         withTiming(isCritical ? 1.2 : 1.05, { duration: 200 }), // Pop slightly, especially critical
         withTiming(isCritical ? 1.1 : 1, { duration: 750, easing: Easing.out(Easing.ease) }), // Settle slightly
         withTiming(1, { duration: 400 }), // Back to base scale as it fades
     );


    // Total animation duration calculation: fade-in (150) + delay (300) + move/fade-out (500+400 = 900, longest part is move up 800ms)
    // Let's use the longest animation plus its delays: moveUp (800ms) + fadeOut (400ms) = 1200ms.
    // Add a small buffer for safety. Total duration: 150 + 300 + max(800, 400) = 1250ms
    const totalAnimationDuration = 1250; // Match or exceed the longest animation

    const timer = setTimeout(() => {
      runOnJS(onAnimationComplete)(id);
    }, totalAnimationDuration);

    return () => clearTimeout(timer);
  }, [id, opacity, translateY, scale, isCritical, onAnimationComplete]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      position: 'absolute',
      left: x,
      top: y,
      opacity: opacity.value,
      transform: [
        { translateX: -StyleSheet.flatten(styles.numberText).fontSize / 2 }, // Adjust origin to center text horizontally
        { translateY: translateY.value },
        { scale: scale.value },
      ],
      zIndex: 1000, // Ensure it's on top
    };
  });

  return (
    <Animated.View style={animatedStyle}>
      <Text
        style={[
          styles.numberText,
          isCritical && styles.criticalText,
          isCritical && { fontSize: StyleSheet.flatten(styles.numberText).fontSize * 1.2 } // Make critical larger visually
        ]}
        weight={isCritical ? 'bold' : 'medium'}
      >
        {Math.floor(value)}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  numberText: {
    fontSize: 18,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  criticalText: {
    color: '#FFFF00', // Bright yellow for critical
    textShadowColor: 'rgba(255, 140, 0, 0.9)', // Orange glow
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
});


export default FloatingDamageNumber;