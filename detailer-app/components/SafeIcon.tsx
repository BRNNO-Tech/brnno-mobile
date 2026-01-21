import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface SafeIconProps {
  name: string;
  size?: number;
  color?: string;
  style?: any;
}

// Icon name to emoji fallback mapping
const iconFallbacks: Record<string, string> = {
  'car-sport': '🚗',
  'cash-outline': '💰',
  'calendar-outline': '📅',
  'people-outline': '👥',
  'arrow-back': '←',
  'eye': '👁️',
  'eye-off': '👁️‍🗨️',
  'time': '⏰',
  'time-outline': '⏰',
  'checkmark-circle': '✓',
  'document-text': '📄',
  'mail': '✉️',
  'checkmark': '✓',
  'information-circle': 'ℹ️',
};

// For now, use emoji fallback to avoid font loader issues
// Once fonts are properly loaded, we can switch back to Ionicons
export default function SafeIcon({ name, size = 24, color = '#000', style }: SafeIconProps) {
  const fallback = iconFallbacks[name] || '•';

  return (
    <View style={[styles.fallbackContainer, { width: size, height: size }, style]}>
      <Text style={[styles.fallbackText, { fontSize: size * 0.7 }]}>
        {fallback}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallbackContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    textAlign: 'center',
  },
});
