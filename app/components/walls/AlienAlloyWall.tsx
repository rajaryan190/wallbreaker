// apps/wallBreaker/app/components/walls/AlienAlloyWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, Easing, runOnJS, withRepeat, withSequence,
} from 'react-native-reanimated';

interface WallProps {
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280; const WALL_HEIGHT = 400; const NUM_DESTRUCTION_GLOOPS = 12;

interface EnergyWebLine { id: string; path: string; opacity: number; }
interface BioLuminescentSpot { id: string; cx: number; cy: number; r: number; color: string; }

const generateEnergyWeb = (hpPercentage: number): EnergyWebLine[] => {
    const web: EnergyWebLine[] = []; const numLines = 5 + Math.floor((1-hpPercentage) * 15);
    for(let i=0; i < numLines; i++) { const x1=Math.random()*WALL_WIDTH; const y1=Math.random()*WALL_HEIGHT; const x2=Math.random()*WALL_WIDTH; const y2=Math.random()*WALL_HEIGHT; const ctrlX1=(x1+x2)/2+(Math.random()-0.5)*WALL_WIDTH*0.3; const ctrlY1=(y1+y2)/2+(Math.random()-0.5)*WALL_HEIGHT*0.3; web.push({id:`web-${i}`,path:`M${x1} ${y1} Q ${ctrlX1} ${ctrlY1} ${x2} ${y2}`,opacity:0.2+Math.random()*0.3+(1-hpPercentage)*0.3});} return web;
}
const generateBioSpots = (hpPercentage: number): BioLuminescentSpot[] => {
    const spots: BioLuminescentSpot[] = []; const numSpots = 3 + Math.floor(hpPercentage * 5);
    for(let i=0; i < numSpots; i++) { spots.push({id:`bio-spot-${i}`,cx:Math.random()*WALL_WIDTH,cy:Math.random()*WALL_HEIGHT,r:Math.random()*8+4,color:`hsl(${180+Math.random()*120}, 70%, 60%)`});} return spots;
}

export const AlienAlloyWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const energyWebLines = useMemo(() => generateEnergyWeb(hpPercentage), [hpPercentage]);
  const bioSpots = useMemo(() => generateBioSpots(hpPercentage), [hpPercentage]);
  const colorShift = useSharedValue(0);
  const spotPulse = useSharedValue(0.5);
  const wallOverallOpacity = useSharedValue(1);

  const gradientColor1Start = baseColor;
  const gradientColor1Mid = '#00CED1';
  const gradientColor1End = '#DA70D6'; // Not used directly in animated stops, but was in original
  const gradientColor2Start = '#2E8B57';
  const gradientColor2Mid = '#483D8B';
  const gradientColor2End = '#8A2BE2';
  const fixedDarkerBase = '#2F4F4F';

  const pieceAnimRefs = useRef(
    Array(NUM_DESTRUCTION_GLOOPS).fill(null).map(() => ({
      opacity: useSharedValue(0),
      x: useSharedValue(WALL_WIDTH / 2),
      y: useSharedValue(WALL_HEIGHT / 2),
      scale: useSharedValue(0.2),
      skewX: useSharedValue(0),
      skewY: useSharedValue(0),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  // --- DEBUG LOGS ---
  console.log(`AlienAlloyWall Render (${wallKey}):`);
  console.log('  isDestroying:', typeof isDestroying, isDestroying);
  console.log('  onDestructionComplete:', typeof onDestructionComplete);
  console.log('  wallKey:', typeof wallKey, wallKey);
  console.log('  wallOverallOpacity type:', typeof wallOverallOpacity);
  console.log('  pieceAnimations type:', typeof pieceAnimations, 'is array:', Array.isArray(pieceAnimations), 'length:', pieceAnimations?.length);
  if (pieceAnimations && pieceAnimations.length > 0) {
    console.log('  pieceAnimations[0] type:', typeof pieceAnimations[0]);
  }
  // --- END DEBUG LOGS ---

  const animatedStop1Style = useAnimatedStyle(() => ({ stopColor: colorShift.value < 0.5 ? gradientColor1Start : gradientColor1Mid }));
  const animatedStop2Style = useAnimatedStyle(() => ({ stopColor: colorShift.value < 0.5 ? gradientColor2Start : gradientColor2Mid }));
  const animatedStop3Style = useAnimatedStyle(() => ({ stopColor: colorShift.value < 0.5 ? fixedDarkerBase : gradientColor2End }));
  const animatedWallOpacityStyle = useAnimatedStyle(()=>({opacity: wallOverallOpacity.value}));

  useEffect(() => {
    colorShift.value = withRepeat(withTiming(1, {duration: 3000, easing: Easing.linear}), -1, true);
    spotPulse.value = withRepeat(withTiming(1, {duration: 1200, easing: Easing.inOut(Easing.ease)}), -1, true);
  }, [colorShift, spotPulse, wallKey]);

  useEffect(() => {
    // This effect resets the wall's visual state when the wallKey changes.
    console.log(`AlienAlloyWall (${wallKey}): Resetting effect triggered.`);
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => {
        p.opacity.value=0;
        p.x.value=WALL_WIDTH/2;
        p.y.value=WALL_HEIGHT/2;
        p.scale.value=0.2;
        p.skewX.value=0;
        p.skewY.value=0;
    });
  }, [wallKey, wallOverallOpacity]); // REMOVED pieceAnimations from here

  useEffect(() => {
    // This effect handles the destruction animation.
    if (isDestroying) {
      console.log(`AlienAlloyWall (${wallKey}): Destruction effect triggered (isDestroying: true).`);
      wallOverallOpacity.value = withTiming(0, { duration: 400, easing: Easing.bezier(0.5, 0, 0.5, 1) });
      pieceAnimations.forEach((piece, index) => {
        piece.opacity.value = withTiming(1, { duration: 150, delay: index * 30 });
        piece.x.value = withTiming((Math.random()-0.5) * WALL_WIDTH * 1.5, { duration: 800+Math.random()*300, easing: Easing.out(Easing.quad) });
        piece.y.value = withTiming(WALL_HEIGHT*0.3 + Math.random()*WALL_HEIGHT, { duration: 800+Math.random()*300, easing: Easing.bounce });
        piece.scale.value = withTiming(0.8 + Math.random()*0.4, { duration: 700+Math.random()*200, easing: Easing.elastic(2) });
        piece.skewX.value = withTiming((Math.random()-0.5) * 30, {duration: 600, easing: Easing.elastic(1)});
        piece.skewY.value = withTiming((Math.random()-0.5) * 30, {duration: 600, easing: Easing.elastic(1)});
        piece.opacity.value = withTiming(0, { duration: 300, delay: 600+Math.random()*200 });
      });
      const totalAnimationTime = 1000 + 300;
      setTimeout(() => { runOnJS(onDestructionComplete)(); }, totalAnimationTime);
    } else {
      // This handles resetting if isDestroying becomes false, perhaps if a destruction was interrupted
      // or if the wall component is re-rendered with isDestroying=false without a wallKey change.
      console.log(`AlienAlloyWall (${wallKey}): Destruction effect ELSE block (isDestroying: false).`);
      wallOverallOpacity.value = withTiming(1, {duration:200});
      pieceAnimations.forEach(p => p.opacity.value = 0);
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations]);

  const gradientId = `alienGradient-${wallKey}`;
  const webColor = '#7FFF00';
  const gloopPaths = useMemo(() => Array(NUM_DESTRUCTION_GLOOPS).fill(null).map(() => { const r1 = WALL_WIDTH/8 + Math.random()*(WALL_WIDTH/10); const r2 = r1 * (0.5 + Math.random()*0.3); return `M0,0 C${r1},0 ${r1},${r2} ${r1*0.7},${r2*1.5} S0,${r1*2} -${r1*0.7},${r2*1.5} S-${r1},0 0,0 Z`; }), [wallKey]);
  const pieceFillColors = [baseColor, '#3CB371', '#BA55D3', '#20B2AA', '#66CDAA'];

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[ styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallOpacityStyle ]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <RadialGradient id={gradientId} cx="50%" cy="50%" r="70%">
                <AnimatedStop offset="0%" animatedProps={animatedStop1Style} />
                <AnimatedStop offset="60%" animatedProps={animatedStop2Style} />
                <AnimatedStop offset="100%" animatedProps={animatedStop3Style} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          {bioSpots.map(spot => ( <AnimatedCircle key={`${spot.id}-${wallKey}`} cx={spot.cx} cy={spot.cy} animatedProps={useAnimatedStyle(() => ({ r: spot.r * (0.8 + spotPulse.value * 0.4), opacity: 0.5 + spotPulse.value * 0.4 }))} fill={spot.color} /> ))}
          {energyWebLines.map(line => ( <Path key={`${line.id}-${wallKey}`} d={line.path} stroke={webColor} strokeWidth={0.5 + Math.random()*0.8} opacity={line.opacity * (0.5 + spotPulse.value*0.5)} fill="none" strokeLinecap="round"/> ))}
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim, index) => (
        <Animated.View
          key={`gloop-${index}-${wallKey}`}
          style={[
            styles.piece,
            useAnimatedStyle(()=>({opacity: anim.opacity.value, transform:[{translateX:anim.x.value}, {translateY:anim.y.value}, {scale: anim.scale.value}, {skewX: `${anim.skewX.value}deg`}, {skewY: `${anim.skewY.value}deg`}]}))
          ]}
        >
            <Svg width={WALL_WIDTH/4} height={WALL_WIDTH/4} viewBox={`-${WALL_WIDTH/6} -${WALL_WIDTH/6} ${WALL_WIDTH/3} ${WALL_WIDTH/3}`}>
                 <Path d={gloopPaths[index]} fill={pieceFillColors[index % pieceFillColors.length]} opacity="0.85"/>
            </Svg>
        </Animated.View>
      ))}
    </View>
  );
};
const AnimatedStop = Animated.createAnimatedComponent(Stop);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#7FFF00', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 12, elevation: 11, backgroundColor: 'transparent', borderRadius: 15, overflow: 'hidden' },
  piece: { position: 'absolute' },
});