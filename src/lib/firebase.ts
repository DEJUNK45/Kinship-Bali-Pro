import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore, setLogLevel } from 'firebase/firestore';
// import { getStorage, FirebaseStorage } from "firebase/storage"; // Uncomment if permanent photo upload is implemented

const firebaseConfig = {
  apiKey: "AIzaSyCMBXCqlAaJeDR3mihaT3NYQpliMiOvLuM",
  authDomain: "studio-97279092-8076b.firebaseapp.com",
  projectId: "studio-97279092-8076b",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: "434277761826",
  appId: "1:434277761826:web:8739aeb638830799e31b7b",
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
// let storage: FirebaseStorage | null = null; // Uncomment if permanent photo upload is implemented

// Attempt to initialize Firebase.
// If config is missing/invalid, initializeApp will throw an error.
if (!getApps().length) {
  try {
    // Check if essential config values might be obviously missing or placeholders
    // This is a less strict check than before, primarily looking for undefined.
    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
        console.warn(
        "Firebase configuration (apiKey or projectId) appears to be missing. Firebase initialization might fail. Please check your .env file."
      );
    }
    app = initializeApp(firebaseConfig);
    // console.log("Firebase Initialized Attempted. Project ID (if successful):", firebaseConfig.projectId);
  } catch (error) {
    console.error("Error initializing Firebase app. This usually means your Firebase environment variables (NEXT_PUBLIC_FIREBASE_*) are missing or incorrect. Please check your .env file.", error);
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
      // setLogLevel('debug'); // Firestore log level - uncomment for verbose logs
    }
  } catch (error) {
    console.error("Error initializing Firebase services (Auth, Firestore):", error);
    // If services fail to init, they remain null. Components should check for this.
    auth = null;
    db = null;
    // storage = null;
  }
} else {
   console.warn("Firebase app object is null. Auth and Firestore services will not be initialized.");
}

export { app, auth, db /*, storage*/ };
