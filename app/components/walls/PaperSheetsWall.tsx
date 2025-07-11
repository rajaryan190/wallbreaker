import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Audio } from 'expo-av';

import L11 from '../../assets/Walls/Lvl1/1.png';
import L12 from '../../assets/Walls/Lvl1/2.png';
import L13 from '../../assets/Walls/Lvl1/3.png';
import L14 from '../../assets/Walls/Lvl1/4.png';
import L15 from '../../assets/Walls/Lvl1/5.png';
import L16 from '../../assets/Walls/Lvl1/6.png';
const paperHitSoundFile = require('../../assets/Walls/Lvl1/Paper.wav');

const wallImages = [L11, L11, L12, L13, L14, L15, L16]; 

interface WallProps {
  currentHp: number;
  maxHp: number;
  isDestroying: boolean;
  onDestructionComplete: () => void;
  wallKey: string;
}

const WALL_WIDTH = 500;
const WALL_HEIGHT = 285;

export const PaperSheetsWall: React.FC<WallProps> = ({
  currentHp,
  maxHp,
  isDestroying,
  onDestructionComplete,
  wallKey,
}) => {
  const wallOverallOpacity = useSharedValue(1);
  const sound = useRef<Audio.Sound | null>(null);
  const isInitialMount = useRef(true);
  
  const [isSoundLoaded, setIsSoundLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true; 

    const loadSound = async () => {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
        });
        const { sound: soundObject } = await Audio.Sound.createAsync(
          paperHitSoundFile
        );
        sound.current = soundObject;
        if (isMounted) {
          setIsSoundLoaded(true);
        }
      } catch (error) {
        console.error('Error loading sound: ', error);
      }
    };

    loadSound();
    return () => {
      isMounted = false;
      if (sound.current) {
        sound.current.unloadAsync();
      }
    };
  }, []); 

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    
    if (isSoundLoaded && sound.current && currentHp > 0 && !isDestroying) {
      sound.current.replayAsync();
    }
  }, [currentHp, isSoundLoaded, isDestroying]);

  const selectedImage = useMemo(() => {
    if (maxHp <= 0 || currentHp <= 0) {
      return wallImages[wallImages.length - 1];
    }
    const damageSteps = wallImages.length - 1; 
    const hpPerStep = maxHp / damageSteps;
    
    const damageDealt = maxHp - currentHp;
    const index = Math.floor(damageDealt / hpPerStep);

    const clampedIndex = Math.min(Math.max(index, 0), wallImages.length - 1);
    
    return wallImages[clampedIndex];
  }, [currentHp, maxHp]);

  const animatedWallStyle = useAnimatedStyle(() => ({
    opacity: wallOverallOpacity.value,
  }));

  useEffect(() => {
    wallOverallOpacity.value = withTiming(1, { duration: 150 });
  }, [wallKey]);

  useEffect(() => {
    if (isDestroying) {
      const destructionDuration = 500;
      wallOverallOpacity.value = withTiming(
        0,
        { duration: destructionDuration, easing: Easing.in(Easing.ease) },
        (finished) => {
          if (finished) {
            runOnJS(onDestructionComplete)();
          }
        }
      );
    }
  }, [isDestroying, onDestructionComplete]);

  return (
    <View style={styles.wallWrapper}>
      <Animated.View style={[styles.wallVisualContainer, animatedWallStyle]}>
        <Image
          source={selectedImage}
          style={styles.wallImage}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wallWrapper: {
    width: WALL_WIDTH,
    height: WALL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wallVisualContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  wallImage: {
    width: '100%',
    height: '100%',
  },
});