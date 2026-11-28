import React, { useEffect, useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import { useLodge } from '../../context/LodgeContext';
import { ensureCustomerProfile, updateCustomerProfile } from '../../services/lodgeService';

export function CustomerProfilePage() {
  const { firebaseUser, userProfile, refreshUserRole, navigate } = useLodge();
  const [fullName, setFullName] = useState(userProfile?.fullName || firebaseUser?.displayName || '');
  const [mobile, setMobile] = useState(userProfile?.mobile || '');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName);
      setMobile(userProfile.mobile || '');
      setAddress(userProfile.address || '');
    }
  }, [userProfile]);

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Sign in to view your profile</h1>
        <button
          type="button"
          onClick={() => navigate('customer-login')}
          className="px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
        >
          Customer Login
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await ensureCustomerProfile({
        uid: firebaseUser.uid,
        fullName,
        email: firebaseUser.email || '',
        mobile,
        address,
      });
      await updateCustomerProfile(firebaseUser.uid, { fullName, mobile, address });
      await refreshUserRole();
      setMessage('Profile updated successfully.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            Private Account
          </p>
          <h1 className="font-display text-3xl font-semibold">My Profile</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('my-bookings')}
          className="text-xs font-semibold text-[#9A722C] dark:text-[#D4AF37] hover:underline"
        >
          View My Bookings
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Email Address</label>
          <div className="flex items-center gap-3">
            <input
              readOnly
              value={firebaseUser.email || ''}
              className="flex-1 px-3 py-2.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-sm text-stone-500"
            />
            {!firebaseUser.emailVerified && (
              <button
                type="button"
                onClick={() => void sendEmailVerification(firebaseUser)}
                className="px-3 py-2 rounded-lg border border-amber-400 text-xs font-semibold text-amber-700 dark:text-amber-300"
              >
                Verify Email
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Full Name</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Mobile Number</label>
          <input
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Address</label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
          />
        </div>

        {message && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">{message}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
