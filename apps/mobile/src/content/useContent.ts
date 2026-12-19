/**
 * The lessons to show. Shows what's stored on the phone straight away, then
 * checks the server for a newer (or rolled-back) release in the background.
 */
import type { ReleaseBundle } from '@scaffold/content-schema';
import { useQuery } from '@tanstack/react-query';

import { contentDeps } from './deps';
import { loadCachedBundle, syncContent, type SyncStatus } from './sync';

export type ContentState = {
  bundle: ReleaseBundle | null;
  /** True only on the very first load, before we know what's on the phone. */
  loading: boolean;
  status: SyncStatus | 'checking';
  refresh: () => void;
};

export function useContent(deps = contentDeps): ContentState {
  const cached = useQuery({
    queryKey: ['content', 'cached'],
    queryFn: () => loadCachedBundle(deps),
    staleTime: Infinity,
  });
  const sync = useQuery({
    queryKey: ['content', 'sync'],
    queryFn: () => syncContent(deps),
    enabled: cached.isFetched,
    staleTime: 5 * 60_000,
    // syncContent never throws for network problems; it reports 'offline'.
    retry: false,
  });
  const bundle = sync.data?.bundle ?? cached.data ?? null;
  return {
    bundle,
    loading: cached.isPending || (!bundle && sync.isPending),
    status: sync.data?.status ?? 'checking',
    refresh: () => void sync.refetch(),
  };
}
