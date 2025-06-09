// apps/wallBreaker/app/components/walls/ChampionsGateWall.tsx
import React, { useMemo, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Defs, LinearGradient, RadialGradient, Stop, Polygon, Text as SvgText, Circle } from 'react-native-svg';
import Animated, { /* ... same Animated imports ... */
  useSharedValue, useAnimatedStyle, withTiming, Easing, runOnJS, withRepeat, withSequence,
  // interpolateColor, // REMOVED or replaced
} from 'react-native-reanimated';
// import { darkenColor } from '../../utils'; // REMOVED

interface WallProps { /* ... same props ... */
  currentHp: number; maxHp: number; baseColor: string; isDestroying: boolean; onDestructionComplete: () => void; wallKey: string;
}

const WALL_WIDTH = 280; const WALL_HEIGHT = 400; const NUM_DESTRUCTION_CRYSTALS = 18;
interface Gemstone { id: string; points: string; color: string; opacity: number; }
interface EngravingLine { id: string; path: string; opacity: number; }
const generateGemstones = (hpPercentage: number): Gemstone[] => { /* ... same logic, fixed colors for gems ... */
    const gems:Gemstone[]=[]; const numGems=3+Math.floor(hpPercentage*3); const gemColors=['#FF4500','#1E90FF','#32CD32','#DA70D6'];
    for(let i=0;i<numGems;i++){const cx=WALL_WIDTH*(0.2+Math.random()*0.6); const cy=WALL_HEIGHT*(0.2+Math.random()*0.6); const r=15+Math.random()*10; let points=""; const facets=5+Math.floor(Math.random()*3); for(let j=0;j<facets;j++){const angle=(j/facets)*Math.PI*2; const length=r*(0.7+Math.random()*0.3); points+=`${cx+Math.cos(angle)*length},${cy+Math.sin(angle)*length} `;} gems.push({id:`gem-${i}`,points,color:gemColors[i%gemColors.length],opacity:0.7+hpPercentage*0.3});} return gems;
};
const generateEngravings = (hpPercentage: number): EngravingLine[] => { /* ... same logic ... */
    const engravings:EngravingLine[]=[]; const numLines=8+Math.floor(hpPercentage*7);
    for(let i=0;i<numLines;i++){const sx=Math.random()*WALL_WIDTH;const sy=Math.random()*WALL_HEIGHT;const l=30+Math.random()*50;const a=Math.random()*Math.PI*2;const ex=sx+Math.cos(a)*l;const ey=sy+Math.sin(a)*l;const cx1=sx+Math.cos(a+Math.PI/4)*l*0.4;const cy1=sy+Math.sin(a+Math.PI/4)*l*0.4;const cx2=ex-Math.cos(a+Math.PI/4)*l*0.4;const cy2=ey-Math.sin(a+Math.PI/4)*l*0.4;engravings.push({id:`engrave-${i}`,path:`M${sx} ${sy} C ${cx1} ${cy1} ${cx2} ${cy2} ${ex} ${ey}`,opacity:0.3+hpPercentage*0.4});} return engravings;
};

export const ChampionsGateWall: React.FC<WallProps> = ({ currentHp, maxHp, baseColor, isDestroying, onDestructionComplete, wallKey }) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const gemstones = useMemo(() => generateGemstones(hpPercentage), [hpPercentage]);
  const engravings = useMemo(() => generateEngravings(hpPercentage), [hpPercentage]);
  const shimmerOpacity = useSharedValue(0.1); const lightRayRotation = useSharedValue(0);

  useEffect(() => { /* Animations - same logic */
    shimmerOpacity.value=withRepeat(withSequence(withTiming(0.4,{duration:1500,easing:Easing.inOut(Easing.ease)}),withTiming(0.1,{duration:1500,easing:Easing.inOut(Easing.ease)})),-1,true); lightRayRotation.value=withRepeat(withTiming(360,{duration:20000,easing:Easing.linear}),-1,false);
  }, [shimmerOpacity,lightRayRotation,wallKey]);

  const wallOverallOpacity = useSharedValue(1);
  const pieceAnimations = useMemo(() => Array(NUM_DESTRUCTION_CRYSTALS).fill(null).map(() => ({ opacity: useSharedValue(0), x: useSharedValue(WALL_WIDTH/2), y: useSharedValue(WALL_HEIGHT/2), scale: useSharedValue(0.1), rotate: useSharedValue(0) })), [wallKey]);

  useEffect(() => { /* Reset */
    wallOverallOpacity.value=1;pieceAnimations.forEach(p=>{p.opacity.value=0;p.x.value=WALL_WIDTH/2;p.y.value=WALL_HEIGHT/2;p.scale.value=0.1;p.rotate.value=0;});
  }, [wallKey,wallOverallOpacity,pieceAnimations]);

  useEffect(() => { /* Destruction - same logic */
    if(isDestroying){
      wallOverallOpacity.value=withTiming(0,{duration:500,easing:Easing.out(Easing.exp)});
      pieceAnimations.forEach((piece,index)=>{ /* ... piece anim settings ... */
        piece.opacity.value=withTiming(1,{duration:150,delay:index*15+Math.random()*100});piece.x.value=withTiming((Math.random()-0.5)*WALL_WIDTH*2.2,{duration:600+Math.random()*300,easing:Easing.out(Easing.poly(3))});piece.y.value=withTiming((Math.random()-0.5)*WALL_HEIGHT*2.2,{duration:600+Math.random()*300,easing:Easing.out(Easing.poly(3))});piece.scale.value=withTiming(0.7+Math.random()*0.6,{duration:500+Math.random()*200,easing:Easing.out(Easing.elastic(1))});piece.rotate.value=withTiming((Math.random()-0.5)*720,{duration:700+Math.random()*200,easing:Easing.linear});piece.opacity.value=withTiming(0,{duration:300,delay:500+Math.random()*200});
      });
      const totalAnimationTime=800+400;setTimeout(()=>{runOnJS(onDestructionComplete)();},totalAnimationTime);
    }else{wallOverallOpacity.value=withTiming(1,{duration:200});pieceAnimations.forEach(p=>p.opacity.value=0);}
  },[isDestroying,onDestructionComplete,wallOverallOpacity,pieceAnimations]);

  const gradientId = `championGold-${wallKey}`;
  const fixedEngravingColor = '#B8860B'; // DarkGoldenrod
  const fixedHighlightColor = '#FFFACD'; // LemonChiffon
  const fixedDarkerBase = '#DAA520'; // Goldenrod (darker than base #FFD700)

  const crystalPaths = useMemo(() => Array(NUM_DESTRUCTION_CRYSTALS).fill(null).map(() => { const s=WALL_WIDTH/7+Math.random()*(WALL_WIDTH/14); let p="M0,0 "; const np=3+Math.floor(Math.random()*3); for(let i=0;i<np;i++){const a=(i/np)*Math.PI*2+(Math.random()-0.5)*0.5; const l=s*(0.5+Math.random()*0.8);p+=`L${Math.cos(a)*l},${Math.sin(a)*l} `;} p+="Z"; return p; }), [wallKey]);
  const crystalPieceColors = [baseColor, fixedHighlightColor, '#FF6347', '#4682B4']; // Tomato, SteelBlue

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, {width:WALL_WIDTH,height:WALL_HEIGHT}, useAnimatedStyle(()=>({opacity:wallOverallOpacity.value}))]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%"> <Stop offset="0%" stopColor={fixedHighlightColor}/> <Stop offset="50%" stopColor={baseColor}/> <Stop offset="100%" stopColor={fixedDarkerBase}/> </LinearGradient>
            <RadialGradient id={`lightRayGrad-${wallKey}`} cx="50%" cy="50%" r="50%"> <Stop offset="0%" stopColor="white" stopOpacity="0.5"/> <Stop offset="100%" stopColor="white" stopOpacity="0"/> </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`}/>
          <Animated.View style={[{position:'absolute',width:'100%',height:'100%'},useAnimatedStyle(()=>({transform:[{rotate:`${lightRayRotation.value}deg`}]}))]}>
            {Array(8).fill(0).map((_,i)=>(<Path key={`ray-${i}`} d={`M${WALL_WIDTH/2},${WALL_HEIGHT/2} l0,-${WALL_HEIGHT*0.7} a${WALL_WIDTH/16},${WALL_HEIGHT/16} 0 0,0 ${WALL_WIDTH/16},0 Z`} fill={`url(#lightRayGrad-${wallKey})`} opacity={0.3+Math.sin(i/8*Math.PI*2+lightRayRotation.value/90)*0.15} transform={`rotate(${i*45} ${WALL_WIDTH/2} ${WALL_HEIGHT/2})`}/>))}
          </Animated.View>
          {engravings.map(line=>(<Path key={line.id} d={line.path} stroke={fixedEngravingColor} strokeWidth="0.7" opacity={line.opacity} fill="none"/>))}
          {gemstones.map(gem=>(<AnimatedPolygon key={gem.id} points={gem.points} fill={gem.color} stroke={'#808080'} strokeWidth="1" animatedProps={useAnimatedStyle(()=>({opacity:gem.opacity*(0.7+shimmerOpacity.value*0.6)}))}/>))}
          <Circle cx={WALL_WIDTH/2} cy={WALL_HEIGHT/2} r={WALL_WIDTH/5} fill="none" stroke={fixedHighlightColor} strokeWidth="3" opacity={0.7*hpPercentage}/>
          <SvgText x={WALL_WIDTH/2} y={WALL_HEIGHT/2+5} fill={fixedHighlightColor} fontSize="16" fontWeight="bold" textAnchor="middle" opacity={0.8*hpPercentage}>CHAMPION</SvgText>
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim,index)=>(<Animated.View key={`crystal-${index}-${wallKey}`} style={[styles.piece,useAnimatedStyle(()=>({opacity:anim.opacity.value,transform:[{translateX:anim.x.value},{translateY:anim.y.value},{scale:anim.scale.value},{rotate:`${anim.rotate.value}deg`}]}))]}>
        <Svg width={WALL_WIDTH/6} height={WALL_WIDTH/6} viewBox={`-${WALL_WIDTH/10} -${WALL_WIDTH/10} ${WALL_WIDTH/5} ${WALL_WIDTH/5}`}>
            <Path d={crystalPaths[index]} fill={crystalPieceColors[index % crystalPieceColors.length]} stroke={fixedDarkerBase} strokeWidth="0.5"/>
        </Svg>
      </Animated.View>))}
    </View>
  );
};
const AnimatedPolygon=Animated.createAnimatedComponent(Polygon);
// const AnimatedStop = Animated.createAnimatedComponent(Stop); // Not used dynamically here
const styles = StyleSheet.create({ /* Styles remain the same */
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { shadowColor: '#FFD700', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 15, elevation: 15, backgroundColor: 'transparent', borderRadius: 8, overflow: 'hidden' },
  piece: { position: 'absolute' },
});