// apps/wallBreaker/app/components/walls/DrywallPanelsWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Line, Circle } from 'react-native-svg';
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
const PANEL_ROWS = 3;
const PANEL_COLS = 2;
const NUM_DUST_PARTICLES = 30; // For crumbling effect

export const DrywallPanelsWall: React.FC<WallProps> = ({
  currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);

  const pieceAnimRefs = useRef( // These will be dust particles
    Array(NUM_DUST_PARTICLES).fill(null).map(() => ({
      opacity: useSharedValue(0), cx: useSharedValue(0), cy: useSharedValue(0),
      scale: useSharedValue(0.1 + Math.random() * 0.3),
    }))
  );
  const dustParticles = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => { /* reset anims */
    wallOverallOpacity.value = 1; dustParticles.forEach(p => { p.opacity.value = 0; });
  }, [wallKey, wallOverallOpacity, dustParticles]);

  useEffect(() => { /* destruction */
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 400, easing: Easing.ease }); // Wall fades as it crumbles
      dustParticles.forEach((particle, index) => {
        particle.cx.value = WALL_WIDTH * (0.2 + Math.random() * 0.6); // Start near center
        particle.cy.value = WALL_HEIGHT * (0.2 + Math.random() * 0.6);
        particle.opacity.value = withTiming(0.7, { duration: 100, delay: Math.random() * 200 });
        // Particles drift and fade
        particle.cx.value = withTiming(particle.cx.value + (Math.random() - 0.5) * WALL_WIDTH * 0.8, { duration: 700 + Math.random() * 300, easing: Easing.out(Easing.quad) });
        particle.cy.value = withTiming(particle.cy.value + (Math.random() - 0.5) * WALL_HEIGHT * 0.8, { duration: 700 + Math.random() * 300, easing: Easing.out(Easing.quad) });
        particle.scale.value = withTiming(0.8 + Math.random() * 0.5, { duration: 600 + Math.random()*200 });
        particle.opacity.value = withTiming(0, { duration: 300, delay: 500 + Math.random() * 200 });
      });
      const totalAnimationTime = 800 + 300;
      setTimeout(() => runOnJS(onDestructionComplete)(), totalAnimationTime);
    } else { /* reset opacity */
      wallOverallOpacity.value = withTiming(1, {duration: 200}); dustParticles.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, dustParticles]);

  const panelWidth = WALL_WIDTH / PANEL_COLS;
  const panelHeight = WALL_HEIGHT / PANEL_ROWS;
  const seamColor = '#D3D3D3'; // LightGray for seams
  const crackColor = '#A9A9A9'; // DarkGray for cracks

  const cracks = useMemo(() => {
    const crackPaths: string[] = [];
    const numCracks = Math.floor((1-hpPercentage) * 10);
    for(let i=0; i<numCracks; i++){
        const x1=Math.random()*WALL_WIDTH; const y1=Math.random()*WALL_HEIGHT;
        const x2=x1+(Math.random()-0.5)*(WALL_WIDTH/3); const y2=y1+(Math.random()-0.5)*(WALL_HEIGHT/3);
        crackPaths.push(`M${x1},${y1} L${x2},${y2}`);
    }
    return crackPaths;
  },[hpPercentage]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Rect x="0" y="0" width="100%" height="100%" fill={baseColor} />
          {/* Panel Seams */}
          {Array(PANEL_ROWS - 1).fill(0).map((_, r) => (
            <Line key={`hr-${r}`} x1="0" y1={(r + 1) * panelHeight} x2={WALL_WIDTH} y2={(r + 1) * panelHeight} stroke={seamColor} strokeWidth="1" opacity={0.5}/>
          ))}
          {Array(PANEL_COLS - 1).fill(0).map((_, c) => (
            <Line key={`vc-${c}`} x1={(c + 1) * panelWidth} y1="0" x2={(c + 1) * panelWidth} y2={WALL_HEIGHT} stroke={seamColor} strokeWidth="1" opacity={0.5}/>
          ))}
          {/* Cracks */}
          {cracks.map((d,i) => (
            <Path key={`crack-${i}`} d={d} stroke={crackColor} strokeWidth={0.5 + Math.random()*1.5 * (1-hpPercentage)} opacity={0.3 + (1-hpPercentage)*0.4} fill="none"/>
          ))}
        </Svg>
      </Animated.View>

      {/* Dust Particles */}
      <Svg width={WALL_WIDTH} height={WALL_HEIGHT} style={StyleSheet.absoluteFill}>
        {dustParticles.map((particle, index) => (
          <AnimatedCircle
            key={`dust-${index}-${wallKey}`}
            fill={baseColor} // Dust is same color as wall
            animatedProps={useAnimatedStyle(() => ({
              cx: particle.cx.value,
              cy: particle.cy.value,
              r: particle.scale.value * 5, // Base radius for dust particles
              opacity: particle.opacity.value,
            }))}
          />
        ))}
      </Svg>
    </View>
  );
};
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const styles = StyleSheet.create({ /* Similar to CorkBoardsWall */
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 1, elevation: 1, backgroundColor: 'transparent', overflow: 'hidden' },
  // No .piece style needed if dust is SVG within the Svg container
});