// Gaming aesthetics utilities for enhanced UI experience
import { ViewStyle, TextStyle } from 'react-native';

// Gaming color palette
export const GAMING_COLORS = {
  primary: '#2196F3',
  secondary: '#FF9800', 
  success: '#4CAF50',
  prestigeGold: '#FFD700',
  background: '#0D1B2A',
  surface: '#1B263B',
  text: '#E0E1DD',
  textSecondary: '#778DA9',
  border: '#415A77',
  glow: '#00D4FF',
  shadow: 'rgba(0, 0, 0, 0.3)',
};

// Enhanced card styles
export const createGamingCardStyle = (isActive: boolean = false): ViewStyle => ({
  backgroundColor: GAMING_COLORS.surface,
  borderRadius: 12,
  padding: 16,
  marginVertical: 4,
  borderWidth: 2,
  borderColor: isActive ? GAMING_COLORS.glow : GAMING_COLORS.border,
  shadowColor: GAMING_COLORS.shadow,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.3,
  shadowRadius: 8,
  elevation: 8,
});

// Enhanced text styles
export const GAMING_TEXT_STYLES: { [key: string]: TextStyle } = {
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: GAMING_COLORS.text,
    textShadowColor: GAMING_COLORS.shadow,
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  prestige: {
    fontSize: 16,
    fontWeight: 'bold',
    color: GAMING_COLORS.prestigeGold,
    textShadowColor: GAMING_COLORS.shadow,
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  body: {
    fontSize: 14,
    color: GAMING_COLORS.textSecondary,
  },
};

// Progress bar styles
export const createProgressBarStyle = (progress: number) => ({
  container: {
    marginVertical: 8,
  },
  background: {
    height: 8,
    backgroundColor: GAMING_COLORS.border,
    borderRadius: 4,
    overflow: 'hidden' as const,
  },
  fill: {
    height: '100%' as const,
    width: `${Math.min(progress * 100, 100)}%`,
    backgroundColor: GAMING_COLORS.success,
    borderRadius: 4,
  },
});

// Modal styles
export const MODAL_BACKDROP_STYLE: ViewStyle = {
  flex: 1,
  backgroundColor: 'rgba(13, 27, 42, 0.9)',
  justifyContent: 'center',
  alignItems: 'center',
  padding: 20,
};

export const MODAL_CONTAINER_STYLE: ViewStyle = {
  backgroundColor: GAMING_COLORS.background,
  borderRadius: 16,
  maxHeight: '90%',
  width: '100%',
  maxWidth: 500,
  borderWidth: 1,
  borderColor: GAMING_COLORS.border,
}; 