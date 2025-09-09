
'use server';

import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from './firebase';
import type { LogEntry } from './types';

export async function getAllLogs(): Promise<LogEntry[]> {
    const q = query(collection(db, 'logs'), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LogEntry));
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<LogEntry> {
    const newLogEntryData = {
        ...data,
        timestamp: new Date().toISOString(),
    };
    const docRef = await addDoc(collection(db, 'logs'), newLogEntryData);
    return {
        id: docRef.id,
        ...newLogEntryData,
    };
}

export async function clearLogs(): Promise<void> {
    const querySnapshot = await getDocs(collection(db, 'logs'));
    // In a real app with large collections, this would need to be batched.
    querySnapshot.forEach(async (doc) => {
        await deleteDoc(doc.ref);
    });
}
