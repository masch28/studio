
'use server';

import { getAllLogs as getAllLogsFromData, createLogEntry as createLogEntryInData } from './data';
import type { LogEntry } from './types';


export async function getAllLogs(): Promise<LogEntry[]> {
    return getAllLogsFromData();
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{id: string}> {
    return createLogEntryInData(data);
}
