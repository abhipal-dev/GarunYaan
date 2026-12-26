import { createHash, randomUUID } from 'node:crypto';

// Immutable rows are replaced on writes. Keep bounded baselines so retries of
// the same cursor are safe and a restart simply returns a fresh snapshot.
export function deltaReader<T extends object>(key: (row: T) => string, capacity: number) {
  const cache = new Map<string, { scope: string; rows: Map<string, T> }>();
  return (rows: T[], cursor: string, auth: string, resource: string) => {
    const scope = createHash('sha256').update(JSON.stringify([auth, resource])).digest('hex');
    const entry = cache.get(cursor);
    const previous = entry?.scope === scope ? entry.rows : undefined;
    const changed = rows.filter(row => previous?.get(key(row)) !== row);
    if (previous && !changed.length && previous.size === rows.length) {
      cache.delete(cursor);
      cache.set(cursor, entry!);
      return { changed, removed: [], cursor, reset: false };
    }
    const current = new Map(rows.map(row => [key(row), row]));
    const removed = previous ? [...previous.keys()].filter(id => !current.has(id)) : [];
    const next = randomUUID();
    cache.set(next, { scope, rows: current });
    if (cache.size > capacity) cache.delete(cache.keys().next().value!);
    return { changed, removed, cursor: next, reset: !previous };
  };
}
