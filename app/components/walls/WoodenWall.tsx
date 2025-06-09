// apps/wallBreaker/app/components/walls/WoodenWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Defs, Pattern } from 'react-native-svg'; // Added Defs, Pattern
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
  baseColor: string; // This will be our main wood color
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_PIECES = 8;

const generateCrackPaths = (numCracks: number, width: number, height: number): string[] => {
  // ... (same as before)
  const paths = [];
  if (numCracks === 0) return [];
  for (let i = 0; i < numCracks; i++) {
    const x1 = Math.random() * width * 0.8 + width * 0.1;
    const y1 = Math.random() * height * 0.8 + height * 0.1;
    const length = Math.random() * (width / 4) + (width / 6);
    const angle = Math.random() * Math.PI * 2;
    const x2 = x1 + Math.cos(angle) * length;
    const y2 = y1 + Math.sin(angle) * length;
    paths.push(`M${x1.toFixed(2)},${y1.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)}`);
  }
  return paths;
};

export const WoodenWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor, // Will use this for the wood
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;

  const numCracks = useMemo(() => {
    if (hpPercentage > 0.75) return 0;
    if (hpPercentage > 0.5) return 2 + Math.floor(Math.random() * 2);
    if (hpPercentage > 0.25) return 4 + Math.floor(Math.random() * 3);
    if (hpPercentage > 0) return 7 + Math.floor(Math.random() * 4);
    return 10 + Math.floor(Math.random() * 5);
  }, [hpPercentage]);

  const crackPaths = useMemo(() => generateCrackPaths(numCracks, WALL_WIDTH, WALL_HEIGHT), [numCracks]);
  
  // Colors for the pattern. We'll make grain lines slightly darker than the baseColor.
  // For simplicity, we'll derive this. A more robust way would be a color manipulation library.
  // This is a very basic way to get a darker shade.
  const getDarkerShade = (hexColor: string, magnitude: number) => {
    hexColor = hexColor.replace(`#`, ``);
    if (hexColor.length === 3) {
      hexColor = hexColor.split('').map(char => char + char).join('');
    }
    const num = parseInt(hexColor, 16);
    let r = (num >> 16) - magnitude;
    let g = ((num >> 8) & 0x00FF) - magnitude;
    let b = (num & 0x0000FF) - magnitude;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return `#${(g | (b << 8) | (r << 16)).toString(16).padStart(6, '0')}`;
  };

  const woodGrainLineColor = useMemo(() => getDarkerShade(baseColor, 30), [baseColor]); // Darker by 30 units
  const crackStrokeColor = '#5D4037'; // Kept from original

  const wallOpacity = useSharedValue(1);
  const wallScale = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(NUM_PIECES)
      .fill(null)
      .map(() => ({
        opacity: useSharedValue(0),
        translateX: useSharedValue(0),
        translateY: useSharedValue(0),
        rotate: useSharedValue(0),
      }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOpacity.value,
    transform: [{ scale: wallScale.value }],
  }));

  useEffect(() => { /* ... (same destruction animation logic) ... */
    wallOpacity.value = 1;
    wallScale.value = 1;
    pieceAnimations.forEach(p => {
        p.opacity.value = 0; p.translateX.value = 0; p.translateY.value = 0; p.rotate.value = 0;
    });
  }, [wallKey, wallOpacity, wallScale, pieceAnimations]);

  useEffect(() => { /* ... (same destruction animation logic) ... */
    if (isDestroying) {
      wallOpacity.value = withTiming(0, { duration: 100, easing: Easing.linear });
      wallScale.value = withTiming(0.95, { duration: 100, easing: Easing.linear });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 50, delay: index * 20 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * (WALL_WIDTH * 1.5), { duration: 600 + Math.random() * 200, easing: Easing.out(Easing.quad) });
        piece.translateY.value = withTiming(WALL_HEIGHT * 0.4 + Math.random() * (WALL_HEIGHT * 0.8), { duration: 600 + Math.random() * 200, easing: Easing.bezier(0.34, 0.02, 0.62, 0.99) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 360, { duration: 700 + Math.random() * 300, easing: Easing.linear });
        piece.opacity.value = withTiming(0, { duration: 200, delay: 500 + Math.random() * 200 });
      });
      const totalAnimationTime = 800 + 300;
      setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else {
      wallOpacity.value = withTiming(1, {duration: 200});
      wallScale.value = withTiming(1, {duration: 200});
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOpacity, wallScale, pieceAnimations]);

  const woodGrainPatternId = `woodGrain-${wallKey}`;

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[ styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <Pattern
              id={woodGrainPatternId}
              patternUnits="userSpaceOnUse"
              width={WALL_WIDTH / 3} // Width of one tile of the pattern
              height={WALL_HEIGHT / 5} // Height of one tile
              viewBox={`0 0 ${WALL_WIDTH / 3} ${WALL_HEIGHT / 5}`} // Ensure viewBox matches pattern width/height
            >
              {/* Base color for the pattern tile itself */}
              <Rect x="0" y="0" width="100%" height="100%" fill={baseColor} />
              
              {/* A few wavy lines for grain. These are examples, can be randomized or more complex. */}
              {/* Path 1 */}
              <Path
                d={`M0,${(WALL_HEIGHT / 5) * 0.2} Q${(WALL_WIDTH / 3) * 0.25},${(WALL_HEIGHT / 5) * 0.1} ${(WALL_WIDTH / 3) * 0.5},${(WALL_HEIGHT / 5) * 0.25} T${WALL_WIDTH / 3},${(WALL_HEIGHT / 5) * 0.3}`}
                stroke={woodGrainLineColor}
                strokeWidth="1.5"
                opacity="0.6"
                fill="none"
              />
              {/* Path 2 */}
              <Path
                d={`M0,${(WALL_HEIGHT / 5) * 0.6} Q${(WALL_WIDTH / 3) * 0.3},${(WALL_HEIGHT / 5) * 0.7} ${(WALL_WIDTH / 3) * 0.6},${(WALL_HEIGHT / 5) * 0.55} T${WALL_WIDTH / 3},${(WALL_HEIGHT / 5) * 0.65}`}
                stroke={woodGrainLineColor}
                strokeWidth="2"
                opacity="0.5"
                fill="none"
              />
               {/* Path 3 - A shorter knot-like feature */}
               <Path
                d={`M${(WALL_WIDTH / 3) * 0.4},${(WALL_HEIGHT / 5) * 0.4} C${(WALL_WIDTH / 3) * 0.3},${(WALL_HEIGHT / 5) * 0.45} ${(WALL_WIDTH / 3) * 0.5},${(WALL_HEIGHT / 5) * 0.6} ${(WALL_WIDTH / 3) * 0.6},${(WALL_HEIGHT / 5) * 0.5}`}
                stroke={woodGrainLineColor}
                strokeWidth="2.5"
                opacity="0.7"
                fill="none"
                strokeLinecap="round"
              />
            </Pattern>
          </Defs>

          {/* Main wall surface, filled with the pattern */}
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${woodGrainPatternId})`} />
          
          {/* We might remove the old woodGrains or keep them for a different effect */}
          {/* {woodGrains}  // Let's comment this out for now to see the pattern clearly */}

          {crackPaths.map((d, index) => (
            <Path key={`crack-${index}-${wallKey}`} d={d} stroke={crackStrokeColor} strokeWidth={Math.random() * 2 + 1.5} fill="none" strokeLinecap="round" />
          ))}
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim, index) => (
        <Animated.View
          key={`piece-${index}-${wallKey}`}
          style={[
            styles.piece,
            {
              backgroundColor: baseColor, // Pieces are still the base wood color
              width: WALL_WIDTH / (NUM_PIECES / 2) * (Math.random() * 0.5 + 0.5),
              height: WALL_HEIGHT / (NUM_PIECES / 2) * (Math.random() * 0.5 + 0.5),
            },
            useAnimatedStyle(() => ({
              opacity: anim.opacity.value,
              transform: [ { translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { rotate: `${anim.rotate.value}deg` } ],
            })),
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative'},
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5, backgroundColor: 'transparent', overflow: 'hidden', borderRadius: 8 },
  piece: { position: 'absolute', borderRadius: 3 },
});