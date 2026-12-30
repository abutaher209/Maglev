/**
 * Launcher icons the user can pick (Settings > Appearance > App icon). Pure data, no imports, so node tests
 * can load it. The same ids, in the same order, live in scripts/build-app-icons.py, plugins/withAppIcons.js,
 * AppIconManager.kt and assets/app-icons/previews.ts; scripts/test-app-icons.js fails when they drift.
 * Every option is the owner's 1D logo in a different colour; no other logo is offered.
 */
export type AppIconGroup = '1d';

export interface AppIconInfo {
  id: string;
  name: string;
  group: AppIconGroup;
}

export const DEFAULT_APP_ICON = '1d-red';

export const APP_ICONS: readonly AppIconInfo[] = [
  { id: '1d-red', name: '1D Red', group: '1d' },
  { id: '1d-yellow', name: '1D Yellow', group: '1d' },
  { id: '1d-orange', name: '1D Orange', group: '1d' },
  { id: '1d-green', name: '1D Green', group: '1d' },
  { id: '1d-teal', name: '1D Teal', group: '1d' },
  { id: '1d-cyan', name: '1D Cyan', group: '1d' },
  { id: '1d-blue', name: '1D Blue', group: '1d' },
  { id: '1d-purple', name: '1D Purple', group: '1d' },
  { id: '1d-pink', name: '1D Pink', group: '1d' },
  { id: '1d-black', name: '1D Black', group: '1d' },
  { id: '1d-white', name: '1D White', group: '1d' },
  { id: '1d-gray', name: '1D Gray', group: '1d' },
];
