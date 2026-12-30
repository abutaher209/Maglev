/**
 * One Downloader video page library. Pure helpers plus a small kv-backed store
 * for links Boss adds himself. No React, no expo imports beyond the kv helper.
 */
import { kvGet, kvSet } from './prefs/kv';

export type VideoCategory = 'all' | 'movie' | 'music' | 'downloaded';

export interface VideoItem {
  id: string;
  title: string;
  /** Direct media URL (own/permitted link) or a local stream URL resolved at play time. */
  url: string;
  /** Optional second audio track link (e.g. Bangla dub) for the audio switch. */
  audioUrl?: string;
  category: Exclude<VideoCategory, 'all'>;
  source: 'link' | 'download' | 'torrent';
  /** Download/torrent id when source is not a plain link. */
  transferId?: string;
  size?: number | null;
  addedAt: number;
}

const KEY = 'one-downloader.video-links.v1';
const VIDEO_EXT = /\.(mp4|mkv|webm|mov|m4v|avi|ts|m3u8|mpd)(\?|#|$)/i;
const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|opus|flac|wav)(\?|#|$)/i;

export function isDirectMediaUrl(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') && (VIDEO_EXT.test(u.pathname) || AUDIO_EXT.test(u.pathname));
  } catch {
    return false;
  }
}

export function isYouTubeUrl(url: string): boolean {
  try {
    const h = new URL(url.trim()).hostname.replace(/^www\./, '');
    return h === 'youtube.com' || h === 'youtu.be' || h === 'm.youtube.com';
  } catch {
    return false;
  }
}

export function titleFromUrl(url: string): string {
  try {
    const u = new URL(url.trim());
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '');
    const clean = last.replace(/\.[a-z0-9]+$/i, '').replace(/[-_+.]+/g, ' ').trim();
    return clean || u.hostname;
  } catch {
    return 'ভিডিও';
  }
}

export function guessCategory(title: string, url: string): Exclude<VideoCategory, 'all'> {
  const s = `${title} ${url}`.toLowerCase();
  if (AUDIO_EXT.test(url) || /song|music|audio|গান|মিউজিক/.test(s)) return 'music';
  return 'movie';
}

export function loadVideoLinks(): VideoItem[] {
  try {
    const raw = kvGet(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (v): v is VideoItem =>
        !!v && typeof v === 'object' && typeof (v as VideoItem).id === 'string' && typeof (v as VideoItem).url === 'string',
    );
  } catch {
    return [];
  }
}

export function saveVideoLinks(items: VideoItem[]): void {
  try {
    kvSet(KEY, JSON.stringify(items.filter((i) => i.source === 'link')));
  } catch {
    // Storage unavailable: links live for this session only.
  }
}

export function makeLinkItem(url: string, title?: string, audioUrl?: string): VideoItem {
  const cleanTitle = title?.trim() || titleFromUrl(url);
  return {
    id: `link:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`,
    title: cleanTitle,
    url: url.trim(),
    audioUrl: audioUrl?.trim() || undefined,
    category: guessCategory(cleanTitle, url),
    source: 'link',
    addedAt: Date.now(),
  };
}

export function filterVideos(items: VideoItem[], category: VideoCategory, query: string): VideoItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((i) => {
    if (category === 'downloaded' && i.source === 'link') return false;
    if ((category === 'movie' || category === 'music') && i.category !== category) return false;
    return !q || i.title.toLowerCase().includes(q);
  });
}
