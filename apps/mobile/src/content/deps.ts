/** The real phone and server pieces for sync.ts. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SUPPORTED_SCHEMA_VERSION } from '@scaffold/content-schema';
import * as Crypto from 'expo-crypto';

import { env } from '@/lib/env';
import { reportError } from '@/lib/monitoring';
import { supabase } from '@/lib/supabase';

import type { CachedRelease, ContentDeps } from './sync';

/** Bump the suffix if the stored shape ever changes. */
const KEY = 'scaffold.content.release.v1';
const BUCKET = 'content-releases';

export const contentDeps: ContentDeps = {
  async fetchPointer() {
    if (!supabase) throw new Error('Supabase is not configured'); // treated as offline
    const { data, error } = await supabase.rpc('get_release_for_app', {
      supported_schema: SUPPORTED_SCHEMA_VERSION,
    });
    if (error) throw error;
    const row = (
      data as { version: number; storage_path: string; file_sha256: string }[] | null
    )?.[0];
    return row
      ? { version: row.version, storagePath: row.storage_path, sha256: row.file_sha256 }
      : null;
  },
  async download(storagePath) {
    if (!env.supabaseUrl) throw new Error('Supabase is not configured');
    // Release files never change once uploaded, so normal HTTP caching is safe.
    const res = await fetch(`${env.supabaseUrl}/storage/v1/object/public/${BUCKET}/${storagePath}`);
    if (!res.ok) throw new Error(`Download failed: ${res.status}`);
    return await res.text();
  },
  sha256: (text) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CachedRelease) : null;
  },
  save: (release) => AsyncStorage.setItem(KEY, JSON.stringify(release)),
  remove: () => AsyncStorage.removeItem(KEY),
  report: (message) => reportError(new Error(message), { where: 'content sync' }),
};
