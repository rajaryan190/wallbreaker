// apps/wallBreaker/app/components/walls/ReinforcedWall.tsx
import React, { useMemo, useEffect, useRef } from 'react'; // Added useRef
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

interface WallProps { /* ... same props ... */
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280; const WALL_HEIGHT = 400; const NUM_DESTRUCTION_CHUNKS = 7;
interface Crack { id: string; path: string; strokeWidth: number; }
interface ChunkMissing { id: string; cx: number; cy: number; radius: number; depthColor: string; }
interface Rebar { id: string; x1: number; y1: number; x2: number; y2: number; opacity: number; }

const generateCracksForReinforced = (hpPercentage: number): Crack[] => { /* ... same logic ... */
  const cracks: Crack[] = []; const numCracks = Math.max(0, Math.floor((1 - hpPercentage) * 12) - 2);
  for (let i = 0; i < numCracks; i++) { const x1=Math.random()*WALL_WIDTH; const y1=Math.random()*WALL_HEIGHT; const x2=x1+(Math.random()-0.5)*(WALL_WIDTH/2); const y2=y1+(Math.random()-0.5)*(WALL_HEIGHT/2); cracks.push({id:`reinforced-crack-${i}`,path:`M${x1},${y1} Q${x1+(Math.random()-0.5)*50},${y1+(Math.random()-0.5)*50} ${x2},${y2}`,strokeWidth:2+Math.random()*2.5});} return cracks;
};
const generateMissingChunks = (hpPercentage: number, baseColor: string): ChunkMissing[] => { /* ... same logic ... */
    const chunks:ChunkMissing[]=[]; const numChunksToAttempt=Math.floor((1-hpPercentage)*8); const fixedDepthColor='#4A4A4A';
    for(let i=0;i<numChunksToAttempt;i++){if(Math.random()<(1-hpPercentage)*0.8){chunks.push({id:`chunk-missing-${i}`,cx:Math.random()*WALL_WIDTH,cy:Math.random()*WALL_HEIGHT,radius:Math.random()*25+15,depthColor:fixedDepthColor});}} return chunks;
};
const generateExposedRebar = (hpPercentage: number): Rebar[] => { /* ... same logic ... */
    const rebars:Rebar[]=[]; const numRebarToAttempt=Math.floor((1-hpPercentage)*10);
    for(let i=0;i<numRebarToAttempt;i++){if(Math.random()<(1-hpPercentage)*0.5){const v=Math.random()>0.5; const x1=v?Math.random()*WALL_WIDTH*0.8+WALL_WIDTH*0.1:Math.random()*WALL_WIDTH*0.5; const y1=v?Math.random()*WALL_HEIGHT*0.5:Math.random()*WALL_HEIGHT*0.8+WALL_HEIGHT*0.1; const l=Math.random()*60+30; rebars.push({id:`rebar-${i}`,x1,y1,x2:v?x1:x1+l,y2:v?y1+l:y1,opacity:0.3+Math.random()*0.4});}} return rebars;
}

export const ReinforcedWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const cracks = useMemo(() => generateCracksForReinforced(hpPercentage), [hpPercentage]);
  const missingChunks = useMemo(() => generateMissingChunks(hpPercentage, baseColor), [hpPercentage, baseColor]);
  const exposedRebar = useMemo(() => generateExposedRebar(hpPercentage), [hpPercentage]);
  const wallColor = baseColor; // Or fixed '#A9A9A9'
  const wallOverallOpacity = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_CHUNKS).fill(null).map(() => ({
      opacity: useSharedValue(0), translateX: useSharedValue(WALL_WIDTH/2), translateY: useSharedValue(WALL_HEIGHT/2), scale: useSharedValue(0.3), rotate: useSharedValue(0)
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => {
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => { p.opacity.value = 0; p.translateX.value = WALL_WIDTH/2; p.translateY.value = WALL_HEIGHT/2; p.scale.value = 0.3; p.rotate.value = 0;});
  },[wallKey, wallOverallOpacity, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0.2, { duration: 300, easing: Easing.ease });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 150, delay: index * 40 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 1.2, { duration: 700 + Math.random() * 200, easing: Easing.out(Easing.exp) });
        piece.translateY.value = withTiming(WALL_HEIGHT * 0.6 + Math.random() * WALL_HEIGHT * 0.7, { duration: 600 + Math.random() * 300, easing: Easing.bezier(0.4, 0, 0.2, 1) });
        piece.scale.value = withTiming(1, { duration: 500 + Math.random() * 200, easing: Easing.out(Easing.sin) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 180, { duration: 800 + Math.random() * 200, easing: Easing.linear });
        piece.opacity.value = withTiming(0, { duration: 300, delay: 500 + Math.random() * 200 });
      });
      const totalAnimationTime = 900 + 300; setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else { wallOverallOpacity.value = withTiming(1, {duration: 200}); pieceAnimations.forEach(p => p.opacity.value = 0); }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const chunkPaths = useMemo(() => Array(NUM_DESTRUCTION_CHUNKS).fill(null).map(() => { const pS=WALL_WIDTH/3.5+Math.random()*(WALL_WIDTH/8); let p="M0,0 "; const pts=4+Math.floor(Math.random()*2); for(let i=0;i<pts;i++){p+=`L${(Math.random()-0.5)*pS*1.8},${(Math.random()-0.5)*pS*1.8} `;} p+="Z"; return p; }), [wallKey]);
  const rebarFixedColor = '#708090'; const crackFixedColor = '#505050'; const pieceChunkColor = '#888888'; const pieceChunkBorderColor = '#606060';

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[ styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Rect x="0" y="0" width="100%" height="100%" fill={wallColor} />
          {missingChunks.map(chunk => ( <Circle key={chunk.id} cx={chunk.cx} cy={chunk.cy} r={chunk.radius} fill={chunk.depthColor} /> ))}
          {exposedRebar.map(rebar => ( <Path key={rebar.id} d={`M${rebar.x1} ${rebar.y1} L${rebar.x2} ${rebar.y2}`} stroke={rebarFixedColor} strokeWidth="3" opacity={rebar.opacity} strokeLinecap="round"/> ))}
          {cracks.map(crack => ( <Path key={crack.id} d={crack.path} stroke={crackFixedColor} strokeWidth={crack.strokeWidth} fill="none" strokeLinecap="round" /> ))}
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim, index) => (
        <Animated.View key={`piece-${index}-${wallKey}`} style={[ styles.piece, useAnimatedStyle(() => ({ opacity: anim.opacity.value, transform: [ { translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { scale: anim.scale.value }, { rotate: `${anim.rotate.value}deg` } ] })) ]}>
             <Svg width={WALL_WIDTH/3} height={WALL_WIDTH/3} viewBox={`-${WALL_WIDTH/6} -${WALL_WIDTH/6} ${WALL_WIDTH/3} ${WALL_WIDTH/3}`}>
                 <Path d={chunkPaths[index]} fill={pieceChunkColor} stroke={pieceChunkBorderColor} strokeWidth="1.5"/>
            </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 7, elevation: 8, backgroundColor: 'transparent', borderRadius: 2, overflow: 'hidden' },
  piece: { position: 'absolute' },
});