import React from 'react';
import { Text as RNText, StyleSheet, TextProps as RNTextProps } from 'react-native';

export interface TextProps extends RNTextProps {
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'caption';
  weight?: 'normal' | 'medium' | 'bold';
}

export function Text({ 
  children, 
  variant = 'body', 
  weight = 'normal', 
  style, 
  ...props 
}: TextProps) {
  return (
    <RNText 
      style={[
        styles[variant], 
        styles[weight], 
        style
      ]} 
      {...props}
    >
      {children}
    </RNText>
  );
}

const styles = StyleSheet.create({
  h1: {
    fontSize: 32,
    lineHeight: 38,
  },
  h2: {
    fontSize: 24,
    lineHeight: 29,
  },
  h3: {
    fontSize: 18,
    lineHeight: 22,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  normal: {
    fontWeight: 'normal',
  },
  medium: {
    fontWeight: '500',
  },
  bold: {
    fontWeight: 'bold',
  },
});