// Storage for Pick'em. Netlify Blobs in production; a folder of JSON files when
// PICKEM_LOCAL_STORE is set (local development and tests).
import { getStore } from '@netlify/blobs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

function fileStore(dir) {
  const path = (key) => join(dir, `${encodeURIComponent(key)}.json`);
  return {
    async get(key) {
      try {
        return JSON.parse(await readFile(path(key), 'utf8'));
      } catch {
        return null;
      }
    },
    async setJSON(key, value) {
      await mkdir(dir, { recursive: true });
      await writeFile(path(key), JSON.stringify(value));
    },
    async delete(key) {
      await rm(path(key), { force: true });
    },
    async list({ prefix = '' } = {}) {
      let names = [];
      try {
        names = await readdir(dir);
      } catch {
        // No data yet.
      }
      const keys = names.filter((n) => n.endsWith('.json')).map((n) => decodeURIComponent(n.slice(0, -5)));
      return { blobs: keys.filter((k) => k.startsWith(prefix)).map((key) => ({ key })) };
    },
  };
}

let cached;
export function store() {
  if (cached) return cached;
  if (process.env.PICKEM_LOCAL_STORE) {
    cached = fileStore(process.env.PICKEM_LOCAL_STORE);
    return cached;
  }
  const blobs = getStore({ name: 'pickem', consistency: 'strong' });
  cached = {
    get: (key) => blobs.get(key, { type: 'json' }),
    setJSON: (key, value) => blobs.setJSON(key, value),
    delete: (key) => blobs.delete(key),
    list: (opts) => blobs.list(opts),
  };
  return cached;
}

/** Reads many keys with limited concurrency. */
export async function getMany(keys, limit = 25) {
  const s = store();
  const out = new Array(keys.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, keys.length) }, async () => {
      while (i < keys.length) {
        const n = i++;
        out[n] = await s.get(keys[n]);
      }
    }),
  );
  return out.filter(Boolean);
}

export async function listValues(prefix) {
  const { blobs } = await store().list({ prefix });
  return getMany(blobs.map((b) => b.key));
}

export const keys = {
  config: 'config',
  secret: 'secret/session',
  episode: (id) => `episode/${id}`,
  episodes: 'episode/',
  ballot: (ep, user) => `ballot/${ep}/${user}`,
  ballots: (ep) => `ballot/${ep}/`,
  user: (id) => `user/${id}`,
  scores: (ep) => `scores/${ep}`,
  splits: (ep) => `splits/${ep}`,
  boards: (season) => `boards/${season}`,
};
