// apps/wallBreaker/app/components/walls/QuantumMatricesWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, RadialGradient, Stop, Text as SvgText, Filter, feGaussianBlur, feColorMatrix } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
  withRepeat,
  withSequence,
} from 'react-native-reanimated';

interface WallProps { /* same as before */
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const GRID_SIZE = 20;
const NUM_DESTRUCTION_BLOCKS = 25; // Matrix breaks into glitched blocks

export const QuantumMatricesWall: React.FC<WallProps> = ({
  currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);
  const glitchFactor = useSharedValue(0); // For data corruption effect
  const scanLinePosition = useSharedValue(0);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_BLOCKS).fill(null).map(() => ({
      opacity: useSharedValue(0), x: useSharedValue(0), y: useSharedValue(0),
      width: useSharedValue(GRID_SIZE), height: useSharedValue(GRID_SIZE),
      glitchOffset: useSharedValue(0),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => { /* scanline and glitch */
    scanLinePosition.value = withRepeat(withTiming(WALL_HEIGHT + GRID_SIZE, { duration: 2000, easing: Easing.linear }), -1, false);
    glitchFactor.value = withRepeat(withSequence(
        withTiming(1, {duration: 100 + Math.random()*100}),
        withTiming(0, {duration: 500 + Math.random()*1000})
    ), -1, true);
  }, [scanLinePosition, glitchFactor, wallKey]);

  useEffect(() => { /* reset anims */
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => { p.opacity.value = 0; });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => { /* destruction */
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 300, easing: Easing.ease });
      glitchFactor.value = withTiming(1, {duration: 200});

      pieceAnimations.forEach((piece, index) => {
        const initialX = (index % Math.floor(WALL_WIDTH/GRID_SIZE)) * GRID_SIZE;
        const initialY = Math.floor(index / Math.floor(WALL_WIDTH/GRID_SIZE)) * GRID_SIZE;
        piece.x.value = initialX;
        piece.y.value = initialY;
        piece.opacity.value = withTiming(1, { duration: 100, delay: Math.random() * 150 });
        piece.glitchOffset.value = withTiming((Math.random()-0.5) * GRID_SIZE * 2, {duration: 300+Math.random()*200, easing: Easing.linear});
        // Blocks scatter and fade
        piece.x.value = withTiming(piece.x.value + (Math.random() - 0.5) * WALL_WIDTH * 1.5, { duration: 600 + Math.random() * 300, easing: Easing.out(Easing.quad) });
        piece.y.value = withTiming(piece.y.value + (Math.random() - 0.5) * WALL_HEIGHT * 1.5, { duration: 600 + Math.random() * 300, easing: Easing.out(Easing.quad) });
        piece.opacity.value = withTiming(0, { duration: 250, delay: 400 + Math.random() * 200 });
      });
      const totalAnimationTime = 700 + 250;
      setTimeout(() => runOnJS(onDestructionComplete)(), totalAnimationTime);
    } else { /* reset opacity */
      wallOverallOpacity.value = withTiming(1, {duration: 200}); pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, glitchFactor, pieceAnimations]);

  const mainGradientId = `qmatrix-main-${wallKey}`;
  const glitchColors = ['#FF00FF', '#00FFFF', '#FFFF00', '#FF0000']; // Magenta, Cyan, Yellow, Red

  const gridCells = useMemo(() => {
    const cells: {id:string, x:number, y:number}[] = [];
    for(let r=0; r < WALL_HEIGHT/GRID_SIZE; r++){
        for(let c=0; c < WALL_WIDTH/GRID_SIZE; c++){
            cells.push({id:`cell-${r}-${c}`, x: c*GRID_SIZE, y: r*GRID_SIZE});
        }
    }
    return cells;
  }, [wallKey]);

  const AnimatedRect = Animated.createAnimatedComponent(Rect);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={mainGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={baseColor} />
              <Stop offset="100%" stopColor="#008080" /> {/* Teal for depth */}
            </LinearGradient>
            <Filter id={`glitch-filter-${wallKey}`}>
                <feGaussianBlur in="SourceGraphic" stdDeviation="0.5" result="blurred"/>
                <feColorMatrix in="blurred" type="matrix"
                    values={`1 0 0 0 0
                             0 1 0 0 0
                             0 0 1 0 0
                             0 0 0 ${0.5 + hpPercentage*0.5} 0`} />
            </Filter>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${mainGradientId})`} />
          {/* Grid Cells */}
          {gridCells.map(cell => (
            <AnimatedRect key={cell.id} x={cell.x} y={cell.y} width={GRID_SIZE-1} height={GRID_SIZE-1}
                animatedProps={useAnimatedStyle(()=>({
                    fill: Math.random() < (1-hpPercentage)*0.1 + glitchFactor.value*0.05 // Randomly glitch cells
                           ? glitchColors[Math.floor(Math.random()*glitchColors.length)]
                           : baseColor,
                    opacity: 0.3 + Math.random()*0.3 + hpPercentage*0.4,
                    transform: [{translateX: Math.random() < glitchFactor.value * (1-hpPercentage) * 0.1 ? (Math.random()-0.5)*GRID_SIZE*0.2 : 0}]
                }))}
            />
          ))}
          {/* Scan Line */}
          <AnimatedRect x="0" width={WALL_WIDTH} height="3" fill="rgba(200,255,200,0.3)"
                animatedProps={useAnimatedStyle(()=>({ y: scanLinePosition.value - GRID_SIZE }))}
                filter={`url(#glitch-filter-${wallKey})`}
          />
          {/* Random binary numbers overlay */}
            {Array(15).fill(0).map((_,i)=>(
                <Animated.View key={`bin-${i}`} style={useAnimatedStyle(()=>({position:'absolute', left: Math.random()*WALL_WIDTH*0.9, top:Math.random()*WALL_HEIGHT*0.9, opacity: glitchFactor.value * (Math.random()*0.5+0.2) * hpPercentage}))}>
                    <SvgText fill={glitchColors[i % glitchColors.length]} fontSize="8" fontWeight="bold">
                        {Math.random() > 0.5 ? '1' : '0'}
                    </SvgText>
                </Animated.View>
            ))}
        </Svg>
      </Animated.View>

      {/* Destruction pieces */}
      <Svg width={WALL_WIDTH} height={WALL_HEIGHT} style={StyleSheet.absoluteFill}>
         {pieceAnimations.map((piece, index) => (
            <AnimatedRect
                key={`dpiece-${index}-${wallKey}`}
                width={GRID_SIZE-1} height={GRID_SIZE-1}
                animatedProps={useAnimatedStyle(()=>({
                    x: piece.x.value + piece.glitchOffset.value,
                    y: piece.y.value + piece.glitchOffset.value * (Math.random() > 0.5 ? 1: -1),
                    opacity: piece.opacity.value,
                    fill: glitchColors[index % glitchColors.length]
                }))}
            />
         ))}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative', backgroundColor: '#001010' },
  wallVisualContainer: { shadowColor: '#39FF14', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 12, elevation: 10, backgroundColor: 'transparent', overflow: 'hidden' },
  // No .piece style if using SVG for destruction blocks
});