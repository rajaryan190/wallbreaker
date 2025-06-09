// apps/wallBreaker/app/components/walls/PlywoodSheetsWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Line } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

interface WallProps { /* same as before */
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_LAYERS = 5; // Plywood layers
const NUM_DESTRUCTION_SPLINTERS = 12;

export const PlywoodSheetsWall: React.FC<WallProps> = ({
  currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_SPLINTERS).fill(null).map(() => ({
      opacity: useSharedValue(0), translateX: useSharedValue(WALL_WIDTH / 2), translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0), scale: useSharedValue(0.2),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => { /* reset animations */
    wallOverallOpacity.value = 1; pieceAnimations.forEach(p => { p.opacity.value = 0; p.translateX.value = WALL_WIDTH/2; p.translateY.value = WALL_HEIGHT/2; p.rotate.value = 0; p.scale.value = 0.2; });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => { /* destruction */
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 300, easing: Easing.ease });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 100, delay: index * 20 });
        piece.translateX.value = withTiming(WALL_WIDTH/2 + (Math.random() - 0.5) * WALL_WIDTH * 2.2, { duration: 500 + Math.random() * 200, easing: Easing.out(Easing.quad) });
        piece.translateY.value = withTiming(WALL_HEIGHT/2 + (Math.random() - 0.5) * WALL_HEIGHT * 2.2, { duration: 500 + Math.random() * 200, easing: Easing.out(Easing.quad) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 540, { duration: 600 + Math.random() * 200, easing: Easing.linear });
        piece.scale.value = withTiming(1 + Math.random() * 0.5, { duration: 300 + Math.random() * 150, easing: Easing.out(Easing.exp) });
        piece.opacity.value = withTiming(0, { duration: 250, delay: 400 + Math.random() * 150 });
      });
      const totalAnimationTime = 600 + 250;
      setTimeout(() => runOnJS(onDestructionComplete)(), totalAnimationTime);
    } else { /* reset opacity */
      wallOverallOpacity.value = withTiming(1, {duration: 200}); pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const grainColors = [ '#D2B48C', '#C19A6B', '#A0522D' ]; // Tan, LightBrown, Brown for grains

  const layers = useMemo(() => {
    const layerData: {id: string, y: number, height: number, grainAngle: number, grainColor: string}[] = [];
    const layerHeight = WALL_HEIGHT / NUM_LAYERS;
    for(let i=0; i < NUM_LAYERS; i++){
        layerData.push({
            id: `layer-${i}`, y: i * layerHeight, height: layerHeight,
            grainAngle: (i % 2 === 0) ? 0 : 90, // Alternating grain
            grainColor: grainColors[i % grainColors.length]
        });
    }
    return layerData;
  }, [wallKey]);

  // Splinter shapes for destruction
  const splinterPaths = useMemo(() => Array(NUM_DESTRUCTION_SPLINTERS).fill(null).map(() => {
    const length = WALL_WIDTH/5 + Math.random()*(WALL_WIDTH/8);
    const width = 3 + Math.random()*5;
    return `M0,0 L${length},${(Math.random()-0.5)*width} L${length*0.9},${width} L${Math.random()*length*0.2},${width*0.8} Z`;
  }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          {layers.map(layer => (
            <Rect key={layer.id} x="0" y={layer.y} width={WALL_WIDTH} height={layer.height + 0.5} fill={baseColor}>
              {/* Simple grain lines per layer */}
              {Array(10).fill(0).map((_, idx) => (
                <Line
                  key={`grain-${layer.id}-${idx}`}
                  x1={layer.grainAngle === 0 ? 0 : (idx * (WALL_WIDTH/9))}
                  y1={layer.grainAngle === 0 ? (layer.y + idx * (layer.height/9)) : layer.y}
                  x2={layer.grainAngle === 0 ? WALL_WIDTH : (idx * (WALL_WIDTH/9))}
                  y2={layer.grainAngle === 0 ? (layer.y + idx * (layer.height/9)) : (layer.y + layer.height)}
                  stroke={layer.grainColor}
                  strokeWidth={0.5 + Math.random()*0.5}
                  opacity={0.2 + Math.random()*0.1 * hpPercentage}
                />
              ))}
            </Rect>
          ))}
          {/* Damage overlay - peeling layers or deeper cracks */}
           {Array(Math.floor((1-hpPercentage)*NUM_LAYERS)).fill(0).map((_,i)=>(
             <Path key={`peel-${i}`}
                d={`M${Math.random()*WALL_WIDTH*0.2} ${i * (WALL_HEIGHT/NUM_LAYERS)} C ${WALL_WIDTH*0.5} ${i * (WALL_HEIGHT/NUM_LAYERS) + WALL_HEIGHT/(NUM_LAYERS*2)} ${WALL_WIDTH*0.7} ${i * (WALL_HEIGHT/NUM_LAYERS) + WALL_HEIGHT/(NUM_LAYERS*1.5)} ${WALL_WIDTH} ${(i+0.5) * (WALL_HEIGHT/NUM_LAYERS)}`}
                fill="none" stroke={grainColors[(i+1)%grainColors.length]} strokeWidth={3*(1-hpPercentage)} opacity={0.4*(1-hpPercentage)}
             />
           ))}
        </Svg>
      </Animated.View>

      {pieceAnimations.map((anim, index) => (
        <Animated.View key={`piece-${index}-${wallKey}`} style={[styles.piece, useAnimatedStyle(() => ({ opacity: anim.opacity.value, transform: [{ translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { rotate: `${anim.rotate.value}deg` }, { scale: anim.scale.value } ] })) ]}>
          <Svg width={WALL_WIDTH/4} height={WALL_HEIGHT/15} viewBox={`0 0 ${WALL_WIDTH/5} ${WALL_HEIGHT/20}`}>
            <Path d={splinterPaths[index]} fill={grainColors[index % grainColors.length]}/>
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({ /* same as CorkBoardsWall for now */
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3, elevation: 3, backgroundColor: 'transparent', borderRadius: 2, overflow: 'hidden' },
  piece: { position: 'absolute' },
});