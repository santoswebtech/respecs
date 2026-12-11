import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DepthLevel } from '../types';

export const DISPLAY_NAME_MAX_LENGTH = 80;
export const EMAIL_MAX_LENGTH = 254;
export const LOCATION_ID_MAX_LENGTH = 64;
export const LOCATION_ID_REGEX = /^[a-z0-9-]+$/;
export const SCENARIO_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const SCENARIO_TITLE_MAX_LENGTH = 100;
export const SCENARIO_NOTES_MAX_LENGTH = 300;
export const ALLOWED_DEPTHS: readonly DepthLevel[] = ['short', 'more', 'dirty'];

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  preferredLocationId: string;
  preferredDepth: DepthLevel;
  role: 'member';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SavedScenarioRecord {
  id: string;
  userId: string;
  title: string;
  locationId: string;
  locationName: string;
  homePrice: number;
  downPaymentPercent: number;
  interestRate: number;
  loanTermYears: number;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CreateScenarioInput {
  title: string;
  locationId: string;
  locationName: string;
  homePrice: number;
  downPaymentPercent: number;
  interestRate: number;
  loanTermYears: number;
  notes?: string;
}

function sanitizeDisplayName(raw: string | null | undefined, fallbackEmail: string): string {
  const trimmed = (raw || '').trim();
  const base = trimmed || fallbackEmail.split('@')[0] || 'PlotPulse Member';
  return base.slice(0, DISPLAY_NAME_MAX_LENGTH);
}

function sanitizeLocationId(raw: string | undefined): string {
  const cleaned = (raw || '').trim().toLowerCase();
  if (cleaned && cleaned.length <= LOCATION_ID_MAX_LENGTH && LOCATION_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return 'las-vegas-nv';
}

function sanitizeDepth(raw: DepthLevel | undefined): DepthLevel {
  return raw && ALLOWED_DEPTHS.includes(raw) ? raw : 'short';
}

export async function ensureUserProfile(
  user: User,
  defaults: { preferredLocationId: string; preferredDepth: DepthLevel },
): Promise<UserProfileRecord | null> {
  if (!user.emailVerified || !user.email) {
    return null;
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    return snap.data() as UserProfileRecord;
  }

  const payload = {
    uid: user.uid,
    displayName: sanitizeDisplayName(user.displayName, user.email),
    email: user.email.trim().slice(0, EMAIL_MAX_LENGTH),
    preferredLocationId: sanitizeLocationId(defaults.preferredLocationId),
    preferredDepth: sanitizeDepth(defaults.preferredDepth),
    role: 'member' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return {
    uid: payload.uid,
    displayName: payload.displayName,
    email: payload.email,
    preferredLocationId: payload.preferredLocationId,
    preferredDepth: payload.preferredDepth,
    role: 'member',
  };
}

export async function updateUserProfileRecord(
  user: User,
  updates: {
    displayName?: string;
    preferredLocationId?: string;
    preferredDepth?: DepthLevel;
  },
): Promise<void> {
  if (!user.emailVerified) {
    return;
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  const sanitized: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.displayName === 'string') {
    const cleanName = updates.displayName.trim().slice(0, DISPLAY_NAME_MAX_LENGTH);
    if (cleanName.length >= 1) {
      sanitized.displayName = cleanName;
    }
  }
  if (typeof updates.preferredLocationId === 'string') {
    sanitized.preferredLocationId = sanitizeLocationId(updates.preferredLocationId);
  }
  if (updates.preferredDepth) {
    sanitized.preferredDepth = sanitizeDepth(updates.preferredDepth);
  }
  if (user.email) {
    sanitized.email = user.email.trim().slice(0, EMAIL_MAX_LENGTH);
  }

  try {
    await updateDoc(userRef, sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function listSavedScenarios(uid: string): Promise<SavedScenarioRecord[]> {
  const collectionPath = `users/${uid}/scenarios`;
  try {
    const q = query(
      collection(db, 'users', uid, 'scenarios'),
      where('userId', '==', uid),
      limit(25),
    );
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((docSnap) => docSnap.data() as SavedScenarioRecord);
    return items.sort((a, b) => {
      const aSec = a.updatedAt?.seconds ?? 0;
      const bSec = b.updatedAt?.seconds ?? 0;
      return bSec - aSec;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}

export async function createSavedScenario(
  user: User,
  input: CreateScenarioInput,
): Promise<SavedScenarioRecord> {
  if (!user.emailVerified) {
    throw new Error('Verify your email address before saving scenarios to your account.');
  }

  const scenarioId = `sc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  if (!SCENARIO_ID_REGEX.test(scenarioId)) {
    throw new Error('Invalid scenario identifier.');
  }

  const cleanTitle = input.title.trim().slice(0, SCENARIO_TITLE_MAX_LENGTH);
  if (!cleanTitle) {
    throw new Error('Please enter a scenario title.');
  }

  const cleanLocationId = sanitizeLocationId(input.locationId);
  const cleanLocationName = input.locationName.trim().slice(0, DISPLAY_NAME_MAX_LENGTH) || 'Selected Market';
  const homePrice = Math.min(100000000, Math.max(10000, Math.round(input.homePrice)));
  const downPaymentPercent = Math.min(100, Math.max(0, Number(input.downPaymentPercent.toFixed(2))));
  const interestRate = Math.min(30, Math.max(0.1, Number(input.interestRate.toFixed(3))));
  const loanTermYears = Math.min(40, Math.max(5, Math.round(input.loanTermYears)));
  const notes = (input.notes || '').trim().slice(0, SCENARIO_NOTES_MAX_LENGTH);

  const docPath = `users/${user.uid}/scenarios/${scenarioId}`;
  const payload = {
    id: scenarioId,
    userId: user.uid,
    title: cleanTitle,
    locationId: cleanLocationId,
    locationName: cleanLocationName,
    homePrice,
    downPaymentPercent,
    interestRate,
    loanTermYears,
    notes,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', user.uid, 'scenarios', scenarioId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return {
    id: payload.id,
    userId: payload.userId,
    title: payload.title,
    locationId: payload.locationId,
    locationName: payload.locationName,
    homePrice: payload.homePrice,
    downPaymentPercent: payload.downPaymentPercent,
    interestRate: payload.interestRate,
    loanTermYears: payload.loanTermYears,
    notes: payload.notes,
  };
}

export async function deleteSavedScenario(uid: string, scenarioId: string): Promise<void> {
  if (!SCENARIO_ID_REGEX.test(scenarioId)) {
    throw new Error('Invalid scenario ID.');
  }
  const docPath = `users/${uid}/scenarios/${scenarioId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scenarios', scenarioId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
