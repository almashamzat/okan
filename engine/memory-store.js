// In-memory store. The file store (server/file-store.js) has the same interface.
// Collections: requests, consents, sessions, members.

export function createMemoryStore(initial = {}) {
  const data = {};
  for (const [name, rows] of Object.entries(initial)) {
    data[name] = new Map(Object.entries(rows).map(([k, v]) => [k, structuredClone(v)]));
  }
  const col = name => (data[name] ??= new Map());
  return {
    async get(name, id) {
      const v = col(name).get(id);
      return v === undefined ? null : structuredClone(v);
    },
    async put(name, id, value) {
      col(name).set(id, structuredClone(value));
      return value;
    },
    async delete(name, id) {
      col(name).delete(id);
    },
    async list(name) {
      return [...col(name).values()].map(v => structuredClone(v));
    },
    snapshot() {
      const out = {};
      for (const [name, map] of Object.entries(data)) out[name] = Object.fromEntries(map);
      return structuredClone(out);
    }
  };
}
