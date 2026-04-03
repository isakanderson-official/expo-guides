/**
 * Simple async storage abstraction.
 * Uses AsyncStorage if available, falls back to in-memory storage.
 * This avoids a hard dependency on @react-native-async-storage/async-storage.
 */

const STORAGE_KEY = '@expo-guides/dismissed';

let memoryStore: Record<string, string> = {};

async function getAsyncStorage(): Promise<any | null> {
  try {
    // Dynamic require to avoid hard dependency — falls back to memory if not installed
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('@react-native-async-storage/async-storage');
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

export async function loadDismissedGuides(): Promise<Set<string>> {
  try {
    const storage = await getAsyncStorage();
    if (storage) {
      const raw = await storage.getItem(STORAGE_KEY);
      if (raw) {
        return new Set(JSON.parse(raw));
      }
    } else if (memoryStore[STORAGE_KEY]) {
      return new Set(JSON.parse(memoryStore[STORAGE_KEY]));
    }
  } catch {
    // Silently fail — worst case we show a guide again
  }
  return new Set();
}

export async function saveDismissedGuides(ids: Set<string>): Promise<void> {
  const raw = JSON.stringify([...ids]);
  try {
    const storage = await getAsyncStorage();
    if (storage) {
      await storage.setItem(STORAGE_KEY, raw);
    } else {
      memoryStore[STORAGE_KEY] = raw;
    }
  } catch {
    // Silently fail
  }
}

export async function clearDismissedGuides(): Promise<void> {
  try {
    const storage = await getAsyncStorage();
    if (storage) {
      await storage.removeItem(STORAGE_KEY);
    } else {
      delete memoryStore[STORAGE_KEY];
    }
  } catch {
    // Silently fail
  }
}

/**
 * Reset the in-memory store (useful for testing).
 */
export function __resetMemoryStore(): void {
  memoryStore = {};
}
