import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, UserRecord } from 'firebase-admin/auth';
import { CallableRequest, HttpsError, onCall } from 'firebase-functions/v2/https';

const app = getApps()[0] ?? initializeApp();
const adminAuth = getAuth(app);
const MAX_PAGE_SIZE = 50;
const callableOptions = { region: 'us-central1', enforceAppCheck: true };

function requireAdmin(request: CallableRequest<unknown>) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.');
  }
  if (request.auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'Verify your email before managing accounts.');
  }
  if (request.auth.token.admin !== true) {
    throw new HttpsError('permission-denied', 'Administrator access is required.');
  }
}

function requireText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > maxLength) {
    throw new HttpsError('invalid-argument', `${field} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

function toManagedUser(user: UserRecord) {
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    disabled: user.disabled,
    creationTime: user.metadata.creationTime,
    lastSignInTime: user.metadata.lastSignInTime ?? null,
  };
}

async function getNonAdminUser(uid: string): Promise<UserRecord> {
  let user: UserRecord;
  try {
    user = await adminAuth.getUser(uid);
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'auth/user-not-found') {
      throw new HttpsError('not-found', 'The user account no longer exists.');
    }
    throw error;
  }

  if (user.customClaims?.admin === true) {
    throw new HttpsError('permission-denied', 'Administrator accounts cannot be managed here.');
  }
  return user;
}

export const listManagedUsers = onCall(callableOptions, async (request) => {
  requireAdmin(request);
  const rawPageToken = request.data?.pageToken;
  if (rawPageToken !== undefined && rawPageToken !== null && typeof rawPageToken !== 'string') {
    throw new HttpsError('invalid-argument', 'Invalid page token.');
  }

  const pageToken = typeof rawPageToken === 'string' ? rawPageToken : undefined;
  const result = await adminAuth.listUsers(MAX_PAGE_SIZE, pageToken || undefined);
  return {
    users: result.users
      .filter((user) => user.customClaims?.admin !== true)
      .map(toManagedUser),
    nextPageToken: result.pageToken ?? null,
  };
});

export const createManagedUser = onCall(callableOptions, async (request) => {
  requireAdmin(request);
  const email = requireText(request.data?.email, 'Email', 254).toLowerCase();
  const displayName = requireText(request.data?.displayName, 'Display name', 80);

  try {
    const user = await adminAuth.createUser({
      email,
      displayName,
      emailVerified: false,
      disabled: false,
    });
    return { uid: user.uid, email: user.email, displayName: user.displayName };
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error) {
      if (error.code === 'auth/email-already-exists') {
        throw new HttpsError('already-exists', 'An account already uses that email address.');
      }
      if (error.code === 'auth/invalid-email' || error.code === 'auth/invalid-display-name') {
        throw new HttpsError('invalid-argument', 'Enter a valid email address and display name.');
      }
    }
    throw error;
  }
});

export const updateManagedUser = onCall(callableOptions, async (request) => {
  requireAdmin(request);
  const uid = requireText(request.data?.uid, 'User ID', 128);
  const currentUser = await getNonAdminUser(uid);
  const update: {
    email?: string;
    emailVerified?: boolean;
    displayName?: string;
    disabled?: boolean;
  } = {};

  if (Object.hasOwn(request.data ?? {}, 'email')) {
    update.email = requireText(request.data.email, 'Email', 254).toLowerCase();
    if (update.email !== currentUser.email) update.emailVerified = false;
  }
  if (Object.hasOwn(request.data ?? {}, 'displayName')) {
    update.displayName = requireText(request.data.displayName, 'Display name', 80);
  }
  if (Object.hasOwn(request.data ?? {}, 'disabled')) {
    if (typeof request.data.disabled !== 'boolean') {
      throw new HttpsError('invalid-argument', 'Disabled must be true or false.');
    }
    update.disabled = request.data.disabled;
  }
  if (Object.keys(update).length === 0) {
    throw new HttpsError('invalid-argument', 'Provide at least one account field to update.');
  }

  try {
    const user = await adminAuth.updateUser(uid, update);
    return toManagedUser(user);
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error) {
      if (error.code === 'auth/user-not-found') {
        throw new HttpsError('not-found', 'The user account no longer exists.');
      }
      if (error.code === 'auth/email-already-exists') {
        throw new HttpsError('already-exists', 'An account already uses that email address.');
      }
      if (error.code === 'auth/invalid-email' || error.code === 'auth/invalid-display-name') {
        throw new HttpsError('invalid-argument', 'Enter a valid email address and display name.');
      }
    }
    throw error;
  }
});

export const deleteManagedUser = onCall(callableOptions, async (request) => {
  requireAdmin(request);
  const uid = requireText(request.data?.uid, 'User ID', 128);
  await getNonAdminUser(uid);
  await adminAuth.deleteUser(uid);
  return { uid };
});
