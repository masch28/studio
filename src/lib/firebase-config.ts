
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// --- IMPORTANT ---
// Please replace this with your actual Firebase project configuration.
// This is a placeholder and the application will not connect to Firebase
// until you update it.
// You can get this from the Firebase console:
// Project Settings > General > Your apps > Firebase SDK snippet > Config
const firebaseConfig = {
  apiKey: "AIzaSyCR-IcxPvjxdhTwhlUoKN2y1TRG0eqFL2Y",
  authDomain: "gaugewise-t3hv8.firebaseapp.com",
  projectId: "gaugewise-t3hv8",
  storageBucket: "gaugewise-t3hv8.firebasestorage.app",
  messagingSenderId: "615996831459",
  appId: "1:615996831459:web:373bc5b14aca8a9adfb7d6"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const storage = getStorage(app);

export { db, storage };
