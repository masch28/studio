
'use server';
import { adminDb } from './firebase-admin';
import type { LogEntry } from './types';

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{ id: string }> {
    if (!adminDb) {
        console.error("Firestore not initialized, cannot create log entry.");
        // In a real scenario, you might want to throw an error or handle this differently
        return { id: '' };
    }
    const newLog = {
        ...data,
        timestamp: new Date().toISOString(),
    };
    const docRef = await adminDb.collection('logs').add(newLog);
    return { id: docRef.id };
}
