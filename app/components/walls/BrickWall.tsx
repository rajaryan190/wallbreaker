// apps/wallBreaker/app/components/walls/BrickWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
// Added Defs, Filter, feTurbulence, feSpecularLighting, feDiffuseLighting, fePointLight, feComposite for texture
import Svg, { Rect, Path, Defs, Filter, feTurbulence, feDisplacementMap, feGaussianBlur } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

// ... (interfaces and constants remain the same) ...
interface WallProps {
  currentHp: number;
  maxHp: number;
  baseColor: string; // Original color for undamaged bricks
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 380;
const WALL_HEIGHT = 400;
const BRICK_ROWS = 12;
const BRICKS_PER_ROW = 5;
const MORTAR_THICKNESS = 3;
const NUM_DESTRUCTION_PIECES = 10;

const BRICK_HEIGHT = (WALL_HEIGHT - (BRICK_ROWS - 1) * MORTAR_THICKNESS) / BRICK_ROWS;
const BRICK_WIDTH = (WALL_WIDTH - (BRICKS_PER_ROW -1) * MORTAR_THICKNESS) / BRICKS_PER_ROW;

interface BrickData { id: string; x: number; y: number; width: number; height: number; color: string; opacity: number; crackPath?: string; }

// Helper to add slight random variation to a hex color
const varyColor = (hexColor: string, amount: number = 20): string => {
    let r = parseInt(hexColor.slice(1, 3), 16);
    let g = parseInt(hexColor.slice(3, 5), 16);
    let b = parseInt(hexColor.slice(5, 7), 16);

    r += Math.floor((Math.random() - 0.5) * amount);
    g += Math.floor((Math.random() - 0.5) * amount);
    b += Math.floor((Math.random() - 0.5) * amount);

    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
};


const generateBrickLayout = (hpPercentage: number, baseBrickColor: string): BrickData[] => {
  const bricks: BrickData[] = [];
  const damagedBrickColor = '#8B0000'; // DarkRed
  const severelyDamagedBrickColor = '#5C0000'; // DarkerRed

  for (let r = 0; r < BRICK_ROWS; r++) {
    const isOffsetRow = r % 2 !== 0;
    const numBricksThisRow = isOffsetRow ? BRICKS_PER_ROW -1 : BRICKS_PER_ROW;
    for (let c = 0; c < numBricksThisRow; c++) {
      let brickX = c * (BRICK_WIDTH + MORTAR_THICKNESS);
      if (isOffsetRow) { if (c === 0 ) { brickX = 0; } else { brickX = (BRICK_WIDTH / 2 + MORTAR_THICKNESS) + (c-1) * (BRICK_WIDTH + MORTAR_THICKNESS); } }
      const brickY = r * (BRICK_HEIGHT + MORTAR_THICKNESS);
      let currentBrickWidth = BRICK_WIDTH;
      if(isOffsetRow) { if (c === 0 || c === numBricksThisRow -1) currentBrickWidth = BRICK_WIDTH / 2; }

      const brickId = `brick-${r}-${c}-${Math.random().toString(36).substring(7)}`; // Added random suffix for more stable key
      let brickColor = baseBrickColor;
      let brickOpacity = 1;
      let crackPath: string | undefined = undefined;
      
      const randomDamageFactor = Math.random();
      const damageThreshold = hpPercentage + (randomDamageFactor * 0.4 - 0.2); // Add some randomness to damage display

      if (damageThreshold < 0.3) { // Severely damaged
        brickColor = severelyDamagedBrickColor;
        brickOpacity = 0.6 + Math.random() * 0.2; // Slightly more opaque to show damage
        if (Math.random() < 0.4) brickOpacity = 0; // Some bricks completely gone
        else {
          // Generate more prominent crack for severely damaged bricks
          const cx1 = Math.random() * currentBrickWidth * 0.5;
          const cy1 = Math.random() * BRICK_HEIGHT * 0.5;
          const cx2 = currentBrickWidth * 0.5 + Math.random() * currentBrickWidth * 0.5;
          const cy2 = BRICK_HEIGHT * 0.5 + Math.random() * BRICK_HEIGHT * 0.5;
          crackPath = `M${cx1},${cy1} L${cx2},${cy2}`;
        }
      } else if (damageThreshold < 0.6) { // Damaged
        brickColor = damagedBrickColor;
        if (Math.random() < 0.6) { // Chance of having a crack
          const cx1 = Math.random() * currentBrickWidth * 0.6 + currentBrickWidth * 0.2;
          const cy1 = Math.random() * BRICK_HEIGHT * 0.6 + BRICK_HEIGHT * 0.2;
          const cx2 = cx1 + (Math.random() - 0.5) * (currentBrickWidth / 2);
          const cy2 = cy1 + (Math.random() - 0.5) * (BRICK_HEIGHT / 2);
          crackPath = `M${cx1},${cy1} L${cx2},${cy2}`;
        }
      } else { // Undamaged or lightly damaged
        brickColor = varyColor(baseBrickColor, 15); // Apply slight color variation to undamaged bricks
      }

      if (brickOpacity > 0) { // Only add if brick is visible
        bricks.push({ id: brickId, x: brickX, y: brickY, width: currentBrickWidth, height: BRICK_HEIGHT, color: brickColor, opacity: brickOpacity, crackPath });
      }
    }
  }
  return bricks;
};


export const BrickWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  // Pass baseColor (which is the brick color) to generateBrickLayout
  const bricksToRender = useMemo(() => generateBrickLayout(hpPercentage, baseColor), [hpPercentage, baseColor]);
  
  const wallOverallOpacity = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_PIECES).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      scale: useSharedValue(0.1),
      rotate: useSharedValue(0),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => { /* ... (same setup logic) ... */
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => { p.opacity.value = 0; p.translateX.value = WALL_WIDTH/2; p.translateY.value = WALL_HEIGHT/2; p.scale.value = 0.1; p.rotate.value = 0; });
  },[wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => { /* ... (same destruction logic) ... */
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 300, easing: Easing.ease });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 100, delay: index * 30 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 2, { duration: 700 + Math.random() * 300, easing: Easing.out(Easing.cubic) });
        piece.translateY.value = withTiming((Math.random() - 0.5) * WALL_HEIGHT * 1.5 + WALL_HEIGHT * 0.3, { duration: 700 + Math.random() * 300, easing: Easing.bezier(0.25, 0.1, 0.25, 1) });
        piece.scale.value = withTiming(1, { duration: 400 + Math.random() * 200, easing: Easing.out(Easing.back(1)) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 720, { duration: 800 + Math.random() * 200, easing: Easing.linear });
        piece.opacity.value = withTiming(0, { duration: 300, delay: 600 + Math.random() * 200 });
      });
      const totalAnimationTime = 900 + 300;
      setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, {duration: 200});
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const mortarFixedColor = '#A9A9A9'; // DarkGray for mortar, slightly lighter than original #696969 for better texture visibility
  const crackFixedColor = '#3A3A3A';
  const mortarTextureFilterId = `mortarTexture-${wallKey}`;

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[ styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <Filter id={mortarTextureFilterId} x="0" y="0" width="100%" height="100%">
              {/* Create a turbulence noise pattern */}
              <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" result="turbulence"/>
              {/* Use displacement map to roughen the surface based on the turbulence.
                  Scale determines the intensity of the displacement. */}
              <feDisplacementMap in="SourceGraphic" in2="turbulence" scale="2" xChannelSelector="R" yChannelSelector="G"/>
              {/* Optionally, slightly blur to soften the texture */}
              {/* <feGaussianBlur in="displacementMap" stdDeviation="0.5" /> */}
            </Filter>
          </Defs>

          {/* Mortar background with texture filter */}
          <Rect x="0" y="0" width="100%" height="100%" fill={mortarFixedColor} filter={`url(#${mortarTextureFilterId})`} />
          
          {bricksToRender.map(brick => (
            <Rect 
              key={brick.id} 
              x={brick.x} 
              y={brick.y} 
              width={brick.width} 
              height={brick.height} 
              fill={brick.color} // Color now comes from generateBrickLayout (can be varied)
              opacity={brick.opacity} 
              stroke={'#404040'} // Slightly darker stroke for better definition
              strokeWidth={0.75}
            />
          ))}
          {bricksToRender.filter(b => b.crackPath).map(brick => (
            <Path 
              key={`${brick.id}-crack`} 
              d={brick.crackPath!} 
              transform={`translate(${brick.x}, ${brick.y})`} 
              stroke={crackFixedColor} 
              strokeWidth={1 + Math.random()} 
              fill="none" 
              strokeLinecap="round" 
              opacity={brick.opacity * 0.8} // Make cracks slightly less opaque than brick
            />
          ))}
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim, index) => (
        <Animated.View
          key={`piece-${index}-${wallKey}`}
          style={[
            styles.piece,
            // Use baseColor (original brick color) for destruction pieces
            { backgroundColor: baseColor, borderWidth: 1, borderColor: '#444' }, 
            useAnimatedStyle(() => ({ opacity: anim.opacity.value, transform: [ { translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { scale: anim.scale.value }, { rotate: `${anim.rotate.value}deg` } ] }))
          ]}
        />
      ))}
    </View>
  );
};
const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 6, backgroundColor: 'transparent', borderRadius: 4, overflow: 'hidden' },
  piece: { position: 'absolute', borderRadius: 2 },
});