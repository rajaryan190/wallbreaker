// apps/wallBreaker/app/components/walls/PlasticWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Ellipse } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
  withRepeat,
  withSequence,
} from 'react-native-reanimated';

interface WallProps {
  currentHp: number;
  maxHp: number;
  baseColor: string;
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_SHARDS = 8; // Plastic might break into fewer, larger pieces

export const PlasticWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);
  const distortionAmount = useSharedValue(0); // For the light visual distortion

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(0.2),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
    // Apply a slight skew or scale distortion based on distortionAmount
    // This is a subtle effect for the main wall
    transform: [
      { skewX: `${distortionAmount.value * 2 * (1-hpPercentage)}deg` }, // Skews more as HP decreases
      { skewY: `${distortionAmount.value * -1 * (1-hpPercentage)}deg` },
      { scale: 1 + distortionAmount.value * 0.01 * (1-hpPercentage) },
    ],
  }));

  // Animate distortion
  useEffect(() => {
    distortionAmount.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(-1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1, // Infinite repeat
      true // Yoyo (reverse)
    );
  }, [distortionAmount, wallKey]);

  useEffect(() => {
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => {
      p.opacity.value = 0;
      p.translateX.value = WALL_WIDTH / 2;
      p.translateY.value = WALL_HEIGHT / 2;
      p.rotate.value = 0;
      p.scale.value = 0.2;
    });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 250, easing: Easing.ease });

      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 120, delay: index * 30 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 2, {
          duration: 600 + Math.random() * 200,
          easing: Easing.out(Easing.poly(3)),
        });
        piece.translateY.value = withTiming((Math.random() - 0.5) * WALL_HEIGHT * 1.5, {
          duration: 600 + Math.random() * 200,
          easing: Easing.out(Easing.poly(3)),
        });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 360, {
          duration: 700 + Math.random() * 200,
          easing: Easing.linear,
        });
        piece.scale.value = withTiming(0.8 + Math.random() * 0.4, {
          duration: 500 + Math.random() * 150,
          easing: Easing.out(Easing.elastic(0.8)),
        });
        piece.opacity.value = withTiming(0, { duration: 250, delay: 500 + Math.random() * 150 });
      });

      const totalAnimationTime = 800 + 300;
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 200 });
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const gradientId = `plastic-gradient-${wallKey}`;
  const highlightColor = '#FFFFFF'; // White highlight for plastic shine

  // Generate some crack paths based on HP for plastic (stress lines)
  const stressLinePaths = useMemo(() => {
    const paths: string[] = [];
    const numLines = Math.floor((1 - hpPercentage) * 4); // Fewer, more prominent stress lines
    for (let i = 0; i < numLines; i++) {
      const x1 = Math.random() * WALL_WIDTH * 0.6 + WALL_WIDTH * 0.2;
      const y1 = Math.random() * WALL_HEIGHT * 0.6 + WALL_HEIGHT * 0.2;
      const endAngle = Math.random() * Math.PI * 2;
      const length = WALL_WIDTH / 5 + Math.random() * (WALL_WIDTH / 6);
      const x2 = x1 + Math.cos(endAngle) * length;
      const y2 = y1 + Math.sin(endAngle) * length;
      const ctrlOffset = length / 3;
      const ctrlAngle = endAngle + (Math.random() - 0.5) * (Math.PI / 2);
      const cx = x1 + Math.cos(ctrlAngle) * ctrlOffset;
      const cy = y1 + Math.sin(ctrlAngle) * ctrlOffset;
      paths.push(`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`);
    }
    return paths;
  }, [hpPercentage]);

  const shardPaths = useMemo(() => Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => {
    const w = WALL_WIDTH / 4 + Math.random() * (WALL_WIDTH / 10);
    const h = WALL_HEIGHT / 5 + Math.random() * (WALL_HEIGHT / 12);
    // More irregular, shard-like shapes
    return `M0,0 L${w * (0.8 + Math.random() * 0.4)},${h * Math.random() * 0.3} L${w * (0.6 + Math.random() * 0.4)},${h} L${w * Math.random() * 0.2},${h * (0.7 + Math.random() * 0.3)} Z`;
  }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={baseColor} stopOpacity="0.7" />
              <AnimatedStop
                offset="50%"
                stopColor={highlightColor}
                animatedProps={useAnimatedStyle(() => ({
                  stopOpacity: Math.max(0.1, Math.abs(distortionAmount.value * 0.3)) + hpPercentage * 0.2,
                }))}
              />
              <Stop offset="100%" stopColor={baseColor} stopOpacity="0.9" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} rx="5" ry="5" />
          {stressLinePaths.map((d, index) => (
            <Path
              key={`stress-${index}-${wallKey}`}
              d={d}
              stroke={highlightColor}
              strokeWidth={0.5 + Math.random() * 1}
              fill="none"
              opacity={0.3 * (1 - hpPercentage) + 0.1}
              strokeLinecap="round"
            />
          ))}
          {/* Subtle elliptical highlights */}
          <Ellipse cx={WALL_WIDTH * 0.7} cy={WALL_HEIGHT * 0.3} rx={WALL_WIDTH * 0.15} ry={WALL_HEIGHT * 0.08} fill={highlightColor} opacity={0.1 * hpPercentage * (0.5 + Math.abs(distortionAmount.value * 0.5))} />
          <Ellipse cx={WALL_WIDTH * 0.3} cy={WALL_HEIGHT * 0.7} rx={WALL_WIDTH * 0.1} ry={WALL_HEIGHT * 0.05} fill={highlightColor} opacity={0.08 * hpPercentage * (0.5 + Math.abs(distortionAmount.value * 0.5))} />
        </Svg>
      </Animated.View>

      {pieceAnimations.map((anim, index) => (
        <Animated.View
          key={`piece-${index}-${wallKey}`}
          style={[
            styles.piece,
            useAnimatedStyle(() => ({
              opacity: anim.opacity.value,
              transform: [
                { translateX: anim.translateX.value },
                { translateY: anim.translateY.value },
                { rotate: `${anim.rotate.value}deg` },
                { scale: anim.scale.value },
              ],
            })),
          ]}
        >
          <Svg width={WALL_WIDTH/3} height={WALL_HEIGHT/4} viewBox={`0 0 ${WALL_WIDTH/4} ${WALL_HEIGHT/5}`}>
            <Path d={shardPaths[index]} fill={baseColor} stroke={highlightColor} strokeWidth="0.5" opacity="0.8" />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
};

const AnimatedStop = Animated.createAnimatedComponent(Stop);

const styles = StyleSheet.create({
  wallWrapper: {
    width: WALL_WIDTH,
    height: WALL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wallVisualContainer: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    backgroundColor: 'transparent',
    borderRadius: 5,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
  },
});