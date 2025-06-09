// apps/wallBreaker/app/components/walls/CorkBoardsWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, Pattern, Circle } from 'react-native-svg';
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
  baseColor: string; // Cork brown
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_CRUMBS = 15; // Cork crumbles

export const CorkBoardsWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_CRUMBS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(0.1 + Math.random() * 0.2), // Small crumbs
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  useEffect(() => {
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => { /* reset anims */
      p.opacity.value = 0; p.translateX.value = WALL_WIDTH / 2; p.translateY.value = WALL_HEIGHT / 2; p.rotate.value = 0; p.scale.value = 0.1 + Math.random() * 0.2;
    });
  }, [wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 250, easing: Easing.ease });

      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 100, delay: index * 15 });
        piece.translateX.value = withTiming(WALL_WIDTH/2 + (Math.random() - 0.5) * WALL_WIDTH * 1.8, { duration: 600 + Math.random() * 200, easing: Easing.out(Easing.quad) });
        piece.translateY.value = withTiming(WALL_HEIGHT/2 + (Math.random() - 0.5) * WALL_HEIGHT * 1.8, { duration: 600 + Math.random() * 200, easing: Easing.out(Easing.quad) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 720, { duration: 700 + Math.random() * 200, easing: Easing.linear });
        piece.scale.value = withTiming(0.8 + Math.random() * 0.4, { duration: 400 + Math.random() * 150, easing: Easing.out(Easing.exp) });
        piece.opacity.value = withTiming(0, { duration: 200, delay: 450 + Math.random() * 150 });
      });

      const totalAnimationTime = 700 + 200;
      setTimeout(() => runOnJS(onDestructionComplete)(), totalAnimationTime);
    } else { /* reset opacity */
      wallOverallOpacity.value = withTiming(1, {duration: 200}); pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const corkPatternId = `cork-texture-${wallKey}`;
  const darkerCork = '#8B4513'; // SaddleBrown for darker flecks

  const corkFlecks = useMemo(() => {
    const flecks: {id:string, cx:number, cy:number, r:number, fill:string}[] = [];
    for(let i=0; i<100; i++){ // More flecks for texture
        flecks.push({
            id:`fleck-${i}`, cx:Math.random()*WALL_WIDTH, cy:Math.random()*WALL_HEIGHT,
            r: 1 + Math.random()*2.5, fill: Math.random() > 0.3 ? baseColor : darkerCork
        });
    }
    return flecks;
  }, [baseColor, darkerCork, wallKey]);

  // Small, irregular crumb paths
  const crumbPaths = useMemo(() => Array(NUM_DESTRUCTION_CRUMBS).fill(null).map(() => {
    const size = WALL_WIDTH/15 + Math.random()*(WALL_WIDTH/20);
    let path = "M0,0 ";
    const points = 3 + Math.floor(Math.random()*3);
    for(let i=0; i<points; i++){ path += `L${(Math.random()-0.5)*size},${(Math.random()-0.5)*size} `; }
    return path + "Z";
  }), [wallKey]);


  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <Pattern id={corkPatternId} patternUnits="userSpaceOnUse" width={WALL_WIDTH} height={WALL_HEIGHT}>
              <Rect width="100%" height="100%" fill={baseColor}/>
              {corkFlecks.map(fleck => (
                <Circle key={fleck.id} cx={fleck.cx} cy={fleck.cy} r={fleck.r} fill={fleck.fill} opacity={0.6 + Math.random()*0.2}/>
              ))}
            </Pattern>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${corkPatternId})`} />
          {/* Damage overlay - more flecks appear removed or darkened */}
          {Array(Math.floor((1-hpPercentage)*30)).fill(0).map((_,i)=>(
            <Circle key={`dmg-${i}`} cx={Math.random()*WALL_WIDTH} cy={Math.random()*WALL_HEIGHT} r={2+Math.random()*3} fill={darkerCork} opacity={0.5 * (1-hpPercentage)}/>
          ))}
        </Svg>
      </Animated.View>

      {pieceAnimations.map((anim, index) => (
        <Animated.View key={`piece-${index}-${wallKey}`} style={[styles.piece, useAnimatedStyle(() => ({ opacity: anim.opacity.value, transform: [ { translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { rotate: `${anim.rotate.value}deg` }, { scale: anim.scale.value }] })) ]}>
          <Svg width={WALL_WIDTH/10} height={WALL_WIDTH/10} viewBox={`-${WALL_WIDTH/20} -${WALL_WIDTH/20} ${WALL_WIDTH/10} ${WALL_WIDTH/10}`}>
            <Path d={crumbPaths[index]} fill={baseColor} stroke={darkerCork} strokeWidth="0.5"/>
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 2, elevation: 2, backgroundColor: 'transparent', borderRadius: 3, overflow: 'hidden' },
  piece: { position: 'absolute' },
});