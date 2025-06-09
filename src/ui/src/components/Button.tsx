import React from 'react';
import { TouchableOpacity, Text, StyleSheet, TouchableOpacityProps } from 'react-native';

export interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'small' | 'medium' | 'large';
}

export function Button({ 
  title, 
  variant = 'primary', 
  size = 'medium', 
  style, 
  ...props 
}: ButtonProps) {
  return (
    <TouchableOpacity 
      style={[
        styles.button, 
        styles[variant], 
        styles[size], 
        style
      ]} 
      {...props}
    >
      <Text style={[
        styles.text, 
        variant === 'outline' ? styles.outlineText : styles.buttonText
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: '#3B82F6',
  },
  secondary: {
    backgroundColor: '#6B7280',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  small: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  medium: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  large: {
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  text: {
    fontWeight: '600',
  },
  buttonText: {
    color: 'white',
  },
  outlineText: {
    color: '#3B82F6',
  },
});