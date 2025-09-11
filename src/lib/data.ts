import { add as dateAdd, differenceInDays } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import type { 
    Gauge, GaugeStatus, CalibrationRecord, Person, Corporation, 
    GaugeFormData, FrequencyOption, CalibrationRecordFormData, 
    CorporationFormData, PersonFormData, UserRole, Permission, 
    RolePermissions, LogEntry, ServiceFormData, ServiceContract, 
    CompanyInfo, ServiceContractFormData 
} from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';
import { createLogEntry } from './logging';

import gaugesData from '../../seed-data/gauges.json';
import peopleData from '../../seed-data/people.json';
import corpsData from '../../seed-data/corporations.json';
import historyData from '../../seed-data/gauge-history.json';
import contractData from '../../seed-data/serviceContracts.json';


// --- In-memory data stores ---
let gauges: Record<string, any> = JSON.parse(JSON.stringify(gaugesData));
let people: Record<string, any> = JSON.parse(JSON.stringify(peopleData));
let corporations: Record<string, any> = JSON.parse(JSON.stringify(corpsData));
let calibrationHistories: Record<string, any> = JSON.parse(JSON.stringify(historyData));
let serviceContracts: Record<string, any> = JSON.parse(JSON.stringify(contractData));
let logs: LogEntry[] = [];
let permissions: RolePermissions = { Admin: [...PERMISSIONS], User: [], Contact: [] };
let companyInfo: CompanyInfo = {
    name: "Ellerhold Oldenburg GmbH",
    address: "Langenweg 10-14",
    city: "26125 Oldenburg",
    logoUrl: "https://www.ellerhold.de/wp-content/themes/ellerhold-2022/img/logo.svg"
};


// --- HELPER FUNCTIONS ---

const getGaugeStatus = (gauge: any): GaugeStatus => {
  const nextCalibrationDate = new Date(gauge.nextCalibrationDate);
  if (gauge.isBlocked) return 'Blocked';
  if (gauge.serviceProviderId) return 'In Service';
  const daysUntilDue = differenceInDays(nextCalibrationDate, new Date());
  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue <= 30) return 'Due Soon';
  return 'OK';
};

const enrichGauge = (id: string, gauge: any): Gauge => {
  const calibrationFrequency = FREQUENCY_OPTIONS[gauge.calibrationFrequency as FrequencyOption];
  const lastCalibrationDate = new Date(gauge.lastCalibrationDate);
  const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: calibrationFrequency });
  
  const enriched = {
    ...gauge,
    id,
    nextCalibrationDate: nextCalibrationDate.toISOString(),
    responsible: people[gauge.responsibleId] ? { id: gauge.responsibleId, ...people[gauge.responsibleId] } : undefined,
    calibratingCorporation: gauge.calibratingCorporationId ? { id: gauge.calibratingCorporationId, ...corporations[gauge.calibratingCorporationId] } : undefined,
    serviceProvider: gauge.serviceProviderId ? { id: gauge.serviceProviderId, ...corporations[gauge.serviceProviderId] } : undefined,
    calibrationHistory: Object.entries(calibrationHistories[id] || {}).map(([hId, hData]: [string, any]) => ({ id: hId, ...hData })),
    serviceContract: gauge.serviceContractId ? enrichServiceContract(gauge.serviceContractId, serviceContracts[gauge.serviceContractId]) : undefined,
    replacementGauge: (gauge.replacementGaugeId && gauge.replacementGaugeId !== 'provider-replacement') ? {id: gauge.replacementGaugeId, name: gauges[gauge.replacementGaugeId]?.name, itemNumber: gauges[gauge.replacementGaugeId]?.itemNumber } : undefined,
  };
  
  enriched.status = getGaugeStatus(enriched);

  return enriched as Gauge;
};

const enrichServiceContract = (id: string, contract: any): ServiceContract => {
  return {
    ...contract,
    id,
    serviceProvider: { id: contract.serviceProviderId, ...corporations[contract.serviceProviderId] },
    gauges: contract.gaugeIds.map((gid: string) => ({id: gid, name: gauges[gid].name, itemNumber: gauges[gid].itemNumber}))
  }
}


// --- GAUGE FUNCTIONS ---
export function getAllGauges(): Gauge[] {
    return Object.entries(gauges).map(([id, gauge]) => enrichGauge(id, gauge));
}

export function getGaugeById(id: string): Gauge | undefined {
    const gauge = gauges[id];
    return gauge ? enrichGauge(id, gauge) : undefined;
}

export function addGauge(gaugeData: GaugeFormData): { id: string } {
    const id = `gauge-${Object.keys(gauges).length + 1}`;
    gauges[id] = { ...gaugeData, isBlocked: false, notificationsSent: 0 };
    calibrationHistories[id] = {};
    createLogEntry({ user: 'Admin', action: 'Create Gauge', details: `Created gauge ${gaugeData.name}` });
    return { id };
}

export function updateGauge(id: string, gaugeData: GaugeFormData): { success: boolean } {
    if (!gauges[id]) return { success: false };
    gauges[id] = { ...gauges[id], ...gaugeData };
    createLogEntry({ user: 'Admin', action: 'Update Gauge', details: `Updated gauge ${gaugeData.name}` });
    return { success: true };
}

export function deleteGauge(id: string): { success: boolean } {
    if (!gauges[id]) return { success: false };
    delete gauges[id];
    delete calibrationHistories[id];
    createLogEntry({ user: 'Admin', action: 'Delete Gauge', details: `Deleted gauge ID ${id}` });
    return { success: true };
}

export function markNotificationSent(id: string): { success: boolean } {
    if (!gauges[id]) return { success: false };
    gauges[id].notificationsSent += 1;
    return { success: true };
}

export function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): { success: boolean, newStatus?: GaugeStatus } {
    if (!gauges[id]) return { success: false };
    gauges[id].isBlocked = isBlocked;
    gauges[id].blockReason = reason;
    const gauge = enrichGauge(id, gauges[id]);
    return { success: true, newStatus: gauge.status };
}


// --- SERVICE & REPLACEMENT ---
export function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): { success: true } {
    gauges[gaugeId] = { ...gauges[gaugeId], ...serviceData };
    return { success: true };
}

export function returnGaugeFromService(gaugeId: string): { success: true } {
    const { serviceProviderId, sentForServiceDate, expectedReturnDate, replacementGaugeId, serviceNotes, ...rest } = gauges[gaugeId];
    gauges[gaugeId] = rest;
    return { success: true };
}


// --- CALIBRATION RECORD FUNCTIONS ---
export function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): { id: string } {
    if (!gauges[gaugeId]) throw new Error("Gauge not found");
    const id = `calibrationHistory-${Object.keys(calibrationHistories[gaugeId] || {}).length + 1}`;
    if (!calibrationHistories[gaugeId]) calibrationHistories[gaugeId] = {};
    calibrationHistories[gaugeId][id] = recordData;
    
    // Update last calibration date on the gauge
    gauges[gaugeId].lastCalibrationDate = recordData.date;
    gauges[gaugeId].notificationsSent = 0;
    
    return { id };
}

export function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): { success: boolean } {
    if (!calibrationHistories[gaugeId]?.[recordId]) return { success: false };
    calibrationHistories[gaugeId][recordId] = { ...calibrationHistories[gaugeId][recordId], ...recordData };
    
    const sortedHistory = Object.values(calibrationHistories[gaugeId]).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    if (sortedHistory.length > 0) {
        gauges[gaugeId].lastCalibrationDate = (sortedHistory[0] as any).date;
    }
    
    return { success: true };
}

export function deleteCalibrationRecord(gaugeId: string, recordId: string): { success: boolean } {
    if (!calibrationHistories[gaugeId]?.[recordId]) return { success: false };
    delete calibrationHistories[gaugeId][recordId];

    const sortedHistory = Object.values(calibrationHistories[gaugeId]).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    if (sortedHistory.length > 0) {
        gauges[gaugeId].lastCalibrationDate = (sortedHistory[0] as any).date;
    } else {
        // Reset to original if all history is gone.
        gauges[gaugeId].lastCalibrationDate = gaugesData[gaugeId as keyof typeof gaugesData].lastCalibrationDate;
    }

    return { success: true };
}

export function getCalibrationRecordById(gaugeId: string, recordId: string): { gauge: Gauge, record: CalibrationRecord } | undefined {
    const gauge = getGaugeById(gaugeId);
    if (!gauge) return undefined;
    const record = gauge.calibrationHistory.find(h => h.id === recordId);
    if (!record) return undefined;
    return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export function getAllCorporations(): Corporation[] {
    return Object.entries(corporations).map(([id, corp]) => ({ id, ...corp }));
}

export function getCorporationById(id: string): Corporation | undefined {
    const corp = corporations[id];
    return corp ? { id, ...corp } : undefined;
}

export function addCorporation(data: CorporationFormData): { id: string } {
    const id = `corp-${Object.keys(corporations).length + 1}`;
    corporations[id] = data;
    return { id };
}

export function updateCorporation(id: string, data: CorporationFormData): { success: boolean } {
    if (!corporations[id]) return { success: false };
    corporations[id] = { ...corporations[id], ...data };
    return { success: true };
}

export function deleteCorporation(id: string): { success: boolean } {
    if (!corporations[id]) return { success: false };
    delete corporations[id];
    return { success: true };
}

// --- PEOPLE FUNCTIONS ---
export function getAllPeople(): Person[] {
    return Object.entries(people).map(([id, person]) => ({ id, ...person }));
}

export function getPersonById(id: string): Person | undefined {
    const person = people[id];
    return person ? { id, ...person } : undefined;
}

export function addPerson(data: PersonFormData): { id: string } {
    const id = `person-${Object.keys(people).length + 1}`;
    people[id] = data;
    return { id };
}

export function updatePerson(id: string, data: PersonFormData): { success: boolean } {
    if (!people[id]) return { success: false };
    people[id] = { ...people[id], ...data };
    return { success: true };
}

export function deletePerson(id: string): { success: boolean } {
    const isPersonInUse = Object.values(gauges).some(gauge => gauge.responsibleId === id);
    if (isPersonInUse) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    if (!people[id]) return { success: false };
    delete people[id];
    return { success: true };
}

// --- LOGGING ---
export function getAllLogs(): LogEntry[] {
    return logs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

// --- SETTINGS & PERMISSIONS ---
export function getRolePermissions(): RolePermissions {
    return permissions;
}

export function updateRolePermissions(role: UserRole, perms: Permission[]): { success: true } {
    permissions[role] = perms;
    return { success: true };
}

export function getCompanyInfo(): CompanyInfo {
    return companyInfo;
}

export function updateCompanyInfo(data: CompanyInfo): { success: boolean } {
    companyInfo = { ...companyInfo, ...data };
    return { success: true };
}

// --- SERVICE CONTRACTS ---
export function getAllServiceContracts(): ServiceContract[] {
    return Object.entries(serviceContracts).map(([id, contract]) => enrichServiceContract(id, contract));
}

export function getServiceContractById(id: string): ServiceContract | undefined {
    const contract = serviceContracts[id];
    return contract ? enrichServiceContract(id, contract) : undefined;
}

export function addServiceContract(data: ServiceContractFormData): { id: string } {
    const id = `contract-${Object.keys(serviceContracts).length + 1}`;
    serviceContracts[id] = data;
    data.gaugeIds.forEach(gid => {
        if(gauges[gid]) gauges[gid].serviceContractId = id;
    });
    return { id };
}

export function updateServiceContract(id: string, data: ServiceContractFormData): { success: boolean; affectedGaugeIds: string[] } {
    if (!serviceContracts[id]) return { success: false, affectedGaugeIds: [] };
    const oldGaugeIds = serviceContracts[id].gaugeIds || [];
    const newGaugeIds = data.gaugeIds || [];
    const affectedGaugeIds = new Set([...oldGaugeIds, ...newGaugeIds]);

    serviceContracts[id] = { ...serviceContracts[id], ...data };

    oldGaugeIds.filter((gid: string) => !newGaugeIds.includes(gid)).forEach((gid: string) => {
        if(gauges[gid]) delete gauges[gid].serviceContractId;
    });
    newGaugeIds.forEach((gid: string) => {
        if(gauges[gid]) gauges[gid].serviceContractId = id;
    });

    return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
}

export function deleteServiceContract(id: string): { success: true } {
    if(serviceContracts[id]){
        const gaugeIds = serviceContracts[id].gaugeIds || [];
        gaugeIds.forEach((gid: string) => {
            if(gauges[gid]) delete gauges[gid].serviceContractId;
        });
        delete serviceContracts[id];
    }
    return { success: true };
}
