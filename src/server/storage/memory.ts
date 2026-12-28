import type { StoragePort } from "./types"

export function createMemoryStorage(): StoragePort {
  return {
    reset() {
      // Les collections métier seront ajoutées et vidées ici par les tickets suivants.
    },
  }
}

const STORAGE_GLOBAL_KEY = Symbol.for("zambia.memoryStorage")

type GlobalWithStorage = typeof globalThis & {
  [STORAGE_GLOBAL_KEY]?: StoragePort
}

export function getMemoryStorage(): StoragePort {
  const g = globalThis as GlobalWithStorage
  if (!g[STORAGE_GLOBAL_KEY]) {
    g[STORAGE_GLOBAL_KEY] = createMemoryStorage()
  }
  return g[STORAGE_GLOBAL_KEY]
}

export function resetMemoryStorage(): void {
  const g = globalThis as GlobalWithStorage
  g[STORAGE_GLOBAL_KEY]?.reset()
}
