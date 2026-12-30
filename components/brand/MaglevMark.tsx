import React from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { haptic } from '../../constants/haptics';
import { useTheme } from '../../context/ThemeContext';

export interface MaglevMarkProps {
  /** Rendered height in dp; the 1D logo is square, so width matches. */
  height?: number;
  /** Kept for call-site compatibility; the 1D logo does not animate. */
  cruising?: boolean;
  /** Tapping gives a haptic tick. */
  tappable?: boolean;
  /** Kept for call-site compatibility. */
  arrive?: boolean;
}

/** Brand colours for the remaining decorative train artwork. */
export function useMarkInk() {
  const { colors, dark } = useTheme();
  return dark ? { body: '#E30613', lines: '#FFFFFF' } : { body: colors.text, lines: colors.textMuted };
}

const REST =
  'M26 45L44 32v45l-9-7V47l-9 4zM61 47l10 7-10 7zM22 78l16-8 18-8 18-10 13-11-1 5-16 12-18 9-18 8-12 5z';
const FRAME =
  'M47 32h16l11 5 7 9 2 9-3 10-7 7-10 4H45l9-9-7-7zM56 41h7l7 4 4 6v8l-4 5-7 3h-7z';

/** The owner's 1D logo: white mark on its red tile, as uploaded. */
export function MaglevMark({ height = 96, tappable = false }: MaglevMarkProps) {
  const mark = (
    <Svg width={height} height={height} viewBox="0 0 108 108">
      <Rect x={0} y={0} width={108} height={108} rx={24} fill="#E30613" />
      <Path d={REST} fill="#FFFFFF" transform="translate(4.32 4.32) scale(0.92)" />
      <Path d={FRAME} fill="#FFFFFF" fillRule="evenodd" transform="translate(4.32 4.32) scale(0.92)" />
    </Svg>
  );
  if (!tappable) return <View>{mark}</View>;
  return (
    <Pressable onPress={() => haptic('tap')} accessibilityRole="image" accessibilityLabel="One Downloader">
      {mark}
    </Pressable>
  );
}
