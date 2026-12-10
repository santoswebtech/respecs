import React, { FormEvent, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth } from '../firebase';

interface AccountModalProps {
  user: User | null;
  isAdmin: boolean;
  onClose?: () => void;
  onProfileUpdated: () => void;
  required?: boolean;
}

type AuthMode = 'sign-in' | 'sign-up' | 'reset-password';

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = error.code;
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'The email or password is incorrect.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account already uses that email address.';
    }
    if (code === 'auth/weak-password') return 'Choose a stronger password (at least 12 characters).';
    if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a little and try again.';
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
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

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

          </div>
        )}
      </section>
    </div>
  );
};
