// apps/wallBreaker/app/components/walls/TitaniumWall.tsx
import React, { useMemo, useEffect, useRef } from 'react'; // Added useRef
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, Easing, runOnJS, withRepeat
} from 'react-native-reanimated';

interface WallProps {
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280; const WALL_HEIGHT = 400; const NUM_DESTRUCTION_PLATES = 8;

interface ScorchMark { id: string; cx: number; cy: number; radius: number; opacity: number; }
interface EnergyStressLine { id: string; path: string; opacity: number; }

const generateScorchMarks = (hpPercentage: number): ScorchMark[] => {
  const marks: ScorchMark[] = []; const numMarks = Math.floor((1 - hpPercentage) * 10);
  for (let i = 0; i < numMarks; i++) { if (Math.random() > hpPercentage * 0.9) { marks.push({ id: `scorch-${i}`, cx: Math.random() * WALL_WIDTH, cy: Math.random() * WALL_HEIGHT, radius: Math.random() * 20 + 10, opacity: 0.2 + Math.random() * 0.3 }); } }
  return marks;
};
const generateStressLines = (hpPercentage: number): EnergyStressLine[] => {
    const lines: EnergyStressLine[] = []; const numLines = Math.floor((1-hpPercentage) * 7);
    for(let i=0; i < numLines; i++) { if(Math.random() > hpPercentage) { const x1 = Math.random() * WALL_WIDTH; const y1 = Math.random() * WALL_HEIGHT; const x2 = x1 + (Math.random()-0.5) * 100; const y2 = y1 + (Math.random()-0.5) * 100; const ctrlX1 = x1 + (Math.random()-0.5) * 50; const ctrlY1 = y1 + (Math.random()-0.5) * 50; const ctrlX2 = x2 + (Math.random()-0.5) * 50; const ctrlY2 = y2 + (Math.random()-0.5) * 50; lines.push({ id: `stress-${i}`, path: `M${x1} ${y1} C ${ctrlX1} ${ctrlY1}, ${ctrlX2} ${ctrlY2}, ${x2} ${y2}`, opacity: 0.3 + Math.random() * 0.4 }); } }
    return lines;
}

export const TitaniumWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const scorchMarks = useMemo(() => generateScorchMarks(hpPercentage), [hpPercentage]);
  const stressLines = useMemo(() => generateStressLines(hpPercentage), [hpPercentage]);
  const wallOverallOpacity = useSharedValue(1);
  const wallSheenPosition = useSharedValue(0);

  // CORRECTED: Initialize pieceAnimations using useRef
  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_PLATES).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      scale: useSharedValue(0.2),
      rotateX: useSharedValue(0), // For 3D-like rotation
      rotateZ: useSharedValue(0)  // For 2D rotation
    }))
  );
  const pieceAnimations = pieceAnimRefs.current; // Get the stable array of shared values

  const animatedWallStyle = useAnimatedStyle(() => ({ opacity: wallOverallOpacity.value }));

  useEffect(() => {
    wallOverallOpacity.value = 1;
    wallSheenPosition.value = 0; // Reset sheen position on wallKey change
    pieceAnimations.forEach(p => {
        p.opacity.value = 0;
        p.translateX.value = WALL_WIDTH / 2;
        p.translateY.value = WALL_HEIGHT / 2;
        p.scale.value = 0.2;
        p.rotateX.value = 0;
        p.rotateZ.value = 0;
    });
    // Start sheen animation (or restart if wallKey changed)
    wallSheenPosition.value = withRepeat(withTiming(1, { duration: 2500, easing: Easing.linear }), -1, false);
  },[wallKey, wallOverallOpacity, pieceAnimations, wallSheenPosition]); // Added pieceAnimations here, it's stable

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withTiming(0, { duration: 300, easing: Easing.ease });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 100, delay: index * 35 });
        piece.translateX.value = withTiming((Math.random() - 0.5) * WALL_WIDTH * 1.8, { duration: 700 + Math.random() * 250, easing: Easing.out(Easing.exp) });
        piece.translateY.value = withTiming((Math.random() - 0.5) * WALL_HEIGHT * 1.8, { duration: 700 + Math.random() * 250, easing: Easing.out(Easing.exp) });
        piece.scale.value = withTiming(1, { duration: 500 + Math.random() * 200, easing: Easing.out(Easing.back(0.8)) });
        piece.rotateX.value = withTiming( (Math.random() > 0.5 ? 1 : -1) * (45 + Math.random() * 45), {duration: 600, easing: Easing.elastic(1)});
        piece.rotateZ.value = withTiming( (Math.random() - 0.5) * 300, { duration: 800 + Math.random() * 200, easing: Easing.linear });
        piece.opacity.value = withTiming(0, { duration: 250, delay: 600 + Math.random() * 200 });
      });
      const totalAnimationTime = 900 + 300;
      setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else {
      // Ensure opacity is reset if not destroying (e.g., after a quick destroy and new wall)
      wallOverallOpacity.value = withTiming(1, {duration: 200});
      pieceAnimations.forEach(p => p.opacity.value = 0); // Hide pieces if not destroying
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const gradientId = `titaniumGradient-${wallKey}`;
  const sheenGradientId = `titaniumSheen-${wallKey}`;
  const stressLineFixedColor = '#E0FFFF';
  const scorchMarkFixedColor = '#3A3A3A';
  const brushLineColor1 = '#C0C0C0';
  const brushLineColor2 = '#B0B0B0';
  const plateBorderColor = '#708090';

  const platePaths = useMemo(() => Array(NUM_DESTRUCTION_PLATES).fill(null).map(() => { const w = WALL_WIDTH / 2.5 + Math.random() * (WALL_WIDTH/10); const h = WALL_HEIGHT / 4 + Math.random() * (WALL_HEIGHT/10); return `M0,0 L${w},${Math.random()*h*0.2} L${w*0.9 + Math.random()*w*0.2},${h} L${Math.random()*w*0.2},${h*0.9 + Math.random()*h*0.2} Z`; }), [wallKey]);

  const animatedSheenStyle = useAnimatedStyle(() => ({
    // Ensure wallSheenPosition.value is used correctly for translation
    transform: [{translateX: (wallSheenPosition.value - 0.5) * (WALL_WIDTH * 1.5)}]
  }));

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[ styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={'#E8E8E8'} />
              <Stop offset="50%" stopColor={baseColor} />
              <Stop offset="100%" stopColor={'#A0A0A0'} />
            </LinearGradient>
            <LinearGradient id={sheenGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="white" stopOpacity="0"/>
                <Stop offset="40%" stopColor="white" stopOpacity="0.4"/>
                <Stop offset="60%" stopColor="white" stopOpacity="0.4"/>
                <Stop offset="100%" stopColor="white" stopOpacity="0"/>
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
           {Array(Math.floor(WALL_HEIGHT / 5)).fill(0).map((_, i) => ( <Path key={`brush-${i}-${wallKey}`} d={`M0 ${i*5 + Math.random()*2} H${WALL_WIDTH}`} stroke={(i%2 === 0) ? brushLineColor1 : brushLineColor2} strokeWidth={Math.random()*0.5 + 0.25} opacity={0.3}/> ))}
          {scorchMarks.map(mark => ( <Circle key={mark.id} cx={mark.cx} cy={mark.cy} r={mark.radius} fill={scorchMarkFixedColor} opacity={mark.opacity * (1-hpPercentage*0.5)} /> ))}
          {stressLines.map(line => ( <Path key={line.id} d={line.path} stroke={stressLineFixedColor} strokeWidth={0.5 + Math.random()*1} opacity={line.opacity * (1-hpPercentage*0.7)} fill="none" strokeLinecap="round"/> ))}

          {/* Sheen effect: Ensure this Animated.View is correctly structured if it's an issue */}
          {/* It's an Animated.View with a style from useAnimatedStyle, which is fine. */}
          <Animated.View style={[{width: WALL_WIDTH/2, height: WALL_HEIGHT, position:'absolute'}, animatedSheenStyle]}>
            <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${sheenGradientId})`} />
          </Animated.View>
        </Svg>
      </Animated.View>

      {pieceAnimations.map((anim, index) => (
        <Animated.View
          key={`piece-${index}-${wallKey}`}
          style={[
            styles.piece,
            // This useAnimatedStyle is fine because `anim` contains stable shared values
            useAnimatedStyle(() => ({
              opacity: anim.opacity.value,
              transform: [
                { perspective: 800 }, // For 3D rotation effect
                { translateX: anim.translateX.value },
                { translateY: anim.translateY.value },
                { scale: anim.scale.value },
                { rotateX: `${anim.rotateX.value}deg` },
                { rotateZ: `${anim.rotateZ.value}deg` }
              ]
            }))
          ]}
        >
            <Svg width={WALL_WIDTH/2} height={WALL_HEIGHT/3.5} viewBox={`0 0 ${WALL_WIDTH/2.5} ${WALL_HEIGHT/4}`}>
                 <Path d={platePaths[index]} fill={`url(#${gradientId})`} stroke={plateBorderColor} strokeWidth="1"/>
            </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#B0C4DE', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 10, backgroundColor: 'transparent', borderRadius: 4, overflow: 'hidden' },
  // The shadowColor prop above is on a React Native View (Animated.View), which is fine for native.
  // If this error "React does not recognize the shadowColor prop on a DOM element" persists on WEB,
  // you might need to conditionally apply shadow styles for web using Platform.select or a different approach.
  piece: { position: 'absolute' },
});