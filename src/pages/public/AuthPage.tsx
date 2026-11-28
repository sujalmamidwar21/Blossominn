import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../../firebase';
import { useLodge } from '../../context/LodgeContext';
import { ensureCustomerProfile } from '../../services/lodgeService';

export function AuthPage({ initialMode }: { initialMode: 'login' | 'register' }) {
  const { navigate, refreshUserRole } = useLodge();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureCustomerProfile({
        uid: cred.user.uid,
        fullName: cred.user.displayName || 'Guest',
        email: cred.user.email || '',
      });
      await refreshUserRole();
      navigate('my-bookings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (mode === 'forgot') {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice('Password reset link sent to your email.');
        setLoading(false);
        return;
      }

      if (mode === 'register') {
        if (fullName.trim().length < 2) throw new Error('Please enter your full name.');
        if (mobile.replace(/\D/g, '').length < 10) throw new Error('Enter a valid 10-digit mobile number.');
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        await ensureCustomerProfile({
          uid: cred.user.uid,
          fullName: fullName.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          address: address.trim(),
        });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Optional verification email
        }
        await refreshUserRole();
        navigate('my-bookings');
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await ensureCustomerProfile({
          uid: cred.user.uid,
          fullName: cred.user.displayName || 'Guest',
          email: cred.user.email || email.trim(),
        });
        await refreshUserRole();
        navigate('my-bookings');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password Sign-In is not enabled in your Firebase Console yet. Enable it under Firebase Console → Authentication → Sign-in method → Email/Password, or use Google Sign-In below.',
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-7 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            Guest Portal
          </p>
          <h1 className="font-display text-3xl font-semibold">
            {mode === 'login'
              ? 'Customer Sign In'
              : mode === 'register'
              ? 'Create Guest Account'
              : 'Reset Password'}
          </h1>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="w-full py-2.5 px-4 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
        >
          <span>Continue with Google</span>
        </button>

        <div className="relative text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-stone-200 dark:border-stone-800" />
          </div>
          <span className="relative bg-white dark:bg-[#191714] px-3 text-xs text-stone-400">
            or with email
          </span>
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                  placeholder="Rahul Deshmukh"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile Number</label>
                <input
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                  placeholder="9876543210"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                  placeholder="Pune, Maharashtra"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              placeholder="you@example.com"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                placeholder="Minimum 6 characters"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">
              {error}
            </p>
          )}
          {notice && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-lg">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Register Account'
              : 'Send Reset Link'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400 pt-2">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => setMode('register')} className="hover:underline">
                Create an account
              </button>
              <button type="button" onClick={() => setMode('forgot')} className="hover:underline">
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="hover:underline">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
