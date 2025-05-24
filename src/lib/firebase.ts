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

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
// let storage: FirebaseStorage; // Uncomment if permanent photo upload is implemented

if (!getApps().length) {
  try {
    app = initializeApp(firebaseConfig);
    console.log("Firebase Initialized Successfully in Next.js. Project ID:", firebaseConfig.projectId);
  } catch (error) {
    console.error("Error initializing Firebase app:", error);
    // Fallback or error display mechanism can be handled in UI components
    // For server components, this might throw an error during build or render
    // For client components, they can check if 'app' is initialized
  }
} else {
  app = getApp();
}

try {
  auth = getAuth(app!);
  db = getFirestore(app!);
  // storage = getStorage(app!); // Uncomment if permanent photo upload is implemented
  // Set log level only in development, or based on an env var
  if (process.env.NODE_ENV === 'development') {
    setLogLevel('debug');
  }
} catch (error) {
    console.error("Error initializing Firebase services (Auth, Firestore):", error);
    // Components should handle cases where auth or db might not be available
}


export { app, auth, db /*, storage*/ };
