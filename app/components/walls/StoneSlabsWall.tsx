// apps/wallBreaker/app/components/walls/StoneSlabsWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, Filter, feTurbulence, feDisplacementMap } from 'react-native-svg';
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
const NUM_SLABS_HORIZONTAL = 2;
const NUM_SLABS_VERTICAL = 3;
const NUM_DESTRUCTION_CHUNKS = (NUM_SLABS_HORIZONTAL * NUM_SLABS_VERTICAL) / 2; // Fewer, larger chunks

export const StoneSlabsWall: React.FC<WallProps> = ({
  currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(Math.floor(NUM_DESTRUCTION_CHUNKS)).fill(null).map(() => ({
      opacity: useSharedValue(0), translateX: useSharedValue(WALL_WIDTH / 2), translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0), scale: useSharedValue(0.4),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => { /* reset anims */
    wallOverallOpacity.value = 1; pieceAnimations.forEach(p => { p.opacity.value = 0; p.translateX.value=WALL_WIDTH/2; p.translateY.value=WALL_HEIGHT/2; p.rotate.value=0; p.scale.value=0.4;});
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => { /* destruction */
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0.1, { duration: 400, easing: Easing.ease }); // Stone leaves rubble
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 200, delay: index * 70 });
        piece.translateX.value = withTiming(WALL_WIDTH/2 + (Math.random() - 0.5) * WALL_WIDTH * 0.8, { duration: 900 + Math.random() * 300, easing: Easing.out(Easing.exp) });
        piece.translateY.value = withTiming(WALL_HEIGHT*0.6 + Math.random() * WALL_HEIGHT * 0.5, { duration: 1000 + Math.random() * 300, easing: Easing.bezier(0.6, 0.04, 0.98, 0.335) }); // Heavy fall
        piece.rotate.value = withTiming((Math.random() - 0.5) * 60, { duration: 1100 + Math.random() * 300, easing: Easing.linear });
        piece.scale.value = withTiming(1 + Math.random() * 0.1, { duration: 700 + Math.random()*200, easing: Easing.out(Easing.sin)});
        piece.opacity.value = withTiming(0, { duration: 400, delay: 800 + Math.random() * 200 });
      });
      const totalAnimationTime = 1200 + 400;
      setTimeout(() => runOnJS(onDestructionComplete)(), totalAnimationTime);
    } else { /* reset opacity */
      wallOverallOpacity.value = withTiming(1, {duration: 200}); pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const slabWidth = WALL_WIDTH / NUM_SLABS_HORIZONTAL;
  const slabHeight = WALL_HEIGHT / NUM_SLABS_VERTICAL;
  const mortarColor = '#606060'; // Dark grey mortar
  const crackColor = '#303030';
  const stoneTextureFilterId = `stone-texture-${wallKey}`;

  const slabs = useMemo(() => {
    const slabData: {id:string, x:number, y:number, width:number, height:number}[] = [];
    for(let r=0; r < NUM_SLABS_VERTICAL; r++){
        for(let c=0; c < NUM_SLABS_HORIZONTAL; c++){
            slabData.push({
                id:`slab-${r}-${c}`, x: c*slabWidth, y: r*slabHeight,
                width: slabWidth, height: slabHeight
            });
        }
    }
    return slabData;
  }, [slabWidth, slabHeight]);

  const slabChunkPaths = useMemo(() => Array(Math.floor(NUM_DESTRUCTION_CHUNKS)).fill(null).map(() => {
    const w = slabWidth * (0.6 + Math.random()*0.4);
    const h = slabHeight * (0.6 + Math.random()*0.4);
    // Irregular chunk
    return `M0,0 L${w*Math.random()},${h*Math.random()} L${w},${h*Math.random()} L${w*Math.random()},${h} L0,${h*Math.random()} Z`;
  }), [slabWidth, slabHeight, wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <Filter id={stoneTextureFilterId} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.02 0.05" numOctaves="2" seed={Math.floor(Math.random()*10)} result="turbulence"/>
              <feDisplacementMap in="SourceGraphic" in2="turbulence" scale="4" xChannelSelector="R" yChannelSelector="G"/>
            </Filter>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={mortarColor} />
          {slabs.map(slab => (
            <Rect key={slab.id} x={slab.x+1} y={slab.y+1} width={slab.width-2} height={slab.height-2}
                  fill={baseColor} filter={`url(#${stoneTextureFilterId})`} opacity={0.8 + hpPercentage*0.2} />
          ))}
          {/* Cracks overlaying slabs */}
          {Array(Math.floor((1-hpPercentage)*8)).fill(0).map((_,i)=>{
            const x1 = Math.random()*WALL_WIDTH; const y1 = Math.random()*WALL_HEIGHT;
            const x2 = x1 + (Math.random()-0.5)*(WALL_WIDTH/2); const y2 = y1 + (Math.random()-0.5)*(WALL_HEIGHT/2);
            return <Path key={`crack-${i}`} d={`M${x1},${y1} L${x2},${y2}`} stroke={crackColor} strokeWidth={1+Math.random()*2.5*(1-hpPercentage)} opacity={0.5*(1-hpPercentage)+0.2} fill="none"/>
          })}
        </Svg>
      </Animated.View>

      {pieceAnimations.map((anim, index) => (
        <Animated.View key={`piece-${index}-${wallKey}`} style={[styles.piece, useAnimatedStyle(() => ({ opacity: anim.opacity.value, transform: [{ translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { rotate: `${anim.rotate.value}deg` }, { scale: anim.scale.value } ] })) ]}>
          <Svg width={slabWidth*0.8} height={slabHeight*0.8} viewBox={`0 0 ${slabWidth} ${slabHeight}`}>
            <Path d={slabChunkPaths[index]} fill={baseColor} stroke={mortarColor} strokeWidth="2" filter={`url(#${stoneTextureFilterId})`}/>
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({ /* Similar to ConcreteWall */
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.35, shadowRadius: 5, elevation: 6, backgroundColor: 'transparent', overflow: 'hidden' },
  piece: { position: 'absolute' },
});