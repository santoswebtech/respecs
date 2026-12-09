import React, { FormEvent, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { auth, functions } from '../firebase';

interface AccountModalProps {
  user: User | null;
  isAdmin: boolean;
  onClose?: () => void;
  onProfileUpdated: () => void;
  required?: boolean;
}

interface ManagedUser {
  uid: string;
  email: string;
  displayName: string;
  disabled: boolean;
  creationTime: string;
  lastSignInTime: string | null;
}

type AuthMode = 'sign-in' | 'sign-up' | 'reset-password';

const listManagedUsers = httpsCallable<
  { pageToken?: string },
  { users: ManagedUser[]; nextPageToken: string | null }
>(functions, 'listManagedUsers');
const createManagedUser = httpsCallable<
  { email: string; displayName: string },
  { uid: string; email: string; displayName: string }
>(functions, 'createManagedUser');
const updateManagedUser = httpsCallable<
  { uid: string; email: string; displayName: string; disabled: boolean },
  ManagedUser
>(functions, 'updateManagedUser');
const deleteManagedUser = httpsCallable<{ uid: string }, { uid: string }>(
  functions,
  'deleteManagedUser',
);

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = error.code;
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'The email or password is incorrect.';
    }
    if (code === 'auth/email-already-in-use' || code === 'functions/already-exists') {
      return 'An account already uses that email address.';
    }
    if (code === 'auth/weak-password') return 'Choose a stronger password (at least 12 characters).';
    if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a little and try again.';
    if (code === 'functions/permission-denied') return 'You do not have permission to manage this account.';
    if (code === 'functions/not-found') return 'That account no longer exists. Refresh the list and try again.';
    if (code === 'functions/unauthenticated') return 'Your session expired. Sign in again and retry.';
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export const AccountModal: React.FC<AccountModalProps> = ({
  user,
  isAdmin,
  onClose,
  onProfileUpdated,
  required = false,
}) => {
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [newUserMode, setNewUserMode] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminDisplayName, setAdminDisplayName] = useState('');
  const [adminDisabled, setAdminDisabled] = useState(false);

  const loadUsers = async (pageToken?: string, append = false, preserveError = false) => {
    setUsersLoading(true);
    if (!preserveError) setErrorMessage('');
    try {
      const result = await listManagedUsers({ pageToken });
      setUsers((current) => append ? [...current, ...result.data.users] : result.data.users);
      setNextPageToken(result.data.nextPageToken);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin) void loadUsers();
  }, [user?.uid, isAdmin]);

  const handleAuthSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      if (mode === 'sign-up') {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: displayName.trim() });
        await sendEmailVerification(credential.user);
        setMessage('Account created. Check your email to verify your address.');
        onProfileUpdated();
      } else if (mode === 'sign-in') {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!credential.user.emailVerified) {
          setMessage('Signed in, but your email is not verified. Resend the verification email from your account.');
        }
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage('If an account exists for that address, a password reset email has been sent.');
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await updateProfile(user, { displayName: displayName.trim() });
      onProfileUpdated();
      setMessage('Profile updated.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOwnAccount = async (event: FormEvent) => {
    event.preventDefault();
    if (!user?.email) return;
    if (!window.confirm('Permanently delete your account? This cannot be undone.')) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      const credential = EmailAuthProvider.credential(user.email, deletePassword);
      await reauthenticateWithCredential(user, credential);
      await deleteUser(user);
      onClose?.();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateManagedUser = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      const result = await createManagedUser({
        email: adminEmail.trim(),
        displayName: adminDisplayName.trim(),
      });
      let setupEmailError = '';
      try {
        await sendPasswordResetEmail(auth, result.data.email);
        setMessage(`Account created. A password setup email was sent to ${result.data.email}.`);
      } catch (emailError) {
        setupEmailError = `Account created, but the password setup email could not be sent: ${getErrorMessage(emailError)}`;
      }
      setAdminEmail('');
      setAdminDisplayName('');
      setNewUserMode(false);
      await loadUsers(undefined, false, true);
      if (setupEmailError) setErrorMessage(setupEmailError);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const beginEdit = (managedUser: ManagedUser) => {
    setEditingUser(managedUser);
    setAdminEmail(managedUser.email);
    setAdminDisplayName(managedUser.displayName);
    setAdminDisabled(managedUser.disabled);
    setNewUserMode(false);
    setMessage('');
    setErrorMessage('');
  };

  const handleUpdateManagedUser = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingUser) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await updateManagedUser({
        uid: editingUser.uid,
        email: adminEmail.trim(),
        displayName: adminDisplayName.trim(),
        disabled: adminDisabled,
      });
      setEditingUser(null);
      setMessage('Account updated.');
      await loadUsers();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteManagedUser = async (managedUser: ManagedUser) => {
    if (!window.confirm(`Permanently delete ${managedUser.email}? This cannot be undone.`)) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await deleteManagedUser({ uid: managedUser.uid });
      setUsers((current) => current.filter((entry) => entry.uid !== managedUser.uid));
      setMessage('Account deleted.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleResendSetupEmail = async (managedUser: ManagedUser) => {
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await sendPasswordResetEmail(auth, managedUser.email);
      setMessage(`A password setup email was sent to ${managedUser.email}.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await sendEmailVerification(user);
      setMessage('Verification email sent.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMessage('');
    try {
      await signOut(auth);
      setMessage('You are signed out.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-[#CBD5D1] bg-white px-3 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15';
  const primaryButtonClass =
    'rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        required ? 'bg-[#FFF8EE] sm:p-8' : 'bg-slate-950/50'
      }`}
      role="presentation"
      onMouseDown={(event) => {
        if (!required && event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-[#FFFCF7] p-5 shadow-2xl sm:p-7 ${
          required ? 'max-w-md' : 'max-w-3xl'
        }`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="account-modal-title" className="text-xl font-extrabold text-[#1E293B]">
              {user ? 'Your account' : 'Welcome to PlotPulse'}
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              {user ? user.email : 'Sign in or create an account to continue.'}
            </p>
          </div>
          {!required && onClose && (
            <button type="button" onClick={onClose} aria-label="Close account dialog" className="rounded-lg px-3 py-1 text-lg text-[#64748B] hover:bg-[#EDF6F2]">
              ×
            </button>
          )}
        </div>

        {(message || errorMessage) && (
          <div
            role={errorMessage ? 'alert' : 'status'}
            className={`mb-4 rounded-lg border px-3 py-2.5 text-sm ${
              errorMessage
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {errorMessage || message}
          </div>
        )}

        {!user ? (
          <div className="max-w-md">
            <div className="mb-4 flex gap-2 text-sm">
              <button type="button" onClick={() => { setMode('sign-in'); setErrorMessage(''); setMessage(''); }} className={`rounded-lg px-3 py-2 font-semibold ${mode === 'sign-in' ? 'bg-[#0F766E] text-white' : 'bg-[#EDF6F2] text-[#475569]'}`}>
                Sign in
              </button>
              <button type="button" onClick={() => { setMode('sign-up'); setErrorMessage(''); setMessage(''); }} className={`rounded-lg px-3 py-2 font-semibold ${mode === 'sign-up' ? 'bg-[#0F766E] text-white' : 'bg-[#EDF6F2] text-[#475569]'}`}>
                Sign up
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {mode === 'sign-up' && (
                <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                  Display name
                  <input required maxLength={80} autoComplete="name" className={inputClass} value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
                </label>
              )}
              <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                Email
                <input required type="email" autoComplete="email" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
              {mode !== 'reset-password' && (
                <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                  Password
                  <input required type="password" minLength={12} autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} className={inputClass} value={password} onChange={(event) => setPassword(event.target.value)} />
                </label>
              )}
              <button type="submit" disabled={busy} className={primaryButtonClass}>
                {busy ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : mode === 'reset-password' ? 'Send reset email' : 'Sign in'}
              </button>
            </form>
            <div className="mt-4 text-sm">
              {mode === 'reset-password' ? (
                <button type="button" onClick={() => setMode('sign-in')} className="font-semibold text-[#0F766E] hover:underline">Back to sign in</button>
              ) : (
                <button type="button" onClick={() => { setMode('reset-password'); setErrorMessage(''); setMessage(''); }} className="font-semibold text-[#0F766E] hover:underline">Forgot password?</button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9E5DF] bg-white p-4">
              <div>
                <p className="font-bold text-[#1E293B]">{user.displayName || user.email}</p>
                <p className="text-xs text-[#64748B]">{isAdmin ? 'Administrator' : 'Standard account'}</p>
                {!user.emailVerified && (
                  <p className="mt-1 text-xs font-semibold text-amber-700">Email not verified</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {!user.emailVerified && (
                  <button type="button" disabled={busy} onClick={() => void handleResendVerification()} className="rounded-lg border border-[#CBD5D1] px-3 py-2 text-xs font-bold text-[#334155] disabled:opacity-60">
                    Resend verification
                  </button>
                )}
                <button type="button" disabled={busy} onClick={() => void handleSignOut()} className="rounded-lg border border-[#CBD5D1] px-3 py-2 text-xs font-bold text-[#334155] disabled:opacity-60">
                  Sign out
                </button>
              </div>
            </div>

            <form onSubmit={handleProfileSave} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                Display name
                <input required maxLength={80} autoComplete="name" className={inputClass} value={displayName || user.displayName || ''} onChange={(event) => setDisplayName(event.target.value)} />
              </label>
              <button type="submit" disabled={busy} className={primaryButtonClass}>Save profile</button>
            </form>

            <form onSubmit={handleDeleteOwnAccount} className="rounded-xl border border-red-200 bg-red-50/60 p-4">
              <h3 className="font-bold text-red-900">Delete your account</h3>
              <p className="mt-1 text-xs text-red-800">Re-enter your password to confirm. Your Firebase Authentication account will be permanently deleted.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <input required type="password" autoComplete="current-password" aria-label="Current password to confirm account deletion" placeholder="Current password" className={`${inputClass} min-w-48 flex-1`} value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
                <button type="submit" disabled={busy} className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">Delete account</button>
              </div>
            </form>

            {isAdmin && (
              <section className="border-t border-[#D9E5DF] pt-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#1E293B]">User administration</h3>
                    <p className="text-xs text-[#64748B]">Only non-admin accounts can be managed here.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewUserMode(true);
                      setEditingUser(null);
                      setAdminEmail('');
                      setAdminDisplayName('');
                      setErrorMessage('');
                      setMessage('');
                    }}
                    className={primaryButtonClass}
                  >
                    Create user
                  </button>
                </div>

                {(newUserMode || editingUser) && (
                  <form onSubmit={newUserMode ? handleCreateManagedUser : handleUpdateManagedUser} className="mb-5 grid gap-3 rounded-xl border border-[#D9E5DF] bg-white p-4 sm:grid-cols-2">
                    <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                      Email
                      <input required type="email" autoComplete="email" className={inputClass} value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} />
                    </label>
                    <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                      Display name
                      <input required maxLength={80} className={inputClass} value={adminDisplayName} onChange={(event) => setAdminDisplayName(event.target.value)} />
                    </label>
                    {editingUser && (
                      <label className="flex items-center gap-2 text-sm font-semibold text-[#334155] sm:col-span-2">
                        <input type="checkbox" checked={adminDisabled} onChange={(event) => setAdminDisabled(event.target.checked)} />
                        Disable this account
                      </label>
                    )}
                    <div className="flex gap-2 sm:col-span-2">
                      <button type="submit" disabled={busy} className={primaryButtonClass}>{newUserMode ? 'Create and send setup email' : 'Save changes'}</button>
                      <button type="button" onClick={() => { setNewUserMode(false); setEditingUser(null); }} className="rounded-lg border border-[#CBD5D1] px-4 py-2.5 text-sm font-bold text-[#475569]">Cancel</button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {users.map((managedUser) => (
                    <article key={managedUser.uid} className="flex flex-col gap-3 rounded-xl border border-[#D9E5DF] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1E293B]">{managedUser.displayName || 'Unnamed account'}</p>
                        <p className="truncate text-xs text-[#64748B]">{managedUser.email}</p>
                        <p className="mt-1 text-[11px] text-[#64748B]">
                          {managedUser.disabled ? 'Disabled' : 'Active'} · Last sign-in: {managedUser.lastSignInTime ? new Date(managedUser.lastSignInTime).toLocaleDateString() : 'Never'}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button type="button" disabled={busy} onClick={() => void handleResendSetupEmail(managedUser)} className="rounded-lg border border-[#CBD5D1] px-2.5 py-1.5 text-xs font-bold text-[#334155] disabled:opacity-60">Send setup email</button>
                        <button type="button" disabled={busy} onClick={() => beginEdit(managedUser)} className="rounded-lg border border-[#CBD5D1] px-2.5 py-1.5 text-xs font-bold text-[#334155] disabled:opacity-60">Edit</button>
                        <button type="button" disabled={busy} onClick={() => void handleDeleteManagedUser(managedUser)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-700 disabled:opacity-60">Delete</button>
                      </div>
                    </article>
                  ))}
                  {users.length === 0 && !usersLoading && (
                    <p className="rounded-lg bg-white p-4 text-sm text-[#64748B]">No non-admin accounts found.</p>
                  )}
                  {usersLoading && <p className="text-sm text-[#64748B]">Loading accounts…</p>}
                  {nextPageToken && (
                    <button type="button" disabled={usersLoading} onClick={() => void loadUsers(nextPageToken, true)} className="rounded-lg border border-[#CBD5D1] px-3 py-2 text-sm font-bold text-[#334155] disabled:opacity-60">
                      Load more
                    </button>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
