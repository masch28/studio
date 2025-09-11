
'use server';
import type { LogEntry } from './types';

// This is a mock implementation. In a real app, you'd write to a database.
let logs: LogEntry[] = [];

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>) {
    const newLog: LogEntry = {
        id: `log-${logs.length + 1}`,
        timestamp: new Date().toISOString(),
        ...data,
    };
    logs.push(newLog);
}
