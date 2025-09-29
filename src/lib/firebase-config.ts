
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// --- IMPORTANT ---
// The configuration is now loaded from environment variables for security.
// Ensure you have a .env.local file with the correct values.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
let app;
if (!getApps().length) {
    // Check if all config values are present
    if (
        firebaseConfig.apiKey &&
        firebaseConfig.authDomain &&
        firebaseConfig.projectId &&
        firebaseConfig.storageBucket &&
        firebaseConfig.messagingSenderId &&
        firebaseConfig.appId
    ) {
        app = initializeApp(firebaseConfig);
    } else {
        console.error("Firebase config is missing or incomplete. Please check your environment variables.");
        // Create a dummy app to avoid crashing the whole application
        app = initializeApp({ projectId: "stub-project" });
    }
} else {
    app = getApp();
}


const db = getFirestore(app);
const storage = getStorage(app);

export { db, storage };
