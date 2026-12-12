import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../lib/firebase';

const DB_NAME = 'nfs_garage_media_db';
const STORE_NAME = 'media_blobs';
const DB_VERSION = 1;

const objectUrlCache = new Map();

function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveBlobToIndexedDB(key, file) {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(file, key);
    tx.oncomplete = () => resolve(`idb://${key}`);
    tx.onerror = () => reject(tx.error);
  });
}

async function getBlobFromIndexedDB(key) {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Resolves `idb://...` references into live browser Object URLs so uploaded
 * images, frames & 360 videos work seamlessly across page reloads in Local Mode.
 */
export async function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (!url.startsWith('idb://')) return url;
  if (objectUrlCache.has(url)) return objectUrlCache.get(url);

  try {
    const key = url.replace('idb://', '');
    const blob = await getBlobFromIndexedDB(key);
    if (!blob) return '';
    const objectUrl = URL.createObjectURL(blob);
    objectUrlCache.set(url, objectUrl);
    return objectUrl;
  } catch {
    return '';
  }
}

/**
 * Uploads an image, frame, or video file to Firebase Storage (when configured)
 * or falls back to IndexedDB persistence locally.
 */
export async function uploadVehicleMedia(file, vehicleId, folder = 'gallery') {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniqueKey = `${vehicleId || 'draft'}/${folder}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}-${safeName}`;

  if (isFirebaseConfigured && storage) {
    try {
      const storageRef = ref(storage, `vehicles/${uniqueKey}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(snapshot.ref);
      return { url: downloadUrl, filename: file.name, storageType: 'firebase' };
    } catch (err) {
      console.warn('Firebase Storage upload failed, falling back to local IndexedDB:', err);
    }
  }

  const idbUri = await saveBlobToIndexedDB(uniqueKey, file);
  const previewUrl = await resolveMediaUrl(idbUri);
  return { url: idbUri, previewUrl, filename: file.name, storageType: 'indexeddb' };
}

/**
 * Uploads ordered frame files in bounded chunks with progress callback.
 */
export async function uploadFrameSequenceBatch(files, vehicleId, onProgress) {
  const sorted = [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );

  const results = [];
  const batchSize = 5;
  for (let i = 0; i < sorted.length; i += batchSize) {
    const chunk = sorted.slice(i, i + batchSize);
    const uploadedChunk = await Promise.all(
      chunk.map((file, offset) =>
        uploadVehicleMedia(file, vehicleId, 'frames').then((res) => ({
          id: `frame-${Date.now()}-${i + offset}`,
          url: res.url,
          filename: file.name,
          order: i + offset,
        }))
      )
    );
    results.push(...uploadedChunk);
    if (onProgress) {
      onProgress(Math.min(sorted.length, results.length), sorted.length);
    }
  }

  return results;
}
