const rpcCache = new Map<string, { data: unknown; expiresAt: number }>();

/**
 * Wraps an RPC call with an in-memory TTL cache.
 * Callers should use this in addition to TanStack Query's staleTime
 * for cases where the same RPC may be called from multiple hooks
 * within a single session.
 */
export async function cachedRpc<T>(
  rpcName: string,
  params: Record<string, unknown>,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const key = `${rpcName}:${JSON.stringify(params)}`;
  const entry = rpcCache.get(key);
  if (entry && Date.now() < entry.expiresAt) return entry.data as T;

  const data = await fetcher();
  rpcCache.set(key, { data, expiresAt: Date.now() + ttlMs });
  return data;
}

/** Invalidate all cache entries for a given RPC name. */
export function invalidateRpcCache(rpcName: string): void {
  for (const key of rpcCache.keys()) {
    if (key.startsWith(`${rpcName}:`)) rpcCache.delete(key);
  }
}
