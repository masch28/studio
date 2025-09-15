
'use server';

import type { LogEntry } from './types';

// In-memory data store for logs
let logs: LogEntry[] = [];

export function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>) {
    const newLog: LogEntry = {
        id: `log-${logs.length + 1}`,
        timestamp: new Date().toISOString(),
        ...data,
    };
    logs.push(newLog);
}

export function getAllLogs(): LogEntry[] {
  return logs;
}
