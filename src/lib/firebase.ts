
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  projectId: 'gaugewise-t3hv8',
  appId: '1:615996831459:web:373bc5b14aca8a9adfb7d6',
  storageBucket: 'gaugewise-t3hv8.appspot.com',
  apiKey: 'AIzaSyCR-IcxPvjxdhTwhlUoKN2y1TRG0eqFL2Y',
  authDomain: 'gaugewise-t3hv8.firebaseapp.com',
  messagingSenderId: '615996831459',
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, db, storage };
