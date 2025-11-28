
"use client";

import type { User as FirebaseUser } from 'firebase/auth';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCustomToken
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  Timestamp,
  collection,
  query,
  where,
  addDoc
} from 'firebase/firestore';
import React, { useState, useEffect, createContext, useContext } from 'react';
import { auth as firebaseAuth, db as firebaseDb } from '@/lib/firebase'; // Use initialized firebase
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { useToast } from "@/hooks/use-toast";


interface UserProfile {
  displayName: string;
  createdAt: Timestamp;
  role: 'guest' | 'customer' | 'admin';
  email: string | null;
  photoURL?: string | null;
  isAnonymous?: boolean; // Add this to distinguish guest users
}

export interface CurrentUser extends Partial<FirebaseUser>, UserProfile {}

interface AuthContextType {
  currentUser: CurrentUser | null;
  userId: string | null;
  loadingAuth: boolean;
  signup: (email: string, password: string, displayName: string) => Promise<any>;
  login: (email: string, password: string) => Promise<any>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const createGuestUser = (): CurrentUser => {
    const guestId = `guest-${Date.now()}-${Math.random().toString(36).substring(2,9)}`;
    return {
        uid: guestId,
        displayName: 'Pengguna Tamu',
        email: null,
        photoURL: null,
        createdAt: Timestamp.now(),
        role: 'guest',
        isAnonymous: true,
    };
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!firebaseAuth || !firebaseDb) {
      console.warn("Firebase Auth or DB not initialized, AuthProvider cannot function.");
      const guest = createGuestUser();
      setCurrentUser(guest);
      setUserId(guest.uid);
      setLoadingAuth(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      if (user) {
        const userDocRef = doc(firebaseDb, `/artifacts/${APP_ID_FIRESTORE}/users/${user.uid}`);
        const userDocSnap = await getDoc(userDocRef);
        let userProfileData: UserProfile;

        if (userDocSnap.exists()) {
          userProfileData = userDocSnap.data() as UserProfile;
        } else {
          // Defensive check: user should not be null here due to the outer `if (user)`
          if (!user) {
            console.error("AuthContext: CRITICAL - 'user' became null unexpectedly when creating a new user profile. Aborting profile creation for this auth event.");
            const guest = createGuestUser();
            setCurrentUser(guest);
            setUserId(guest.uid);
            setLoadingAuth(false);
            return; // Exit this specific onAuthStateChanged callback invocation
          }
          
          userProfileData = {
              email: user.email,
              displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'Pengguna'),
              createdAt: Timestamp.now(),
              role: 'customer', // Default role for new sign-ups
              photoURL: user.photoURL || null,
              isAnonymous: false,
          };
          
          try {
            await setDoc(userDocRef, userProfileData);
          } catch (setDocError: any) {
            console.error("Error setting user document:", setDocError);
            toast({ title: "Error Profil", description: `Gagal menyimpan data profil pengguna: ${setDocError.message}`, variant: "destructive" });
          }
        }
        setCurrentUser({ ...user, ...userProfileData, isAnonymous: false });
        setUserId(user.uid);
      } else {
        // No real user logged in, create a local guest user.
        const guest = createGuestUser();
        setCurrentUser(guest);
        setUserId(guest.uid);
      }
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, [toast]);

  const signup = async (email: string, password: string, displayName: string) => {
    if (!firebaseAuth || !firebaseDb) throw new Error("Firebase not initialized.");
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    // onAuthStateChanged will handle profile creation.
    return cred;
  };

  const login = (email: string, password: string) => {
    if (!firebaseAuth) throw new Error("Firebase Auth not initialized.");
    return signInWithEmailAndPassword(firebaseAuth, email, password);
  };

  const logout = () => {
    if (!firebaseAuth) throw new Error("Firebase Auth not initialized.");
    return signOut(firebaseAuth).then(() => {
        // State will be updated to a new guest user via onAuthStateChanged
    });
  };

  const value = { currentUser, userId, loadingAuth, signup, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
