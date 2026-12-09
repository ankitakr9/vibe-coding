import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleAuthProvider } from '../lib/firebase';
import {
  checkAdminDocument,
  getUserProfile,
  upsertUserProfile,
} from '../services/cityGuideService';
import { PreferredCategory, UserProfile } from '../types/cityGuide';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  needsProfileSetup: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (input: {
    displayName: string;
    homeCity: string;
    preferredCategory: PreferredCategory;
    bio: string;
  }) => Promise<void>;
  dismissProfileSetup: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setProfile(null);
        setIsAdmin(false);
        setNeedsProfileSetup(false);
        setAuthReady(true);
        return;
      }

      try {
        const isBootstrappedAdmin =
          Boolean(nextUser.emailVerified) &&
          nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        const [adminDocExists, existingProfile] = await Promise.all([
          isBootstrappedAdmin ? Promise.resolve(true) : checkAdminDocument(nextUser.uid),
          getUserProfile(nextUser.uid).catch(() => null),
        ]);

        setIsAdmin(Boolean(nextUser.emailVerified) && (isBootstrappedAdmin || adminDocExists));
        setProfile(existingProfile);
        setNeedsProfileSetup(!existingProfile);
      } catch (error) {
        console.error('Auth hydration error:', error);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setAuthError('Unable to complete sign-in. Please allow popups and try again.');
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const saveProfile = useCallback(
    async (input: {
      displayName: string;
      homeCity: string;
      preferredCategory: PreferredCategory;
      bio: string;
    }) => {
      if (!user) return;
      const saved = await upsertUserProfile({
        uid: user.uid,
        email: user.email ?? '',
        displayName: input.displayName,
        homeCity: input.homeCity,
        preferredCategory: input.preferredCategory,
        bio: input.bio,
        isNew: !profile,
      });
      setProfile(saved);
      setNeedsProfileSetup(false);
    },
    [user, profile]
  );

  const dismissProfileSetup = useCallback(() => {
    setNeedsProfileSetup(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        isAdmin,
        needsProfileSetup,
        authError,
        signInWithGoogle,
        logout,
        saveProfile,
        dismissProfileSetup,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
