/**
 * Universal JSON data loader for Browser (fetch) and Node (fs).
 * Zero build tools, offline-friendly.
 */

const FILES = {
  buildings: 'data/buildings.json',
  treatments: 'data/treatments.json',
  supplies: 'data/supplies.json',
  clients: 'data/clients.json',
  archetypes: 'data/archetypes.json',
  consultTopics: 'data/consult-topics.json',
  staff: 'data/staff.json',
  reviews: 'data/reviews.json',
  goals: 'data/goals.json',
  achievements: 'data/achievements.json',
  extras: 'data/extras.json',
  raids: 'data/raids.json',
  whatsNew: 'data/whatsNew.json',
  version: 'version.json',
};

export async function loadDataInBrowser(baseUrl = './') {
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const entries = await Promise.all(
    Object.entries(FILES).map(async ([key, relPath]) => {
      if (key === 'version') {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          return [key, null];
        }
        try {
          const res = await fetch(`${prefix}${relPath}`, { cache: 'no-cache' });
          if (!res.ok) return [key, null];
          return [key, await res.json()];
        } catch {
          return [key, null];
        }
      }
      const res = await fetch(`${prefix}${relPath}`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`Failed to load ${relPath}: HTTP ${res.status}`);
      return [key, await res.json()];
    })
  );
  return Object.fromEntries(entries);
}

export async function loadDataInNode() {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { dirname, resolve } = await import('node:path');
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const out = {};
  for (const [key, relPath] of Object.entries(FILES)) {
    const abs = resolve(rootDir, relPath);
    out[key] = JSON.parse(readFileSync(abs, 'utf8'));
  }
  return out;
}
