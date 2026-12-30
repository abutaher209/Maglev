import { useCallback, useMemo, useState } from 'react';
import { useEngineTelemetry } from '../../context/EngineContext';
import { fileKind } from '../../utils/fileKind';
import {
  loadVideoLinks,
  saveVideoLinks,
  type VideoItem,
} from '../../utils/videoLibrary';

/** Downloaded videos first, then links Boss added. */
export function useVideoItems() {
  const { downloads, telemetry } = useEngineTelemetry();
  const [links, setLinks] = useState<VideoItem[]>(() => loadVideoLinks());

  const addLink = useCallback((item: VideoItem) => {
    setLinks((prev) => {
      const next = [item, ...prev.filter((i) => i.url !== item.url)];
      saveVideoLinks(next);
      return next;
    });
  }, []);

  const removeLink = useCallback((id: string) => {
    setLinks((prev) => {
      const next = prev.filter((i) => i.id !== id);
      saveVideoLinks(next);
      return next;
    });
  }, []);

  const items = useMemo<VideoItem[]>(() => {
    const done: VideoItem[] = downloads
      .filter((d) => fileKind(d.name) === 'video' || fileKind(d.name) === 'audio')
      .map((d) => ({
        id: `download:${d.id}`,
        title: d.name.replace(/\.[a-z0-9]+$/i, ''),
        url: '',
        category: fileKind(d.name) === 'audio' ? 'music' : 'movie',
        source: 'download',
        transferId: d.id,
        size: d.size,
        addedAt: 0,
      }));
    const torrents: VideoItem[] = telemetry.torrents
      .filter((t) => fileKind(t.name) === 'video' || fileKind(t.name) === 'audio')
      .map((t) => ({
        id: `torrent:${t.id}`,
        title: t.name.replace(/\.[a-z0-9]+$/i, ''),
        url: '',
        category: fileKind(t.name) === 'audio' ? 'music' : 'movie',
        source: 'torrent',
        transferId: t.id,
        size: t.totalSizeBytes,
        addedAt: 0,
      }));
    return [...done, ...torrents, ...links];
  }, [downloads, telemetry.torrents, links]);

  return { items, addLink, removeLink };
}
