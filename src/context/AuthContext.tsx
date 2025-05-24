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
}

export interface CurrentUser extends FirebaseUser, UserProfile {}

interface AuthContextType {
  currentUser: CurrentUser | null;
  userId: string | null;
  loadingAuth: boolean;
  signup: (email: string, password: string, displayName: string) => Promise<any>;
  login: (email: string, password: string) => Promise<any>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!firebaseAuth || !firebaseDb) {
      console.warn("Firebase Auth or DB not initialized, AuthProvider cannot function.");
      setLoadingAuth(false);
      // Attempt to generate a UUID for userId if auth is unavailable
      // This is a fallback for guest users if Firebase fails completely
      if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
        setUserId(crypto.randomUUID());
      } else {
        // Basic fallback for environments without crypto.randomUUID
        setUserId(`guest-${Date.now()}-${Math.random().toString(36).substring(2,9)}`);
      }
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
          userProfileData = user.isAnonymous ?
            { displayName: 'Pengguna Tamu', createdAt: Timestamp.now(), role: 'guest', email: null, photoURL: null } :
            { email: user.email, displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'Pengguna'), createdAt: Timestamp.now(), role: 'customer', photoURL: user.photoURL || null };
          try {
            await setDoc(userDocRef, userProfileData);
          } catch (setDocError) {
            console.error("Error setting user document:", setDocError);
            toast({ title: "Error Profil", description: "Gagal menyimpan data profil pengguna.", variant: "destructive" });
          }
        }
        setCurrentUser({ ...user, ...userProfileData });
        setUserId(user.uid);
      } else {
        // No user logged in. Try anonymous or custom token if available.
        // Note: __initial_auth_token is not a standard Next.js pattern.
        // This part of the logic might need adjustment based on how tokens are handled in Next.js.
        // For now, we'll prioritize anonymous sign-in as a fallback.
        try {
          // if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          //   await signInWithCustomToken(firebaseAuth, __initial_auth_token);
          // } else {
            const anonUserCred = await signInAnonymously(firebaseAuth);
            // Anonymous user will be handled by the 'if (user)' block above on next auth state change.
            // Setting userId here might be redundant if onAuthStateChanged triggers again quickly.
            // However, it provides an immediate guest userId.
            setUserId(anonUserCred.user.uid);
            // We don't set currentUser here to 'guest' immediately to avoid flashing.
            // The onAuthStateChanged listener will handle creating the guest profile.
          // }
        } catch (error) {
          console.error("Auth error during initial sign-in (anonymous/custom token):", error);
          toast({ title: "Kesalahan Autentikasi", description: "Gagal masuk sebagai tamu.", variant: "destructive" });
          setCurrentUser(null);
          // Fallback UUID if anonymous sign-in fails
           if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
            setUserId(crypto.randomUUID());
          } else {
            setUserId(`guest-err-${Date.now()}`);
          }
        }
      }
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, [toast]);

  const signup = async (email: string, password: string, displayName: string) => {
    if (!firebaseAuth || !firebaseDb) throw new Error("Firebase not initialized.");
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    const userProfile: UserProfile = {
      email: cred.user.email,
      displayName: displayName || (email ? email.split('@')[0] : 'Pengguna Baru'),
      createdAt: Timestamp.now(),
      role: 'customer', // Default role for new sign-ups
      photoURL: null
    };
    await setDoc(doc(firebaseDb, `/artifacts/${APP_ID_FIRESTORE}/users/${cred.user.uid}`), userProfile);
    return cred;
  };

  const login = (email: string, password: string) => {
    if (!firebaseAuth) throw new Error("Firebase Auth not initialized.");
    return signInWithEmailAndPassword(firebaseAuth, email, password);
  };

  const logout = () => {
    if (!firebaseAuth) throw new Error("Firebase Auth not initialized.");
    return signOut(firebaseAuth).then(() => {
      setCurrentUser(null); // Explicitly clear currentUser on logout
      // Anonymous sign-in will be handled by onAuthStateChanged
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
