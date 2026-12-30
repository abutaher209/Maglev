import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { VideoView } from 'expo-video';
import { maglevEngine } from 'maglev-engine';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useVideoPlayerContext } from '../context/VideoPlayerContext';
import { PixelIcon } from '../components/PixelIcon';
import { useVideoItems } from '../components/video/useVideoItems';
import type { VideoItem } from '../utils/videoLibrary';
import { touch, type, type ThemeColors } from '../constants/theme';

export default function VideoWatch() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { items } = useVideoItems();
  const { player, current, mode, setMode, audioLang, setAudioLang, play } = useVideoPlayerContext();
  const [error, setError] = useState<string | null>(null);
  const startedFor = useRef<string | null>(null);

  const item = useMemo(() => items.find((i) => i.id === id) ?? current, [items, id, current]);
  const upNext = useMemo(() => items.filter((i) => i.id !== item?.id).slice(0, 10), [items, item]);

  const start = useCallback(
    async (target: VideoItem) => {
      setError(null);
      try {
        if (target.source === 'torrent' && target.transferId) {
          const detail = await maglevEngine.getDetail(target.transferId);
          if (!detail.ok) throw new Error('detail');
          const file = detail.files
            .filter((f) => f.included && f.length > 0)
            .sort((a, b) => b.length - a.length)[0];
          if (!file) throw new Error('file');
          const stream = await maglevEngine.streamUrl(target.transferId, file.index);
          if (!stream.ok) throw new Error('stream');
          await play(target, stream.url);
          return;
        }
        if (target.source === 'download' && target.transferId) {
          // Link downloads have no in-app stream URL; open the finished file in a player app.
          const res = await maglevEngine.openDownload(target.transferId);
          if (!res.ok) setError('ফাইলটা খোলা গেল না। ডাউনলোড শেষ হয়েছে কি না দেখো।');
          return;
        }
        await play(target);
      } catch {
        setError('ভিডিওটা চালানো গেল না। লিংকটা ঠিক আছে কি না দেখো।');
      }
    },
    [play],
  );

  useEffect(() => {
    if (!item || startedFor.current === item.id) return;
    if (current?.id === item.id) {
      startedFor.current = item.id;
      return;
    }
    startedFor.current = item.id;
    void start(item);
  }, [item, current, start]);

  const download = useCallback(async () => {
    if (!item || item.source !== 'link') {
      Alert.alert('ডাউনলোড', 'এটা ইতিমধ্যে ডাউনলোড করা ভিডিও।');
      return;
    }
    const res = await maglevEngine.addDownload(item.url, {});
    Alert.alert(res.ok ? 'ডাউনলোড শুরু হয়েছে' : 'ডাউনলোড শুরু করা গেল না', res.ok ? 'Transfers ট্যাবে দেখতে পাবে।' : 'আবার চেষ্টা করো।');
  }, [item]);

  if (!item) {
    return (
      <View style={[styles.root, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.title}>ভিডিওটা পাওয়া গেল না</Text>
        <Pressable style={styles.action} onPress={() => router.back()}>
          <Text style={styles.actionText}>ফিরে যাও</Text>
        </Pressable>
      </View>
    );
  }

  const audioOnly = mode === 'audio';

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 120 }}>
      <View style={styles.header}>
        <Pressable style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}>
          <PixelIcon name="back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.logo}>
          One <Text style={styles.logoAccent}>Downloader</Text>
        </Text>
        <View style={styles.iconBtn} />
      </View>

      {audioOnly ? (
        <View style={styles.audioArt}>
          <View style={styles.audioCircle}>
            <Text style={styles.audioOne}>1</Text>
          </View>
          <Text style={styles.audioLabel}>শুধু অডিও বাজছে</Text>
        </View>
      ) : (
        <VideoView
          player={player}
          style={styles.player}
          nativeControls
          contentFit="contain"
          allowsPictureInPicture
          startsPictureInPictureAutomatically={mode === 'background'}
        />
      )}

      <View style={styles.body}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.sub}>{item.source === 'link' ? 'নিজের লিংক' : 'ডাউনলোড করা'} · {item.category === 'music' ? 'গান' : 'মুভি'}</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.actions}>
          <Pressable
            style={[styles.action, mode === 'background' && styles.actionOn]}
            accessibilityRole="button"
            onPress={() => {
              setMode('background');
              router.back();
            }}
          >
            <PixelIcon name="play" size={20} color={colors.accentText} />
            <Text style={styles.actionText}>ব্যাকগ্রাউন্ড প্লে</Text>
          </Pressable>
          <Pressable
            style={[styles.action, audioOnly && styles.actionOn]}
            accessibilityRole="button"
            onPress={() => setMode(audioOnly ? 'video' : 'audio')}
          >
            <PixelIcon name="file-audio" size={20} color={colors.accentText} />
            <Text style={styles.actionText}>শুধু অডিও</Text>
          </Pressable>
          <Pressable style={[styles.action, styles.actionPrimary]} accessibilityRole="button" onPress={() => void download()}>
            <PixelIcon name="download" size={20} color={colors.onAccent} />
            <Text style={[styles.actionText, styles.actionPrimaryText]}>ডাউনলোড</Text>
          </Pressable>
        </View>

        <View style={styles.audioRow}>
          <Text style={styles.audioRowLabel}>অডিও:</Text>
          {(['bn', 'en'] as const).map((lang) => (
            <Pressable
              key={lang}
              accessibilityRole="button"
              accessibilityState={{ selected: audioLang === lang }}
              style={[styles.langChip, audioLang === lang && styles.langChipOn]}
              onPress={() => void setAudioLang(lang)}
            >
              <Text style={[styles.langText, audioLang === lang && styles.langTextOn]}>
                {lang === 'bn' ? 'বাংলা' : 'English'}
              </Text>
            </Pressable>
          ))}
        </View>
        {!item.audioUrl ? (
          <Text style={styles.hint}>দ্বিতীয় অডিও লিংক যোগ করলে, অথবা ফাইলে একাধিক অডিও ট্র্যাক থাকলে, এই সুইচ কাজ করবে।</Text>
        ) : null}

        <Text style={styles.upNextTitle}>এরপর দেখুন</Text>
        {upNext.length === 0 ? (
          <Text style={styles.hint}>আর কোনো ভিডিও নেই।</Text>
        ) : (
          upNext.map((next) => (
            <Pressable
              key={next.id}
              style={styles.nextRow}
              accessibilityRole="button"
              onPress={() => {
                startedFor.current = null;
                router.replace({ pathname: '/video-watch', params: { id: next.id } });
              }}
            >
              <View style={styles.nextThumb}>
                <PixelIcon name="play" size={20} color={colors.accentText} />
              </View>
              <Text numberOfLines={2} style={styles.nextTitle}>
                {next.title}
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    center: { alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 24 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 8 },
    iconBtn: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
    logo: { ...type.heading, color: c.text, fontSize: 18 }, // design-exception: video page display size from the approved mockup
    logoAccent: { color: c.accentText },
    player: { width: '100%', aspectRatio: 16 / 9, backgroundColor: c.surface },
    audioArt: { aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: c.surface },
    audioCircle: {
      width: 120,
      height: 120,
      borderRadius: 60,
      borderColor: c.accent,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceRaised,
    },
    audioOne: { ...type.heading, color: c.accentText, fontSize: 56 }, // design-exception: video page display size from the approved mockup
    audioLabel: { ...type.bodyStrong, color: c.textMuted },
    body: { paddingHorizontal: 16, paddingTop: 14, gap: 10 },
    title: { ...type.heading, color: c.text, fontSize: 20 }, // design-exception: video page display size from the approved mockup
    sub: { ...type.body, color: c.textMuted },
    error: { ...type.body, color: c.danger },
    actions: { flexDirection: 'row', gap: 10 },
    action: {
      flex: 1,
      minHeight: 64,
      borderRadius: 14,
      borderColor: c.border,
      borderWidth: 1,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingHorizontal: 6,
    },
    actionOn: { borderColor: c.accent },
    actionPrimary: { backgroundColor: c.accent, borderColor: c.accent },
    actionText: { ...type.bodyStrong, color: c.text, textAlign: 'center' },
    actionPrimaryText: { color: c.onAccent },
    audioRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.surface,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 14,
      padding: 12,
    },
    audioRowLabel: { ...type.bodyStrong, color: c.text },
    langChip: { borderRadius: 999, paddingHorizontal: 16, minHeight: 36, justifyContent: 'center', backgroundColor: c.surfaceRaised },
    langChipOn: { backgroundColor: c.accent },
    langText: { ...type.bodyStrong, color: c.text },
    langTextOn: { color: c.onAccent },
    hint: { ...type.body, color: c.textMuted, fontSize: 12 }, // design-exception: video page display size from the approved mockup
    upNextTitle: { ...type.heading, color: c.text, fontSize: 17, marginTop: 8 }, // design-exception: video page display size from the approved mockup
    nextRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
    nextThumb: {
      width: 96,
      aspectRatio: 16 / 9,
      borderRadius: 10,
      backgroundColor: c.surfaceRaised,
      borderColor: c.border,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    nextTitle: { ...type.bodyStrong, color: c.text, flex: 1 },
  });
