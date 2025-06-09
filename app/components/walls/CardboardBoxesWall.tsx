// apps/wallBreaker/app/components/walls/CardboardBoxesWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, Pattern, Line } from 'react-native-svg';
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
  baseColor: string;
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_PIECES = 5;

// Corrected export name
export const CardboardBoxesWall: React.FC<WallProps> = ({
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
    Array(NUM_DESTRUCTION_PIECES).fill(null).map(() => ({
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
      wallOverallOpacity.value = withTiming(0, { duration: 200, easing: Easing.ease });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 100, delay: index * 30 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 1.5, {
          duration: 500 + Math.random() * 200,
          easing: Easing.out(Easing.cubic),
        });
        piece.translateY.value = withTiming(WALL_HEIGHT * 0.4 + Math.random() * WALL_HEIGHT * 0.8, {
          duration: 600 + Math.random() * 200,
          easing: Easing.bezier(0.3, 0.1, 0.25, 1),
        });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 180, {
          duration: 600 + Math.random() * 200,
          easing: Easing.linear,
        });
        piece.scale.value = withTiming(1, {
          duration: 300 + Math.random() * 150,
          easing: Easing.out(Easing.back(0.5)),
        });
        piece.opacity.value = withTiming(0, { duration: 200, delay: 400 + Math.random() * 150 });
      });
      const totalAnimationTime = 700 + 200;
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 200 });
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const corrugationPatternId = `corrugation-${wallKey}`;
  const corrugationColor = '#A98A6A';
  const crackColor = '#654321';

  const crackPaths = useMemo(() => {
    const paths: string[] = [];
    const numCracks = Math.floor((1 - hpPercentage) * 5);
    for (let i = 0; i < numCracks; i++) {
      const x1 = Math.random() * WALL_WIDTH;
      const y1 = Math.random() * WALL_HEIGHT;
      const x2 = x1 + (Math.random() - 0.5) * (WALL_WIDTH / 3);
      const y2 = y1 + (Math.random() - 0.5) * (WALL_HEIGHT / 3);
      paths.push(`M${x1},${y1} L${x2},${y2}`);
    }
    return paths;
  }, [hpPercentage]);

  const piecePaths = useMemo(() => Array(NUM_DESTRUCTION_PIECES).fill(null).map(() => {
      const w = WALL_WIDTH / 3 + Math.random() * (WALL_WIDTH/8);
      const h = WALL_HEIGHT / 4 + Math.random() * (WALL_HEIGHT/8);
      return `M0,0 L${w},${Math.random()*h*0.1} L${w - Math.random()*w*0.2},${h} L${Math.random()*w*0.2},${h - Math.random()*h*0.1} Z`;
  }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <Pattern id={corrugationPatternId} patternUnits="userSpaceOnUse" width="10" height="10">
              <Rect width="10" height="10" fill={baseColor} />
              <Line x1="0" y1="5" x2="10" y2="5" stroke={corrugationColor} strokeWidth="0.5" opacity="0.5"/>
            </Pattern>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${corrugationPatternId})`} />
          {crackPaths.map((d, index) => (
            <Path key={`crack-${index}-${wallKey}`} d={d} stroke={crackColor} strokeWidth={1 + Math.random() * 1.5} fill="none" opacity={0.7} strokeLinecap="round"/>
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
            <Svg width={WALL_WIDTH/2.5} height={WALL_HEIGHT/3.5} viewBox={`0 0 ${WALL_WIDTH/3} ${WALL_HEIGHT/4}`}>
                 <Path d={piecePaths[index]} fill={baseColor} stroke="#8B4513" strokeWidth="1"/>
            </Svg>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 2, elevation: 2, backgroundColor: 'transparent', borderRadius: 2, overflow: 'hidden' },
  piece: { position: 'absolute' },
});