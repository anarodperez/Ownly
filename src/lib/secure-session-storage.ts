import * as SecureStore from 'expo-secure-store';
import { readBiometricEnabled } from './biometrics';

// Keep each encrypted SecureStore value below iOS Keychain's historical
// ~2 KB item limit. Supabase sessions grow when user metadata is added.
const MAX_CHUNK_BYTES = 1400;
let generationCounter = 0;
const BACKGROUND_MARKER = 'ownly.app-background-marker';
const coldStartDecision = (async () => {
  const backgrounded = await SecureStore.getItemAsync(BACKGROUND_MARKER);
  await SecureStore.deleteItemAsync(BACKGROUND_MARKER);
  return backgrounded === 'true' && !(await readBiometricEnabled());
})();

export function markAppBackgrounded() {
  return SecureStore.setItemAsync(BACKGROUND_MARKER, 'true');
}

export function markAppResumed() {
  return SecureStore.deleteItemAsync(BACKGROUND_MARKER);
}

type ChunkManifest = { id: string; count: number };

function parseManifest(value: string | null): ChunkManifest | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<ChunkManifest>;
    if (typeof parsed.id === 'string' && Number.isInteger(parsed.count) && (parsed.count ?? 0) > 0) {
      return { id: parsed.id, count: parsed.count! };
    }
  } catch { /* A missing manifest means this is a legacy unchunked value. */ }
  return null;
}

function utf8Bytes(character: string) {
  const code = character.codePointAt(0)!;
  if (code <= 0x7f) return 1;
  if (code <= 0x7ff) return 2;
  if (code <= 0xffff) return 3;
  return 4;
}

function splitIntoChunks(value: string) {
  const chunks: string[] = [];
  let current = '';
  let bytes = 0;
  for (const character of value) {
    const size = utf8Bytes(character);
    if (bytes + size > MAX_CHUNK_BYTES) {
      chunks.push(current);
      current = '';
      bytes = 0;
    }
    current += character;
    bytes += size;
  }
  if (current || chunks.length === 0) chunks.push(current);
  return chunks;
}

function chunkKey(key: string, id: string, index: number) {
  return `${key}.chunk.${id}.${index}`;
}

export const secureSessionStorage = {
  async getItem(key: string) {
    if (await coldStartDecision) {
      await secureSessionStorage.removeItem(key);
      return null;
    }
    const manifest = parseManifest(await SecureStore.getItemAsync(`${key}.manifest`));
    if (!manifest) return SecureStore.getItemAsync(key);
    const chunks = await Promise.all(Array.from({ length: manifest.count }, (_, index) =>
      SecureStore.getItemAsync(chunkKey(key, manifest.id, index)),
    ));
    return chunks.every((chunk): chunk is string => chunk !== null) ? chunks.join('') : null;
  },

  async setItem(key: string, value: string) {
    const manifestKey = `${key}.manifest`;
    const previous = parseManifest(await SecureStore.getItemAsync(manifestKey));
    const id = `${Date.now().toString(36)}-${(++generationCounter).toString(36)}`;
    const chunks = splitIntoChunks(value);

    // Write all parts first and switch the manifest last, so readers see either
    // the previous complete session or the new complete session.
    for (const [index, chunk] of chunks.entries()) {
      await SecureStore.setItemAsync(chunkKey(key, id, index), chunk);
    }
    await SecureStore.setItemAsync(manifestKey, JSON.stringify({ id, count: chunks.length }));
    await SecureStore.deleteItemAsync(key);

    if (previous) {
      await Promise.allSettled(Array.from({ length: previous.count }, (_, index) =>
        SecureStore.deleteItemAsync(chunkKey(key, previous.id, index)),
      ));
    }
  },

  async removeItem(key: string) {
    const manifestKey = `${key}.manifest`;
    const manifest = parseManifest(await SecureStore.getItemAsync(manifestKey));
    if (manifest) {
      await Promise.all(Array.from({ length: manifest.count }, (_, index) =>
        SecureStore.deleteItemAsync(chunkKey(key, manifest.id, index)),
      ));
    }
    await SecureStore.deleteItemAsync(manifestKey);
    await SecureStore.deleteItemAsync(key);
  },
};
