import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useVideoPlayer, type VideoPlayer } from 'expo-video';
import { useEventListener } from 'expo';
import { Asset } from 'expo-asset';
import type { VideoItem } from '../utils/videoLibrary';

export type VideoMode = 'video' | 'audio' | 'background';

interface VideoPlayerValue {
  player: VideoPlayer;
  current: VideoItem | null;
  mode: VideoMode;
  audioLang: 'bn' | 'en';
  play: (item: VideoItem, resolvedUrl?: string) => Promise<void>;
  setMode: (mode: VideoMode) => void;
  setAudioLang: (lang: 'bn' | 'en') => Promise<void>;
  stop: () => void;
}

const Ctx = createContext<VideoPlayerValue | null>(null);

export function VideoPlayerProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<VideoItem | null>(null);
  const [mode, setMode] = useState<VideoMode>('video');
  const [audioLang, setAudioLangState] = useState<'bn' | 'en'>('bn');
  const currentRef = useRef<VideoItem | null>(null);
  const fallbackTried = useRef(false);

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.staysActiveInBackground = true;
    p.showNowPlayingNotification = true;
  });

  const play = useCallback(
    async (item: VideoItem, resolvedUrl?: string) => {
      currentRef.current = item;
      fallbackTried.current = false;
      setCurrent(item);
      setMode('video');
      setAudioLangState('bn');
      // Background/now-playing artwork is the owner's purple play logo.
      const artwork = Asset.fromModule(require('../assets/play-logo.png')).uri;
      await player.replaceAsync({
        uri: resolvedUrl ?? item.url,
        metadata: { title: item.title, artist: 'One Downloader', artwork },
      });
      player.play();
    },
    [player],
  );

  // Quality/source fallback: on a playback error (e.g. the picked quality does not exist),
  // automatically try the alternate source once instead of leaving an error on screen.
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status !== 'error' || fallbackTried.current) return;
    const item = currentRef.current;
    if (!item) return;
    fallbackTried.current = true;
    const at = player.currentTime;
    const alternate = item.audioUrl && item.audioUrl !== item.url ? item.audioUrl : item.url;
    void player.replaceAsync(alternate).then(() => {
      if (at > 0) player.currentTime = at;
      player.play();
    }).catch(() => {});
  });

  const setAudioLang = useCallback(
    async (lang: 'bn' | 'en') => {
      setAudioLangState(lang);
      const item = currentRef.current;
      // A second audio link (e.g. Bangla dub) replaces the source, keeping position.
      if (item?.audioUrl) {
        const at = player.currentTime;
        await player.replaceAsync(lang === 'en' ? item.audioUrl : item.url);
        player.currentTime = at;
        player.play();
        return;
      }
      // Otherwise pick a matching embedded audio track when the file has several.
      const tracks = player.availableAudioTracks ?? [];
      const match = tracks.find((t) =>
        lang === 'bn'
          ? /bn|bangla|bengali/i.test(`${t.language ?? ''} ${t.label ?? ''}`)
          : /en|english/i.test(`${t.language ?? ''} ${t.label ?? ''}`),
      );
      if (match) player.audioTrack = match;
    },
    [player],
  );

  const stop = useCallback(() => {
    player.pause();
    currentRef.current = null;
    setCurrent(null);
    setMode('video');
  }, [player]);

  const value = useMemo(
    () => ({ player, current, mode, audioLang, play, setMode, setAudioLang, stop }),
    [player, current, mode, audioLang, play, setAudioLang, stop],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useVideoPlayerContext(): VideoPlayerValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useVideoPlayerContext must be used within VideoPlayerProvider');
  return v;
}
