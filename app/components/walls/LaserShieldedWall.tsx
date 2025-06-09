// apps/wallBreaker/app/components/walls/LaserShieldedWall.tsx
import React, { useMemo, useEffect, useRef } from 'react'; // Added useRef
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Circle, Line } from 'react-native-svg';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, Easing, runOnJS, withRepeat, withSequence
} from 'react-native-reanimated';

interface WallProps {
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280; const WALL_HEIGHT = 400; const NUM_SHIELD_FRAGMENTS = 20; const NUM_WALL_CHUNKS = 5;
const SHIELD_COLOR = '#FF4500'; const SHIELD_BORDER_COLOR = '#FF8C00';
const UNDERLYING_WALL_COLOR_FIXED = '#4A4A4A';
const UNDERLYING_WALL_DETAIL_COLOR = '#303030';
const SHIELD_CRACK_COLOR = '#FFD700';

interface ShieldCrack { id: string; path: string; opacity: number; }
const generateShieldCracks = (hpPercentage: number): ShieldCrack[] => {
    const cracks: ShieldCrack[] = []; const numCracks = Math.floor((1-hpPercentage) * 8);
    for(let i=0; i < numCracks; i++) { if(Math.random() < (1-hpPercentage) * 1.5) { const x1 = Math.random() * WALL_WIDTH * 0.2 + WALL_WIDTH * 0.4; const y1 = Math.random() * WALL_HEIGHT * 0.2 + WALL_HEIGHT * 0.4; const p1x = x1 + (Math.random() - 0.5) * (WALL_WIDTH*0.8); const p1y = y1 + (Math.random() - 0.5) * (WALL_HEIGHT*0.8); const p2x = p1x + (Math.random() - 0.5) * (WALL_WIDTH*0.5); const p2y = p1y + (Math.random() - 0.5) * (WALL_HEIGHT*0.5); cracks.push({ id: `shield-crack-${i}`, path: `M${x1},${y1} L${p1x},${p1y} L${p2x},${p2y}`, opacity: 0.6 + Math.random() * 0.3 }); } }
    return cracks;
}

export const LaserShieldedWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const shieldCracks = useMemo(() => generateShieldCracks(hpPercentage), [hpPercentage]);
  const shieldOpacityShared = useSharedValue(0.8); // Renamed to avoid conflict if shieldOpacity is used elsewhere
  const shieldPulse = useSharedValue(0);
  const shieldFlicker = useSharedValue(1);
  const underlyingWallOpacity = useSharedValue(1);

  // CORRECTED: Initialize shieldFragmentAnims using useRef
  const shieldFragmentAnimRefs = useRef(
    Array(NUM_SHIELD_FRAGMENTS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      x: useSharedValue(WALL_WIDTH / 2),
      y: useSharedValue(WALL_HEIGHT / 2),
      scale: useSharedValue(0.1),
      rotate: useSharedValue(0),
    }))
  );
  const shieldFragmentAnims = shieldFragmentAnimRefs.current;

  // CORRECTED: Initialize wallChunkAnims using useRef
  const wallChunkAnimRefs = useRef(
    Array(NUM_WALL_CHUNKS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      x: useSharedValue(WALL_WIDTH / 2),
      y: useSharedValue(WALL_HEIGHT / 2),
      scale: useSharedValue(0.3),
      rotate: useSharedValue(0),
    }))
  );
  const wallChunkAnims = wallChunkAnimRefs.current;

  const animatedShieldStyle = useAnimatedStyle(() => ({
    opacity: shieldOpacityShared.value * shieldFlicker.value, // Use renamed shared value
    transform: [{ scale: 1 + shieldPulse.value * 0.02 }],
  }));
  const animatedShieldGridStyle = useAnimatedStyle(() => ({
    strokeDashoffset: shieldPulse.value * 20,
  }));

  useEffect(() => {
    shieldPulse.value = withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }), withTiming(0, { duration: 700, easing: Easing.inOut(Easing.ease) })), -1, true );
    if (hpPercentage < 0.5 && hpPercentage > 0) {
      shieldFlicker.value = withRepeat(withSequence(withTiming(0.5 + hpPercentage * 0.4, {duration: 50 + hpPercentage * 50}), withTiming(1, {duration: 50 + hpPercentage * 50})), -1, true);
    } else {
      shieldFlicker.value = withTiming(1, {duration: 200});
    }
  }, [shieldPulse, shieldFlicker, hpPercentage, wallKey]); // wallKey ensures re-init if wall changes

  useEffect(() => {
    shieldOpacityShared.value = 0.8; // Use renamed shared value
    underlyingWallOpacity.value = 1;
    shieldFragmentAnims.forEach(p => {p.opacity.value=0; p.x.value=WALL_WIDTH/2; p.y.value=WALL_HEIGHT/2; p.scale.value=0.1; p.rotate.value=0;});
    wallChunkAnims.forEach(p => {p.opacity.value=0; p.x.value=WALL_WIDTH/2; p.y.value=WALL_HEIGHT/2; p.scale.value=0.3; p.rotate.value=0;});
  }, [wallKey, shieldOpacityShared, underlyingWallOpacity, shieldFragmentAnims, wallChunkAnims]); // piece animes are stable

  useEffect(() => {
    if (isDestroying) {
      shieldOpacityShared.value = withTiming(0, { duration: 150 }); // Use renamed shared value
      shieldFragmentAnims.forEach((frag, i) => {
        frag.opacity.value = withTiming(1, {duration: 50, delay: i * 10});
        frag.x.value = withTiming((Math.random()-0.5) * WALL_WIDTH * 2.5, {duration: 400+Math.random()*150, easing: Easing.out(Easing.poly(3))});
        frag.y.value = withTiming((Math.random()-0.5) * WALL_HEIGHT * 2.5, {duration: 400+Math.random()*150, easing: Easing.out(Easing.poly(3))});
        frag.scale.value = withTiming(1 + Math.random()*0.2, {duration: 300, easing: Easing.out(Easing.exp)});
        frag.rotate.value = withTiming((Math.random()-0.5)*720, {duration: 500});
        frag.opacity.value = withTiming(0, {duration: 150, delay: 300+Math.random()*100});
      });

      const wallShatterDelay = 400;
      underlyingWallOpacity.value = withTiming(0, {duration: 200, delay: wallShatterDelay + 100});
      wallChunkAnims.forEach((chunk, i) => {
        chunk.opacity.value = withTiming(1, {duration: 100, delay: wallShatterDelay + i*30});
        chunk.x.value = withTiming((Math.random()-0.5) * WALL_WIDTH * 1.5, {duration: 600+Math.random()*200, easing: Easing.out(Easing.exp)});
        chunk.y.value = withTiming(WALL_HEIGHT*0.5 + Math.random()*WALL_HEIGHT*0.8, {duration: 600+Math.random()*200, easing: Easing.bezier(0.4,0,0.2,1)});
        chunk.scale.value = withTiming(1, {duration: 500, easing: Easing.out(Easing.sin)});
        chunk.rotate.value = withTiming((Math.random()-0.5)*270, {duration: 700});
        chunk.opacity.value = withTiming(0, {duration: 250, delay: wallShatterDelay + 500+Math.random()*150});
      });
      const totalAnimationTime = wallShatterDelay + 700 + 250;
      setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else {
      shieldOpacityShared.value = withTiming(0.8, {duration: 200}); // Use renamed shared value
      underlyingWallOpacity.value = withTiming(1, {duration: 200});
      shieldFragmentAnims.forEach(p => p.opacity.value = 0);
      wallChunkAnims.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, shieldOpacityShared, underlyingWallOpacity, shieldFragmentAnims, wallChunkAnims]);

  const shieldFragmentPaths = useMemo(() => Array(NUM_SHIELD_FRAGMENTS).fill(null).map(() => { const size = WALL_WIDTH / 8 + Math.random() * (WALL_WIDTH / 15); return `M0,0 L${(Math.random()-0.5)*size*2},${(Math.random()-0.5)*size*2} L${(Math.random()-0.5)*size*2},${(Math.random()-0.5)*size*2} Z`; }), [wallKey]);
  const wallChunkPaths = useMemo(() => Array(NUM_WALL_CHUNKS).fill(null).map(() => { const size = WALL_WIDTH / 3 + Math.random() * (WALL_WIDTH / 10); let path = "M0,0 "; for(let i=0; i < 4; i++) { path += `L${(Math.random()-0.5)*size*1.8},${(Math.random()-0.5)*size*1.8} `; } path += "Z"; return path; }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.physicalWall, {width:WALL_WIDTH, height:WALL_HEIGHT}, useAnimatedStyle(()=>({opacity: underlyingWallOpacity.value}))]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
            <Rect x="0" y="0" width="100%" height="100%" fill={UNDERLYING_WALL_COLOR_FIXED} />
            {Array(10).fill(0).map((_,i)=>( <Circle key={`phys-detail-${i}-${wallKey}`} cx={Math.random()*WALL_WIDTH} cy={Math.random()*WALL_HEIGHT} r={Math.random()*5+2} fill={UNDERLYING_WALL_DETAIL_COLOR} opacity={0.3}/> ))}
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.shieldVisual, {width:WALL_WIDTH, height:WALL_HEIGHT}, animatedShieldStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
            <Defs> <LinearGradient id={`shieldGrad-${wallKey}`} x1="0%" y1="0%" x2="100%" y2="100%"> <Stop offset="0%" stopColor={SHIELD_BORDER_COLOR} stopOpacity="0.8"/> <Stop offset="50%" stopColor={SHIELD_COLOR} stopOpacity="0.5"/> <Stop offset="100%" stopColor={SHIELD_BORDER_COLOR} stopOpacity="0.8"/> </LinearGradient> </Defs>
            <Rect x="-5" y="-5" width={WALL_WIDTH+10} height={WALL_HEIGHT+10} rx="10" ry="10" fill={`url(#shieldGrad-${wallKey})`} />
            {Array(10).fill(0).map((_, i) => ( <AnimatedLine key={`grid-h-${i}-${wallKey}`} x1="0" y1={(i * WALL_HEIGHT/9)} x2={WALL_WIDTH} y2={(i * WALL_HEIGHT/9)} stroke={SHIELD_BORDER_COLOR} strokeWidth="0.7" strokeOpacity="0.5" strokeDasharray="5, 5" animatedProps={animatedShieldGridStyle} /> ))}
            {Array(6).fill(0).map((_, i) => ( <AnimatedLine key={`grid-v-${i}-${wallKey}`} x1={(i * WALL_WIDTH/5)} y1="0" x2={(i * WALL_WIDTH/5)} y2={WALL_HEIGHT} stroke={SHIELD_BORDER_COLOR} strokeWidth="0.7" strokeOpacity="0.5" strokeDasharray="5, 5" animatedProps={animatedShieldGridStyle} /> ))}
            {shieldCracks.map(crack => ( <Path key={crack.id} d={crack.path} stroke={SHIELD_CRACK_COLOR} strokeWidth="1.5" opacity={crack.opacity} fill="none" /> ))}
        </Svg>
      </Animated.View>
      {shieldFragmentAnims.map((anim, index) => (
        <Animated.View
          key={`shield-frag-${index}-${wallKey}`}
          style={[
            styles.piece,
            useAnimatedStyle(()=>({opacity: anim.opacity.value, transform:[{translateX:anim.x.value}, {translateY:anim.y.value}, {scale: anim.scale.value}, {rotate: `${anim.rotate.value}deg`}]}))
          ]}
        >
          <Svg width={WALL_WIDTH/7} height={WALL_WIDTH/7} viewBox={`-${WALL_WIDTH/14} -${WALL_WIDTH/14} ${WALL_WIDTH/7} ${WALL_WIDTH/7}`}>
            <Path d={shieldFragmentPaths[index]} fill={SHIELD_COLOR} opacity="0.8" stroke={SHIELD_BORDER_COLOR} strokeWidth="0.5"/>
          </Svg>
        </Animated.View>
      ))}
      {wallChunkAnims.map((anim, index) => (
        <Animated.View
          key={`wall-chunk-${index}-${wallKey}`}
          style={[
            styles.piece,
            useAnimatedStyle(()=>({opacity: anim.opacity.value, transform:[{translateX:anim.x.value}, {translateY:anim.y.value}, {scale: anim.scale.value}, {rotate: `${anim.rotate.value}deg`}]}))
          ]}
        >
          <Svg width={WALL_WIDTH/2.5} height={WALL_WIDTH/2.5} viewBox={`-${WALL_WIDTH/5} -${WALL_WIDTH/5} ${WALL_WIDTH/2.5} ${WALL_WIDTH/2.5}`}>
            <Path d={wallChunkPaths[index]} fill={UNDERLYING_WALL_COLOR_FIXED} stroke={UNDERLYING_WALL_DETAIL_COLOR} strokeWidth="1"/>
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const AnimatedLine = Animated.createAnimatedComponent(Line);
const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  physicalWall: { position: 'absolute', backgroundColor: 'transparent', borderRadius: 5, overflow: 'hidden', shadowColor: '#000000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3, elevation: 4 },
  shieldVisual: { position: 'absolute', shadowColor: SHIELD_COLOR, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 10, elevation: 12, backgroundColor: 'transparent' },
  piece: { position: 'absolute' },
});