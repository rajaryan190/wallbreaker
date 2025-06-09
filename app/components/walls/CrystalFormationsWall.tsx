// apps/wallBreaker/app/components/walls/CrystalFormationsWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Defs, RadialGradient, LinearGradient, Stop, Polygon, Rect } from 'react-native-svg'; // Added Rect here
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
  withRepeat,
  withSequence,
  interpolateColor,
} from 'react-native-reanimated';

interface WallProps { /* same as before */
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_CRYSTAL_CLUSTERS = 5;
const CRYSTALS_PER_CLUSTER = 4;
const NUM_DESTRUCTION_SHARDS = NUM_CRYSTAL_CLUSTERS * CRYSTALS_PER_CLUSTER + 10;

export const CrystalFormationsWall: React.FC<WallProps> = ({
  currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);
  const shimmerProgress = useSharedValue(0);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => ({
      opacity: useSharedValue(0), translateX: useSharedValue(WALL_WIDTH / 2), translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0), scale: useSharedValue(0.08 + Math.random() * 0.1),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => { /* shimmer animation */
    shimmerProgress.value = withRepeat(withTiming(1, { duration: 2000, easing: Easing.linear }), -1, true);
  }, [shimmerProgress, wallKey]);

  useEffect(() => { /* reset anims */
    wallOverallOpacity.value = 1; pieceAnimations.forEach(p => { p.opacity.value = 0; p.translateX.value=WALL_WIDTH/2; p.translateY.value=WALL_HEIGHT/2; p.rotate.value=0; p.scale.value=0.08+Math.random()*0.1; });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => { /* destruction */
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 200, easing: Easing.ease });
      shimmerProgress.value = withTiming(0.5, {duration:100}); // Final shimmer burst

      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(0.9, { duration: 100, delay: index * 5 + Math.random() * 30 });
        const angle = Math.random() * Math.PI * 2;
        const distance = WALL_WIDTH * 0.8 + Math.random() * WALL_WIDTH * 0.7;
        piece.translateX.value = withTiming(WALL_WIDTH / 2 + Math.cos(angle) * distance, { duration: 400 + Math.random() * 200, easing: Easing.out(Easing.quad) });
        piece.translateY.value = withTiming(WALL_HEIGHT / 2 + Math.sin(angle) * distance, { duration: 400 + Math.random() * 200, easing: Easing.out(Easing.quad) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 1200, { duration: 500 + Math.random() * 150, easing: Easing.linear });
        piece.scale.value = withTiming(0.6 + Math.random() * 0.5, { duration: 300 + Math.random() * 100, easing: Easing.out(Easing.exp) });
        piece.opacity.value = withTiming(0, { duration: 200, delay: 350 + Math.random() * 100 });
      });
      const totalAnimationTime = 600 + 200;
      setTimeout(() => runOnJS(onDestructionComplete)(), totalAnimationTime);
    } else { /* reset opacity */
      wallOverallOpacity.value = withTiming(1, {duration: 200}); pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, shimmerProgress, pieceAnimations]);

  const mainCrystalGradientId = `crystal-main-${wallKey}`;
  const highlightColor1 = '#FFFFFF';
  const highlightColor2 = '#E0FFFF'; // Light Cyan
  const internalCrackColor = `rgba(200, 220, 255, ${0.2 * (1-hpPercentage) + 0.1})`;

  const crystalClusters = useMemo(() => {
    const clusters: { id: string, cx: number, cy: number, crystals: { points: string, fill: string }[] }[] = [];
    for (let i = 0; i < NUM_CRYSTAL_CLUSTERS; i++) {
      const clusterX = WALL_WIDTH * (0.15 + Math.random() * 0.7);
      const clusterY = WALL_HEIGHT * (0.15 + Math.random() * 0.7);
      const clusterCrystals: { points: string, fill: string }[] = [];
      const clusterSize = WALL_WIDTH / 5 + Math.random() * (WALL_WIDTH / 8);

      for (let j = 0; j < CRYSTALS_PER_CLUSTER; j++) {
        const angleOffset = (j / CRYSTALS_PER_CLUSTER) * Math.PI * 2;
        const crystalLength = clusterSize * (0.5 + Math.random() * 0.5);
        const crystalWidth = clusterSize * (0.15 + Math.random() * 0.15);
        const p1x = clusterX;
        const p1y = clusterY;
        const p2x = clusterX + Math.cos(angleOffset - 0.2) * crystalWidth;
        const p2y = clusterY + Math.sin(angleOffset - 0.2) * crystalWidth;
        const p3x = clusterX + Math.cos(angleOffset) * crystalLength;
        const p3y = clusterY + Math.sin(angleOffset) * crystalLength;
        const p4x = clusterX + Math.cos(angleOffset + 0.2) * crystalWidth;
        const p4y = clusterY + Math.sin(angleOffset + 0.2) * crystalWidth;
        clusterCrystals.push({
            points: `${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y} ${p4x},${p4y}`,
            fill: `url(#crystal-facet-grad-${i}-${j}-${wallKey})`
        });
      }
      clusters.push({ id: `cluster-${i}`, cx: clusterX, cy: clusterY, crystals: clusterCrystals });
    }
    return clusters;
  }, [wallKey]);

  const shardFragmentPaths = useMemo(() => Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => {
    const size = WALL_WIDTH / 15 + Math.random() * (WALL_WIDTH / 25);
    const points = 3 + Math.floor(Math.random() * 2);
    let path = "M0,0 ";
    for (let i = 0; i < points; i++) { path += `L${(Math.random() - 0.5) * size * 3},${(Math.random() - 0.5) * size * 3} `; }
    return path + "Z";
  }), [wallKey]);

  const AnimatedPolygon = Animated.createAnimatedComponent(Polygon);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <RadialGradient id={mainCrystalGradientId} cx="50%" cy="50%" r="70%">
              <Stop offset="0%" stopColor={baseColor} stopOpacity="0.1" />
              <Stop offset="100%" stopColor={baseColor} stopOpacity="0.5" />
            </RadialGradient>
            {/* Individual facet gradients for shimmer */}
            {crystalClusters.flatMap((cluster, i) =>
              cluster.crystals.map((_, j) => (
                <LinearGradient key={`crystal-facet-grad-${i}-${j}-${wallKey}`} id={`crystal-facet-grad-${i}-${j}-${wallKey}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <AnimatedStop offset="0%" stopColor={highlightColor1} animatedProps={useAnimatedStyle(()=>({stopOpacity: shimmerProgress.value * 0.5}))} />
                    <Stop offset="50%" stopColor={baseColor} stopOpacity="0.7" />
                    <AnimatedStop offset="100%" stopColor={highlightColor2} animatedProps={useAnimatedStyle(()=>({stopOpacity: (1-shimmerProgress.value) * 0.4}))} />
                </LinearGradient>
              ))
            )}
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${mainCrystalGradientId})`} />
          {crystalClusters.map(cluster =>
            cluster.crystals.map((crystal, idx) => (
              <AnimatedPolygon
                key={`${cluster.id}-crystal-${idx}`}
                points={crystal.points}
                fill={crystal.fill}
                stroke={internalCrackColor}
                strokeWidth="0.3"
                animatedProps={useAnimatedStyle(()=>({opacity: hpPercentage * 0.6 + 0.4 - ( (1-hpPercentage) * (Math.random()*0.3)) }))} // Fade/break as HP drops
              />
            ))
          )}
        </Svg>
      </Animated.View>

      {pieceAnimations.map((anim, index) => (
        <Animated.View key={`piece-${index}-${wallKey}`} style={[styles.piece, useAnimatedStyle(() => ({ opacity: anim.opacity.value, transform: [{ translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { rotate: `${anim.rotate.value}deg` }, { scale: anim.scale.value }] })) ]}>
          <Svg width={WALL_WIDTH/12} height={WALL_WIDTH/12} viewBox={`-${WALL_WIDTH/24} -${WALL_WIDTH/24} ${WALL_WIDTH/12} ${WALL_WIDTH/12}`}>
            <Path d={shardFragmentPaths[index]} fill={interpolateColor(Math.random(), [0,1], [baseColor, highlightColor1])} stroke={highlightColor2} strokeWidth="0.2"/>
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const AnimatedStop = Animated.createAnimatedComponent(Stop);

const styles = StyleSheet.create({ /* Similar to DiamondWall */
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#AFEEEE', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 14, elevation: 12, backgroundColor: 'transparent', borderRadius: 5, overflow: 'hidden' },
  piece: { position: 'absolute' },
});