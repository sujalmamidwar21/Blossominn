import React, { useState } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { Building2, Lock } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { useLodge } from '../../context/LodgeContext';
import { lookupStaffLoginEmail, resolveUserAccessRole } from '../../services/lodgeService';

export function StaffLoginPage() {
  const { navigate, refreshUserRole, staffProfile } = useLodge();
  const [staffIdOrUser, setStaffIdOrUser] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (staffProfile) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">
          Signed in as {staffProfile.name} ({staffProfile.staffId})
        </h1>
        <button
          type="button"
          onClick={() => navigate('staff-dashboard')}
          className="px-6 py-3 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
        >
          Open Staff Dashboard
        </button>
      </div>
    );
  }

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const lookup = await lookupStaffLoginEmail(staffIdOrUser);
      if (!lookup) {
        throw new Error('Staff ID or Username not found. Ask Admin to provision your account.');
      }
      if (!lookup.active) {
        throw new Error('This staff account has been deactivated by Admin.');
      }

      const cred = await signInWithEmailAndPassword(auth, lookup.email, password);
      const role = await resolveUserAccessRole(cred.user.uid, cred.user.email, cred.user.emailVerified);
      if (!role.staffProfile) {
        await signOut(auth);
        throw new Error('Access denied: This account does not have active staff authorization.');
      }
      await refreshUserRole();
      navigate('staff-dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Staff sign-in failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is disabled in Firebase Console. Ask Admin to link your Google Email or enable Email/Password provider.',
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStaffGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const role = await resolveUserAccessRole(cred.user.uid, cred.user.email, cred.user.emailVerified);
      if (!role.staffProfile) {
        await signOut(auth);
        throw new Error(
          'This Google account is not registered as an active Staff member. Only Admin-created staff accounts can access the Staff Portal.',
        );
      }
      await refreshUserRole();
      navigate('staff-dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Staff Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-7 space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            <Building2 className="w-4 h-4" />
            <span>Authorized Personnel Only</span>
          </div>
          <h1 className="font-display text-3xl font-semibold">Staff Sign In</h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Staff accounts are provisioned by Super Admin. Customers cannot self-register as staff.
          </p>
        </div>

        <form onSubmit={handleStaffLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Staff ID or Username</label>
            <input
              required
              value={staffIdOrUser}
              onChange={(e) => setStaffIdOrUser(e.target.value)}
              placeholder="e.g., STF-DK-01 or rahul_dk"
              className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter staff password"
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
            className="w-full py-3 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            {loading ? 'Verifying...' : 'Sign In with Staff ID'}
          </button>
        </form>

        <div className="relative text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-stone-200 dark:border-stone-800" />
          </div>
          <span className="relative bg-white dark:bg-[#191714] px-3 text-xs text-stone-400">
            or assigned Google account
          </span>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleStaffGoogleLogin}
          className="w-full py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-800"
        >
          Staff Google Sign In
        </button>
      </div>
    </div>
  );
}
