

'use server';

import type { LogEntry } from './types';

// In-memory store for logs for demonstration purposes
let logs: LogEntry[] = [];

export async function getAllLogs(): Promise<LogEntry[]> {
    // Return logs sorted by most recent first
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<LogEntry> {
    const newLogEntry: LogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        ...data,
    };
    logs.push(newLogEntry);
    return newLogEntry;
}

export async function clearLogs(): Promise<void> {
    logs = [];
}
