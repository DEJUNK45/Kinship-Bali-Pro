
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
      if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
        setUserId(crypto.randomUUID());
      } else {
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
          // Defensive check: user should not be null here due to the outer `if (user)`
          if (!user) {
            console.error("AuthContext: CRITICAL - 'user' became null unexpectedly when creating a new user profile. Aborting profile creation for this auth event.");
            setCurrentUser(null);
            setUserId(null);
            setLoadingAuth(false); // Ensure UI updates
            return; // Exit this specific onAuthStateChanged callback invocation
          }

          const userEmail = user.email;
          const userDisplayName = user.displayName;
          const userPhotoURL = user.photoURL;

          if (user.isAnonymous) {
            userProfileData = {
              displayName: 'Pengguna Tamu',
              createdAt: Timestamp.now(),
              role: 'guest',
              email: null,
              photoURL: userPhotoURL || null,
            };
          } else {
            userProfileData = {
              email: userEmail,
              displayName: userDisplayName || (userEmail ? userEmail.split('@')[0] : 'Pengguna'),
              createdAt: Timestamp.now(),
              role: 'customer',
              photoURL: userPhotoURL || null,
            };
          }
          try {
            await setDoc(userDocRef, userProfileData);
          } catch (setDocError: any) {
            console.error("Error setting user document:", setDocError);
            toast({ title: "Error Profil", description: `Gagal menyimpan data profil pengguna: ${setDocError.message}`, variant: "destructive" });
          }
        }
        setCurrentUser({ ...user, ...userProfileData });
        setUserId(user.uid);
      } else {
        // No user logged in. Attempt anonymous sign-in.
        if (firebaseAuth) { // Ensure firebaseAuth is still valid
          try {
            const anonUserCred = await signInAnonymously(firebaseAuth);
            setUserId(anonUserCred.user.uid);
            // onAuthStateChanged will trigger again with the anonymous user
          } catch (error: any) {
            console.error("Auth error during anonymous sign-in:", error);
            toast({ title: "Kesalahan Autentikasi", description: `Gagal masuk sebagai tamu: ${error.message}`, variant: "destructive" });
            setCurrentUser(null);
            if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
              setUserId(crypto.randomUUID());
            } else {
              setUserId(`guest-err-${Date.now()}`);
            }
          }
        } else {
            console.error("AuthContext: firebaseAuth became null before anonymous sign-in attempt.");
            setCurrentUser(null);
             if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
              setUserId(crypto.randomUUID());
            } else {
              setUserId(`guest-err-critical-${Date.now()}`);
            }
        }
      }
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, [toast]); // toast is stable, so this effect runs once on mount

  const signup = async (email: string, password: string, displayName: string) => {
    if (!firebaseAuth || !firebaseDb) throw new Error("Firebase not initialized.");
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    const userProfile: UserProfile = {
      email: cred.user.email,
      displayName: displayName || (email ? email.split('@')[0] : 'Pengguna Baru'),
      createdAt: Timestamp.now(),
      role: 'customer', 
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
      setCurrentUser(null); 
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
