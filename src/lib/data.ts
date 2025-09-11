

import { add as dateAdd, differenceInDays } from 'date-fns';
import type { Gauge, GaugeStatus, CalibrationRecord, Person, Corporation, GaugeFormData, FrequencyOption, CalibrationRecordFormData, CorporationFormData, PersonFormData, UserRole, Permission, RolePermissions, LogEntry, ServiceFormData, ServiceContract, CompanyInfo, ServiceContractFormData } from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';
import { v4 as uuidv4 } from 'uuid';

// --- In-memory data store ---
let gauges: { [id: string]: any } = (await import('../../seed-data/gauges.json')).default;
let people: { [id: string]: any } = (await import('../../seed-data/people.json')).default;
let corporations: { [id: string]: any } = (await import('../../seed-data/corporations.json')).default;
let history: { [gaugeId: string]: { [recordId: string]: any } } = (await import('../../seed-data/gauge-history.json')).default;
let logs: LogEntry[] = [];
let serviceContracts: { [id: string]: any } = (await import('../../seed-data/serviceContracts.json')).default;

let permissions: RolePermissions = {
    Admin: [...PERMISSIONS],
    User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges'],
    Contact: [],
};
let companyInfo: CompanyInfo = {
    name: 'ACME Corporation',
    address: '123 Main St',
    city: 'Anytown, USA 12345',
    logoUrl: 'https://placehold.co/200x50?text=ACME+Corp'
};


const createLogEntry = (data: Omit<LogEntry, 'id' | 'timestamp'>) => {
    const newLog: LogEntry = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        ...data,
    };
    logs.unshift(newLog); // Add to the beginning
    return Promise.resolve({ id: newLog.id });
}


function calculateCalibrationDetails(gaugeId: string, gaugeData: any): { nextCalibrationDate: string, status: GaugeStatus } {
    const lastCalibrationDate = new Date(gaugeData.lastCalibrationDate);
    const calibrationFrequency = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption];
    const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: calibrationFrequency });
    
    if (gaugeData.isBlocked) {
        return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'Blocked' };
    }

    if (gaugeData.serviceProviderId) {
        return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'In Service' };
    }

    const daysUntilDue = differenceInDays(nextCalibrationDate, new Date());

    let status: GaugeStatus;
    if (daysUntilDue < 0) {
        status = 'Overdue';
    } else if (daysUntilDue <= 30) {
        status = 'Due Soon';
    } else {
        status = 'OK';
    }

    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status };
}

function joinGaugeData(gaugeId: string, gaugeData: any): Gauge {
    const { nextCalibrationDate, status } = calculateCalibrationDetails(gaugeId, gaugeData);
    const responsible = people[gaugeData.responsibleId] ? { id: gaugeData.responsibleId, ...people[gaugeData.responsibleId] } : null;
    const calibratingCorporation = corporations[gaugeData.calibratingCorporationId] ? { id: gaugeData.calibratingCorporationId, ...corporations[gaugeData.calibratingCorporationId] } : null;
    const serviceProvider = corporations[gaugeData.serviceProviderId] ? { id: gaugeData.serviceProviderId, ...corporations[gaugeData.serviceProviderId] } : null;
    
    const gaugeHistory = history[gaugeId] 
        ? Object.entries(history[gaugeId]).map(([id, record]) => ({ id, gaugeId, ...record }))
        : [];
    gaugeHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let replacementGauge = undefined;
    if(gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement'){
        const foundGauge = gauges[gaugeData.replacementGaugeId];
        if(foundGauge) replacementGauge = { id: gaugeData.replacementGaugeId, name: foundGauge.name, itemNumber: foundGauge.itemNumber };
    }
    
    let serviceContract = undefined;
    if(gaugeData.serviceContractId && serviceContracts[gaugeData.serviceContractId]){
        const sc = serviceContracts[gaugeData.serviceContractId];
        const scProvider = corporations[sc.serviceProviderId];
        serviceContract = {
            id: gaugeData.serviceContractId,
            ...sc,
            serviceProvider: scProvider ? {id: sc.serviceProviderId, ...scProvider } : undefined
        }
    }


    return {
        id: gaugeId,
        ...gaugeData,
        nextCalibrationDate,
        status,
        responsible,
        calibratingCorporation,
        serviceProvider,
        calibrationHistory: gaugeHistory,
        replacementGauge,
        serviceContract,
    };
}


// --- GAUGE FUNCTIONS ---
export async function getAllGauges(): Promise<Gauge[]> {
    return Object.entries(gauges).map(([id, data]) => joinGaugeData(id, data));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const data = gauges[id];
    if (!data) return undefined;
    return joinGaugeData(id, data);
}

export async function addGauge(gaugeData: GaugeFormData): Promise<{ id: string }> {
    const newId = `gauge-${Object.keys(gauges).length + 1}`;
    gauges[newId] = {
        ...gaugeData,
        lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString(),
        isBlocked: false,
        notificationsSent: 0
    };
    
    // Add initial calibration record
    const historyId = 'calibrationHistory-1';
    if (!history[newId]) history[newId] = {};
    history[newId][historyId] = {
        date: new Date().toISOString(),
        technician: 'System',
        notes: 'Initial record created with gauge.',
        asFound: 0,
        asLeft: 0,
        isOOT: false,
        type: 'Internal'
    };
    return { id: newId };
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<{ success: boolean }> {
    if (!gauges[id]) return { success: false };
    gauges[id] = { 
        ...gauges[id], 
        ...gaugeData,
        lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString(),
    };
    return { success: true };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    if (!gauges[id]) return { success: false };
    delete gauges[id];
    if (history[id]) delete history[id];
    return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    if (!gauges[id]) return { success: false };
    gauges[id].notificationsSent = (gauges[id].notificationsSent || 0) + 1;
    return { success: true };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    if (!gauges[id]) return { success: false };
    gauges[id].isBlocked = isBlocked;
    gauges[id].blockReason = isBlocked ? reason : undefined;
    const { status } = calculateCalibrationDetails(id, gauges[id]);
    return { success: true, newStatus: status };
}

export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): Promise<{ success: true }> {
    if(!gauges[gaugeId]) throw new Error("Gauge not found");
    gauges[gaugeId] = {
        ...gauges[gaugeId],
        ...serviceData,
        sentForServiceDate: serviceData.sentForServiceDate.toISOString(),
        expectedReturnDate: serviceData.expectedReturnDate ? serviceData.expectedReturnDate.toISOString() : undefined,
    }
    return { success: true };
}

export async function returnGaugeFromService(gaugeId: string): Promise<{ success: true }> {
    if(!gauges[gaugeId]) throw new Error("Gauge not found");
    gauges[gaugeId].serviceProviderId = undefined;
    gauges[gaugeId].sentForServiceDate = undefined;
    gauges[gaugeId].expectedReturnDate = undefined;
    gauges[gaugeId].replacementGaugeId = undefined;
    gauges[gaugeId].serviceNotes = undefined;
    return { success: true };
}


// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{ id: string }> {
    if (!gauges[gaugeId]) return { id: '' };
    if (!history[gaugeId]) history[gaugeId] = {};
    const newId = `calibrationHistory-${Object.keys(history[gaugeId]).length + 1}`;
    history[gaugeId][newId] = { ...recordData, date: recordData.date.toISOString() };
    
    // Update last calibration date on the gauge
    const gaugeHistory = Object.values(history[gaugeId]);
    gaugeHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    gauges[gaugeId].lastCalibrationDate = gaugeHistory[0].date;
    gauges[gaugeId].notificationsSent = 0; // Reset notification count
    
    return { id: newId };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
    if (!history[gaugeId] || !history[gaugeId][recordId]) return { success: false };
    history[gaugeId][recordId] = { ...history[gaugeId][recordId], ...recordData, date: recordData.date.toISOString() };

    // Update last calibration date on the gauge
    const gaugeHistory = Object.values(history[gaugeId]);
    gaugeHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    gauges[gaugeId].lastCalibrationDate = gaugeHistory[0].date;
    
    return { success: true };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    if (!history[gaugeId]?.[recordId]) return { success: false };
    delete history[gaugeId][recordId];

    const gaugeHistory = Object.values(history[gaugeId] || {});
    if (gaugeHistory.length > 0) {
        gaugeHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        gauges[gaugeId].lastCalibrationDate = gaugeHistory[0].date;
    }
    
    return { success: true };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
    const gauge = await getGaugeById(gaugeId);
    if(!gauge) return undefined;
    const record = history[gaugeId]?.[recordId];
    if(!record) return undefined;
    return { gauge, record: { id: recordId, gaugeId, ...record } };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
    return Object.entries(corporations).map(([id, data]) => ({ id, ...data }));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
    const data = corporations[id];
    if (!data) return undefined;
    return { id, ...data };
}

export async function addCorporation(corporationData: CorporationFormData): Promise<{ id: string }> {
    const newId = `corp-${Object.keys(corporations).length + 1}`;
    corporations[newId] = corporationData;
    return { id: newId };
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<{ success: boolean }> {
    if (!corporations[id]) return { success: false };
    corporations[id] = corporationData;
    return { success: true };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
    if (!corporations[id]) return { success: false };
    delete corporations[id];
    // Unset this corporation from any gauges that might be using it
    Object.values(gauges).forEach(g => {
        if(g.calibratingCorporationId === id){
            g.calibratingCorporationId = undefined;
            g.calibrationType = 'Internal';
        }
    });
    return { success: true };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
    return Object.entries(people).map(([id, data]) => ({ id, ...data }));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
    const data = people[id];
    if (!data) return undefined;
    return { id, ...data };
}

export async function addPerson(personData: PersonFormData): Promise<{ id: string }> {
    const newId = `person-${Object.keys(people).length + 1}`;
    people[newId] = personData;
    return { id: newId };
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<{ success: boolean }> {
    if (!people[id]) return { success: false };
    people[id] = personData;
    return { success: true };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
    if (!people[id]) return { success: false };
    const numPeople = Object.keys(people).length;
    if (numPeople <= 1) {
        throw new Error("Cannot delete the last person in the system.");
    }
    
    // Find a fallback person
    const fallbackId = Object.keys(people).find(pId => pId !== id);
    if (!fallbackId) return { success: false }; // Should be unreachable

    // Reassign gauges
    Object.values(gauges).forEach(g => {
        if (g.responsibleId === id) {
            g.responsibleId = fallbackId;
        }
    });

    delete people[id];
    return { success: true };
}


// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    return logs;
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    return permissions;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
    permissions[role] = perms;
    return { success: true };
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
    return companyInfo;
}

export async function updateCompanyInfo(data: CompanyInfo): Promise<{ success: boolean }> {
    companyInfo = {...companyInfo, ...data};
    return { success: true };
}


// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    return Object.entries(serviceContracts).map(([id, data]) => {
        const provider = corporations[data.serviceProviderId] ? { id: data.serviceProviderId, ...corporations[data.serviceProviderId] } : undefined;
        const contractGauges = data.gaugeIds.map((gid: string) => {
            const g = gauges[gid];
            return { id: gid, name: g.name, itemNumber: g.itemNumber }
        });
        return {
            id,
            ...data,
            serviceProvider: provider,
            gauges: contractGauges
        }
    });
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const data = serviceContracts[id];
    if (!data) return undefined;
    
    const provider = corporations[data.serviceProviderId] ? { id: data.serviceProviderId, ...corporations[data.serviceProviderId] } : undefined;
    const contractGauges = data.gaugeIds.map((gid: string) => {
        const g = gauges[gid];
        return { id: gid, name: g.name, itemNumber: g.itemNumber }
    });

    return {
        id,
        ...data,
        serviceProvider: provider,
        gauges: contractGauges
    };
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<{ id: string }> {
    const newId = `contract-${Object.keys(serviceContracts).length + 1}`;
    serviceContracts[newId] = {
        ...contractData,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate ? contractData.endDate.toISOString() : undefined,
    };
    contractData.gaugeIds.forEach(gid => {
        if(gauges[gid]) gauges[gid].serviceContractId = newId;
    });
    return { id: newId };
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    if (!serviceContracts[id]) return { success: false, affectedGaugeIds: [] };
    const oldGaugeIds = serviceContracts[id].gaugeIds || [];

    serviceContracts[id] = {
        ...serviceContracts[id],
        ...contractData,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate ? contractData.endDate.toISOString() : undefined,
    };

    const affectedGaugeIds = new Set([...oldGaugeIds, ...contractData.gaugeIds]);

    // Unlink old
    oldGaugeIds.forEach((gid: string) => {
        if(gauges[gid] && !contractData.gaugeIds.includes(gid)){
            gauges[gid].serviceContractId = undefined;
        }
    });
    // Link new
    contractData.gaugeIds.forEach((gid: string) => {
        if(gauges[gid]) gauges[gid].serviceContractId = id;
    });

    return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
}

export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    if (!serviceContracts[id]) return { success: true };
    const gaugeIds = serviceContracts[id].gaugeIds || [];
    gaugeIds.forEach((gid: string) => {
        if(gauges[gid]) gauges[gid].serviceContractId = undefined;
    });
    delete serviceContracts[id];
    return { success: true };
}


// --- DANGER ZONE ---
export async function resetAllData(): Promise<{ success: boolean }> {
  // To prevent accidental data loss in a real scenario, this is now a no-op.
  // In a real dev environment, you might re-seed from files.
  console.log("Data reset has been disabled in this environment.");
  // For the purpose of this prototype, we'll allow it to re-read the seed data.
  gauges = (await import('../../seed-data/gauges.json')).default;
  people = (await import('../../seed-data/people.json')).default;
  corporations = (await import('../../seed-data/corporations.json')).default;
  history = (await import('../../seed-data/gauge-history.json')).default;
  serviceContracts = (await import('../../seed-data/serviceContracts.json')).default;
  logs = [];
  await createLogEntry({
      user: 'System',
      action: 'Application Reset',
      details: 'In-memory data has been reset to seed files.',
  });
  return { success: true };
}
