import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  orderBy,
  query,
} from 'firebase/firestore';
import { db, auth, isFirebaseConfigured } from '../lib/firebase';
import { seedVehicles, seedLeads, buildShowcaseFields } from '../data/cars';

const VEHICLES_STORAGE_KEY = 'nfs_garage_vehicles_v1';
const LEADS_STORAGE_KEY = 'nfs_garage_leads_v1';
const PENDING_SYNC_KEY = 'nfs_garage_pending_sync_v1';

function stripUndefinedDeep(value) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item));
  }
  if (value && typeof value === 'object') {
    const out = {};
    Object.entries(value).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    });
    return out;
  }
  return value;
}

function readPendingSync() {
  const data = readLocalJson(PENDING_SYNC_KEY, null);
  if (data && typeof data === 'object') {
    return {
      upserts: data.upserts || {},
      deletes: Array.isArray(data.deletes) ? data.deletes : [],
    };
  }
  return { upserts: {}, deletes: [] };
}

function writePendingSync(pending) {
  writeLocalJson(PENDING_SYNC_KEY, pending);
}

function sortVehiclesList(list) {
  return [...list].sort((a, b) => {
    const orderDiff = (a.sortOrder ?? 99) - (b.sortOrder ?? 99);
    if (orderDiff !== 0) return orderDiff;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}

function withTimeout(promise, ms = 3500, label = 'Firestore operation') {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);
}

function readLocalJson(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write error:', err);
  }
}

function canUseFirestoreAdmin() {
  return Boolean(isFirebaseConfigured && db && auth?.currentUser);
}

/**
 * Synchronous read of cached vehicles so initial UI render immediately includes
 * newly added cars on full page reload without flashing or waiting for network.
 */
export function getInitialCachedVehicles() {
  const local = readLocalJson(VEHICLES_STORAGE_KEY, null);
  const pending = readPendingSync();

  let baseList =
    Array.isArray(local) && local.length > 0
      ? local.map((v) => {
          if (v.specCallouts === undefined) {
            const seedMatch = seedVehicles.find((s) => s.id === v.id);
            if (seedMatch) {
              return buildShowcaseFields({
                ...v,
                heroVideo: v.heroVideo || seedMatch.heroVideo,
                spinVideo: v.spinVideo || seedMatch.spinVideo,
                specCallouts: seedMatch.specCallouts,
              });
            }
          }
          return buildShowcaseFields(v);
        })
      : [...seedVehicles];

  const pendingDeletes = new Set(pending.deletes);
  baseList = baseList.filter((v) => !pendingDeletes.has(v.id));
  Object.values(pending.upserts).forEach((localCar) => {
    const normalizedLocal = buildShowcaseFields(localCar);
    const idx = baseList.findIndex((v) => v.id === normalizedLocal.id);
    if (idx >= 0) {
      baseList[idx] = normalizedLocal;
    } else {
      baseList.unshift(normalizedLocal);
    }
  });

  return sortVehiclesList(baseList);
}

/**
 * Loads all vehicles from Cloud Firestore (when configured) or localStorage seed.
 */
export async function fetchVehicles() {
  const pending = readPendingSync();

  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(
        getDocs(collection(db, 'vehicles')),
        3500,
        'Firestore fetchVehicles'
      );
      if (!snap.empty) {
        let list = snap.docs.map((d) =>
          buildShowcaseFields({ ...d.data(), id: d.id })
        );

        // Merge any local-pending upserts/deletes so newly added local vehicles aren't lost on reload
        const pendingDeletes = new Set(pending.deletes);
        list = list.filter((v) => !pendingDeletes.has(v.id));
        Object.values(pending.upserts).forEach((localCar) => {
          const normalizedLocal = buildShowcaseFields(localCar);
          const idx = list.findIndex((v) => v.id === normalizedLocal.id);
          if (idx >= 0) {
            list[idx] = normalizedLocal;
          } else {
            list.unshift(normalizedLocal);
          }
        });

        // Opportunistically flush pending local changes when Firestore is reachable
        if (
          Object.keys(pending.upserts).length > 0 ||
          pending.deletes.length > 0
        ) {
          Promise.all([
            ...Object.values(pending.upserts).map((car) =>
              setDoc(doc(db, 'vehicles', car.id), stripUndefinedDeep(car), { merge: true })
            ),
            ...pending.deletes.map((delId) => deleteDoc(doc(db, 'vehicles', delId))),
          ])
            .then(() => writePendingSync({ upserts: {}, deletes: [] }))
            .catch(() => {});
        }

        const sorted = sortVehiclesList(list);
        writeLocalJson(VEHICLES_STORAGE_KEY, sorted);
        return { vehicles: sorted, source: 'firebase' };
      }
      // Firestore is empty: seed initial vehicles if admin is signed in (preserving local additions)
      if (auth?.currentUser) {
        await withTimeout(
          seedInitialVehiclesToFirestore(),
          3500,
          'Firestore seedInitialVehicles'
        );
        const merged = getInitialCachedVehicles();
        writeLocalJson(VEHICLES_STORAGE_KEY, merged);
        return { vehicles: merged, source: 'firebase' };
      }
    } catch (err) {
      console.warn('Firestore fetchVehicles failed or timed out, using local cache:', err);
    }
  }

  const cached = getInitialCachedVehicles();
  writeLocalJson(VEHICLES_STORAGE_KEY, cached);
  return {
    vehicles: cached,
    source: isFirebaseConfigured ? 'firebase-fallback' : 'local',
  };
}

export async function seedInitialVehiclesToFirestore() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase configuration is missing.');
  }
  const toSeed = getInitialCachedVehicles();
  try {
    await withTimeout(
      Promise.all(
        toSeed.map((car, index) =>
          setDoc(
            doc(db, 'vehicles', car.id),
            stripUndefinedDeep({
              ...car,
              sortOrder: typeof car.sortOrder === 'number' ? car.sortOrder : index,
              createdAt: car.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            })
          )
        )
      ),
      6000,
      'Firestore sync'
    );
  } catch (err) {
    throw new Error(
      `Firestore sync blocked (${err?.code || err?.message}). Enable Cloud Firestore Database & Email/Password Auth in Firebase Console for carshowroom-c5e42.`
    );
  }
  writePendingSync({ upserts: {}, deletes: [] });
  writeLocalJson(VEHICLES_STORAGE_KEY, toSeed);
  return toSeed;
}

export async function saveVehicle(vehicleInput) {
  const now = new Date().toISOString();
  const isNewVehicle = !vehicleInput.id;
  const slugBase = `${vehicleInput.make || ''}-${vehicleInput.model || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const id = vehicleInput.id || `${slugBase || 'vehicle'}-${Date.now().toString(36)}`;
  const normalized = stripUndefinedDeep(
    buildShowcaseFields({
      ...vehicleInput,
      id,
      sortOrder:
        typeof vehicleInput.sortOrder === 'number'
          ? vehicleInput.sortOrder
          : isNewVehicle
          ? -Date.now()
          : vehicleInput.sortOrder,
      createdAt: vehicleInput.createdAt || now,
      updatedAt: now,
    })
  );

  // Persist locally immediately so fast reloads/navigation never lose data
  const pendingBefore = readPendingSync();
  pendingBefore.upserts[id] = normalized;
  pendingBefore.deletes = pendingBefore.deletes.filter((delId) => delId !== id);
  writePendingSync(pendingBefore);

  const current = getInitialCachedVehicles();
  const existsIdx = current.findIndex((item) => item.id === id);
  const next = sortVehiclesList(
    existsIdx >= 0
      ? current.map((item, i) => (i === existsIdx ? normalized : item))
      : [normalized, ...current]
  );
  writeLocalJson(VEHICLES_STORAGE_KEY, next);

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(
        setDoc(doc(db, 'vehicles', id), normalized, { merge: true }),
        3500,
        'Firestore saveVehicle'
      );
      const pendingAfter = readPendingSync();
      delete pendingAfter.upserts[id];
      writePendingSync(pendingAfter);
    } catch (err) {
      console.warn('Firestore saveVehicle failed or timed out, kept in local sync queue:', err);
    }
  }

  return normalized;
}

export async function removeVehicle(vehicleId) {
  const pendingBefore = readPendingSync();
  delete pendingBefore.upserts[vehicleId];
  if (!pendingBefore.deletes.includes(vehicleId)) {
    pendingBefore.deletes.push(vehicleId);
  }
  writePendingSync(pendingBefore);

  const current = getInitialCachedVehicles();
  const next = current.filter((item) => item.id !== vehicleId);
  writeLocalJson(VEHICLES_STORAGE_KEY, next);

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(
        deleteDoc(doc(db, 'vehicles', vehicleId)),
        3500,
        'Firestore deleteVehicle'
      );
      const pendingAfter = readPendingSync();
      pendingAfter.deletes = pendingAfter.deletes.filter((id) => id !== vehicleId);
      writePendingSync(pendingAfter);
    } catch (err) {
      console.warn('Firestore deleteVehicle failed or timed out, queued locally:', err);
    }
  }

  return next;
}

export async function fetchLeads() {
  if (canUseFirestoreAdmin()) {
    try {
      const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
      writeLocalJson(LEADS_STORAGE_KEY, list);
      return list;
    } catch (err) {
      console.warn('Firestore fetchLeads failed, using local cache:', err);
    }
  }

  const local = readLocalJson(LEADS_STORAGE_KEY, null);
  if (Array.isArray(local)) return local;
  writeLocalJson(LEADS_STORAGE_KEY, seedLeads);
  return seedLeads;
}

export async function createLead(leadInput) {
  const id = `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const newLead = stripUndefinedDeep({
    ...leadInput,
    id,
    status: 'New',
    createdAt: new Date().toISOString(),
  });

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'leads', id), newLead);
    } catch (err) {
      console.warn('Firestore createLead failed, saving locally:', err);
    }
  }

  const current = readLocalJson(LEADS_STORAGE_KEY, seedLeads);
  const next = [newLead, ...current];
  writeLocalJson(LEADS_STORAGE_KEY, next);
  return newLead;
}

export async function updateLeadStatus(leadId, status) {
  if (canUseFirestoreAdmin()) {
    await setDoc(doc(db, 'leads', leadId), { status }, { merge: true });
  }
  const current = readLocalJson(LEADS_STORAGE_KEY, seedLeads);
  const next = current.map((item) =>
    item.id === leadId ? { ...item, status } : item
  );
  writeLocalJson(LEADS_STORAGE_KEY, next);
  return next;
}

export async function deleteLead(leadId) {
  if (canUseFirestoreAdmin()) {
    await deleteDoc(doc(db, 'leads', leadId));
  }
  const current = readLocalJson(LEADS_STORAGE_KEY, seedLeads);
  const next = current.filter((item) => item.id !== leadId);
  writeLocalJson(LEADS_STORAGE_KEY, next);
  return next;
}
