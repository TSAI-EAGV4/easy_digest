export type ModelProvider = 'openai' | 'anthropic';

type EncryptedKey = { iv: Uint8Array<ArrayBuffer>; ciphertext: ArrayBuffer };

const DATABASE = 'easydigest-model-keys';
const STORE = 'model-keys';
const ENCRYPTION_KEY = 'encryption-key';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

let databasePromise: Promise<IDBDatabase> | undefined;
let pendingWrites = Promise.resolve();

function openDatabase(): Promise<IDBDatabase> {
  databasePromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      database.onclose = () => { databasePromise = undefined; };
      database.onversionchange = () => {
        database.close();
        databasePromise = undefined;
      };
      resolve(database);
    };
  }).catch((error) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

function readRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function committed(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Couldn’t update saved model keys.'));
  });
}

function writeInOrder(write: () => Promise<void>): Promise<void> {
  const result = pendingWrites.then(write);
  pendingWrites = result.catch(() => {});
  return result;
}

async function loadOrCreateEncryptionKey(database: IDBDatabase): Promise<CryptoKey> {
  const reader = database.transaction(STORE).objectStore(STORE);
  const existing = await readRequest<CryptoKey | undefined>(reader.get(ENCRYPTION_KEY));
  if (existing) return existing;

  const generated = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const transaction = database.transaction(STORE, 'readwrite');
  const store = transaction.objectStore(STORE);
  const request = store.get(ENCRYPTION_KEY);
  let key = generated;
  request.onsuccess = () => {
    // Recheck inside the write transaction so two initializers always use the same key.
    if (request.result) key = request.result;
    else store.add(generated, ENCRYPTION_KEY);
  };
  await committed(transaction);
  return key;
}

export async function readModelKey(provider: ModelProvider): Promise<string> {
  if (typeof indexedDB === 'undefined') return '';
  await pendingWrites;
  const database = await openDatabase();
  const store = database.transaction(STORE).objectStore(STORE);
  const [encrypted, key] = await Promise.all([
    readRequest<EncryptedKey | undefined>(store.get(provider)),
    readRequest<CryptoKey | undefined>(store.get(ENCRYPTION_KEY)),
  ]);
  if (!encrypted) return '';
  if (!key) throw new Error('The saved model key couldn’t be opened. Save it again in Settings.');
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: encrypted.iv, additionalData: encoder.encode(provider) },
    key,
    encrypted.ciphertext,
  );
  return decoder.decode(plaintext);
}

export function saveModelKey(provider: ModelProvider, key: string): Promise<void> {
  return writeInOrder(async () => {
    if (!key) throw new Error('Enter an API key.');
    const database = await openDatabase();
    const encryptionKey = await loadOrCreateEncryptionKey(database);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: encoder.encode(provider) },
      encryptionKey,
      encoder.encode(key),
    );
    const transaction = database.transaction(STORE, 'readwrite');
    transaction.objectStore(STORE).put({ iv, ciphertext } satisfies EncryptedKey, provider);
    await committed(transaction);
  });
}

export function removeModelKey(provider: ModelProvider): Promise<void> {
  return writeInOrder(async () => {
    const database = await openDatabase();
    const transaction = database.transaction(STORE, 'readwrite');
    transaction.objectStore(STORE).delete(provider);
    await committed(transaction);
  });
}

export async function modelKeyPresence(): Promise<{ openai: boolean; anthropic: boolean }> {
  if (typeof indexedDB === 'undefined') return { openai: false, anthropic: false };
  await pendingWrites;
  const database = await openDatabase();
  const store = database.transaction(STORE).objectStore(STORE);
  const [openai, anthropic] = await Promise.all([
    readRequest(store.count('openai')),
    readRequest(store.count('anthropic')),
  ]);
  return { openai: openai > 0, anthropic: anthropic > 0 };
}
