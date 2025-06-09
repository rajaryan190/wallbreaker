// apps/wallBreaker/app/components/walls/MetalWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Ellipse } from 'react-native-svg';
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
  baseColor: string; // Silvery color
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_PLATES = 9; // Metal might bend or tear into plates

export const MetalWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);
  const sheenPosition = useSharedValue(0); // For metallic sheen

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_PLATES).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(0.25),
      skewX: useSharedValue(0), // For bent metal effect
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  // Animate sheen
  useEffect(() => {
    sheenPosition.value = withRepeat(
      withTiming(1, { duration: 2500, easing: Easing.linear }), -1, false
    );
  }, [sheenPosition, wallKey]);

  useEffect(() => {
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => {
      p.opacity.value = 0;
      p.translateX.value = WALL_WIDTH / 2;
      p.translateY.value = WALL_HEIGHT / 2;
      p.rotate.value = 0;
      p.scale.value = 0.25;
      p.skewX.value = 0;
    });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 300, easing: Easing.ease });

      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 150, delay: index * 35 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 2.2, {
          duration: 650 + Math.random() * 250, easing: Easing.out(Easing.quad),
        });
        piece.translateY.value = withTiming((Math.random() - 0.5) * WALL_HEIGHT * 2, {
          duration: 650 + Math.random() * 250, easing: Easing.out(Easing.quad),
        });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 540, {
          duration: 750 + Math.random() * 200, easing: Easing.linear,
        });
        piece.scale.value = withTiming(0.9 + Math.random() * 0.3, {
          duration: 500 + Math.random() * 200, easing: Easing.out(Easing.elastic(0.9)),
        });
        piece.skewX.value = withTiming((Math.random() - 0.5) * 30, { // Add skew for bent effect
            duration: 600, easing: Easing.elastic(1)
        });
        piece.opacity.value = withTiming(0, { duration: 300, delay: 550 + Math.random() * 200 });
      });

      // TODO: Add a brief spark particle effect if possible, or a flash
      const totalAnimationTime = 800 + 300;
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 200 });
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const mainGradientId = `metal-main-${wallKey}`;
  const sheenGradientId = `metal-sheen-${wallKey}`;
  const scratchColor = '#A0A0A0'; // Darker grey for scratches
  const dentColor = '#707070';   // Even darker for dents

  // Dents and Scratches based on HP
  const imperfections = useMemo(() => {
    const items: {type: 'dent' | 'scratch', data: any}[] = [];
    const numDents = Math.floor((1 - hpPercentage) * 8);
    const numScratches = Math.floor((1 - hpPercentage) * 12);

    for(let i=0; i<numDents; i++) {
        items.push({type: 'dent', data: {
            id: `dent-${i}`, cx: Math.random()*WALL_WIDTH, cy: Math.random()*WALL_HEIGHT,
            rx: Math.random()*12+8, ry: Math.random()*8+6,
            opacity: 0.2 + Math.random()*0.2
        }});
    }
    for(let i=0; i<numScratches; i++) {
        const x1 = Math.random()*WALL_WIDTH; const y1 = Math.random()*WALL_HEIGHT;
        const len = Math.random()*30+15; const angle = (Math.random()-0.5)*Math.PI*0.4;
        items.push({type: 'scratch', data: {
            id: `scratch-${i}`, path: `M${x1},${y1} L${x1+Math.cos(angle)*len},${y1+Math.sin(angle)*len}`,
            opacity: 0.3 + Math.random()*0.2
        }});
    }
    return items;
  }, [hpPercentage, wallKey]);

  const platePaths = useMemo(() => Array(NUM_DESTRUCTION_PLATES).fill(null).map(() => {
    const w = WALL_WIDTH / 4 + Math.random() * (WALL_WIDTH / 12);
    const h = WALL_HEIGHT / 5 + Math.random() * (WALL_HEIGHT / 15);
    // Torn/bent plate shapes
    return `M0,0 L${w},${h * Math.random() * 0.2} C${w*0.8},${h*0.5} ${w*0.5},${h*0.8} ${w * Math.random() * 0.3},${h} L0,${h * (0.8 + Math.random() * 0.2)} Z`;
  }), [wallKey]);

  const animatedSheenRectStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: (sheenPosition.value - 0.5) * (WALL_WIDTH * 1.5) }], // Sheen moves across
    };
  });

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={mainGradientId} x1="0%" y1="0%" x2="50%" y2="100%">
              <Stop offset="0%" stopColor="#E0E0E0" /> {/* Lighter part of metal */}
              <Stop offset="50%" stopColor={baseColor} />
              <Stop offset="100%" stopColor="#909090" /> {/* Darker part of metal */}
            </LinearGradient>
            <LinearGradient id={sheenGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="white" stopOpacity="0" />
              <Stop offset="40%" stopColor="white" stopOpacity="0.5" />
              <Stop offset="60%" stopColor="white" stopOpacity="0.5" />
              <Stop offset="100%" stopColor="white" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${mainGradientId})`} rx="2" ry="2"/>

          {/* Imperfections */}
          {imperfections.map(item => item.type === 'dent' ? (
            <Ellipse key={item.data.id} cx={item.data.cx} cy={item.data.cy} rx={item.data.rx} ry={item.data.ry}
                     fill={dentColor} opacity={item.data.opacity} />
          ) : (
            <Path key={item.data.id} d={item.data.path} stroke={scratchColor} strokeWidth={Math.random() * 0.8 + 0.4}
                  opacity={item.data.opacity} strokeLinecap="round" />
          ))}

          {/* Sheen Layer */}
          <Animated.View style={[{ width: WALL_WIDTH / 3, height: WALL_HEIGHT, position: 'absolute' }, animatedSheenRectStyle]}>
            <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${sheenGradientId})`} />
          </Animated.View>

           {/* Spark-like elements on damage (Static example, could be animated on hit) */}
           {isDestroying && Array(5).fill(0).map((_, i) => (
             <Path key={`spark-destroy-${i}-${wallKey}`}
                d={`M${WALL_WIDTH/2} ${WALL_HEIGHT/2} l${(Math.random()-0.5)*30} ${(Math.random()-0.5)*30}`}
                stroke="orange" strokeWidth={1+Math.random()} opacity={0.8} />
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
                { skewX: `${anim.skewX.value}deg` },
              ],
            })),
          ]}
        >
            <Svg width={WALL_WIDTH/3.5} height={WALL_HEIGHT/4.5} viewBox={`0 0 ${WALL_WIDTH/4} ${WALL_HEIGHT/5}`}>
                 <Path d={platePaths[index]} fill={`url(#${mainGradientId})`} stroke="#606060" strokeWidth="0.8"/>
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
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 5,
    backgroundColor: 'transparent',
    borderRadius: 2, // Sharp edges for metal
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
  },
});