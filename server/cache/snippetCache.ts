import { Snippet } from '../../src/types';

type CacheEntry = { snippets: Snippet[]; cachedAt: number };

const DEFAULT_KEY = '';

/** TTL cache of unfiltered list results, keyed by every param that changes the result (sort/order). */
export class SnippetCache {
  private entries = new Map<string, CacheEntry>();
  private readonly ttlMs: number;

  constructor(ttlMs = 10 * 60_000) {
    this.ttlMs = ttlMs;
  }

  private live(key: string): CacheEntry | null {
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (Date.now() > entry.cachedAt + this.ttlMs) {
      this.entries.delete(key);
      return null;
    }
    return entry;
  }

  get(key = DEFAULT_KEY): Snippet[] | null {
    return this.live(key)?.snippets ?? null;
  }

  set(snippets: Snippet[], key = DEFAULT_KEY): void {
    this.entries.set(key, { snippets, cachedAt: Date.now() });
  }

  invalidate(): void {
    this.entries.clear();
  }

  private newest(): CacheEntry | null {
    let best: CacheEntry | null = null;
    for (const key of [...this.entries.keys()]) {
      const entry = this.live(key);
      if (entry && (!best || entry.cachedAt > best.cachedAt)) best = entry;
    }
    return best;
  }

  get count(): number {
    return this.newest()?.snippets.length ?? 0;
  }

  get cachedAt(): number | null {
    return this.newest()?.cachedAt ?? null;
  }
}
