// A small JSON-file store with the same interface as engine/memory-store.js.
// Fine for a pilot with a few thousand people. Swap for a database later without touching the engine.

import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function createFileStore(path) {
  let data = {};
  try {
    data = JSON.parse(await readFile(path, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  await mkdir(dirname(path), { recursive: true });

  let chain = Promise.resolve();
  const save = () => {
    chain = chain.then(async () => {
      const tmp = path + '.tmp';
      await writeFile(tmp, JSON.stringify(data, null, 1), { mode: 0o600 });
      await rename(tmp, path);
    });
    return chain;
  };
  const col = name => (data[name] ??= {});

  return {
    async get(name, id) {
      const v = col(name)[id];
      return v === undefined ? null : structuredClone(v);
    },
    async put(name, id, value) {
      col(name)[id] = structuredClone(value);
      await save();
      return value;
    },
    async delete(name, id) {
      delete col(name)[id];
      await save();
    },
    async list(name) {
      return Object.values(col(name)).map(v => structuredClone(v));
    },
    snapshot() {
      return structuredClone(data);
    }
  };
}
