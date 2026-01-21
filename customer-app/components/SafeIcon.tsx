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
  'search': '🔍',
  'calendar-outline': '📅',
  'sparkles-outline': '✨',
  'location-outline': '📍',
  'checkmark': '✓',
  'checkmark-circle': '✓',
  'call': '📞',
  'chatbubble': '💬',
  'person': '👤',
  'star': '⭐',
};

export default function SafeIcon({ name, size = 24, color = '#000', style }: SafeIconProps) {
  const fallback = iconFallbacks[name] || '•';

  // For now, always use emoji fallback to avoid font loading issues
  // Once fonts are properly loaded, we can switch back to Ionicons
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
