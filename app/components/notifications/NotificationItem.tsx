// apps/wallBreaker/app/components/notifications/NotificationItem.tsx
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, Platform } from 'react-native';
import { Text } from '@expo-monorepo/ui';
import { Ionicons } from '@expo/vector-icons';
import { AppNotification } from './AppNotification';
import { Easing } from 'react-native-reanimated';
// Conditionally import Audio only for mobile platforms
let Audio: any = null;
if (Platform.OS !== 'web') {
  try {
    Audio = require('expo-av').Audio;
  } catch (error) {
    console.warn('expo-av not available, notifications will be silent');
  }
}

interface NotificationItemProps {
  notification: AppNotification;
  onDismiss: (id: string) => void;
}

// --- Load the sound file (outside the component for efficiency) ---
// Adjust the path if your sound file is named differently or in a different location.
let notificationSoundObject: any = null;
let soundLoaded = false;

// Initialize sound object only if Audio is available
if (Audio && Audio.Sound) {
  try {
    notificationSoundObject = new Audio.Sound();
  } catch (error) {
    console.warn('Failed to create Audio.Sound object:', error.message);
  }
}

const loadSound = async () => {
  if (soundLoaded) return;
  
  // Skip sound loading on web platform or if Audio is not available
  if (Platform.OS === 'web' || !notificationSoundObject) {
    console.log('Skipping notification sound loading (web platform or Audio not available)');
    return;
  }
  
  try {
    await notificationSoundObject.loadAsync(require('../../../assets/sounds/notification_pop.mp3'));
    soundLoaded = true;
    console.log('Notification sound loaded successfully.');
  } catch (error) {
    console.warn('Failed to load notification sound (non-critical):', error.message);
    // Don't throw error, just continue without sound
  }
};
// Attempt to load the sound when the module loads
loadSound();
// --- End Sound Loading ---


const NotificationItem: React.FC<NotificationItemProps> = ({ notification, onDismiss }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  // --- Function to play sound ---
  const playNotificationSound = async () => {
    // Skip sound on web platform or if Audio is not available
    if (Platform.OS === 'web' || !notificationSoundObject) {
      return;
    }
    
    if (!soundLoaded) {
      console.warn('Notification sound not loaded, attempting to load now...');
      await loadSound(); // Try loading again if it failed initially
      if (!soundLoaded) {
        console.warn('Still unable to play notification sound (non-critical).');
        return;
      }
    }
    try {
      await notificationSoundObject.replayAsync(); // Replay if already played, or play if first time
      // Or, if you want to ensure it always starts from the beginning without overlap:
      // await notificationSoundObject.stopAsync();
      // await notificationSoundObject.playAsync();
    } catch (error) {
      console.warn('Error playing notification sound (non-critical):', error.message);
    }
  };
  // --- End Sound Play Function ---

  useEffect(() => {
    // Play sound when the notification appears
    playNotificationSound(); // <--- Play sound here

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.back(1)),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 500,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 20,
          duration: 500,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        onDismiss(notification.id);
      });
    }, notification.duration || 4000);

    return () => clearTimeout(timer);
  }, [notification, onDismiss, opacity, translateY]); // Removed playNotificationSound from deps, it's stable

  const getBackgroundColor = () => {
    switch (notification.type) {
      case 'unlock':
        return '#4CAF50';
      case 'afford':
        return '#2196F3';
      case 'success':
        return '#FFC107';
      case 'error':
        return '#F44336';
      case 'info':
      default:
        return '#607D8B';
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity,
          transform: [{ translateY }],
          backgroundColor: getBackgroundColor(),
        },
      ]}
    >
      {notification.icon && (
        <Ionicons name={notification.icon as any} size={18} color="#FFFFFF" style={styles.icon} />
      )}
      <Text style={styles.messageText} weight="medium">{notification.message}</Text>
    </Animated.View>
  );
};

// --- Unload sound when the app/module potentially unloads (though this is harder to guarantee in RN) ---
// This is more of a best-effort. For a more robust solution, you might manage sound unloading
// at a higher application level (e.g., when the GameScreen unmounts if no other screen uses this sound).
// For now, this is a simple approach.
// Note: This exact pattern might not work perfectly for "hot-reloading" during development.
// Consider adding a cleanup in GameScreen if this causes issues during dev.
/*
if (module.hot) {
  module.hot.dispose(async () => {
    if (soundLoaded && notificationSoundObject) {
      console.log('Unloading notification sound due to hot module replacement.');
      await notificationSoundObject.unloadAsync();
      soundLoaded = false;
    }
  });
}
*/
// For simplicity, we'll rely on the OS to clean up if the app fully closes.
// Proper sound management often involves a dedicated audio service if sounds are used extensively.

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginVertical: 5,
    minWidth: Platform.OS === 'web' ? 250 : 220,
    maxWidth: '90%',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  icon: {
    marginRight: 8,
  },
  messageText: {
    color: '#FFFFFF',
    fontSize: 14,
    flexShrink: 1,
  },
});

export default NotificationItem;