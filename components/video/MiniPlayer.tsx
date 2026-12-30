import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useEventListener } from 'expo';
import { usePathname, useRouter } from 'expo-router';
import { useVideoPlayerContext } from '../../context/VideoPlayerContext';
import { useTheme } from '../../context/ThemeContext';
import { PixelIcon } from '../PixelIcon';
import { PlayLogo } from '../brand/PlayLogo';
import { PressableScale } from '../ui/PressableScale';
import { touch, type, type ThemeColors } from '../../constants/theme';

/** Bar shown while a video keeps playing away from the watch screen. */
export function MiniPlayer() {
  const { player, current, mode, stop } = useVideoPlayerContext();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const router = useRouter();
  const pathname = usePathname();
  const [playing, setPlaying] = useState(false);
  useEventListener(player, 'playingChange', ({ isPlaying }) => setPlaying(isPlaying));

  if (!current || pathname === '/video-watch') return null;

  return (
    <View style={styles.bar}>
      <PressableScale
        style={styles.main}
        accessibilityRole="button"
        accessibilityLabel={current.title}
        onPress={() => router.push({ pathname: '/video-watch', params: { id: current.id } })}
      >
        <View style={styles.thumb}>
          <PlayLogo height={40} />
        </View>
        <View style={styles.texts}>
          <Text numberOfLines={1} style={styles.title}>
            {current.title}
          </Text>
          <Text numberOfLines={1} style={styles.sub}>
            {mode === 'audio' ? 'শুধু অডিও বাজছে' : 'ব্যাকগ্রাউন্ডে বাজছে'}
          </Text>
        </View>
      </PressableScale>
      <PressableScale
        style={styles.btn}
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause' : 'Play'}
        onPress={() => (playing ? player.pause() : player.play())}
      >
        <PixelIcon name={playing ? 'pause' : 'play'} size={20} color={colors.text} />
      </PressableScale>
      <PressableScale style={styles.btn} accessibilityRole="button" accessibilityLabel="Close player" onPress={stop}>
        <PixelIcon name="close" size={20} color={colors.textMuted} />
      </PressableScale>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    bar: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 84,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surfaceRaised,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 8,
      gap: 4,
    },
    main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: touch.min },
    thumb: {
      width: 52,
      height: 40,
      borderRadius: 8,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    texts: { flex: 1 },
    title: { ...type.bodyStrong, color: c.text },
    sub: { ...type.body, color: c.textMuted, fontSize: 12 }, // design-exception: video page display size from the approved mockup
    btn: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  });
