// apps/wallBreaker/app/components/notifications/AppNotification.ts
export interface AppNotification {
  id: string;
  message: string;
  type?: 'unlock' | 'afford' | 'info' | 'success' | 'error'; // Added 'error' type
  duration?: number; // Duration in ms
  icon?: string; // Optional: Ionicons name for an icon
}