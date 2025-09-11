import * as admin from 'firebase-admin';

// This is a server-side only file.
// It is used to initialize the Firebase Admin SDK.
// It is safe to use the service account credentials here.

// Ensure you have the GOOGLE_APPLICATION_CREDENTIALS environment variable set.
// This can be done by creating a .env.local file in the root of your project with:
// GOOGLE_APPLICATION_CREDENTIALS='{...}'
// Replace '{...}' with the content of your service account JSON file.

try {
    const serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS!);
    if (admin.apps.length === 0) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    }
} catch (error) {
    console.error('Firebase Admin initialization error:', error);
    // If initialization fails, the adminDb, etc. will be null or undefined,
    // and subsequent calls will fail. This is intentional to highlight the
    // configuration issue.
}

export const adminDb = admin.apps.length > 0 ? admin.firestore() : null;
export const adminAuth = admin.apps.length > 0 ? admin.auth() : null;
export const adminStorage = admin.apps.length > 0 ? admin.storage() : null;
