// apps/wallBreaker/app/components/walls/BlackHoleCoreWall.tsx
import React, { useMemo, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, RadialGradient, Stop, Circle, Ellipse } from 'react-native-svg';
import Animated, { /* ... same Animated imports ... */
  useSharedValue, useAnimatedStyle, withTiming, Easing, runOnJS, withRepeat, withSequence,
  // interpolateColor, // REMOVED or replaced
} from 'react-native-reanimated';

interface WallProps { /* ... same props ... */
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280; const WALL_HEIGHT = 400; const NUM_DESTRUCTION_VOID_FRAGMENTS = 10; const NUM_STARS = 50;
interface Star { id: string; cx: number; cy: number; r: number; opacity: number; startX: number; startY: number; }
const generateStars = (): Star[] => { /* ... same logic ... */
    const stars: Star[] = []; for(let i=0; i<NUM_STARS; i++) { const angle = Math.random()*Math.PI*2; const dist = WALL_WIDTH/2+Math.random()*WALL_WIDTH; stars.push({id:`star-${i}`,cx:WALL_WIDTH/2+Math.cos(angle)*dist,cy:WALL_HEIGHT/2+Math.sin(angle)*dist,r:Math.random()*1.5+0.5,opacity:0.5+Math.random()*0.5,startX:WALL_WIDTH/2+Math.cos(angle)*dist,startY:WALL_HEIGHT/2+Math.sin(angle)*dist});} return stars;
};
interface SpacetimeFissure { id: string; path: string; color: string; }
const generateFissures = (hpPercentage: number): SpacetimeFissure[] => { /* ... same logic ... */
    const fissures: SpacetimeFissure[] = []; const numFissures=Math.floor((1-hpPercentage)*7); for(let i=0;i<numFissures;i++){if(Math.random()<(1-hpPercentage)){const x1=WALL_WIDTH*0.3+Math.random()*WALL_WIDTH*0.4;const y1=WALL_HEIGHT*0.3+Math.random()*WALL_HEIGHT*0.4;const x2=x1+(Math.random()-0.5)*(WALL_WIDTH*0.5);const y2=y1+(Math.random()-0.5)*(WALL_HEIGHT*0.5);const ctrlX=(x1+x2)/2+(Math.random()-0.5)*50;const ctrlY=(y1+y2)/2+(Math.random()-0.5)*50;fissures.push({id:`fissure-${i}`,path:`M${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`,color:`hsl(${Math.random()*360}, 80%, 60%)`});}} return fissures;
};

export const BlackHoleCoreWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const stars = useMemo(() => generateStars(), [wallKey]);
  const fissures = useMemo(() => generateFissures(hpPercentage), [hpPercentage]);
  const distortionAmount = useSharedValue(0); const starPullProgress = useSharedValue(0);

  useEffect(() => { /* Animations - same logic */
    distortionAmount.value = withRepeat(withTiming(1, {duration: 2000, easing: Easing.inOut(Easing.sin)}), -1, true);
    starPullProgress.value = withRepeat(withTiming(1, {duration: 5000, easing: Easing.linear}), -1, false);
  }, [distortionAmount, starPullProgress, wallKey]);

  const wallOverallOpacity = useSharedValue(1);
  const pieceAnimations = useMemo(() => Array(NUM_DESTRUCTION_VOID_FRAGMENTS).fill(null).map(() => ({ opacity: useSharedValue(0), x: useSharedValue(WALL_WIDTH/2), y: useSharedValue(WALL_HEIGHT/2), scale: useSharedValue(0.1), blur: useSharedValue(0) })), [wallKey]);

  useEffect(() => { /* Reset animations */
    wallOverallOpacity.value=1; pieceAnimations.forEach(p=>{p.opacity.value=0;p.x.value=WALL_WIDTH/2;p.y.value=WALL_HEIGHT/2;p.scale.value=0.1;p.blur.value=0;});
  }, [wallKey,wallOverallOpacity,pieceAnimations]);

  useEffect(() => { /* Destruction animation - same logic */
    if(isDestroying){
      wallOverallOpacity.value=withSequence(withTiming(1.2,{duration:200,easing:Easing.in(Easing.cubic)}),withTiming(0,{duration:300,easing:Easing.out(Easing.cubic)}));
      pieceAnimations.forEach((piece,index)=>{ /* ... piece anim settings ... */
        piece.opacity.value=withTiming(1,{duration:100,delay:400+index*20}); piece.x.value=withTiming((Math.random()-0.5)*WALL_WIDTH*3,{duration:700+Math.random()*200,easing:Easing.out(Easing.poly(4))}); piece.y.value=withTiming((Math.random()-0.5)*WALL_HEIGHT*3,{duration:700+Math.random()*200,easing:Easing.out(Easing.poly(4))}); piece.scale.value=withTiming(0.8+Math.random()*0.5,{duration:600,easing:Easing.elastic(1)}); piece.blur.value=withTiming(5+Math.random()*5,{duration:500}); piece.opacity.value=withTiming(0,{duration:300,delay:800+Math.random()*200});
      });
      const totalAnimationTime=500+1000+300;setTimeout(()=>{runOnJS(onDestructionComplete)();},totalAnimationTime);
    } else {wallOverallOpacity.value=withTiming(1,{duration:200});pieceAnimations.forEach(p=>p.opacity.value=0);}
  },[isDestroying,onDestructionComplete,wallOverallOpacity,pieceAnimations]);

  const gradientId=`blackholeGradient-${wallKey}`;
  const accretionDiskColor1 = '#FFD700'; const accretionDiskColor2 = '#FF4500';
  const voidFragmentPaths = useMemo(() => Array(NUM_DESTRUCTION_VOID_FRAGMENTS).fill(null).map(() => { const r1=WALL_WIDTH/7+Math.random()*(WALL_WIDTH/12); const r2=r1*(0.4+Math.random()*0.3); return `M0,0 C${r1*Math.cos(0)},${r1*Math.sin(0)} ${r2*Math.cos(Math.PI*2/3)},${r2*Math.sin(Math.PI*2/3)} ${r1*Math.cos(Math.PI*4/3)},${r1*Math.sin(Math.PI*4/3)} Z`; }), [wallKey]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, {width:WALL_WIDTH, height:WALL_HEIGHT}, useAnimatedStyle(()=>({opacity:wallOverallOpacity.value}))]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <RadialGradient id={gradientId} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#080808" /> <Stop offset="60%" stopColor="#030303" /> <Stop offset="80%" stopColor={baseColor} />
              <AnimatedStop offset="95%" stopColor={baseColor} animatedProps={useAnimatedStyle(() => ({stopOpacity: 1 - distortionAmount.value * 0.3}))}/>
              <Stop offset="100%" stopColor="#101010" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          {fissures.map(fissure=>(<Path key={fissure.id} d={fissure.path} stroke={fissure.color} strokeWidth="1.5" opacity={0.6*(1-hpPercentage)} fill={fissure.color} fillOpacity={0.1*(1-hpPercentage)}/>))}
          {stars.map(star=>(<AnimatedCircle key={star.id} r={star.r} fill="white" animatedProps={useAnimatedStyle(()=>{const p=starPullProgress.value; const cdf=Math.pow(1-p,3); const cx=WALL_WIDTH/2+(star.startX-WALL_WIDTH/2)*cdf; const cy=WALL_HEIGHT/2+(star.startY-WALL_HEIGHT/2)*cdf; const sx=1+(1-cdf)*3*(Math.abs(star.startX-WALL_WIDTH/2)/(WALL_WIDTH*1.5)); const op=star.opacity*cdf*(1-(1-hpPercentage)*0.5); return{cx,cy,opacity:op,transform:[{scaleX:sx}]};})}/>))}
          <AnimatedEllipse cx={WALL_WIDTH/2} cy={WALL_HEIGHT/2} rx={WALL_WIDTH*0.45} ry={WALL_HEIGHT*0.2} strokeWidth="3" fill="none" animatedProps={useAnimatedStyle(()=>({stroke:distortionAmount.value < 0.5 ? accretionDiskColor1 : accretionDiskColor2, opacity:0.5+distortionAmount.value*0.3, transform:[{rotate:`${distortionAmount.value*10}deg`}]}))}/>
          <AnimatedEllipse cx={WALL_WIDTH/2} cy={WALL_HEIGHT/2} rx={WALL_WIDTH*0.35} ry={WALL_HEIGHT*0.15} strokeWidth="2" fill="none" animatedProps={useAnimatedStyle(()=>({stroke:distortionAmount.value < 0.5 ? accretionDiskColor2 : accretionDiskColor1, opacity:0.4+distortionAmount.value*0.2, transform:[{rotate:`${distortionAmount.value*-15}deg`}]}))}/>
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim,index)=>(<Animated.View key={`void-${index}-${wallKey}`} style={[styles.piece,useAnimatedStyle(()=>({opacity:anim.opacity.value,transform:[{translateX:anim.x.value},{translateY:anim.y.value},{scale:anim.scale.value}]}))]}>
        <Svg width={WALL_WIDTH/6} height={WALL_WIDTH/6} viewBox={`-${WALL_WIDTH/10} -${WALL_WIDTH/10} ${WALL_WIDTH/5} ${WALL_WIDTH/5}`}>
            <Path d={voidFragmentPaths[index]} fill={baseColor} stroke={`hsl(${Math.random()*360},50%,10%)`} strokeWidth="1" opacity="0.9"/>
        </Svg>
      </Animated.View>))}
    </View>
  );
};
const AnimatedStop = Animated.createAnimatedComponent(Stop);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const styles = StyleSheet.create({ /* Styles remain the same */
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative', backgroundColor: '#000000' },
  wallVisualContainer: { elevation: 0, backgroundColor: 'transparent', borderRadius: WALL_WIDTH/2, overflow: 'hidden' },
  piece: { position: 'absolute' },
});