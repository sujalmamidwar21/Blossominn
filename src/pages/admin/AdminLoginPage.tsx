import React, { useEffect, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from '../../firebase';
import { useLodge } from '../../context/LodgeContext';
import { resolveUserAccessRole } from '../../services/lodgeService';

export function AdminLoginPage() {
  const { isAdmin, firebaseUser, navigate, refreshUserRole, setAdminPasscodeToken } = useLodge();
  const [passcodeStatus, setPasscodeStatus] = useState<'loading' | 'none' | 'configured'>('loading');
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void fetch('/api/auth/admin-passcode-status')
      .then((r) => r.json())
      .then((d: { configured: boolean }) => {
        setPasscodeStatus(d.configured ? 'configured' : 'none');
      })
      .catch(() => setPasscodeStatus('none'));
  }, []);

  if (isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-[#B88E41] mx-auto" />
        <h1 className="font-display text-3xl font-semibold">Super Admin Authenticated</h1>
        <p className="text-xs text-stone-500">
          Signed in as {firebaseUser?.email || 'Admin Passcode Session'}
        </p>
        <button
          type="button"
          onClick={() => navigate('admin-dashboard')}
          className="px-6 py-3 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
        >
          Enter Admin Dashboard
        </button>
      </div>
    );
  }

  const handleGoogleAdmin = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const role = await resolveUserAccessRole(cred.user.uid, cred.user.email, cred.user.emailVerified);
      if (!role.isAdmin) {
        await signOut(auth);
        throw new Error(
          `Access denied. Only authorized Admin Google accounts (${BOOTSTRAPPED_ADMIN_EMAIL}) can access the Super Admin portal.`,
        );
      }
      await refreshUserRole();
      navigate('admin-dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint =
        passcodeStatus === 'none'
          ? '/api/auth/admin-passcode-setup'
          : '/api/auth/admin-passcode-verify';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await resp.json()) as { ok?: boolean; token?: string; error?: string };
      if (!resp.ok || !data.token) {
        throw new Error(data.error || 'Admin passcode verification failed.');
      }
      setAdminPasscodeToken(data.token);
      navigate('admin-dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Passcode error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-7 space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            <ShieldCheck className="w-4 h-4" />
            <span>Super Admin Authority</span>
          </div>
          <h1 className="font-display text-3xl font-semibold">Admin Login</h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Sign in with your authorized Admin Google account ({BOOTSTRAPPED_ADMIN_EMAIL}) for full Firestore &amp; Storage authority.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleAdmin}
          className="w-full py-3 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Authenticating...' : 'Sign In as Admin with Google'}
        </button>

        <div className="relative text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-stone-200 dark:border-stone-800" />
          </div>
          <span className="relative bg-white dark:bg-[#191714] px-3 text-xs text-stone-400">
            or server passcode console
          </span>
        </div>

        {passcodeStatus !== 'loading' && (
          <form onSubmit={handlePasscodeSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                {passcodeStatus === 'none'
                  ? 'First-Run Setup: Claim Admin Passcode (min 6 chars)'
                  : 'Enter Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-stone-50 dark:hover:bg-stone-800"
            >
              <KeyRound className="w-4 h-4" />
              {passcodeStatus === 'none' ? 'Set & Enter Admin Console' : 'Unlock with Passcode'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
