// apps/wallBreaker/app/components/notifications/NotificationDisplay.tsx
import React from 'react';
import { View, StyleSheet, SafeAreaView, Platform } from 'react-native';
import NotificationItem from './NotificationItem';
import { AppNotification } from './AppNotification'; // Import from the new type file

interface NotificationDisplayProps {
  notifications: AppNotification[];
  onDismissNotification: (id: string) => void;
}

const NotificationDisplay: React.FC<NotificationDisplayProps> = ({ notifications, onDismissNotification }) => {
  // Use SafeAreaView only for non-web platforms to avoid status bar overlap
  const ContainerComponent = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <ContainerComponent style={styles.displayContainer} pointerEvents="box-none">
      {/* This inner View is for the actual stacking of notifications */}
      <View style={styles.notificationStack}>
        {notifications.map(notif => (
          <NotificationItem
            key={notif.id}
            notification={notif}
            onDismiss={onDismissNotification}
          />
        ))}
      </View>
    </ContainerComponent>
  );
};

const styles = StyleSheet.create({
  displayContainer: {
    position: 'absolute',
    bottom: 0, // Aligned to the very bottom
    left: 0,   // Aligned to the very left
    right: 0,  // Allow it to span width if needed for wide notifications, but content will align left
    paddingLeft: Platform.OS === 'web' ? 20 : 15, // Standard padding from screen edge
    paddingBottom: Platform.OS === 'web' ? 20 : 15,
    zIndex: 1000,
    // pointerEvents="box-none" allows touches to pass through the container
    // if there are no notifications or if touches miss the notifications.
  },
  notificationStack: {
    // This view will align its children (notifications) to the start (left).
    // Since NotificationItem has a minWidth, they will stack nicely.
    alignSelf: 'flex-start', // Ensures the stack itself doesn't stretch full width
  },
});

export default NotificationDisplay;