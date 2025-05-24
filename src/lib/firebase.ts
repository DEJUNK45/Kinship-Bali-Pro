import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore, setLogLevel } from 'firebase/firestore';
// import { getStorage, FirebaseStorage } from "firebase/storage"; // Uncomment if permanent photo upload is implemented

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
// let storage: FirebaseStorage | null = null; // Uncomment if permanent photo upload is implemented

// Check for essential Firebase config values
if (!firebaseConfig.apiKey || !firebaseConfig.projectId || firebaseConfig.apiKey === "YOUR_FIREBASE_API_KEY") {
  console.error(
    'Firebase configuration is missing or incomplete. Please check your .env file and ensure all NEXT_PUBLIC_FIREBASE_ variables are correctly set with your project credentials.'
  );
  if (firebaseConfig.apiKey === "YOUR_FIREBASE_API_KEY") {
    console.warn("It looks like you're using the placeholder API key. Please replace it with your actual Firebase API key in the .env file.");
  }
} else {
  if (!getApps().length) {
    try {
      app = initializeApp(firebaseConfig);
      console.log("Firebase Initialized Successfully. Project ID:", firebaseConfig.projectId);
    } catch (error) {
      console.error("Error initializing Firebase app:", error);
      app = null; // Ensure app is null if initialization fails
    }
  } else {
    app = getApp();
  }

  if (app) {
    try {
      auth = getAuth(app);
      db = getFirestore(app);
      // storage = getStorage(app); // Uncomment if permanent photo upload is implemented
      if (process.env.NODE_ENV === 'development') {
        setLogLevel('debug'); // Firestore log level
      }
    } catch (error) {
      console.error("Error initializing Firebase services (Auth, Firestore):", error);
      // If services fail to init, they remain null. Components should check for this.
      auth = null;
      db = null;
      // storage = null;
    }
  }
}

export { app, auth, db /*, storage*/ };
