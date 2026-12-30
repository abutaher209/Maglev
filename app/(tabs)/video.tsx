import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { PixelIcon } from '../../components/PixelIcon';
import { TextField } from '../../components/ui/TextField';
import { useVideoItems } from '../../components/video/useVideoItems';
import {
  filterVideos,
  isDirectMediaUrl,
  isYouTubeUrl,
  makeLinkItem,
  type VideoCategory,
  type VideoItem,
} from '../../utils/videoLibrary';
import { touch, type, type ThemeColors } from '../../constants/theme';

const CHIPS: { id: VideoCategory; label: string }[] = [
  { id: 'all', label: 'সব' },
  { id: 'movie', label: 'মুভি' },
  { id: 'music', label: 'গান' },
  { id: 'downloaded', label: 'ডাউনলোড করা' },
];

export default function VideoTab() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { items, addLink } = useVideoItems();
  const [category, setCategory] = useState<VideoCategory>('all');
  const [query, setQuery] = useState('');
  const [link, setLink] = useState('');
  const [audioLink, setAudioLink] = useState('');

  const shown = useMemo(() => filterVideos(items, category, query), [items, category, query]);

  const add = () => {
    const url = link.trim();
    if (!url) return;
    if (isYouTubeUrl(url)) {
      Alert.alert('YouTube লিংক', 'YouTube ভিডিও অফিসিয়াল প্লেয়ারেই চলবে। এখানে নিজের বা অনুমতি পাওয়া সরাসরি ভিডিও লিংক (.mp4, .m3u8) দাও।');
      return;
    }
    if (!isDirectMediaUrl(url)) {
      Alert.alert('সরাসরি লিংক লাগবে', 'নিজের বা অনুমতি পাওয়া ভিডিওর সরাসরি লিংক দাও, যেমন .mp4 বা .m3u8 দিয়ে শেষ হয়।');
      return;
    }
    addLink(makeLinkItem(url, undefined, audioLink.trim() || undefined));
    setLink('');
    setAudioLink('');
  };

  const renderItem = ({ item }: { item: VideoItem }) => (
    <Pressable
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={() => router.push({ pathname: '/video-watch', params: { id: item.id } })}
    >
      <View style={styles.thumb}>
        <PixelIcon name="play" size={24} color={colors.accentText} />
        <Text style={styles.badge}>{item.source === 'link' ? 'লিংক' : 'ডাউনলোড'}</Text>
      </View>
      <Text numberOfLines={2} style={styles.cardTitle}>
        {item.title}
      </Text>
      <Text numberOfLines={1} style={styles.cardSub}>
        {item.category === 'music' ? 'গান' : 'মুভি'}
        {item.audioUrl ? ' · বাংলা/English অডিও' : ''}
      </Text>
    </Pressable>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <Text style={styles.logo}>
          One <Text style={styles.logoAccent}>Downloader</Text>
        </Text>
        <PixelIcon name="search" size={20} color={colors.text} />
      </View>
      <TextField
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="ভিডিও খুঁজুন…"
        placeholderTextColor={colors.textFaint}
        returnKeyType="search"
      />
      <View style={styles.chips}>
        {CHIPS.map((chip) => (
          <Pressable
            key={chip.id}
            accessibilityRole="button"
            accessibilityState={{ selected: category === chip.id }}
            style={[styles.chip, category === chip.id && styles.chipOn]}
            onPress={() => setCategory(chip.id)}
          >
            <Text style={[styles.chipText, category === chip.id && styles.chipTextOn]}>{chip.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.addBox}>
        <TextField
          style={styles.addInput}
          value={link}
          onChangeText={setLink}
          placeholder="নিজের ভিডিও লিংক যোগ করো (.mp4 / .m3u8)"
          placeholderTextColor={colors.textFaint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <TextField
          style={styles.addInput}
          value={audioLink}
          onChangeText={setAudioLink}
          placeholder="দ্বিতীয় অডিও লিংক (ঐচ্ছিক, যেমন English)"
          placeholderTextColor={colors.textFaint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <Pressable style={styles.addBtn} accessibilityRole="button" onPress={add}>
          <Text style={styles.addBtnText}>যোগ করো</Text>
        </Pressable>
      </View>
      <FlatList
        data={shown}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <PixelIcon name="file-video" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>এখনো কোনো ভিডিও নেই</Text>
            <Text style={styles.emptyBody}>
              ডাউনলোড করা ভিডিও এখানে আসবে, অথবা উপরে নিজের ভিডিও লিংক যোগ করো।
            </Text>
          </View>
        }
      />
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg, paddingHorizontal: 16 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
    logo: { ...type.heading, color: c.text, fontSize: 22 }, // design-exception: video page display size from the approved mockup
    logoAccent: { color: c.accentText },
    search: {
      backgroundColor: c.surface,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 999,
      color: c.text,
      paddingHorizontal: 16,
      minHeight: touch.min,
      ...type.body,
    },
    chips: { flexDirection: 'row', gap: 8, marginVertical: 12, flexWrap: 'wrap' },
    chip: {
      backgroundColor: c.surface,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 999,
      paddingHorizontal: 14,
      minHeight: 36,
      justifyContent: 'center',
    },
    chipOn: { backgroundColor: c.accent, borderColor: c.accent },
    chipText: { ...type.bodyStrong, color: c.text },
    chipTextOn: { color: c.onAccent },
    addBox: { gap: 8, marginBottom: 12 },
    addInput: {
      backgroundColor: c.surface,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 12,
      color: c.text,
      paddingHorizontal: 12,
      minHeight: touch.min,
      ...type.body,
    },
    addBtn: {
      backgroundColor: c.accent,
      borderRadius: 12,
      minHeight: touch.min,
      alignItems: 'center',
      justifyContent: 'center',
    },
    addBtnText: { ...type.bodyStrong, color: c.onAccent },
    list: { paddingBottom: 120 },
    row: { gap: 12 },
    card: { flex: 1, marginBottom: 16 },
    thumb: {
      aspectRatio: 16 / 9,
      borderRadius: 12,
      backgroundColor: c.surfaceRaised,
      borderColor: c.border,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badge: {
      position: 'absolute',
      right: 8,
      bottom: 8,
      color: c.text,
      backgroundColor: c.overlay,
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      fontSize: 11, // design-exception: video page display size from the approved mockup
      overflow: 'hidden',
      ...type.bodyStrong,
    },
    cardTitle: { ...type.bodyStrong, color: c.text, marginTop: 8 },
    cardSub: { ...type.body, color: c.textMuted, fontSize: 12, marginTop: 2 }, // design-exception: video page display size from the approved mockup
    empty: { alignItems: 'center', paddingVertical: 48, gap: 8 },
    emptyTitle: { ...type.heading, color: c.text, fontSize: 18 }, // design-exception: video page display size from the approved mockup
    emptyBody: { ...type.body, color: c.textMuted, textAlign: 'center', paddingHorizontal: 24 },
  });
