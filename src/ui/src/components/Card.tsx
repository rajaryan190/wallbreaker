import React, { ReactNode } from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';

export interface CardProps extends ViewProps {
  children: ReactNode;
  variant?: 'elevated' | 'outlined' | 'filled';
}

export function Card({ 
  children, 
  variant = 'elevated', 
  style, 
  ...props 
}: CardProps) {
  return (
    <View 
      style={[
        styles.card, 
        styles[variant], 
        style
      ]} 
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  elevated: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  outlined: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filled: {
    backgroundColor: '#F3F4F6',
  },
});