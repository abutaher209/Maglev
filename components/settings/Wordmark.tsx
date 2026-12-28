import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { type } from '../../constants/theme';

/** One Downloader wordmark (fork rebrand; the upstream pixel wordmark spelled the old name). */
export function Wordmark({ width }: { width?: number }) {
  const { colors, dark } = useTheme();
  return (
    <Text
      accessibilityRole="image"
      accessibilityLabel="One Downloader"
      numberOfLines={1}
      style={{ ...type.brand, fontSize: width ? Math.max(14, width / 9) : 20, color: dark ? colors.accentText : colors.text, letterSpacing: 1 }}
    >
      ONE DOWNLOADER
    </Text>
  );
}
