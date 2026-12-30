/**
 * Launcher icons the user can pick (Settings > Appearance > App icon). Pure data, no imports, so node tests
 * can load it. The same ids, in the same order, live in scripts/build-app-icons.py, plugins/withAppIcons.js,
 * AppIconManager.kt and assets/app-icons/previews.ts; scripts/test-app-icons.js fails when they drift.
 * The owner's red logo in many colours, plus his purple play logo (also shown while background playback runs).
 */
export type AppIconGroup = '1d' | 'play';

export interface AppIconInfo {
  id: string;
  name: string;
  group: AppIconGroup;
}

export const DEFAULT_APP_ICON = '1d-red';

export const APP_ICONS: readonly AppIconInfo[] = [
  { id: '1d-red', name: 'Red', group: '1d' },
  { id: '1d-yellow', name: 'Yellow', group: '1d' },
  { id: '1d-orange', name: 'Orange', group: '1d' },
  { id: '1d-green', name: 'Green', group: '1d' },
  { id: '1d-teal', name: 'Teal', group: '1d' },
  { id: '1d-cyan', name: 'Cyan', group: '1d' },
  { id: '1d-blue', name: 'Blue', group: '1d' },
  { id: '1d-purple', name: 'Purple', group: '1d' },
  { id: '1d-pink', name: 'Pink', group: '1d' },
  { id: '1d-black', name: 'Black', group: '1d' },
  { id: '1d-white', name: 'White', group: '1d' },
  { id: '1d-gray', name: 'Gray', group: '1d' },
  { id: 'play-purple', name: 'Play Purple', group: 'play' },
];
