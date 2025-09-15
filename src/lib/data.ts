// @ts-nocheck
'use server';

import { add as dateAdd, differenceInDays, isBefore } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

import gauges from '../../seed-data/gauges.json';
import people from '../../seed-data/people.json';
import corporations from '../../seed-data/corporations.json';
import gaugeHistory from '../../seed-data/gauge-history.json';
import serviceContracts from '../../seed-data/serviceContracts.json';

import type {
  Gauge,
  GaugeStatus,
  CalibrationRecord,
  Person,
  Corporation,
  GaugeFormData,
  FrequencyOption,
  CalibrationRecordFormData,
  CorporationFormData,
  PersonFormData,
  UserRole,
  Permission,
  RolePermissions,
  LogEntry,
  ServiceFormData,
  ServiceContract,
  CompanyInfo,
  ServiceContractFormData,
} from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';
import { createLogEntry as log } from './logging';


// --- MOCK DATA STORE ---
let allGauges: Record<string, any> = JSON.parse(JSON.stringify(gauges));
let allPeople: Record<string, any> = JSON.parse(JSON.stringify(people));
let allCorporations: Record<string, any> = JSON.parse(JSON.stringify(corporations));
let allGaugeHistory: Record<string, any> = JSON.parse(JSON.stringify(gaugeHistory));
let allServiceContracts: Record<string, any> = JSON.parse(JSON.stringify(serviceContracts));
let companyInfo: CompanyInfo = {
    name: 'Ellerhold Oldenburg GmbH',
    address: 'Langenweg 10-14',
    city: '26125 Oldenburg',
    logoUrl: 'https://www.ellerhold.de/wp-content/uploads/2021/03/ellerhold-logo.svg'
};
let rolePermissions: RolePermissions = {
    'Admin': [...PERMISSIONS],
    'User': ['canCreateEditGauges', 'canAddCalibrationRecords'],
    'Contact': []
};
let activityLogs: LogEntry[] = [];


// --- HELPER FUNCTIONS ---
const getGaugeStatus = (gauge: Omit<Gauge, 'status'>): GaugeStatus => {
  if (gauge.isBlocked) return 'Blocked';
  if (gauge.serviceProviderId) return 'In Service';
  
  const nextCalibrationDate = new Date(gauge.nextCalibrationDate);
  const today = new Date();
  today.setHours(0,0,0,0);
  
  const daysUntilDue = differenceInDays(nextCalibrationDate, today);

  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue <= 30) return 'Due Soon';
  return 'OK';
};

const enrichGauge = (gaugeId: string, gaugeData: any): Gauge => {
    const frequencyInDays = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption];
    const lastCalibrationDate = new Date(gaugeData.lastCalibrationDate);
    const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: frequencyInDays });

    const history = Object.entries(allGaugeHistory[gaugeId] || {}).map(([id, record]: [string, any]) => ({
        id,
        ...record,
    }));
    
    const enriched = {
        ...gaugeData,
        id: gaugeId,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        responsible: allPeople[gaugeData.responsibleId] ? { id: gaugeData.responsibleId, ...allPeople[gaugeData.responsibleId] } : null,
        calibratingCorporation: allCorporations[gaugeData.calibratingCorporationId] ? { id: gaugeData.calibratingCorporationId, ...allCorporations[gaugeData.calibratingCorporationId] } : null,
        calibrationHistory: history.sort((a,b) => isBefore(new Date(a.date), new Date(b.date)) ? 1 : -1),
        serviceProvider: allCorporations[gaugeData.serviceProviderId] ? { id: gaugeData.serviceProviderId, ...allCorporations[gaugeData.serviceProviderId] } : null,
        serviceContract: gaugeData.serviceContractId ? enrichServiceContract(gaugeData.serviceContractId, allServiceContracts[gaugeData.serviceContractId]) : null,
        replacementGauge: (gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement') ? {id: gaugeData.replacementGaugeId, ...allGauges[gaugeData.replacementGaugeId] } : null,

    };
    
    const status = getGaugeStatus(enriched);

    return { ...enriched, status };
}

const enrichServiceContract = (contractId: string, contractData: any): ServiceContract => {
    return {
        ...contractData,
        id: contractId,
        serviceProvider: allCorporations[contractData.serviceProviderId] ? { id: contractData.serviceProviderId, ...allCorporations[contractData.serviceProviderId] } : null,
        gauges: (contractData.gaugeIds || []).map(gid => ({id: gid, ...allGauges[gid]}))
    }
}

// --- DATA ACCESS FUNCTIONS (PUBLIC API) ---

export async function getAllGauges(): Promise<Gauge[]> {
  return Object.entries(allGauges).map(([id, gauge]) => enrichGauge(id, gauge));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  const gauge = allGauges[id];
  return gauge ? enrichGauge(id, gauge) : undefined;
}

export async function addGauge(gaugeData: GaugeFormData) {
  const newId = `gauge-${Object.keys(allGauges).length + 100}`;
  allGauges[newId] = {
    ...gaugeData,
    id: newId,
    isBlocked: false,
    notificationsSent: 0,
  };
   if (gaugeData.serviceContractId) {
        allServiceContracts[gaugeData.serviceContractId].gaugeIds.push(newId);
    }
  await log({ user: 'Admin', action: 'Create Gauge', details: `Created gauge ${gaugeData.name} (${newId})` });
}

export async function updateGauge(id: string, gaugeData: GaugeFormData) {
    const oldGauge = allGauges[id];
    if (oldGauge.serviceContractId && oldGauge.serviceContractId !== gaugeData.serviceContractId) {
        const oldContract = allServiceContracts[oldGauge.serviceContractId];
        oldContract.gaugeIds = oldContract.gaugeIds.filter(gid => gid !== id);
    }
    
    allGauges[id] = { ...oldGauge, ...gaugeData };
    
    if (gaugeData.serviceContractId && oldGauge.serviceContractId !== gaugeData.serviceContractId) {
        if (!allServiceContracts[gaugeData.serviceContractId].gaugeIds) {
            allServiceContracts[gaugeData.serviceContractId].gaugeIds = [];
        }
        allServiceContracts[gaugeData.serviceContractId].gaugeIds.push(id);
    }
    await log({ user: 'Admin', action: 'Update Gauge', details: `Updated gauge ${gaugeData.name} (${id})` });
}

export async function deleteGauge(id: string) {
  const gaugeName = allGauges[id]?.name;
  delete allGauges[id];
  delete allGaugeHistory[id];
  await log({ user: 'Admin', action: 'Delete Gauge', details: `Deleted gauge ${gaugeName} (${id})` });
}

export async function markNotificationSent(id: string) {
    if (allGauges[id]) {
        allGauges[id].notificationsSent = (allGauges[id].notificationsSent || 0) + 1;
    }
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string) {
    if (allGauges[id]) {
        allGauges[id].isBlocked = isBlocked;
        allGauges[id].blockReason = reason || null;
    }
    const updatedGauge = enrichGauge(id, allGauges[id]);
    return { success: true, newStatus: updatedGauge?.status };
}


// --- CALIBRATION RECORDS ---

export async function getCalibrationRecordById(gaugeId: string, recordId: string) {
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) return;
    const record = allGaugeHistory[gaugeId]?.[recordId];
    if (!record) return;
    return { gauge, record: { id: recordId, ...record } };
}

export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData, isReturnFromService: boolean) {
    if (!allGaugeHistory[gaugeId]) {
        allGaugeHistory[gaugeId] = {};
    }
    const newId = `calibrationHistory-${Object.keys(allGaugeHistory[gaugeId]).length + 1}`;
    allGaugeHistory[gaugeId][newId] = { ...recordData };
    allGauges[gaugeId].lastCalibrationDate = recordData.date;
    allGauges[gaugeId].notificationsSent = 0;
    
    if (isReturnFromService) {
        returnGaugeFromService(gaugeId);
    }
    
    await log({ user: 'Admin', action: 'Add Calibration Record', details: `Added record for gauge ID ${gaugeId}` });
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData) {
    allGaugeHistory[gaugeId][recordId] = { ...allGaugeHistory[gaugeId][recordId], ...recordData };
    
    // Check if this is the latest record and update gauge if so
    const records = Object.values(allGaugeHistory[gaugeId]) as any[];
    const latestRecord = records.reduce((latest, current) => isBefore(new Date(latest.date), new Date(current.date)) ? current : latest);
    allGauges[gaugeId].lastCalibrationDate = latestRecord.date;
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string) {
    delete allGaugeHistory[gaugeId][recordId];
    // Recalculate latest calibration date
    const records = Object.values(allGaugeHistory[gaugeId]) as any[];
    if (records.length > 0) {
        const latestRecord = records.reduce((latest, current) => isBefore(new Date(latest.date), new Date(current.date)) ? current : latest);
        allGauges[gaugeId].lastCalibrationDate = latestRecord.date;
    } else {
        // Handle case with no records left if necessary, maybe reset to a default?
    }
}


// --- PEOPLE ---

export async function getAllPeople(): Promise<Person[]> {
    return Object.entries(allPeople).map(([id, person]) => ({ id, ...person as any }));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
    const person = allPeople[id];
    return person ? { id, ...person as any } : undefined;
}

export async function addPerson(data: PersonFormData) {
    const newId = `person-${Object.keys(allPeople).length + 1}`;
    allPeople[newId] = { ...data };
}

export async function updatePerson(id: string, data: PersonFormData) {
    allPeople[id] = { ...allPeople[id], ...data };
}

export async function deletePerson(id: string) {
    // Check if person is responsible for any gauges
    const isResponsible = Object.values(allGauges).some(gauge => gauge.responsibleId === id);
    if (isResponsible) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    delete allPeople[id];
}

// --- CORPORATIONS ---

export async function getAllCorporations(): Promise<Corporation[]> {
  return Object.entries(allCorporations).map(([id, corp]) => ({ id, ...corp as any }));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
    const corp = allCorporations[id];
    return corp ? { id, ...corp as any } : undefined;
}

export async function addCorporation(data: CorporationFormData) {
    const newId = `corp-${Object.keys(allCorporations).length + 1}`;
    allCorporations[newId] = { ...data };
}

export async function updateCorporation(id: string, data: CorporationFormData) {
    allCorporations[id] = { ...allCorporations[id], ...data };
}

export async function deleteCorporation(id: string) {
    // Un-assign from gauges
    Object.keys(allGauges).forEach(gaugeId => {
        if (allGauges[gaugeId].calibratingCorporationId === id) {
            allGauges[gaugeId].calibratingCorporationId = null;
            allGauges[gaugeId].calibrationType = 'Internal';
        }
    });
    delete allCorporations[id];
}

// --- SERVICE CONTRACTS ---

export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    return Object.entries(allServiceContracts).map(([id, contract]) => enrichServiceContract(id, contract));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const contract = allServiceContracts[id];
    return contract ? enrichServiceContract(id, contract) : undefined;
}

export async function addServiceContract(data: ServiceContractFormData) {
    const newId = `contract-${Object.keys(allServiceContracts).length + 1}`;
    allServiceContracts[newId] = { ...data, id: newId };
    data.gaugeIds.forEach(gid => {
        allGauges[gid].serviceContractId = newId;
    })
}

export async function updateServiceContract(id: string, data: ServiceContractFormData): Promise<{ success: boolean; affectedGaugeIds: string[] }> {
    const oldContract = allServiceContracts[id];
    const oldGaugeIds = oldContract.gaugeIds || [];
    const newGaugeIds = data.gaugeIds || [];

    const allAffectedIds = [...new Set([...oldGaugeIds, ...newGaugeIds])];

    // Remove contract from gauges that are no longer in the list
    oldGaugeIds.forEach(gid => {
        if (!newGaugeIds.includes(gid)) {
            allGauges[gid].serviceContractId = null;
        }
    });
    
    // Add contract to gauges that are new in the list
    newGaugeIds.forEach(gid => {
        if (!oldGaugeIds.includes(gid)) {
            allGauges[gid].serviceContractId = id;
        }
    });

    allServiceContracts[id] = { ...oldContract, ...data };
    return { success: true, affectedGaugeIds: allAffectedIds };
}

export async function deleteServiceContract(id: string) {
    const contract = allServiceContracts[id];
    if (contract && contract.gaugeIds) {
        contract.gaugeIds.forEach(gid => {
            if (allGauges[gid]) {
                allGauges[gid].serviceContractId = null;
            }
        });
    }
    delete allServiceContracts[id];
}

// --- SERVICE & REPLACEMENT ---

export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const gauge = allGauges[gaugeId];
    if (gauge) {
        allGauges[gaugeId] = {
            ...gauge,
            serviceProviderId: serviceData.serviceProviderId,
            sentForServiceDate: serviceData.sentForServiceDate.toISOString(),
            expectedReturnDate: serviceData.expectedReturnDate?.toISOString() || null,
            replacementGaugeId: serviceData.replacementGaugeId || null,
            serviceNotes: serviceData.serviceNotes || null,
        };
    }
}

export async function returnGaugeFromService(gaugeId: string) {
    const gauge = allGauges[gaugeId];
    if (gauge) {
        gauge.serviceProviderId = null;
        gauge.sentForServiceDate = null;
        gauge.expectedReturnDate = null;
        gauge.replacementGaugeId = null;
        gauge.serviceNotes = null;
    }
}


// --- SETTINGS & LOGS ---

export async function getCompanyInfo(): Promise<CompanyInfo> {
    return companyInfo;
}

export async function updateCompanyInfo(data: CompanyInfo) {
    companyInfo = { ...companyInfo, ...data };
    return { success: true };
}

export async function getRolePermissions(): Promise<RolePermissions> {
    return rolePermissions;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]) {
    if (rolePermissions[role]) {
        rolePermissions[role] = perms;
    }
    return { success: true };
}

export async function getAllLogs(): Promise<LogEntry[]> {
    return activityLogs;
}
