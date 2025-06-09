// apps/wallBreaker/app/components/walls/TemporalBarriersWall.tsx
// This will be very similar to the TemporalWall.tsx previously generated.
// Ensure the class name and export match "TemporalBarriersWall"

import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, RadialGradient, Stop, Circle, Ellipse } from 'react-native-svg';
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
const NUM_DESTRUCTION_RIPPLES = 10; // Ripples for temporal distortion

export const TemporalBarriersWall: React.FC<WallProps> = ({
  currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);
  const pulseProgress = useSharedValue(0);
  const timeWarpFactor = useSharedValue(0); // For clock hands or warp effect

  const pieceAnimRefs = useRef( /* Ripples */
    Array(NUM_DESTRUCTION_RIPPLES).fill(null).map(() => ({
      opacity: useSharedValue(0), radius: useSharedValue(0), strokeWidth: useSharedValue(5), colorShift: useSharedValue(0),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => { /* pulse animation */
    pulseProgress.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }), -1, true );
  }, [pulseProgress, wallKey]);

  useEffect(() => { /* reset anims */
    wallOverallOpacity.value = 1; timeWarpFactor.value = 0; pieceAnimations.forEach(p => {p.opacity.value=0; p.radius.value=0; p.strokeWidth.value=5; p.colorShift.value=0;});
  }, [wallKey, wallOverallOpacity, timeWarpFactor, pieceAnimations]);

  useEffect(() => { /* destruction */
    if (isDestroying) {
      timeWarpFactor.value = withTiming(1, { duration: 600, easing: Easing.bezier(0.65, 0, 0.35, 1) });
      wallOverallOpacity.value = withTiming(0, { duration: 700, easing: Easing.ease });
      pulseProgress.value = withTiming(0, {duration: 200});

      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withSequence(withTiming(0.8, { duration: 100, delay: index * 50 + Math.random()*100 }), withTiming(0, {duration: 400 + Math.random()*200, delay: 200}));
        piece.radius.value = withTiming(WALL_WIDTH * 1.2, { duration: 600 + Math.random()*300, delay: index * 50, easing: Easing.out(Easing.exp) });
        piece.strokeWidth.value = withTiming(0.5, { duration: 500 + Math.random()*200, delay: index*50 + 100, easing: Easing.linear });
        piece.colorShift.value = withTiming(1, {duration: 700, delay: index*50});
      });
      const totalAnimationTime = 800 + 400;
      setTimeout(() => runOnJS(onDestructionComplete)(), totalAnimationTime);
    } else { /* reset opacity */
      wallOverallOpacity.value = withTiming(1, {duration: 200}); timeWarpFactor.value = withTiming(0, {duration:200}); pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pulseProgress, timeWarpFactor, pieceAnimations]);

  const mainGradientId = `temporalbarrier-main-${wallKey}`;
  const shieldColor1 = '#00CED1'; const shieldColor2 = '#48D1CC';
  const rippleColors = ['#AFEEEE', '#7FFFD4', '#40E0D0'];
  const clockHandColor = 'rgba(200, 220, 255, 0.5)';

  const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
  const AnimatedCircle = Animated.createAnimatedComponent(Circle);
  const AnimatedLine = Animated.createAnimatedComponent(Path); // Using Path for Line to animate rotation origin

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle,
        useAnimatedStyle(()=>({ transform: [{scale: 1 - timeWarpFactor.value * 0.2 * (1-hpPercentage)}, {rotate: `${timeWarpFactor.value * (Math.random()-0.5) * 15 * (1-hpPercentage)}deg`}] }))
      ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <RadialGradient id={mainGradientId} cx="50%" cy="50%" r="70%">
              <Stop offset="0%" stopColor={baseColor} stopOpacity="0.8" />
              <Stop offset="100%" stopColor={'#1A222A'} stopOpacity="0.9" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${mainGradientId})`} rx="5" ry="5"/>
          {/* Pulsing Shield Layers (retained from previous TemporalWall) */}
          <AnimatedEllipse cx={WALL_WIDTH/2} cy={WALL_HEIGHT/2} stroke={shieldColor1} fill="none" strokeWidth="1.5" animatedProps={useAnimatedStyle(() => ({ rx: WALL_WIDTH*0.4*(0.8+pulseProgress.value*0.2), ry: WALL_HEIGHT*0.45*(0.8+pulseProgress.value*0.2), opacity: 0.3+pulseProgress.value*0.4 }))}/>
          <AnimatedEllipse cx={WALL_WIDTH/2} cy={WALL_HEIGHT/2} stroke={shieldColor2} fill="none" strokeWidth="1" animatedProps={useAnimatedStyle(() => ({ rx: WALL_WIDTH*0.3*(0.7+pulseProgress.value*0.3), ry: WALL_HEIGHT*0.35*(0.7+pulseProgress.value*0.3), opacity: 0.2+pulseProgress.value*0.3, transform:[{rotate:`${pulseProgress.value*15}deg`}] }))}/>
          {/* Animated Clock Hands */}
          <AnimatedLine stroke={clockHandColor} strokeWidth="3" strokeLinecap="round"
            animatedProps={useAnimatedStyle(()=>({
                d: `M${WALL_WIDTH/2},${WALL_HEIGHT/2} L${WALL_WIDTH/2},${WALL_HEIGHT/2 - WALL_HEIGHT*0.3}`,
                transform: `rotate(${timeWarpFactor.value * 360 * 2 + pulseProgress.value * 360} ${WALL_WIDTH/2} ${WALL_HEIGHT/2})` // Faster minute hand
            }))}
          />
           <AnimatedLine stroke={clockHandColor} strokeWidth="5" strokeLinecap="round"
            animatedProps={useAnimatedStyle(()=>({
                d: `M${WALL_WIDTH/2},${WALL_HEIGHT/2} L${WALL_WIDTH/2},${WALL_HEIGHT/2 - WALL_HEIGHT*0.2}`,
                transform: `rotate(${timeWarpFactor.value * 30 + pulseProgress.value * 30} ${WALL_WIDTH/2} ${WALL_HEIGHT/2})` // Slower hour hand
            }))}
          />
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim, index) => (
        <AnimatedCircle key={`ripple-${index}-${wallKey}`} cx={WALL_WIDTH/2} cy={WALL_HEIGHT/2} fill="none"
          animatedProps={useAnimatedStyle(() => ({ r: anim.radius.value, strokeWidth: anim.strokeWidth.value, opacity: anim.opacity.value, stroke: interpolateColor(anim.colorShift.value, [0,1], [rippleColors[index%rippleColors.length], '#FFFFFF']) }))}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({ /* Same as previous TemporalWall */
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative', backgroundColor: '#050510' },
  wallVisualContainer: { shadowColor: '#87CEEB', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 11, elevation: 12, backgroundColor: 'transparent', borderRadius: 5, overflow: 'hidden' },
});