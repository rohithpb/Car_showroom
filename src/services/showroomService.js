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
 * Loads all vehicles from Cloud Firestore (when configured) or localStorage seed.
 */
export async function fetchVehicles() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'vehicles'));
      if (!snap.empty) {
        const list = snap.docs.map((d) =>
          buildShowcaseFields({ ...d.data(), id: d.id })
        );
        list.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        writeLocalJson(VEHICLES_STORAGE_KEY, list);
        return { vehicles: list, source: 'firebase' };
      }
      // Firestore is empty: seed initial vehicles if admin is signed in, otherwise use local seed
      if (auth?.currentUser) {
        await seedInitialVehiclesToFirestore();
        return { vehicles: seedVehicles, source: 'firebase' };
      }
    } catch (err) {
      console.warn('Firestore fetchVehicles failed, using local cache:', err);
    }
  }

  const local = readLocalJson(VEHICLES_STORAGE_KEY, null);
  if (Array.isArray(local) && local.length > 0) {
    let migrated = false;
    const upgraded = local.map((v) => {
      if (v.specCallouts === undefined) {
        const seedMatch = seedVehicles.find((s) => s.id === v.id);
        if (seedMatch) {
          migrated = true;
          return buildShowcaseFields({
            ...v,
            heroVideo: v.heroVideo || seedMatch.heroVideo,
            spinVideo: v.spinVideo || seedMatch.spinVideo,
            specCallouts: seedMatch.specCallouts,
          });
        }
      }
      return buildShowcaseFields(v);
    });
    if (migrated) {
      writeLocalJson(VEHICLES_STORAGE_KEY, upgraded);
    }
    return {
      vehicles: upgraded,
      source: isFirebaseConfigured ? 'firebase-fallback' : 'local',
    };
  }

  writeLocalJson(VEHICLES_STORAGE_KEY, seedVehicles);
  return {
    vehicles: seedVehicles,
    source: isFirebaseConfigured ? 'firebase-fallback' : 'local',
  };
}

export async function seedInitialVehiclesToFirestore() {
  if (!canUseFirestoreAdmin()) {
    throw new Error('Sign in with Firebase Admin credentials to seed Firestore.');
  }
  await Promise.all(
    seedVehicles.map((car, index) =>
      setDoc(doc(db, 'vehicles', car.id), {
        ...car,
        sortOrder: index,
        createdAt: car.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
    )
  );
  writeLocalJson(VEHICLES_STORAGE_KEY, seedVehicles);
  return seedVehicles;
}

export async function saveVehicle(vehicleInput) {
  const now = new Date().toISOString();
  const slugBase = `${vehicleInput.make || ''}-${vehicleInput.model || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const id = vehicleInput.id || `${slugBase || 'vehicle'}-${Date.now().toString(36)}`;
  const normalized = buildShowcaseFields({
    ...vehicleInput,
    id,
    createdAt: vehicleInput.createdAt || now,
    updatedAt: now,
  });

  if (canUseFirestoreAdmin()) {
    try {
      await setDoc(doc(db, 'vehicles', id), normalized, { merge: true });
    } catch (err) {
      console.warn('Firestore saveVehicle failed, saving locally:', err);
    }
  }

  const current = readLocalJson(VEHICLES_STORAGE_KEY, seedVehicles);
  const existsIdx = current.findIndex((item) => item.id === id);
  const next =
    existsIdx >= 0
      ? current.map((item, i) => (i === existsIdx ? normalized : item))
      : [normalized, ...current];
  writeLocalJson(VEHICLES_STORAGE_KEY, next);

  return normalized;
}

export async function removeVehicle(vehicleId) {
  if (canUseFirestoreAdmin()) {
    try {
      await deleteDoc(doc(db, 'vehicles', vehicleId));
    } catch (err) {
      console.warn('Firestore deleteVehicle failed, removing locally:', err);
    }
  }
  const current = readLocalJson(VEHICLES_STORAGE_KEY, seedVehicles);
  const next = current.filter((item) => item.id !== vehicleId);
  writeLocalJson(VEHICLES_STORAGE_KEY, next);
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
  const newLead = {
    ...leadInput,
    id,
    status: 'New',
    createdAt: new Date().toISOString(),
  };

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
