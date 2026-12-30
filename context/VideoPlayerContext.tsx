import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useVideoPlayer, type VideoPlayer } from 'expo-video';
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

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.staysActiveInBackground = true;
    p.showNowPlayingNotification = true;
  });

  const play = useCallback(
    async (item: VideoItem, resolvedUrl?: string) => {
      currentRef.current = item;
      setCurrent(item);
      setMode('video');
      setAudioLangState('bn');
      await player.replaceAsync(resolvedUrl ?? item.url);
      player.play();
    },
    [player],
  );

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
