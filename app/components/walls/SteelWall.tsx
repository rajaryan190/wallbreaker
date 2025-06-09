// apps/wallBreaker/app/components/walls/SteelWall.tsx
import React, { useMemo, useEffect, useRef } from 'react'; // Added useRef
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Ellipse } from 'react-native-svg';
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
  baseColor: string;
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 280;
const WALL_HEIGHT = 400;
const NUM_DESTRUCTION_PIECES = 9;

interface Dent { id: string; cx: number; cy: number; rx: number; ry: number; opacity: number; color: string; }
interface Scratch { id: string; path: string; opacity: number; }

const generateDents = (hpPercentage: number, baseColor: string): Dent[] => {
  const dents: Dent[] = [];
  const numDentsToAttempt = Math.floor((1 - hpPercentage) * 15);
  const dentColor = '#505050'; // Fixed darker grey for dents
  for (let i = 0; i < numDentsToAttempt; i++) {
    if (Math.random() > hpPercentage * 1.2) {
      dents.push({ id: `dent-${i}`, cx: Math.random()*WALL_WIDTH, cy: Math.random()*WALL_HEIGHT, rx: Math.random()*15+10, ry: Math.random()*10+8, opacity:0.3+Math.random()*0.3, color:dentColor });
    }
  } return dents;
};
const generateScratches = (hpPercentage: number): Scratch[] => {
    const scratches: Scratch[] = []; const numScratchesToAttempt = Math.floor((1-hpPercentage) * 20);
    for (let i = 0; i < numScratchesToAttempt; i++) {
        if (Math.random() > hpPercentage * 1.1) {
            const x1=Math.random()*WALL_WIDTH; const y1=Math.random()*WALL_HEIGHT; const length=Math.random()*40+20; const angle=(Math.random()-0.5)*Math.PI*0.3; const x2=x1+Math.cos(angle)*length; const y2=y1+Math.sin(angle)*length;
            scratches.push({ id:`scratch-${i}`, path:`M${x1} ${y1} L${x2} ${y2}`, opacity:0.4+Math.random()*0.3 });
        }
    } return scratches;
};

export const SteelWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const dentsToRender = useMemo(() => generateDents(hpPercentage, baseColor), [hpPercentage, baseColor]);
  const scratchesToRender = useMemo(() => generateScratches(hpPercentage), [hpPercentage]);
  const wallOverallOpacity = useSharedValue(1); const wallScale = useSharedValue(1);

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_PIECES).fill(null).map(() => ({
      opacity: useSharedValue(0), translateX: useSharedValue(WALL_WIDTH/2), translateY: useSharedValue(WALL_HEIGHT/2), scale: useSharedValue(0.2), rotate: useSharedValue(0)
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value, transform: [{scale: wallScale.value}] }));

  useEffect(() => {
    wallOverallOpacity.value = 1; wallScale.value = 1;
    pieceAnimations.forEach(p => { p.opacity.value = 0; p.translateX.value = WALL_WIDTH/2; p.translateY.value = WALL_HEIGHT/2; p.scale.value = 0.2; p.rotate.value = 0; });
  },[wallKey, wallOverallOpacity, wallScale, pieceAnimations]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 200, easing: Easing.ease }); wallScale.value = withTiming(0.9, {duration: 200, easing: Easing.ease});
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 100, delay: index * 25 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 2.5, { duration: 650 + Math.random() * 250, easing: Easing.out(Easing.quad) });
        piece.translateY.value = withTiming((Math.random() - 0.5) * WALL_HEIGHT * 2 + WALL_HEIGHT * 0.1, { duration: 650 + Math.random() * 250, easing: Easing.out(Easing.quad) });
        piece.scale.value = withTiming(1 + Math.random() * 0.5, { duration: 500 + Math.random() * 200, easing: Easing.out(Easing.elastic(1)) });
        piece.rotate.value = withTiming((Math.random() - 0.5) * 540, { duration: 750 + Math.random() * 200, easing: Easing.linear });
        piece.opacity.value = withTiming(0, { duration: 250, delay: 550 + Math.random() * 200 });
      });
      const totalAnimationTime = 800 + 300; setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else { wallOverallOpacity.value = withTiming(1, {duration: 200}); wallScale.value = withTiming(1, {duration: 200}); pieceAnimations.forEach(p => p.opacity.value = 0); }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, wallScale, pieceAnimations]);

  const gradientId = `steelGradient-${wallKey}`;
  const scratchColor = '#4A4A4A';
  const pieceBaseColor = baseColor;
  const pieceBorderColor = '#555555';

  const piecePaths = useMemo(() => Array(NUM_DESTRUCTION_PIECES).fill(null).map(() => { const pieceSize = WALL_WIDTH/5 + Math.random()*(WALL_WIDTH/10); let path = "M0,0 "; const points = 5 + Math.floor(Math.random()*3); for(let i=0; i < points; i++) { path += `L${(Math.random()-0.5)*pieceSize*1.5},${(Math.random()-0.5)*pieceSize*1.5} `; } path += "Z"; return path; }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[ styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={'#D0D0D0'} />
              <Stop offset="50%" stopColor={baseColor} />
              <Stop offset="100%" stopColor={'#606060'} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          {dentsToRender.map(dent => ( <Ellipse key={dent.id} cx={dent.cx} cy={dent.cy} rx={dent.rx} ry={dent.ry} fill={dent.color} opacity={dent.opacity} transform={`rotate(${(Math.random()-0.5)*15} ${dent.cx} ${dent.cy})`} /> ))}
          {scratchesToRender.map(scratch => ( <Path key={scratch.id} d={scratch.path} stroke={scratchColor} strokeWidth={Math.random() * 1 + 0.5} opacity={scratch.opacity} strokeLinecap="round" /> ))}
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim, index) => (
        <Animated.View key={`piece-${index}-${wallKey}`} style={[ styles.piece, useAnimatedStyle(() => ({ opacity: anim.opacity.value, transform: [ { translateX: anim.translateX.value }, { translateY: anim.translateY.value }, { scale: anim.scale.value }, { rotate: `${anim.rotate.value}deg` } ] })) ]}>
            <Svg width={WALL_WIDTH/4} height={WALL_WIDTH/4} viewBox={`-${WALL_WIDTH/8} -${WALL_WIDTH/8} ${WALL_WIDTH/4} ${WALL_WIDTH/4}`}>
                 <Path d={piecePaths[index]} fill={pieceBaseColor} stroke={pieceBorderColor} strokeWidth="1"/>
            </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#000000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.35, shadowRadius: 6, elevation: 7, backgroundColor: 'transparent', borderRadius: 3, overflow: 'hidden' },
  piece: { position: 'absolute' },
});