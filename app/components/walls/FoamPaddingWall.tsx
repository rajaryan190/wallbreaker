// apps/wallBreaker/app/components/walls/FoamPaddingWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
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
const NUM_DESTRUCTION_CHUNKS = 6;
const MAX_DAMAGE_PORES = 8; // Max number of extra "damage" pores

export const FoamPaddingWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  // IMPORTANT: Cap hpPercentage at 1 for calculations that depend on (1 - hpPercentage) for array lengths
  const cappedHpPercentage = Math.min(1, hpPercentage);


  const wallOverallOpacity = useSharedValue(1);
  const wallSquishFactor = useSharedValue(0);

  const pieceAnimRefs = useRef(
    (NUM_DESTRUCTION_CHUNKS > 0 ? Array.from({ length: NUM_DESTRUCTION_CHUNKS }) : []).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(0.4),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
    transform: [
        // Use cappedHpPercentage for visual effects if they depend on (1 - percentage)
        { scaleY: 1 - wallSquishFactor.value * 0.05 * (1 - cappedHpPercentage) },
        { scaleX: 1 + wallSquishFactor.value * 0.02 * (1 - cappedHpPercentage) }
    ],
  }));

  useEffect(() => {
    wallSquishFactor.value = withRepeat(
        withSequence(
            withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }),
            withTiming(0, { duration: 800, easing: Easing.inOut(Easing.quad) })
        ), -1, true
    );
  }, [wallSquishFactor, wallKey]);


  useEffect(() => {
    wallOverallOpacity.value = 1;
    if (pieceAnimations && pieceAnimations.length > 0) {
        pieceAnimations.forEach(p => {
          p.opacity.value = 0;
          p.translateX.value = WALL_WIDTH / 2;
          p.translateY.value = WALL_HEIGHT / 2;
          p.rotate.value = 0;
          p.scale.value = 0.4;
        });
    }
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0.2, { duration: 300, easing: Easing.ease });
      if (pieceAnimations && pieceAnimations.length > 0) {
          pieceAnimations.forEach((piece, index) => {
            piece.opacity.value = withTiming(1, { duration: 150, delay: index * 40 });
            piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 1.8, {
              duration: 800 + Math.random() * 300,
              easing: Easing.out(Easing.bounce),
            });
            piece.translateY.value = withTiming(WALL_HEIGHT * 0.5 + Math.random() * WALL_HEIGHT * 0.5, {
              duration: 900 + Math.random() * 400,
              easing: Easing.out(Easing.bounce),
            });
            piece.rotate.value = withTiming((Math.random() - 0.5) * 270, {
              duration: 1000 + Math.random() * 300,
              easing: Easing.linear,
            });
            piece.scale.value = withSequence(
                withTiming(1.1 + Math.random() * 0.3, { duration: 400, easing: Easing.out(Easing.ease) }),
                withTiming(0.8 + Math.random() * 0.2, { duration: 300, easing: Easing.in(Easing.ease) })
            );
            piece.opacity.value = withTiming(0, { duration: 300, delay: 700 + Math.random() * 200 });
          });
      }
      const totalAnimationTime = 1200 + 300;
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 200 });
      if (pieceAnimations && pieceAnimations.length > 0) {
          pieceAnimations.forEach(p => p.opacity.value = 0);
      }
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const gradientId = `foam-gradient-${wallKey}`;
  const lighterBase = '#FFFFFF';

  const pores = useMemo(() => {
    const poreArray: {id: string, cx: number, cy: number, r: number}[] = [];
    // Use cappedHpPercentage for consistent positive number of pores
    const numPores = 20 + Math.floor(cappedHpPercentage * 30);
    for (let i = 0; i < numPores; i++) {
      poreArray.push({
        id: `pore-${i}`,
        cx: Math.random() * WALL_WIDTH,
        cy: Math.random() * WALL_HEIGHT,
        r: Math.random() * 1.5 + 0.5,
      });
    }
    return poreArray;
  }, [cappedHpPercentage, wallKey]);

  const chunkPaths = useMemo(() => {
    if (NUM_DESTRUCTION_CHUNKS <= 0) return [];
    return Array.from({length: NUM_DESTRUCTION_CHUNKS}).map(() => {
        const size = WALL_WIDTH / 3.5 + Math.random() * (WALL_WIDTH / 10);
        const points = 5 + Math.floor(Math.random() * 3);
        let path = `M${size / 2},0 `;
        for (let i = 1; i <= points; i++) {
          const angle = (i / points) * Math.PI * 2;
          const radius = size / 2 * (0.7 + Math.random() * 0.3);
          const x = size / 2 + radius * Math.cos(angle);
          const y = size / 2 + radius * Math.sin(angle);
          if (i === 1) path += `Q${size/2 + (radius * Math.cos(angle - 0.2)) * 0.8},${size/2 + (radius * Math.sin(angle - 0.2)) * 0.8} ${x},${y} `;
          else path += `T${x},${y} `;
        }
        path += "Z";
        return path;
    });
  }, [wallKey]);

  // Calculate number of damage pores safely
  const numDamagePores = Math.floor(Math.max(0, (1 - cappedHpPercentage)) * MAX_DAMAGE_PORES);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <RadialGradient id={gradientId} cx="50%" cy="50%" r="70%">
              <Stop offset="0%" stopColor={lighterBase} stopOpacity={0.5 + cappedHpPercentage * 0.3} />
              <Stop offset="60%" stopColor={baseColor} stopOpacity={0.8} />
              <Stop offset="100%" stopColor={baseColor} stopOpacity={0.6} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} rx="10" ry="10" />
          {pores.map(pore => (
            <Circle key={pore.id} cx={pore.cx} cy={pore.cy} r={pore.r} fill={baseColor} opacity={0.2 + Math.random() * 0.2} />
          ))}
           {Array.from({ length: numDamagePores }).map((_, i) => ( // Use the safe numDamagePores
            <Circle key={`dmg-pore-${i}-${wallKey}`}
                cx={Math.random()*WALL_WIDTH} cy={Math.random()*WALL_HEIGHT}
                r={Math.random()*5 + 3} fill={baseColor} opacity={0.3 + Math.random()*0.2}
            />
           ))}
        </Svg>
      </Animated.View>

      {pieceAnimations && pieceAnimations.length > 0 && chunkPaths.length === pieceAnimations.length && pieceAnimations.map((anim, index) => (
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
          <Svg width={WALL_WIDTH/2.5} height={WALL_WIDTH/2.5} viewBox={`0 0 ${WALL_WIDTH/2.5} ${WALL_WIDTH/2.5}`}>
            <Path d={chunkPaths[index]} fill={baseColor} opacity="0.9" stroke="rgba(0,0,0,0.05)" strokeWidth="1" />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 3, elevation: 4, backgroundColor: 'transparent', borderRadius: 10, overflow: 'hidden' },
  piece: { position: 'absolute' },
});