/**
 * Stores sign-in sessions in the phone's secure keychain (prompt §9: expo-secure-store for tokens).
 *
 * The keychain only takes about 2 KB per item and a Supabase session can be
 * bigger, so long values are split into numbered pieces:
 *   key.n = "3", key.0, key.1, key.2 = the pieces
 */
export type KeyValueStore = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

export const CHUNK_SIZE = 1800;

export function createChunkedStorage(store: KeyValueStore) {
  const countKey = (key: string) => `${key}.n`;
  const partKey = (key: string, i: number) => `${key}.${i}`;

  async function removeItem(key: string): Promise<void> {
    const count = Number((await store.getItemAsync(countKey(key))) ?? 0);
    await store.deleteItemAsync(countKey(key));
    await Promise.all(
      Array.from({ length: count }, (_, i) => store.deleteItemAsync(partKey(key, i))),
    );
  }

  return {
    async getItem(key: string): Promise<string | null> {
      const countText = await store.getItemAsync(countKey(key));
      if (countText === null) return null;
      const parts = await Promise.all(
        Array.from({ length: Number(countText) }, (_, i) => store.getItemAsync(partKey(key, i))),
      );
      // A missing piece means the value is damaged: treat it as signed out rather than crash.
      if (parts.some((part) => part === null)) return null;
      return parts.join('');
    },

    async setItem(key: string, value: string): Promise<void> {
      await removeItem(key);
      const parts = value.match(new RegExp(`[\\s\\S]{1,${CHUNK_SIZE}}`, 'g')) ?? [''];
      await Promise.all(parts.map((part, i) => store.setItemAsync(partKey(key, i), part)));
      await store.setItemAsync(countKey(key), String(parts.length));
    },

    removeItem,
  };
}
