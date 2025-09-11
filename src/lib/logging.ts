
'use server';

import type { LogEntry } from './types';
import { getAllLogs as getAllLogsFromData, createLogEntry as createLogEntryInData } from './data';

// Note: These are now effectively server-side only due to the indirection through data.ts
// which uses firebase-admin.

export async function getAllLogs(): Promise<LogEntry[]> {
    return getAllLogsFromData();
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{id: string}> {
    return createLogEntryInData(data);
}

    