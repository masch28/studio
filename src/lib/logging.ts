
'use server';

import type { LogEntry } from './types';

// In-memory data store for logs
let logs: LogEntry[] = [];

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>) {
    const newLog: LogEntry = {
        id: `log-${logs.length + 1}`,
        timestamp: new Date().toISOString(),
        ...data,
    };
    logs.push(newLog);
}

export async function getAllLogs(): Promise<LogEntry[]> {
  return logs;
}
