// apps/wallBreaker/app/components/walls/PaperSheetsWall.tsx
import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet, Platform } from 'react-native'; // Added Platform
import Svg, { Rect, Path, Defs, Filter, feTurbulence, feDisplacementMap, G } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
  withDelay,
  withSequence,
  SharedValue,
} from 'react-native-reanimated';

interface WallProps {
  currentHp: number;
  maxHp: number;
  baseColor: string;
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 480;
const WALL_HEIGHT = 500;

const TILE_ROWS = 8;
const TILES_PER_ROW = 6;
const TOTAL_TILES = TILE_ROWS * TILES_PER_ROW;
const GROUT_THICKNESS = 1.25; // Slightly thicker grout for more defined tiles

const TILE_HEIGHT = (WALL_HEIGHT - (TILE_ROWS - 1) * GROUT_THICKNESS) / TILE_ROWS;
const TILE_WIDTH = (WALL_WIDTH - (TILES_PER_ROW - 1) * GROUT_THICKNESS) / TILES_PER_ROW;

const NUM_DESTRUCTION_PIECES = Math.floor(TOTAL_TILES / 2.2); // Animate a good portion

interface PaperTileData {
  id: string;
  x: number;
  y: number;
  opacity: number;
  rotation: number;
  crackPaths: string[];
  fillColor: string;
  isHistoricallyBroken: boolean;
}

interface PieceAnimData {
  opacity: SharedValue<number>;
  translateX: SharedValue<number>;
  translateY: SharedValue<number>;
  rotate: SharedValue<number>;
  scale: SharedValue<number>;
  initialFill: SharedValue<string>;
  initialCracks: SharedValue<string[]>;
}

const getDarkerShade = (hexColor: string, magnitude: number): string => {
  hexColor = hexColor.replace(`#`, ``);
  if (hexColor.length === 3) hexColor = hexColor.split('').map(char => char + char).join('');
  const num = parseInt(hexColor, 16);
  let r = (num >> 16) - magnitude;
  let g = ((num >> 8) & 0x00FF) - magnitude;
  let b = (num & 0x0000FF) - magnitude;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

const generateCracksOnTile = (tileWidth: number, tileHeight: number, damageFactor: number): string[] => {
  const paths: string[] = [];
  if (damageFactor < 0.25) return [];
  const numCracks = Math.min(4, Math.ceil(damageFactor * 4));
  for (let i = 0; i < numCracks; i++) {
    const startX = Math.random() * tileWidth;
    const startY = Math.random() * tileHeight;
    let path = `M${startX.toFixed(1)},${startY.toFixed(1)}`;
    const segments = 1 + Math.floor(Math.random() * (damageFactor > 0.6 ? 2 : 1));
    let currentX = startX;
    let currentY = startY;
    for (let j = 0; j < segments; j++) {
      const length = Math.random() * (Math.min(tileWidth, tileHeight) / 5) + (Math.min(tileWidth, tileHeight) / 9);
      const angle = (Math.random() - 0.5) * Math.PI * 1.7;
      const nextX = Math.max(0, Math.min(tileWidth, currentX + Math.cos(angle) * length));
      const nextY = Math.max(0, Math.min(tileHeight, currentY + Math.sin(angle) * length));
      path += ` L${nextX.toFixed(1)},${nextY.toFixed(1)}`;
      currentX = nextX;
      currentY = nextY;
    }
    paths.push(path);
  }
  return paths;
};

const generatePaperTileLayout = (hpPercentage: number, baseTileColor: string): PaperTileData[] => {
  const tiles: PaperTileData[] = [];
  const damageDoneFraction = 1 - hpPercentage;
  const numVisuallyBrokenTiles = Math.floor(damageDoneFraction * TOTAL_TILES);
  let brokenTilesCounter = 0;

  for (let r = 0; r < TILE_ROWS; r++) {
    for (let c = 0; c < TILES_PER_ROW; c++) {
      const tileX = c * (TILE_WIDTH + GROUT_THICKNESS);
      const tileY = r * (TILE_HEIGHT + GROUT_THICKNESS);
      const tileId = `ptile-${r}-${c}`;
      
      let tileOpacity = 1;
      let tileRotation = 0;
      let tileSpecificDamageFactor = 0;
      let currentTileFillColor = baseTileColor;
      let isHistoricallyBroken = false;

      if (brokenTilesCounter < numVisuallyBrokenTiles) {
        isHistoricallyBroken = true;
        tileSpecificDamageFactor = 0.5 + Math.random() * 0.5; // More pronounced damage factor
        tileOpacity = 0.6 + Math.random() * 0.3;       // Less transparent, more "solid but damaged"
        currentTileFillColor = getDarkerShade(baseTileColor, 15 + Math.floor(Math.random() * 15));
        tileRotation = (Math.random() - 0.5) * (6 + Math.random() * 6); // Increased rotation for 3D dislodging
        if (Math.random() < 0.2) tileOpacity = Math.max(0.3, tileOpacity - 0.15);
        brokenTilesCounter++;
      } else {
        tileOpacity = 0.96 + Math.random() * 0.04;
        currentTileFillColor = baseTileColor;
        tileSpecificDamageFactor = 0;
      }
      
       tiles.push({
          id: tileId,
          x: tileX,
          y: tileY,
          opacity: tileOpacity,
          rotation: tileRotation,
          crackPaths: generateCracksOnTile(TILE_WIDTH, TILE_HEIGHT, tileSpecificDamageFactor),
          fillColor: currentTileFillColor,
          isHistoricallyBroken,
      });
    }
  }
  return tiles;
};

interface PaperTilePieceProps {
    animData: PieceAnimData;
    pieceKey: string;
    tileBorderColor: string;
    textureBaseFrequency?: string;
    textureScale?: string; // Changed to string for feDisplacementMap scale
}

const PaperTilePiece: React.FC<PaperTilePieceProps> = React.memo(({
    animData,
    pieceKey,
    tileBorderColor,
    textureBaseFrequency = "0.35 0.6", // Slightly less fine for more visible texture
    textureScale = "0.15" // Scale for displacement map
}) => {
    const animatedStyle = useAnimatedStyle(() => {
        return {
            opacity: animData.opacity.value,
            transform: [
                { translateX: animData.translateX.value },
                { translateY: animData.translateY.value },
                { rotate: `${animData.rotate.value}deg` },
                { scale: animData.scale.value },
            ],
            // Add shadow to the piece itself for a 3D effect
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 1, height: 2 },
                    shadowOpacity: 0.2,
                    shadowRadius: 2,
                },
                android: {
                    elevation: 3,
                },
                web: { // Basic box shadow for web
                    boxShadow: '2px 2px 4px rgba(0,0,0,0.2)',
                }
            }),
        };
    });
    const uniqueFilterId = `paperTileTexture-dpiece-${pieceKey}`;
    return (
        <Animated.View style={[styles.pieceBase, animatedStyle]}>
            <Svg width={TILE_WIDTH} height={TILE_HEIGHT} viewBox={`0 0 ${TILE_WIDTH} ${TILE_HEIGHT}`}>
                <Defs>
                    <Filter id={uniqueFilterId} x="0" y="0" width="100%" height="100%">
                        <feTurbulence type="fractalNoise" baseFrequency={textureBaseFrequency} numOctaves="1" seed={(pieceKey.length + pieceKey.charCodeAt(0)) % 12} result="T_NOISE_DPIECE"/>
                        <feDisplacementMap in="SourceGraphic" in2="T_NOISE_DPIECE" scale={textureScale} xChannelSelector="R" yChannelSelector="G"/>
                    </Filter>
                </Defs>
                <Rect
                    x="0" y="0"
                    width={TILE_WIDTH} height={TILE_HEIGHT}
                    fill={animData.initialFill.value}
                    stroke={tileBorderColor}
                    strokeWidth={0.35} // Slightly thicker border for pieces
                    filter={`url(#${uniqueFilterId})`}
                    rx="0.2" ry="0.2" // Slightly more rounded for a bit of edge highlight
                />
                {animData.initialCracks.value.map((d, crackIndex) => (
                     <Path
                        key={`dpiece-${pieceKey}-crack-${crackIndex}`}
                        d={d}
                        stroke={getDarkerShade(animData.initialFill.value, 55)}
                        strokeWidth={0.2 + Math.random() * 0.15}
                        fill="none"
                        strokeLinecap="round"
                        opacity={0.45}
                    />
                ))}
            </Svg>
        </Animated.View>
    );
});


export const PaperSheetsWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  baseColor,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const hpPercentage = maxHp > 0 ? Math.max(0, currentHp / maxHp) : 0;
  const wallOverallOpacity = useSharedValue(1);

  const paperTiles = useMemo(
    () => generatePaperTileLayout(hpPercentage, baseColor),
    [hpPercentage, baseColor]
  );
  const groutBackgroundColor = useMemo(() => getDarkerShade(baseColor, 30), [baseColor]); // Darker grout for contrast
  const tileCrackStrokeColor = useMemo(() => getDarkerShade(baseColor, 55), [baseColor]);
  const tileBorderColor = useMemo(() => getDarkerShade(baseColor, 20), [baseColor]);
  const pieceBorderColor = useMemo(() => getDarkerShade(baseColor, 25), [baseColor]);


  const pieceAnimRefs = useRef<PieceAnimData[]>(
    Array(Math.floor(NUM_DESTRUCTION_PIECES)).fill(null).map(() => ({
      opacity: useSharedValue(0),
      translateX: useSharedValue(WALL_WIDTH / 2),
      translateY: useSharedValue(WALL_HEIGHT / 2),
      rotate: useSharedValue(0),
      scale: useSharedValue(1),
      initialFill: useSharedValue(baseColor),
      initialCracks: useSharedValue<string[]>([]),
    }))
  );
  const pieceAnimations = pieceAnimRefs.current;

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  useEffect(() => {
    wallOverallOpacity.value = 1;
    pieceAnimations.forEach(p => {
      p.opacity.value = 0;
      p.translateX.value = WALL_WIDTH / 2;
      p.translateY.value = WALL_HEIGHT / 2;
      p.rotate.value = 0;
      p.scale.value = 1;
      p.initialFill.value = baseColor;
      p.initialCracks.value = [];
    });
  }, [wallKey, wallOverallOpacity, pieceAnimations, baseColor]);

  useEffect(() => {
    if (isDestroying) {
      wallOverallOpacity.value = withDelay(200, withTiming(0.2, { duration: 450, easing: Easing.ease }));

      let tilesAvailableForDestructionAnimation = paperTiles.filter(tile => !tile.isHistoricallyBroken);
      if (tilesAvailableForDestructionAnimation.length < NUM_DESTRUCTION_PIECES * 0.6) {
          const historicallyBrokenTiles = paperTiles.filter(tile => tile.isHistoricallyBroken)
                                                    .sort((a,b) => b.opacity - a.opacity);
          tilesAvailableForDestructionAnimation.push(...historicallyBrokenTiles.slice(0, NUM_DESTRUCTION_PIECES - tilesAvailableForDestructionAnimation.length));
      }

      const numPiecesToActuallyAnimate = Math.min(tilesAvailableForDestructionAnimation.length, pieceAnimations.length);

      pieceAnimations.forEach((piece, index) => {
        if (index < numPiecesToActuallyAnimate) {
            const sourceTile = tilesAvailableForDestructionAnimation[index % tilesAvailableForDestructionAnimation.length];
            if (!sourceTile) return;

            const initialX = sourceTile.x + TILE_WIDTH / 2;
            const initialY = sourceTile.y + TILE_HEIGHT / 2;
            
            piece.translateX.value = initialX;
            piece.translateY.value = initialY;
            piece.initialFill.value = sourceTile.fillColor;
            piece.initialCracks.value = sourceTile.crackPaths;
            piece.rotate.value = sourceTile.rotation;
            piece.scale.value = 1;
            piece.opacity.value = sourceTile.opacity;

            const animDelay = Math.random() * 180 + index * 10;
            const duration = 650 + Math.random() * 150;

            const popScale = 1.08 + Math.random() * 0.07; // Slightly bigger pop for 3D
            const initialPieceRotate = sourceTile.rotation + (Math.random() - 0.5) * 40;

            piece.scale.value = withDelay(animDelay, withTiming(popScale, { duration: duration * 0.20, easing: Easing.out(Easing.ease) }));
            piece.rotate.value = withDelay(animDelay, withTiming(initialPieceRotate, { duration: duration * 0.20, easing: Easing.out(Easing.ease) }));
            piece.opacity.value = withDelay(animDelay, withTiming(Math.max(0.65, piece.opacity.value * 0.9), {duration: duration * 0.20}));

            const targetFlyX = initialX + (Math.random() > 0.5 ? 1 : -1) * (WALL_WIDTH * 0.35 + Math.random() * WALL_WIDTH * 0.5);
            const targetFlyY = initialY - (WALL_HEIGHT * 0.3 + Math.random() * WALL_HEIGHT * 0.45);
            const finalRotate = initialPieceRotate + (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 360); // More spin
            const finalScale = 0.15 + Math.random() * 0.2;

            piece.translateX.value = withDelay(animDelay + duration * 0.20, withTiming(targetFlyX, { duration: duration * 0.80, easing: Easing.out(Easing.cubic) }));
            piece.translateY.value = withDelay(animDelay + duration * 0.20, withTiming(targetFlyY, { duration: duration * 0.80, easing: Easing.out(Easing.cubic) }));
            piece.rotate.value = withDelay(animDelay + duration * 0.20, withTiming(finalRotate, { duration: duration * 0.80, easing: Easing.linear }));
            piece.scale.value = withDelay(animDelay + duration * 0.20, withTiming(finalScale, { duration: duration * 0.80, easing: Easing.in(Easing.quad) }));
            piece.opacity.value = withDelay(animDelay + duration * 0.20, withTiming(0, { duration: duration * 0.80, easing: Easing.in(Easing.sine) }));

        } else {
            piece.opacity.value = 0;
        }
      });
      const totalAnimationTime = 180 + 650 + 150 + 300;
      setTimeout(() => {
        runOnJS(onDestructionComplete)();
      }, totalAnimationTime);
    } else {
      wallOverallOpacity.value = withTiming(1, { duration: 100 });
      pieceAnimations.forEach(p => { 
        p.opacity.value = 0;
      });
    }
  }, [isDestroying, onDestructionComplete, wallOverallOpacity, pieceAnimations, paperTiles, baseColor]);

  const paperTextureFilterId = `paperTileTexture-${wallKey}`;

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, { width: WALL_WIDTH, height: WALL_HEIGHT }, animatedWallStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}>
          <Defs>
            <Filter id={paperTextureFilterId} x="0" y="0" width="100%" height="100%">
              {/* Texture for static tiles: slightly more pronounced than pure 2D */}
              <feTurbulence type="fractalNoise" baseFrequency="0.3 0.55" numOctaves="1" seed={(wallKey.charCodeAt(2) || 3) % 9} result="TEXTURE_NOISE"/>
              <feDisplacementMap in="SourceGraphic" in2="TEXTURE_NOISE" scale="0.2" xChannelSelector="R" yChannelSelector="G"/>
            </Filter>
          </Defs>

          <Rect x="0" y="0" width={WALL_WIDTH} height={WALL_HEIGHT} fill={groutBackgroundColor} />

          {paperTiles.map(tile => (
            <G key={tile.id} transform={`rotate(${tile.rotation} ${tile.x + TILE_WIDTH/2} ${tile.y + TILE_HEIGHT/2})`}>
                <Rect
                    x={tile.x}
                    y={tile.y}
                    width={TILE_WIDTH}
                    height={TILE_HEIGHT}
                    fill={tile.fillColor}
                    opacity={tile.opacity}
                    filter={`url(#${paperTextureFilterId})`}
                    stroke={tileBorderColor}
                    strokeWidth={0.3} // Slightly more defined border
                    rx="0.2" ry="0.2" 
                />
                {tile.crackPaths.map((d, crackIndex) => (
                    <Path
                        key={`${tile.id}-crack-${crackIndex}`}
                        d={d}
                        transform={`translate(${tile.x}, ${tile.y})`}
                        stroke={tileCrackStrokeColor}
                        strokeWidth={0.2 + Math.random() * 0.2} // Slightly thicker cracks
                        fill="none"
                        strokeLinecap="round"
                        opacity={tile.opacity * 0.5}
                    />
                ))}
            </G>
          ))}
        </Svg>
      </Animated.View>
      {pieceAnimations.map((anim, index) => (
        <PaperTilePiece
          key={`piece-${index}-${wallKey}`}
          pieceKey={`d_p${index}-${wallKey.slice(-3)}`}
          animData={anim}
          tileBorderColor={pieceBorderColor}
          textureBaseFrequency="0.35 0.6" // Texture for flying pieces
          textureScale="0.15"
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: { width: WALL_WIDTH, height: WALL_HEIGHT, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  wallVisualContainer: { // Reintroduce shadow for 3D effect
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3, // For Android
    backgroundColor: 'transparent', 
    overflow: 'hidden' 
  },
  // Base style for the Animated.View that wraps each piece. Shadows are applied in PaperTilePiece's animatedStyle.
  pieceBase: { 
    position: 'absolute',
    // The Svg inside PaperTilePiece will define its own width/height
  },
});