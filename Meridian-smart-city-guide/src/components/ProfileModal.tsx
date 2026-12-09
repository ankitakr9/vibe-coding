import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PreferredCategory, SCHEMA_LIMITS } from '../types/cityGuide';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function ProfileModal({ open, onClose, onNotify }: ProfileModalProps) {
  const { user, profile, isAdmin, saveProfile, logout } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [preferredCategory, setPreferredCategory] = useState<PreferredCategory>('all');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    setDisplayName(profile?.displayName || user.displayName || '');
    setHomeCity(profile?.homeCity || '');
    setPreferredCategory(profile?.preferredCategory || 'all');
    setBio(profile?.bio || '');
    setError(null);
  }, [open, user, profile]);

  if (!open || !user) return null;

  const isFirstTime = !profile;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setError('Display name is required.');
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        displayName: trimmedName,
        homeCity: homeCity.trim(),
        preferredCategory,
        bio: bio.trim(),
      });
      onNotify(isFirstTime ? 'Traveler profile registered.' : 'Profile preferences updated.');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    onNotify('You have signed out.');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-white border border-[#DCD9D0] rounded-xl shadow-2xl p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile dialog"
          className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#5C5A54] hover:text-[#141413] hover:bg-[#F8F7F4] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs font-mono text-[#5C5A54] mb-1">
          {isFirstTime ? 'Complete Registration' : 'Traveler Account'}
        </p>
        <h2 id="profile-modal-title" className="font-serif text-2xl font-medium text-[#141413] mb-1">
          {isFirstTime ? 'Set up your Meridian profile' : 'Account & Preferences'}
        </h2>
        <p className="text-xs text-[#5C5A54] mb-5">
          Signed in as <span className="font-mono text-[#141413]">{user.email}</span>
        </p>

        {isAdmin && (
          <div className="flex items-center gap-2 text-xs text-[#1D3557] bg-[#EDF2F7] border border-[#CBD5E1] rounded-lg px-3.5 py-2.5 mb-5">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Administrator access enabled for catalog management.</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-[#353430] mb-1">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={SCHEMA_LIMITS.displayName.max}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name as shown on reviews"
              className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg text-[#141413] focus:outline-none focus:border-[#1D3557] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-home-city"
                className="block text-xs font-medium text-[#353430] mb-1"
              >
                Home City
              </label>
              <input
                id="profile-home-city"
                type="text"
                maxLength={SCHEMA_LIMITS.homeCityMax}
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                placeholder="e.g., Zurich"
                className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg text-[#141413] focus:outline-none focus:border-[#1D3557] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-pref"
                className="block text-xs font-medium text-[#353430] mb-1"
              >
                Favorite Guide Section
              </label>
              <select
                id="profile-pref"
                value={preferredCategory}
                onChange={(e) => setPreferredCategory(e.target.value as PreferredCategory)}
                className="w-full h-10 px-3 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg text-[#141413] focus:outline-none focus:border-[#1D3557] focus:bg-white"
              >
                <option value="all">All Categories</option>
                <option value="hotel">Hotels</option>
                <option value="restaurant">Restaurants</option>
                <option value="attraction">Tourist Attractions</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-medium text-[#353430] mb-1">
              Travel Focus (optional)
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              maxLength={SCHEMA_LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g., Architecture walks, neighborhood bakeries, and lakeside stays"
              className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg text-[#141413] focus:outline-none focus:border-[#1D3557] focus:bg-white"
            />
          </div>

          {error && (
            <p className="text-xs text-[#9A3412]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[#E4E2DC] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5C5A54] hover:text-[#9A3412] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#5C5A54] bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg hover:text-[#141413] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : isFirstTime ? 'Complete Setup' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
