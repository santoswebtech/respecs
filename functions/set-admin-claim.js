import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function getArgument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const projectId = getArgument('--project');
const uid = getArgument('--uid');
const revoke = process.argv.includes('--revoke');

if (!projectId || !uid || uid.startsWith('--')) {
  console.error('Usage: npm run admin:claim -- --project FIREBASE_PROJECT_ID --uid AUTH_UID [--revoke]');
  process.exitCode = 1;
} else {
  try {
    initializeApp({ credential: applicationDefault(), projectId });
    const auth = getAuth();
    const user = await auth.getUser(uid);
    if (!revoke && !user.emailVerified) {
      throw new Error('Verify this account email before granting administrator access.');
    }
    const claims = { ...user.customClaims };

    if (revoke) {
      delete claims.admin;
    } else {
      claims.admin = true;
    }

    await auth.setCustomUserClaims(uid, Object.keys(claims).length > 0 ? claims : null);
    console.log(`Admin claim ${revoke ? 'removed from' : 'granted to'} ${user.email ?? uid}.`);
    console.log('The user must sign out and sign in again before the updated claim appears in their token.');
  } catch (error) {
    console.error('Unable to update the admin claim.', error);
    process.exitCode = 1;
  }
}
