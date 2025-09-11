
'use server';
import { getAllLogs as getAllLogsFromData } from './data';
import type { LogEntry } from './types';


export async function getAllLogs(): Promise<LogEntry[]> {
    return getAllLogsFromData();
}

// The createLogEntry function now lives and is exported from data.ts
// to avoid circular dependencies. This file just re-exports the getter.
