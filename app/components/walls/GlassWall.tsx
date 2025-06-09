// apps/wallBreaker/app/components/walls/GlassWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Polygon } from 'react-native-svg';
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
  baseColor: string; // Likely a light blue or transparent-ish color
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_SHARDS = 25; // Glass shatters into many small, sharp pieces

export const GlassWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);
  const shimmerPosition = useSharedValue(0); // For glass shine/reflection

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(0.1), // Shards start small
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value * (0.7 + hpPercentage * 0.3), // Glass becomes more transparent as damaged
  }));

  // Animate shimmer
  useEffect(() => {
    shimmerPosition.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.linear }),
      -1, // Infinite repeat
      false
    );
  }, [shimmerPosition, wallKey]);

  useEffect(() => {
    wallOverallOpacity.value = 1; // Reset base opacity
    pieceAnimations.forEach(p => {
      p.opacity.value = 0;
      p.translateX.value = WALL_WIDTH / 2;
      p.translateY.value = WALL_HEIGHT / 2;
      p.rotate.value = 0;
      p.scale.value = 0.1;
    });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      // Main wall fades quickly, but pieces are the main show
      wallOverallOpacity.value = withTiming(0, { duration: 100, easing: Easing.linear });

      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(0.9, { duration: 80, delay: index * 10 + Math.random() * 50 }); // Start slightly transparent
        // Explosive outward motion
        const angle = Math.random() * Math.PI * 2;
        const distance = WALL_WIDTH * 0.8 + Math.random() * WALL_WIDTH * 0.5;
        piece.translateX.value = withTiming(WALL_WIDTH / 2 + Math.cos(angle) * distance, {
          duration: 400 + Math.random() * 200,
          easing: Easing.out(Easing.quad),
        });
        piece.translateY.value = withTiming(WALL_HEIGHT / 2 + Math.sin(angle) * distance, {
          duration: 400 + Math.random() * 200,
          easing: Easing.out(Easing.quad),
        });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 1080, { // Fast, erratic rotation
          duration: 500 + Math.random() * 200,
          easing: Easing.linear,
        });
        piece.scale.value = withTiming(0.6 + Math.random() * 0.5, { // Varying shard sizes
          duration: 300 + Math.random() * 100,
          easing: Easing.out(Easing.exp),
        });
        // Shards fade out after flying
        piece.opacity.value = withTiming(0, { duration: 200, delay: 350 + Math.random() * 150 });
      });

      const totalAnimationTime = 600 + 200; // Shattering is quick
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 200 });
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const mainGradientId = `glass-main-${wallKey}`;
  const shimmerGradientId = `glass-shimmer-${wallKey}`;
  const crackColor = 'rgba(255, 255, 255, 0.5)'; // White, semi-transparent cracks

  // Generate crack paths for the glass surface
  const crackPaths = useMemo(() => {
    const paths: string[] = [];
    if (hpPercentage < 0.95) { // Start showing cracks early
        const numCracks = Math.floor((1 - hpPercentage) * NUM_DESTRUCTION_SHARDS * 0.8); // Lots of cracks
        const centerX = WALL_WIDTH / 2;
        const centerY = WALL_HEIGHT / 2; // Cracks radiate from a central point or appear randomly

        for (let i = 0; i < numCracks; i++) {
            const startX = centerX + (Math.random() - 0.5) * (WALL_WIDTH * 0.2);
            const startY = centerY + (Math.random() - 0.5) * (WALL_HEIGHT * 0.2);
            let currentX = startX;
            let currentY = startY;
            let pathData = `M${currentX},${currentY}`;
            const segments = 2 + Math.floor(Math.random() * 3);
            for (let j = 0; j < segments; j++) {
                const length = (WALL_WIDTH / 10) * (Math.random() * 0.5 + 0.5);
                const angle = (Math.random() - 0.5) * (Math.PI / 2) + (Math.atan2(currentY - centerY, currentX - centerX) + Math.PI); // Tend to radiate outwards
                const nextX = currentX + Math.cos(angle) * length;
                const nextY = currentY + Math.sin(angle) * length;
                pathData += ` L${nextX},${nextY}`;
                currentX = nextX;
                currentY = nextY;
            }
            paths.push(pathData);
        }
    }
    return paths;
  }, [hpPercentage, wallKey]);

  const shardPiecePaths = useMemo(() => Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => {
    const size = WALL_WIDTH / 10 + Math.random() * (WALL_WIDTH / 15); // Small shards
    const points = 3 + Math.floor(Math.random() * 2); // Triangles or quadrilaterals
    let path = "M0,0 ";
    for (let i = 0; i < points; i++) {
      path += `L${(Math.random() - 0.5) * size * 2.5},${(Math.random() - 0.5) * size * 2.5} `;
    }
    path += "Z";
    return path;
  }), [wallKey]);

  const animatedShimmerStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: (shimmerPosition.value - 0.5) * (WALL_WIDTH + 100) - 50 }] // Move a wider band across
    };
  });


  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={mainGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={baseColor} stopOpacity="0.6" />
              <Stop offset="50%" stopColor={baseColor} stopOpacity="0.3" />
              <Stop offset="100%" stopColor={baseColor} stopOpacity="0.7" />
            </LinearGradient>
            <LinearGradient id={shimmerGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="white" stopOpacity="0" />
              <Stop offset="45%" stopColor="white" stopOpacity="0.25" />
              <Stop offset="55%" stopColor="white" stopOpacity="0.25" />
              <Stop offset="100%" stopColor="white" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${mainGradientId})`} rx="3" ry="3"/>

          {/* Shimmer Layer */}
          <Animated.View style={[{ width: 100, height: WALL_HEIGHT, position: 'absolute' }, animatedShimmerStyle]}>
            <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${shimmerGradientId})`} />
          </Animated.View>

          {/* Crack paths */}
          {crackPaths.map((d, index) => (
            <Path
              key={`crack-${index}-${wallKey}`}
              d={d}
              stroke={crackColor}
              strokeWidth={0.5 + Math.random() * 0.8}
              fill="none"
              opacity={0.8}
            />
          ))}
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
            <Svg width={WALL_WIDTH/8} height={WALL_WIDTH/8} viewBox={`-${WALL_WIDTH/16} -${WALL_WIDTH/16} ${WALL_WIDTH/8} ${WALL_WIDTH/8}`}>
                 <Path d={shardPiecePaths[index]} fill={baseColor} stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" opacity="0.7"/>
            </Svg>
        </Animated.View>
      ))}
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
    shadowColor: '#FFF', // White glow for glass
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
    backgroundColor: 'transparent', // Will be filled by SVG
    borderRadius: 3,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
  },
});