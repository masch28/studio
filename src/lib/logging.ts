'use server';

import type { LogEntry } from './types';
import { adminDb } from './firebase-admin';

if (!adminDb) {
    console.error("Firebase Admin DB is not initialized. Logging operations will fail.");
}
const logsCollection = adminDb?.collection('logs');

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>) {
    if (!logsCollection) {
        console.error("Logs collection not available. Skipping log entry.");
        return;
    }
    const newLog: Omit<LogEntry, 'id'> = {
        timestamp: new Date().toISOString(),
        ...data,
    };
    await logsCollection.add(newLog);
}
