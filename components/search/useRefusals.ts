import { useSyncExternalStore } from 'react';
import { getRefusalsVersion, subscribeRefusals } from '../../utils/search/siteCheck';

/** Changes whenever a source starts or stops refusing One Downloader after its check, also when another screen found out. */
export function useRefusalsVersion(): number {
  return useSyncExternalStore(subscribeRefusals, getRefusalsVersion, getRefusalsVersion);
}
