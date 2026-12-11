import React, { FormEvent, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { CheckCircle2, Eye, EyeOff, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import {
  ALLOWED_DEPTHS,
  createSavedScenario,
  deleteSavedScenario,
  DISPLAY_NAME_MAX_LENGTH,
  SavedScenarioRecord,
  SCENARIO_NOTES_MAX_LENGTH,
  SCENARIO_TITLE_MAX_LENGTH,
  updateUserProfileRecord,
  UserProfileRecord,
} from '../services/userService';
import { DepthLevel, LocationData } from '../types';

interface AccountModalProps {
  user: User | null;
  profile: UserProfileRecord | null;
  scenarios: SavedScenarioRecord[];
  scenariosLoading: boolean;
  locations: LocationData[];
  selectedLocationId: string;
  depth: DepthLevel;
  live30YearRate: number;
  isAdmin: boolean;
  onClose?: () => void;
  onContinueAsGuest?: () => void;
  onProfileUpdated: () => Promise<void> | void;
  onScenariosUpdated: () => Promise<void> | void;
  onApplyLocationAndDepth: (locationId: string, nextDepth: DepthLevel) => void;
  required?: boolean;
}

type AuthMode = 'sign-in' | 'sign-up' | 'reset-password';

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code || '');
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'The email or password is incorrect.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account already uses that email address.';
    }
    if (code === 'auth/invalid-email') {
      return 'Enter a valid email address.';
    }
    if (code === 'auth/weak-password') {
      return 'Choose a stronger password (at least 12 characters).';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Wait a little and try again.';
    }
    if (code === 'auth/user-disabled') {
      return 'This account has been disabled.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in was cancelled before completion.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Email/password sign-in is not enabled in Firebase Authentication yet. Use Continue with Google, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'This domain is not authorized in Firebase Authentication settings.';
    }
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function calculateMonthlyPI(
  homePrice: number,
  downPaymentPercent: number,
  annualRate: number,
  termYears: number,
): number {
  const loanAmount = homePrice * (1 - downPaymentPercent / 100);
  if (loanAmount <= 0) return 0;
  const monthlyRate = annualRate / 100 / 12;
  const totalPayments = termYears * 12;
  if (monthlyRate <= 0) return loanAmount / totalPayments;
  const factor = Math.pow(1 + monthlyRate, totalPayments);
  return (loanAmount * (monthlyRate * factor)) / (factor - 1);
}

export const AccountModal: React.FC<AccountModalProps> = ({
  user,
  profile,
  scenarios,
  scenariosLoading,
  locations,
  selectedLocationId,
  depth,
  live30YearRate,
  isAdmin,
  onClose,
  onContinueAsGuest,
  onProfileUpdated,
  onScenariosUpdated,
  onApplyLocationAndDepth,
  required = false,
}) => {
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [prefLocationId, setPrefLocationId] = useState(
    profile?.preferredLocationId || selectedLocationId,
  );
  const [prefDepth, setPrefDepth] = useState<DepthLevel>(profile?.preferredDepth || depth);

  const activeLocation =
    locations.find((loc) => loc.id === selectedLocationId) || locations[0];

  const [scenarioTitle, setScenarioTitle] = useState('');
  const [scenarioPrice, setScenarioPrice] = useState(
    String(activeLocation?.medianListingPrice || 450000),
  );
  const [scenarioDownPct, setScenarioDownPct] = useState('20');
  const [scenarioRate, setScenarioRate] = useState(String(live30YearRate || 6.65));
  const [scenarioTerm, setScenarioTerm] = useState('30');
  const [scenarioNotes, setScenarioNotes] = useState('');

  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(profile?.displayName || user.displayName || '');
      setPrefLocationId(profile?.preferredLocationId || selectedLocationId);
      setPrefDepth(profile?.preferredDepth || depth);
    }
  }, [user, profile, selectedLocationId, depth]);

  useEffect(() => {
    if (activeLocation) {
      setScenarioPrice(String(activeLocation.medianListingPrice));
    }
  }, [activeLocation]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage('');
    setMessage('');
    setConfirmPassword('');
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
      await onProfileUpdated();
      if (!required && onClose) {
        onClose();
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleAuthSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    setMessage('');

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (mode === 'sign-up') {
      if (!trimmedName) {
        setErrorMessage('Enter your display name.');
        return;
      }
      if (password.length < 12) {
        setErrorMessage('Password must be at least 12 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'sign-up') {
        const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(credential.user, {
          displayName: trimmedName.slice(0, DISPLAY_NAME_MAX_LENGTH),
        });
        await sendEmailVerification(credential.user);
        setMessage(
          'Account created! Check your inbox to verify your email address and unlock cloud scenario syncing.',
        );
        setPassword('');
        setConfirmPassword('');
        await onProfileUpdated();
      } else if (mode === 'sign-in') {
        const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        setPassword('');
        if (!credential.user.emailVerified) {
          setMessage(
            'Signed in, but your email is not verified yet. Verify your inbox link to sync scenarios across sessions.',
          );
        } else if (!required && onClose) {
          onClose();
        }
      } else {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setMessage(
          'If an account exists for that email address, a password reset link has been sent.',
        );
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
    const trimmedName = displayName.trim().slice(0, DISPLAY_NAME_MAX_LENGTH);
    if (!trimmedName) {
      setErrorMessage('Display name cannot be empty.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await updateProfile(user, { displayName: trimmedName });
      if (user.emailVerified) {
        await updateUserProfileRecord(user, {
          displayName: trimmedName,
          preferredLocationId: prefLocationId,
          preferredDepth: prefDepth,
        });
      }
      onApplyLocationAndDepth(prefLocationId, prefDepth);
      await onProfileUpdated();
      setMessage(
        user.emailVerified
          ? 'Profile and market preferences saved.'
          : 'Display name updated. Verify your email to persist market preferences to the cloud.',
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveScenario = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      const targetLoc =
        locations.find((loc) => loc.id === prefLocationId) || activeLocation;
      await createSavedScenario(user, {
        title: scenarioTitle || `${targetLoc?.name || 'Market'} Estimate`,
        locationId: targetLoc?.id || selectedLocationId,
        locationName: targetLoc?.name || 'Selected Market',
        homePrice: Number(scenarioPrice) || 450000,
        downPaymentPercent: Number(scenarioDownPct) || 20,
        interestRate: Number(scenarioRate) || 6.65,
        loanTermYears: Number(scenarioTerm) || 30,
        notes: scenarioNotes,
      });
      setScenarioTitle('');
      setScenarioNotes('');
      await onScenariosUpdated();
      setMessage('Saved scenario to your account.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteScenario = async (scenarioId: string) => {
    if (!user) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await deleteSavedScenario(user.uid, scenarioId);
      await onScenariosUpdated();
      setMessage('Scenario removed.');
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
      setMessage('Verification email sent. Check your inbox and spam folder.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setBusy(true);
    setErrorMessage('');
    setMessage('');
    try {
      await user.reload();
      await user.getIdToken(true);
      await onProfileUpdated();
      setMessage(
        auth.currentUser?.emailVerified
          ? 'Email verified! Your cloud profile and saved scenarios are now active.'
          : 'Email is still pending verification. Click the link in your email first.',
      );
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
    'w-full rounded-lg border border-[#CBD5D1] bg-white px-3 py-2.5 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15';
  const primaryButtonClass =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer whitespace-nowrap';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        required ? 'bg-[#FFF8EE] sm:p-8' : 'bg-slate-950/50 backdrop-blur-[2px]'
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
        className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-[#D9E5DF] bg-[#FFFCF7] p-6 shadow-xl sm:p-8 ${
          user ? 'max-w-3xl' : 'max-w-md'
        }`}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/plotpulse-mark.svg"
              alt=""
              aria-hidden="true"
              className="h-9 w-9 shrink-0"
            />
            <div>
              <h2 id="account-modal-title" className="text-xl font-extrabold text-[#1E293B]">
                {user ? 'Your PlotPulse Account' : mode === 'sign-up' ? 'Create your account' : mode === 'reset-password' ? 'Reset your password' : 'Sign in to PlotPulse'}
              </h2>
              <p className="mt-0.5 text-sm text-[#64748B]">
                {user
                  ? user.email
                  : mode === 'sign-up'
                  ? 'Save metro markets and mortgage affordability scenarios.'
                  : mode === 'reset-password'
                  ? 'We will email you a link to set a new password.'
                  : 'Access your saved markets, depth preferences, and payment scenarios.'}
              </p>
            </div>
          </div>

          {!required && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close account dialog"
              className="rounded-lg px-3 py-1.5 text-lg font-bold text-[#64748B] hover:bg-[#EDF6F2] hover:text-[#1E293B] transition-colors cursor-pointer"
            >
              ×
            </button>
          )}
        </div>

        {(message || errorMessage) && (
          <div
            role={errorMessage ? 'alert' : 'status'}
            className={`mb-5 rounded-lg border px-3.5 py-2.5 text-sm ${
              errorMessage
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {errorMessage || message}
          </div>
        )}

        {!user ? (
          <div>
            {mode !== 'reset-password' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleGoogleSignIn()}
                  className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#CBD5D1] bg-white px-4 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F1F6F3] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="my-5 flex items-center gap-3 text-xs text-[#64748B]">
                  <span className="h-px flex-1 bg-[#DCE9E3]" />
                  <span>or with email</span>
                  <span className="h-px flex-1 bg-[#DCE9E3]" />
                </div>

                <div
                  className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-[#DCE9E3] bg-[#F1F6F3] p-1 text-sm"
                  role="tablist"
                  aria-label="Authentication mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'sign-in'}
                    onClick={() => switchMode('sign-in')}
                    className={`rounded-lg px-3 py-2 font-bold transition-colors cursor-pointer ${
                      mode === 'sign-in'
                        ? 'bg-white text-[#1E293B] shadow-xs'
                        : 'text-[#64748B] hover:text-[#1E293B]'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'sign-up'}
                    onClick={() => switchMode('sign-up')}
                    className={`rounded-lg px-3 py-2 font-bold transition-colors cursor-pointer ${
                      mode === 'sign-up'
                        ? 'bg-white text-[#1E293B] shadow-xs'
                        : 'text-[#64748B] hover:text-[#1E293B]'
                    }`}
                  >
                    Sign up
                  </button>
                </div>
              </>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {mode === 'sign-up' && (
                <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                  <span>Display name</span>
                  <input
                    required
                    maxLength={DISPLAY_NAME_MAX_LENGTH}
                    autoComplete="name"
                    placeholder="Alex Rivera"
                    className={inputClass}
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                  />
                </label>
              )}

              <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                <span>Email</span>
                <input
                  required
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={inputClass}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>

              {mode !== 'reset-password' && (
                <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                  <span>Password</span>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      minLength={mode === 'sign-up' ? 12 : 1}
                      autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                      placeholder={mode === 'sign-up' ? 'At least 12 characters' : 'Enter your password'}
                      className={`${inputClass} pr-10`}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#1E293B] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>
              )}

              {mode === 'sign-up' && (
                <label className="block space-y-1 text-sm font-semibold text-[#334155]">
                  <span>Confirm password</span>
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    minLength={12}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    className={inputClass}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </label>
              )}

              <button type="submit" disabled={busy} className={`${primaryButtonClass} w-full`}>
                {busy
                  ? 'Please wait…'
                  : mode === 'sign-up'
                  ? 'Create account'
                  : mode === 'reset-password'
                  ? 'Send reset email'
                  : 'Sign in with email'}
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              {mode === 'reset-password' ? (
                <button
                  type="button"
                  onClick={() => switchMode('sign-in')}
                  className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                >
                  Back to sign in
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode('reset-password')}
                  className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}

              {required && onContinueAsGuest && (
                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="font-semibold text-[#64748B] hover:text-[#1E293B] hover:underline cursor-pointer"
                >
                  Browse market preview
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9E5DF] bg-white p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-extrabold text-[#1E293B]">
                    {user.displayName || profile?.displayName || user.email}
                  </p>
                  {user.emailVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#64748B]">
                  {isAdmin ? 'Administrator' : 'Member'} ·{' '}
                  {user.providerData.some((p) => p.providerId === 'google.com')
                    ? 'Google Account'
                    : 'Email & Password'}
                </p>
                {!user.emailVerified && (
                  <p className="text-xs font-semibold text-[#A84F16]">
                    Email verification pending — verify your inbox link to sync scenarios.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {!user.emailVerified && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleResendVerification()}
                      className="rounded-lg border border-[#CBD5D1] bg-white px-3 py-2 text-xs font-bold text-[#334155] hover:bg-[#F1F6F3] disabled:opacity-60 cursor-pointer"
                    >
                      Resend verification
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRefreshVerification()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5D1] bg-white px-3 py-2 text-xs font-bold text-[#334155] hover:bg-[#F1F6F3] disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Check verified
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5D1] bg-white px-3 py-2 text-xs font-bold text-[#334155] hover:bg-[#F1F6F3] disabled:opacity-60 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>

            <form
              onSubmit={handleProfileSave}
              className="space-y-4 rounded-xl border border-[#D9E5DF] bg-white p-4"
            >
              <h3 className="text-sm font-extrabold text-[#1E293B]">Profile & Default Preferences</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1 text-xs font-semibold text-[#334155]">
                  <span>Display name</span>
                  <input
                    required
                    maxLength={DISPLAY_NAME_MAX_LENGTH}
                    autoComplete="name"
                    className={inputClass}
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-[#334155]">
                  <span>Default metro market</span>
                  <select
                    className={inputClass}
                    value={prefLocationId}
                    onChange={(event) => setPrefLocationId(event.target.value)}
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs font-semibold text-[#334155]">
                  <span>Default detail depth</span>
                  <select
                    className={inputClass}
                    value={prefDepth}
                    onChange={(event) => {
                      const val = event.target.value as DepthLevel;
                      if (ALLOWED_DEPTHS.includes(val)) setPrefDepth(val);
                    }}
                  >
                    <option value="short">Short & Sweet</option>
                    <option value="more">Tell Me More</option>
                    <option value="dirty">Let&apos;s Do This</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end">
                <button type="submit" disabled={busy} className={primaryButtonClass}>
                  Save preferences
                </button>
              </div>
            </form>

            <div className="space-y-4 rounded-xl border border-[#D9E5DF] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#1E293B]">
                    Saved Affordability Scenarios
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Bookmark payment benchmarks for your target markets.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#64748B]">
                  {scenarios.length} saved
                </span>
              </div>

              {user.emailVerified ? (
                <form
                  onSubmit={handleSaveScenario}
                  className="grid gap-3 border-t border-[#EDF1ED] pt-4 sm:grid-cols-6"
                >
                  <label className="block space-y-1 text-xs font-semibold text-[#334155] sm:col-span-2">
                    <span>Scenario label</span>
                    <input
                      required
                      maxLength={SCENARIO_TITLE_MAX_LENGTH}
                      placeholder={`${activeLocation?.name || 'Market'} Offer`}
                      className={inputClass}
                      value={scenarioTitle}
                      onChange={(event) => setScenarioTitle(event.target.value)}
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-[#334155]">
                    <span>Home price ($)</span>
                    <input
                      required
                      type="number"
                      min={10000}
                      max={100000000}
                      step={1000}
                      className={`${inputClass} font-mono tabular-nums`}
                      value={scenarioPrice}
                      onChange={(event) => setScenarioPrice(event.target.value)}
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-[#334155]">
                    <span>Down (%)</span>
                    <input
                      required
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      className={`${inputClass} font-mono tabular-nums`}
                      value={scenarioDownPct}
                      onChange={(event) => setScenarioDownPct(event.target.value)}
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-[#334155]">
                    <span>Rate (%)</span>
                    <input
                      required
                      type="number"
                      min={0.1}
                      max={30}
                      step={0.05}
                      className={`${inputClass} font-mono tabular-nums`}
                      value={scenarioRate}
                      onChange={(event) => setScenarioRate(event.target.value)}
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-[#334155]">
                    <span>Term (yrs)</span>
                    <input
                      required
                      type="number"
                      min={5}
                      max={40}
                      className={`${inputClass} font-mono tabular-nums`}
                      value={scenarioTerm}
                      onChange={(event) => setScenarioTerm(event.target.value)}
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-[#334155] sm:col-span-4">
                    <span>Notes (optional)</span>
                    <input
                      maxLength={SCENARIO_NOTES_MAX_LENGTH}
                      placeholder="e.g., 2-1 buydown or HOA comparison"
                      className={inputClass}
                      value={scenarioNotes}
                      onChange={(event) => setScenarioNotes(event.target.value)}
                    />
                  </label>

                  <div className="flex items-end sm:col-span-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className={`${primaryButtonClass} w-full`}
                    >
                      Save scenario
                    </button>
                  </div>
                </form>
              ) : (
                <p className="rounded-lg border border-[#F3E2C7] bg-[#FFF8EE] px-3 py-2 text-xs text-[#A84F16]">
                  Complete email verification above to save and sync affordability scenarios.
                </p>
              )}

              {scenariosLoading ? (
                <p className="py-4 text-center text-xs text-[#64748B]">
                  Loading saved scenarios…
                </p>
              ) : scenarios.length === 0 ? (
                <p className="border-t border-[#EDF1ED] pt-4 text-xs text-[#64748B]">
                  No saved scenarios yet. Save a target home price above to compare rates later.
                </p>
              ) : (
                <div className="divide-y divide-[#EDF1ED] border-t border-[#EDF1ED]">
                  {scenarios.map((item) => {
                    const monthlyPI = calculateMonthlyPI(
                      item.homePrice,
                      item.downPaymentPercent,
                      item.interestRate,
                      item.loanTermYears,
                    );
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#1E293B]">
                              {item.title}
                            </span>
                            <span className="text-xs text-[#64748B]">
                              {item.locationName}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono text-xs tabular-nums text-[#475569]">
                            ${item.homePrice.toLocaleString()} · {item.downPaymentPercent}% down ·{' '}
                            {item.interestRate}% · {item.loanTermYears}yr · Est. $
                            {Math.round(monthlyPI).toLocaleString()}/mo P&amp;I
                          </p>
                          {item.notes && (
                            <p className="mt-1 text-xs text-[#64748B]">{item.notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onApplyLocationAndDepth(item.locationId, prefDepth);
                              onClose?.();
                            }}
                            className="rounded-lg border border-[#CBD5D1] px-2.5 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#EDF6F2] cursor-pointer"
                          >
                            View market
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteScenario(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="rounded-lg border border-[#CBD5D1] p-1.5 text-[#64748B] hover:border-red-300 hover:text-red-700 disabled:opacity-60 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
