// apps/wallBreaker/app/components/walls/IronWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, RadialGradient, Stop, Filter, feGaussianBlur } from 'react-native-svg';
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
  baseColor: string; // A dark, slightly reddish grey for iron
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_SLABS = 6; // Iron might break into heavy slabs

export const IronWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);
  const glowIntensity = useSharedValue(0.1); // Base glow

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_SLABS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(0.35),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    // This style will be applied to a blur filter or a glowing overlay
    opacity: glowIntensity.value,
  }));

  // Animate glow intensity based on HP and a pulse
  useEffect(() => {
    const baseGlow = 0.1 + (1 - hpPercentage) * 0.2; // Glow increases as HP drops
    glowIntensity.value = withRepeat(
      withSequence(
        withTiming(baseGlow + 0.1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(baseGlow, { duration: 700, easing: Easing.inOut(Easing.ease) })
      ), -1, true
    );
  }, [hpPercentage, glowIntensity, wallKey]);


  useEffect(() => {
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => {
      p.opacity.value = 0;
      p.translateX.value = WALL_WIDTH / 2;
      p.translateY.value = WALL_HEIGHT / 2;
      p.rotate.value = 0;
      p.scale.value = 0.35;
    });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      // Wall becomes very bright before shattering
      glowIntensity.value = withTiming(0.8, { duration: 200, easing: Easing.ease });
      wallOverallOpacity.value = withTiming(0, { duration: 400, delay:100, easing: Easing.ease });


      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 200, delay: 100 + index * 60 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 1.1, {
          duration: 800 + Math.random() * 300, easing: Easing.out(Easing.exp),
        });
        piece.translateY.value = withTiming(WALL_HEIGHT * 0.4 + Math.random() * WALL_HEIGHT * 0.7, {
          duration: 900 + Math.random() * 300, easing: Easing.bezier(0.6, 0, 0.7, 0.8),
        });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 90, { // Heavy slabs, less rotation
          duration: 1000 + Math.random() * 300, easing: Easing.linear,
        });
        piece.scale.value = withTiming(1 + Math.random() * 0.1, {
          duration: 700 + Math.random() * 200, easing: Easing.out(Easing.sin),
        });
        piece.opacity.value = withTiming(0, { duration: 400, delay: 700 + Math.random() * 200 });
      });

      const totalAnimationTime = 1200 + 400;
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 200 });
      // Glow returns to HP-dependent pulsing via its own useEffect
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, glowIntensity, pieceAnimations]);

  const mainGradientId = `iron-main-${wallKey}`;
  const glowGradientId = `iron-glow-${wallKey}`;
  const crackColorDark = '#202020';
  const rustColor = '#B87333'; // Color for rust spots or heated areas

  // Cracks that might show heated/rusted interiors
  const heatCracks = useMemo(() => {
    const paths: string[] = [];
    const numCracks = Math.floor((1 - hpPercentage) * 5);
    for (let i = 0; i < numCracks; i++) {
      const x1 = WALL_WIDTH * 0.1 + Math.random() * WALL_WIDTH * 0.8;
      const y1 = WALL_HEIGHT * 0.1 + Math.random() * WALL_HEIGHT * 0.8;
      const x2 = x1 + (Math.random() - 0.5) * (WALL_WIDTH / 2.5);
      const y2 = y1 + (Math.random() - 0.5) * (WALL_HEIGHT / 2.5);
      paths.push(`M${x1},${y1} L${x2},${y2}`);
    }
    return paths;
  }, [hpPercentage, wallKey]);

  const slabPaths = useMemo(() => Array(NUM_DESTRUCTION_SLABS).fill(null).map(() => {
    const w = WALL_WIDTH / 2.5 + Math.random() * (WALL_WIDTH / 10);
    const h = WALL_HEIGHT / 3.5 + Math.random() * (WALL_HEIGHT / 10);
    // Irregular, heavy slab shapes
    return `M0,0 L${w},${h*0.1*Math.random()} L${w*(0.9+Math.random()*0.1)},${h} L${w*0.1*Math.random()},${h*(0.9+Math.random()*0.1)} Z`;
  }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={mainGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#5A5A5A" /> {/* Darker Iron */}
              <Stop offset="50%" stopColor={baseColor} />
              <Stop offset="100%" stopColor="#404040" /> {/* Even Darker Iron */}
            </LinearGradient>
            <RadialGradient id={glowGradientId} cx="50%" cy="50%" r="60%">
                <Stop offset="0%" stopColor={rustColor} stopOpacity="0.8" />
                <Stop offset="70%" stopColor={rustColor} stopOpacity="0.2" />
                <Stop offset="100%" stopColor={rustColor} stopOpacity="0" />
            </RadialGradient>
             <Filter id={`blur-${wallKey}`}>
                <feGaussianBlur in="SourceGraphic" stdDeviation="3" />
            </Filter>
          </Defs>

          {/* Base Iron */}
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${mainGradientId})`} />

          {/* Heat Cracks / Rust Spots */}
          {heatCracks.map((d, index) => (
            <Path key={`hcrack-${index}-${wallKey}`} d={d} stroke={rustColor}
                  strokeWidth={2 + Math.random() * 3 * (1-hpPercentage)} fill="none"
                  opacity={0.4 + (1-hpPercentage)*0.5} strokeLinecap="round" />
          ))}
            {Array(Math.floor((1-hpPercentage)*6)).fill(0).map((_,i) => (
                <Circle key={`rust-${i}-${wallKey}`}
                    cx={Math.random()*WALL_WIDTH} cy={Math.random()*WALL_HEIGHT}
                    r={5 + Math.random()*10 * (1-hpPercentage)}
                    fill={rustColor} opacity={0.1 + (1-hpPercentage)*0.2}
                />
            ))}

            {/* Inner Glow Overlay - applied to a blurred copy or separate element */}
            <AnimatedRect x="-10" y="-10" width={WALL_WIDTH+20} height={WALL_HEIGHT+20}
                   fill={`url(#${glowGradientId})`}
                   animatedProps={animatedGlowStyle}
                   filter={`url(#blur-${wallKey})`}
            />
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
            <Svg width={WALL_WIDTH/2} height={WALL_HEIGHT/3} viewBox={`0 0 ${WALL_WIDTH/2.5} ${WALL_HEIGHT/3.5}`}>
                 <Path d={slabPaths[index]} fill={`url(#${mainGradientId})`} stroke={crackColorDark} strokeWidth="1.2"/>
            </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const AnimatedRect = Animated.createAnimatedComponent(Rect);

const styles = StyleSheet.create({
  wallWrapper: {
    width: WALL_WIDTH,
    height: WALL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wallVisualContainer: {
    shadowColor: '#FF8C00', // Orange/Red glow for iron
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4, // Base shadow opacity
    shadowRadius: 8,    // Base shadow radius
    elevation: 7,
    backgroundColor: 'transparent',
    borderRadius: 3,
    overflow: 'visible', // Allow glow to spill
  },
  piece: {
    position: 'absolute',
  },
});