
'use server';

import { createLogEntry as createLogEntryInData, getAllLogs as getAllLogsFromData } from './data';
import type { LogEntry } from './types';

export async function getAllLogs(): Promise<LogEntry[]> {
    return getAllLogsFromData();
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{id: string}> {
    return createLogEntryInData(data);
}
