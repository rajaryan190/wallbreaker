// apps/wallBreaker/app/components/walls/ObsidianWall.tsx
import React, { useMemo, useEffect, useRef } from 'react'; // Added useRef
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, RadialGradient, Stop, Polygon } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming, Easing, runOnJS, withRepeat, withSequence,
} from 'react-native-reanimated';

interface WallProps {
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280; const WALL_HEIGHT = 400; const NUM_DESTRUCTION_SHARDS = 15;

interface FractureLine { id: string; path: string; opacity: number; }

const generateFractures = (hpPercentage: number): FractureLine[] => {
  const fractures: FractureLine[] = []; const numFractures = Math.max(0, Math.floor((1 - hpPercentage) * 10) - 1);
  for (let i = 0; i < numFractures; i++) { const x1 = Math.random() * WALL_WIDTH; const y1 = Math.random() * WALL_HEIGHT; const p1x = x1 + (Math.random() - 0.5) * 80; const p1y = y1 + (Math.random() - 0.5) * 80; const p2x = p1x + (Math.random() - 0.5) * 60; const p2y = p1y + (Math.random() - 0.5) * 60; const p3x = p2x + (Math.random() - 0.5) * 40; const p3y = p2y + (Math.random() - 0.5) * 40; fractures.push({ id: `obsidian-fracture-${i}`, path: `M${x1},${y1} L${p1x},${p1y} L${p2x},${p2y} L${p3x},${p3y}`, opacity: 0.5 + Math.random() * 0.4 }); }
  return fractures;
};

export const ObsidianWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const fracturesToRender = useMemo(() => generateFractures(hpPercentage), [hpPercentage]);
  const glowIntensity = useSharedValue(0.3);
  const wallOverallOpacity = useSharedValue(1);

  // CORRECTED: Initialize pieceAnimations using useRef
  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      scale: useSharedValue(0.1),
      rotate: useSharedValue(0),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current; // Get the stable array of shared values

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  const animatedGlowStopStyle = useAnimatedStyle(() => ({
    stopOpacity: glowIntensity.value * 0.7 + 0.1
  }));

  useEffect(() => {
    const pulseStrength = 0.3 + (1 - hpPercentage) * 0.4;
    glowIntensity.value = withRepeat(withSequence(withTiming(pulseStrength, { duration: 800 + hpPercentage * 700, easing: Easing.inOut(Easing.ease) }), withTiming(0.2, { duration: 800 + hpPercentage * 700, easing: Easing.inOut(Easing.ease) })), -1, true );
  }, [hpPercentage, glowIntensity, wallKey]);

  useEffect(() => {
    wallOverallOpacity.value = 1;
    // Reset logic for pieces
    pieceAnimations.forEach(p => {
        p.opacity.value = 0;
        p.translateX.value = WALL_WIDTH / 2;
        p.translateY.value = WALL_HEIGHT / 2;
        p.scale.value = 0.1;
        p.rotate.value = 0;
    });
  },[wallKey, wallOverallOpacity, pieceAnimations]); // pieceAnimations is now stable due to useRef

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 250, easing: Easing.ease });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 80, delay: index * 20 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 3, { duration: 500 + Math.random() * 200, easing: Easing.out(Easing.poly(4)) });
        piece.translateY.value = withTiming((Math.random() - 0.5) * WALL_HEIGHT * 3, { duration: 500 + Math.random() * 200, easing: Easing.out(Easing.poly(4)) });
        piece.scale.value = withTiming(1 + Math.random() * 0.3, { duration: 400 + Math.random() * 150, easing: Easing.out(Easing.exp) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 1080, { duration: 600 + Math.random() * 150, easing: Easing.linear });
        piece.opacity.value = withTiming(0, { duration: 200, delay: 400 + Math.random() * 150 });
      });
      const totalAnimationTime = 700 + 200;
      setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, {duration: 200});
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]); // pieceAnimations is stable

  const gradientId = `obsidianGradient-${wallKey}`;
  const fractureColor = '#FFA500';
  const fixedDarkerBase = '#050508';
  const fixedLighterBaseEdge = '#101015';

  const shardPaths = useMemo(() => Array(NUM_DESTRUCTION_SHARDS).fill(null).map(() => { const pieceSize = WALL_WIDTH / 6 + Math.random() * (WALL_WIDTH / 12); const type = Math.random(); if (type < 0.5) { return `M0,0 L${(Math.random()-0.5)*pieceSize*2},${(Math.random()-0.5)*pieceSize*2} L${(Math.random()-0.5)*pieceSize*2},${(Math.random()-0.5)*pieceSize*2} Z`; } else { return `M0,0 L${(Math.random()-0.5)*pieceSize*1.5},${(Math.random()-0.5)*pieceSize*1.5} L${(Math.random()-0.5)*pieceSize*2},${(Math.random()-0.5)*pieceSize*2} L${(Math.random()-0.5)*pieceSize*1.5},${(Math.random()-0.5)*pieceSize*1.5} Z`; } }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[ styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <RadialGradient id={gradientId} cx="50%" cy="50%" r="60%" fx="50%" fy="50%">
              <Stop offset="0%" stopColor={baseColor} stopOpacity="0.3" />
              <AnimatedStop offset="40%" stopColor={baseColor} animatedProps={animatedGlowStopStyle}/>
              <Stop offset="70%" stopColor={baseColor} stopOpacity="0.7" />
              <Stop offset="100%" stopColor={fixedLighterBaseEdge} stopOpacity="1" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          {Array(5).fill(0).map((_, i) => ( <Path key={`streak-${i}-${wallKey}`} d={`M${Math.random()*WALL_WIDTH},0 C${Math.random()*WALL_WIDTH},${WALL_HEIGHT/3} ${Math.random()*WALL_WIDTH},${WALL_HEIGHT*2/3} ${Math.random()*WALL_WIDTH},${WALL_HEIGHT}`} stroke={'#1A1A20'} strokeWidth={Math.random()*1 + 0.5} opacity={0.1 + Math.random()*0.1} fill="none"/> ))}
          {fracturesToRender.map(fracture => ( <Path key={fracture.id} d={fracture.path} stroke={fractureColor} strokeWidth={0.5 + Math.random() * 1} opacity={fracture.opacity * (glowIntensity.value + 0.3)} fill="none" strokeLinecap="round" shadowColor={fractureColor} shadowOpacity={0.7} shadowRadius={3} /> ))}
        </Svg>
      </Animated.View>
      {/* The rendering part is now correct because pieceAnimations holds stable shared values */}
      {pieceAnimations.map((anim, index) => (
        <Animated.View
          key={`piece-${index}-${wallKey}`}
          style={[
            styles.piece,
            useAnimatedStyle(() => ({ // This useAnimatedStyle is fine here
              opacity: anim.opacity.value,
              transform: [
                { translateX: anim.translateX.value },
                { translateY: anim.translateY.value },
                { scale: anim.scale.value },
                { rotate: `${anim.rotate.value}deg` }
              ]
            }))
          ]}
        >
             <Svg width={WALL_WIDTH/5} height={WALL_WIDTH/5} viewBox={`-${WALL_WIDTH/10} -${WALL_WIDTH/10} ${WALL_WIDTH/5} ${WALL_WIDTH/5}`}>
                 <Path d={shardPaths[index]} fill={baseColor} stroke={fractureColor} strokeWidth="0.5"/>
            </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const AnimatedStop = Animated.createAnimatedComponent(Stop); // Keep this if used
const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#FF4500', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 9, backgroundColor: 'transparent', borderRadius: 6, overflow: 'hidden' },
  piece: { position: 'absolute' },
});