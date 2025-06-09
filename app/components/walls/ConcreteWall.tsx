// apps/wallBreaker/app/components/walls/ConcreteWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, Filter, feTurbulence, feDisplacementMap, Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

interface WallProps {
  currentHp: number;
  maxHp: number;
  baseColor: string; // Typically a grey
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_CHUNKS = 7; // Concrete breaks into irregular chunks

export const ConcreteWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_CHUNKS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(0.3),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  useEffect(() => {
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => {
      p.opacity.value = 0;
      p.translateX.value = WALL_WIDTH / 2;
      p.translateY.value = WALL_HEIGHT / 2;
      p.rotate.value = 0;
      p.scale.value = 0.3;
    });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0.1, { duration: 350, easing: Easing.ease }); // Concrete might leave some rubble

      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 180, delay: index * 50 });
        // Heavier, less far-flung pieces
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 1.2, {
          duration: 700 + Math.random() * 300,
          easing: Easing.out(Easing.cubic),
        });
        piece.translateY.value = withTiming(WALL_HEIGHT * 0.5 + Math.random() * WALL_HEIGHT * 0.6, { // Tend to fall downwards
          duration: 800 + Math.random() * 300,
          easing: Easing.bezier(0.5, 0, 0.75, 0.75), // Gravity-like fall
        });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 120, { // Less rotation for heavy chunks
          duration: 900 + Math.random() * 300,
          easing: Easing.linear,
        });
        piece.scale.value = withTiming(0.9 + Math.random() * 0.2, {
          duration: 600 + Math.random() * 200,
          easing: Easing.out(Easing.exp),
        });
        piece.opacity.value = withTiming(0, { duration: 350, delay: 600 + Math.random() * 200 });
      });

      const totalAnimationTime = 1000 + 350;
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 200 });
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const textureFilterId = `concrete-texture-${wallKey}`;
  const crackColor = '#404040'; // Darker grey for cracks
  const aggregateColor = '#B0B0B0'; // Lighter grey for aggregate flecks

  // Generate complex crack patterns for concrete
  const crackPatterns = useMemo(() => {
    const patterns: string[] = [];
    const numMajorCracks = Math.floor((1 - hpPercentage) * 6);
    for (let i = 0; i < numMajorCracks; i++) {
      let path = `M${Math.random() * WALL_WIDTH},${Math.random() * WALL_HEIGHT}`;
      const segments = 3 + Math.floor(Math.random() * 4);
      for (let j = 0; j < segments; j++) {
        path += ` L${Math.random() * WALL_WIDTH},${Math.random() * WALL_HEIGHT}`;
      }
      patterns.push(path);
    }
    return patterns;
  }, [hpPercentage, wallKey]);

  // Small circles for aggregate/texture
  const aggregates = useMemo(() => {
    const aggArray: {id: string, cx: number, cy: number, r: number}[] = [];
    const numAgg = 150; // Fixed number for consistent texture
    for (let i = 0; i < numAgg; i++) {
      aggArray.push({
        id: `agg-${i}`,
        cx: Math.random() * WALL_WIDTH,
        cy: Math.random() * WALL_HEIGHT,
        r: Math.random() * 1.2 + 0.3,
      });
    }
    return aggArray;
  }, [wallKey]);

  const chunkPaths = useMemo(() => Array(NUM_DESTRUCTION_CHUNKS).fill(null).map(() => {
    const size = WALL_WIDTH / 3 + Math.random() * (WALL_WIDTH / 9);
    let path = "M0,0 ";
    const points = 4 + Math.floor(Math.random() * 3); // Irregular 4 to 6 sided chunks
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const radius = size * (0.3 + Math.random() * 0.4);
      path += `L${radius * Math.cos(angle)},${radius * Math.sin(angle)} `;
    }
    path += "Z";
    return path;
  }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <Filter id={textureFilterId} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
            </Filter>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={baseColor} filter={`url(#${textureFilterId})`} />
          {aggregates.map(agg => (
            <Circle key={agg.id} cx={agg.cx} cy={agg.cy} r={agg.r} fill={aggregateColor} opacity={0.2 + Math.random() * 0.2} />
          ))}
          {crackPatterns.map((d, index) => (
            <Path
              key={`crack-${index}-${wallKey}`}
              d={d}
              stroke={crackColor}
              strokeWidth={1 + Math.random() * 2 * (1 - hpPercentage)} // Cracks widen as HP drops
              fill="none"
              opacity={0.6 + (1 - hpPercentage) * 0.4}
              strokeLinecap="round"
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
            <Svg width={WALL_WIDTH/2.5} height={WALL_WIDTH/2.5} viewBox={`-${WALL_WIDTH/5} -${WALL_WIDTH/5} ${WALL_WIDTH/2.5} ${WALL_WIDTH/2.5}`}>
                 <Path d={chunkPaths[index]} fill={baseColor} stroke={crackColor} strokeWidth="1.5"/>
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    backgroundColor: 'transparent',
    borderRadius: 1, // Concrete is sharp
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
  },
});