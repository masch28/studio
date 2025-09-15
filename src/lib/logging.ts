
'use server';

import type { LogEntry } from './types';
import { adminDb } from './firebase-admin';

function getDb() {
    if (!adminDb) {
        // This is a server-side log, so it's okay to use console.error
        console.error("Firebase Admin DB is not initialized. Logging operations will fail.");
        return null;
    }
    return adminDb;
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>) {
    const db = getDb();
    if (!db) {
        return;
    }
    const newLog: Omit<LogEntry, 'id'> = {
        timestamp: new Date().toISOString(),
        ...data,
    };
    await db.collection('logs').add(newLog);
}
