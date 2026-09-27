import { vi } from 'vitest';

const cacheState = vi.hoisted(() => ({
  entries: new Map<string, { value: unknown; tags: string[] }>(),
  invalidations: [] as string[],
}));

export { cacheState };

// DB tests run route handlers outside Next's request context. Emulate its
// shared tagged cache so real admin writes can be tested against cached reads.
vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => Promise<unknown>>(
    read: T,
    keyParts: string[],
    options: { tags: string[] }
  ) => async (...args: Parameters<T>) => {
    const key = JSON.stringify([keyParts, args]);
    const cached = cacheState.entries.get(key);
    if (cached) return cached.value;
    const value = await read(...args);
    cacheState.entries.set(key, { value, tags: options.tags });
    return value;
  },
  revalidateTag: (tag: string) => {
    cacheState.invalidations.push(tag);
    for (const [key, entry] of cacheState.entries) {
      if (entry.tags.includes(tag)) cacheState.entries.delete(key);
    }
  },
}));
