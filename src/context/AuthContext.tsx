import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  LIMITS,
  UserPrivateInfo,
  UserProfile,
  UserRole,
} from '../types/foodshare';

interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  role: 'donor' | 'receiver';
  phone?: string;
  city?: string;
  organization?: string;
}

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  loadingProfile: boolean;
  signInWithGoogle: (preferredRole?: 'donor' | 'receiver') => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: RegisterPayload) => Promise<{ needsVerification: boolean }>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  updateUserProfile: (updates: {
    displayName?: string;
    role?: 'donor' | 'receiver';
    organization?: string;
    city?: string;
    phone?: string;
    address?: string;
  }) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function clampString(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const pendingRoleRef = React.useRef<'donor' | 'receiver'>('donor');
  const inFlightSyncRef = React.useRef<Record<string, Promise<void>>>({});

  async function syncUserProfile(user: User, preferredRole: 'donor' | 'receiver' = 'donor') {
    if (!user.emailVerified) {
      setProfile(null);
      setPrivateInfo(null);
      setIsAdmin(false);
      return;
    }

    const existingSync = inFlightSyncRef.current[user.uid];
    if (existingSync) {
      return existingSync;
    }

    const syncPromise = (async () => {
      setLoadingProfile(true);
      try {
        const userRef = doc(db, 'users', user.uid);
        const privateRef = doc(db, 'users', user.uid, 'private', 'contact');
        const adminRef = doc(db, 'admins', user.uid);

        let adminFlag = user.email === ADMIN_EMAIL;
        try {
          const adminSnap = await getDoc(adminRef);
          if (adminSnap.exists()) {
            adminFlag = true;
          }
        } catch {
          // Admin marker may not exist for regular users
        }
        setIsAdmin(adminFlag);

        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }

        if (!userSnap.exists()) {
          const assignedRole: UserRole = adminFlag ? 'admin' : preferredRole;
          const safeName = clampString(
            user.displayName || user.email?.split('@')[0] || 'Community Member',
            LIMITS.NAME_MAX
          );
          const newProfile = {
            uid: user.uid,
            displayName: safeName,
            role: assignedRole,
            organization: '',
            city: '',
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(userRef, newProfile);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
          }

          const newPrivate = {
            uid: user.uid,
            email: clampString(user.email || '', LIMITS.EMAIL_MAX),
            phone: '',
            address: '',
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(privateRef, newPrivate);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/private/contact`);
          }

          const refreshedUser = await getDoc(userRef);
          const refreshedPriv = await getDoc(privateRef);
          setProfile((refreshedUser.data() as UserProfile) || null);
          setPrivateInfo((refreshedPriv.data() as UserPrivateInfo) || null);
        } else {
          const existingProfile = userSnap.data() as UserProfile;
          setProfile(existingProfile);
          if (existingProfile.role === 'admin') {
            setIsAdmin(true);
          }

          try {
            const privSnap = await getDoc(privateRef);
            if (privSnap.exists()) {
              setPrivateInfo(privSnap.data() as UserPrivateInfo);
            } else {
              const fallbackPriv = {
                uid: user.uid,
                email: clampString(user.email || '', LIMITS.EMAIL_MAX),
                phone: '',
                address: '',
                updatedAt: serverTimestamp(),
              };
              await setDoc(privateRef, fallbackPriv);
              setPrivateInfo(fallbackPriv as unknown as UserPrivateInfo);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/contact`);
          }
        }
      } finally {
        setLoadingProfile(false);
        delete inFlightSyncRef.current[user.uid];
      }
    })();

    inFlightSyncRef.current[user.uid] = syncPromise;
    return syncPromise;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        try {
          await syncUserProfile(user, pendingRoleRef.current);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdmin(false);
      }
    });
    return unsubscribe;
  }, []);

  async function signInWithGoogle(preferredRole: 'donor' | 'receiver' = 'donor') {
    pendingRoleRef.current = preferredRole;
    const result = await signInWithPopup(auth, googleProvider);
    await syncUserProfile(result.user, preferredRole);
  }

  async function signInWithEmail(email: string, password: string) {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (result.user.emailVerified) {
      await syncUserProfile(result.user, pendingRoleRef.current);
    }
  }

  async function registerWithEmail(payload: RegisterPayload) {
    pendingRoleRef.current = payload.role;
    const cred = await createUserWithEmailAndPassword(
      auth,
      payload.email.trim(),
      payload.password
    );
    await updateProfile(cred.user, {
      displayName: clampString(payload.displayName, LIMITS.NAME_MAX),
    });

    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user);
      return { needsVerification: true };
    }

    await syncUserProfile(cred.user, payload.role);
    return { needsVerification: false };
  }

  async function resendVerificationEmail() {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }

  async function refreshUserVerification() {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setFirebaseUser(refreshed);
    if (refreshed.emailVerified) {
      await syncUserProfile(refreshed, pendingRoleRef.current);
      return true;
    }
    return false;
  }

  async function updateUserProfile(updates: {
    displayName?: string;
    role?: 'donor' | 'receiver';
    organization?: string;
    city?: string;
    phone?: string;
    address?: string;
  }) {
    if (!firebaseUser || !profile) return;

    const nextProfileFields: Record<string, unknown> = {
      displayName: clampString(updates.displayName ?? profile.displayName, LIMITS.NAME_MAX),
      role:
        profile.role === 'admin'
          ? 'admin'
          : updates.role ?? (profile.role === 'receiver' ? 'receiver' : 'donor'),
      organization: clampString(updates.organization ?? profile.organization, LIMITS.ORG_MAX),
      city: clampString(updates.city ?? profile.city, LIMITS.CITY_MAX),
      updatedAt: serverTimestamp(),
    };

    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), nextProfileFields);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }

    if (updates.phone !== undefined || updates.address !== undefined) {
      const nextPrivateFields = {
        uid: firebaseUser.uid,
        email: clampString(firebaseUser.email || privateInfo?.email || '', LIMITS.EMAIL_MAX),
        phone: clampString(updates.phone ?? privateInfo?.phone, LIMITS.PHONE_MAX),
        address: clampString(updates.address ?? privateInfo?.address, LIMITS.ADDRESS_MAX),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'private', 'contact'), nextPrivateFields);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/private/contact`);
      }
    }

    await syncUserProfile(firebaseUser, (nextProfileFields.role as 'donor' | 'receiver') || 'donor');
  }

  async function signOutUser() {
    await signOut(auth);
    setProfile(null);
    setPrivateInfo(null);
    setIsAdmin(false);
  }

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        privateInfo,
        isAdmin,
        loadingProfile,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        refreshUserVerification,
        updateUserProfile,
        signOutUser,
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
