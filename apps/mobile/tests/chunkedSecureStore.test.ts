import { CHUNK_SIZE, createChunkedStorage, type KeyValueStore } from '@/lib/chunkedSecureStore';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItemAsync: async (k) => data.get(k) ?? null,
    setItemAsync: async (k, v) => void data.set(k, v),
    deleteItemAsync: async (k) => void data.delete(k),
  };
}

describe('chunked secure storage', () => {
  it('round-trips a short value', async () => {
    const storage = createChunkedStorage(memoryStore());
    await storage.setItem('sb-auth', 'hello');
    expect(await storage.getItem('sb-auth')).toBe('hello');
  });

  it('splits long values into keychain-sized pieces and joins them back', async () => {
    const store = memoryStore();
    const storage = createChunkedStorage(store);
    const long = 'x'.repeat(CHUNK_SIZE * 2) + 'tail';
    await storage.setItem('sb-auth', long);
    expect(store.data.get('sb-auth.n')).toBe('3');
    for (const value of store.data.values()) expect(value.length).toBeLessThanOrEqual(CHUNK_SIZE);
    expect(await storage.getItem('sb-auth')).toBe(long);
  });

  it('leaves no stale pieces when a value shrinks', async () => {
    const store = memoryStore();
    const storage = createChunkedStorage(store);
    await storage.setItem('k', 'y'.repeat(CHUNK_SIZE * 3));
    await storage.setItem('k', 'short');
    expect([...store.data.keys()].sort()).toEqual(['k.0', 'k.n']);
  });

  it('returns null for missing or damaged values, and removes cleanly', async () => {
    const store = memoryStore();
    const storage = createChunkedStorage(store);
    expect(await storage.getItem('nope')).toBeNull();
    await storage.setItem('k', 'z'.repeat(CHUNK_SIZE + 1));
    store.data.delete('k.1');
    expect(await storage.getItem('k')).toBeNull();
    await storage.removeItem('k');
    expect(store.data.size).toBe(0);
  });

  it('round-trips an empty string', async () => {
    const storage = createChunkedStorage(memoryStore());
    await storage.setItem('k', '');
    expect(await storage.getItem('k')).toBe('');
  });
});
