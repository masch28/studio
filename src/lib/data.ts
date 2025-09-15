
'use server';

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
import corporationsData from '../../seed-data/corporations.json';
import historyData from '../../seed-data/gauge-history.json';
import contractsData from '../../seed-data/serviceContracts.json';

// In-memory data stores
let gauges: Gauge[] = [];
let people: Person[] = [];
let corporations: Corporation[] = [];
let serviceContracts: ServiceContract[] = [];
let companyInfo: CompanyInfo = { name: 'GaugeWise Inc.', address: '123 Calibration Court', city: 'Metrology City, 12345', logoUrl: '' };
let rolePermissions: RolePermissions = {
  Admin: [...PERMISSIONS],
  User: [
    'canCreateEditGauges',
    'canAddCalibrationRecords',
  ],
  Contact: [],
};

const getGaugeStatus = (gauge: Gauge): GaugeStatus => {
  if (gauge.isBlocked) return 'Blocked';
  if (gauge.serviceProviderId) return 'In Service';
  const nextCalibrationDate = new Date(gauge.nextCalibrationDate);
  const daysUntilDue = differenceInDays(nextCalibrationDate, new Date());
  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue <= 30) return 'Due Soon';
  return 'OK';
};

const enrichGauge = (gauge: Gauge): Gauge => {
    const calibrationFrequency = FREQUENCY_OPTIONS[gauge.calibrationFrequency as FrequencyOption];
    const lastCalibrationDate = new Date(gauge.lastCalibrationDate);
    const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: calibrationFrequency });
    
    const enriched = {
        ...gauge,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        responsible: _getPersonById(gauge.responsibleId as any as string)!,
        calibratingCorporation: gauge.calibrationType === 'External' ? _getCorporationById(gauge.calibratingCorporationId as any as string) : undefined,
        serviceProvider: gauge.serviceProviderId ? _getCorporationById(gauge.serviceProviderId) : undefined,
        calibrationHistory: getCalibrationHistory(gauge.id),
        serviceContract: gauge.serviceContractId ? _getServiceContractById(gauge.serviceContractId) : undefined,
        replacementGauge: (gauge.replacementGaugeId && gauge.replacementGaugeId !== 'provider-replacement') ? _getGaugeById(gauge.replacementGaugeId) : undefined,
    };
    
    enriched.status = getGaugeStatus(enriched);
    return enriched;
};


// --- INITIALIZATION ---
function initializeData() {
    people = Object.entries(peopleData).map(([id, person]) => ({ id, ...(person as any) }));
    corporations = Object.entries(corporationsData).map(([id, corp]) => ({ id, ...(corp as any) }));
    
    gauges = Object.entries(gaugesData).map(([id, gauge]) => ({
      id,
      ...gauge,
      responsibleId: (gauge as any).responsibleId,
      calibratingCorporationId: (gauge as any).calibratingCorporationId,
    } as unknown as Gauge));

    serviceContracts = Object.entries(contractsData).map(([id, contract]) => ({
        id, 
        ...(contract as any),
    }));
}
initializeData();


// --- GAUGE FUNCTIONS ---
function _getGaugeById(id: string): Gauge | undefined {
  return gauges.find((g) => g.id === id);
}

export async function getAllGauges(): Promise<Gauge[]> {
  return gauges.map(enrichGauge);
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  const gauge = gauges.find((g) => g.id === id);
  return gauge ? enrichGauge(gauge) : undefined;
}

export async function addGauge(gaugeData: GaugeFormData) {
  const newGauge: Gauge = {
    id: `gauge-${gauges.length + 1}`,
    ...gaugeData,
    isBlocked: false,
    notificationsSent: 0,
    calibrationHistory: [],
    lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString(),
  } as unknown as Gauge;

  gauges.push(newGauge);
  createLogEntry({ user: 'Admin', action: 'Create Gauge', details: `Created gauge ${newGauge.name}` });
}

export async function updateGauge(id: string, gaugeData: GaugeFormData) {
  const gaugeIndex = gauges.findIndex((g) => g.id === id);
  if (gaugeIndex !== -1) {
    gauges[gaugeIndex] = { 
        ...gauges[gaugeIndex], 
        ...gaugeData,
        lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString(),
     } as Gauge;
    createLogEntry({ user: 'Admin', action: 'Update Gauge', details: `Updated gauge ${gaugeData.name}` });
  }
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
  const initialLength = gauges.length;
  gauges = gauges.filter((g) => g.id !== id);
  if(gauges.length < initialLength) {
    createLogEntry({ user: 'Admin', action: 'Delete Gauge', details: `Deleted gauge ID ${id}` });
    return { success: true };
  }
  return { success: false };
}

export async function markNotificationSent(id: string) {
  const gauge = _getGaugeById(id);
  if (gauge) {
    gauge.notificationsSent += 1;
  }
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string) {
    const gauge = _getGaugeById(id);
    if(gauge) {
        gauge.isBlocked = isBlocked;
        gauge.blockReason = isBlocked ? reason : undefined;
        return { success: true, newStatus: getGaugeStatus(enrichGauge(gauge)) };
    }
    return { success: false };
}


// --- SERVICE & REPLACEMENT ---
export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const gauge = _getGaugeById(gaugeId);
    if(gauge) {
        Object.assign(gauge, serviceData);
    }
}

export async function returnGaugeFromService(gaugeId: string) {
    const gauge = _getGaugeById(gaugeId);
    if(gauge) {
        gauge.serviceProviderId = undefined;
        gauge.serviceProvider = undefined;
        gauge.sentForServiceDate = undefined;
        gauge.expectedReturnDate = undefined;
        gauge.replacementGaugeId = undefined;
        gauge.replacementGauge = undefined;
        gauge.serviceNotes = undefined;
    }
}


// --- CALIBRATION RECORD FUNCTIONS ---
function getCalibrationHistory(gaugeId: string): CalibrationRecord[] {
  const history = (historyData as any)[gaugeId];
  if (!history) return [];
  return Object.entries(history).map(([id, record]) => ({
    id,
    ...(record as any),
  }));
}

export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData) {
  const gauge = _getGaugeById(gaugeId);
  if (gauge) {
    const enrichedGauge = enrichGauge(gauge);
    const newRecord: CalibrationRecord = {
      id: `cal-${enrichedGauge.calibrationHistory.length + 1}`,
      ...recordData,
      date: recordData.date.toISOString(),
    };
    (historyData as any)[gaugeId] = {
        ...(historyData as any)[gaugeId],
        [newRecord.id]: { ...recordData, date: recordData.date.toISOString() }
    }
    
    gauge.lastCalibrationDate = newRecord.date;
    gauge.notificationsSent = 0;
    createLogEntry({ user: 'Admin', action: 'Add Calibration Record', details: `Added record for gauge ${gauge.name}` });
  }
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData) {
  const gauge = _getGaugeById(gaugeId);
  if (gauge) {
    if((historyData as any)[gaugeId] && (historyData as any)[gaugeId][recordId]) {
        (historyData as any)[gaugeId][recordId] = {
            ... (historyData as any)[gaugeId][recordId],
            ...recordData,
            date: recordData.date.toISOString(),
        }
    }

    const history = getCalibrationHistory(gaugeId);
    history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    gauge.lastCalibrationDate = history[0].date;
  }
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string) {
   const gauge = _getGaugeById(gaugeId);
    if (gauge && (historyData as any)[gaugeId] && (historyData as any)[gaugeId][recordId]) {
        delete (historyData as any)[gaugeId][recordId];
        
        const history = getCalibrationHistory(gaugeId);
        history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if(history.length > 0) {
            gauge.lastCalibrationDate = history[0].date;
        }
    }
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) return;
    const record = gauge.calibrationHistory.find(r => r.id === recordId);
    if (!record) return;
    return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
function _getCorporationById(id: string): Corporation | undefined {
  return corporations.find((c) => c.id === id);
}

export async function getAllCorporations(): Promise<Corporation[]> {
  return corporations;
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  return corporations.find((c) => c.id === id);
}

export async function addCorporation(data: CorporationFormData) {
    const newCorporation: Corporation = {
        id: `corp-${corporations.length + 1}`,
        ...data
    };
    corporations.push(newCorporation);
}

export async function updateCorporation(id: string, data: CorporationFormData) {
    const index = corporations.findIndex(c => c.id === id);
    if (index !== -1) {
        corporations[index] = { ...corporations[index], ...data };
    }
}

export async function deleteCorporation(id: string) {
    corporations = corporations.filter(c => c.id !== id);
    // Un-assign from gauges
    gauges.forEach(g => {
        if(g.calibratingCorporationId === id) {
            g.calibrationType = 'Internal';
            g.calibratingCorporationId = undefined;
        }
    });
}


// --- PEOPLE FUNCTIONS ---
function _getPersonById(id: string): Person | undefined {
  return people.find((p) => p.id === id);
}

export async function getAllPeople(): Promise<Person[]> {
  return people;
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  return people.find((p) => p.id === id);
}

export async function addPerson(data: PersonFormData) {
    const newPerson: Person = {
        id: `person-${people.length + 1}`,
        ...data
    };
    people.push(newPerson);
}

export async function updatePerson(id: string, data: PersonFormData) {
    const index = people.findIndex(p => p.id === id);
    if (index !== -1) {
        people[index] = { ...people[index], ...data };
    }
}

export async function deletePerson(id: string) {
    const isResponsible = gauges.some(g => g.responsibleId === id);
    if (isResponsible) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    people = people.filter(p => p.id !== id);
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    // In a real app, this would come from a persistent store
    return [];
}


// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
  return rolePermissions;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]) {
    rolePermissions[role] = perms;
    return { success: true };
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
  return companyInfo;
}

export async function updateCompanyInfo(data: CompanyInfo) {
    companyInfo = { ...companyInfo, ...data };
    return { success: true };
}

// --- SERVICE CONTRACTS ---

function _getServiceContractById(id: string): ServiceContract | undefined {
    return serviceContracts.find(c => c.id === id);
}

const enrichServiceContract = (contract: ServiceContract): ServiceContract => {
    return {
        ...contract,
        serviceProvider: _getCorporationById(contract.serviceProviderId)!,
        gauges: contract.gaugeIds.map(gid => _getGaugeById(gid)).filter(Boolean) as any,
    }
}

export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    return serviceContracts.map(enrichServiceContract);
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const contract = serviceContracts.find(c => c.id === id);
    return contract ? enrichServiceContract(contract) : undefined;
}

export async function addServiceContract(data: ServiceContractFormData) {
    const newContract: ServiceContract = {
        id: `contract-${serviceContracts.length + 1}`,
        ...data,
        startDate: data.startDate.toISOString(),
        endDate: data.endDate?.toISOString(),
        // These will be enriched on retrieval
        serviceProvider: undefined as any,
        gauges: [],
    }
    serviceContracts.push(newContract);
    // Link to gauges
    data.gaugeIds.forEach(gid => {
        const gauge = _getGaugeById(gid);
        if(gauge) gauge.serviceContractId = newContract.id;
    });
}

export async function updateServiceContract(id: string, data: ServiceContractFormData): Promise<{ success: boolean; affectedGaugeIds: string[] }> {
    const index = serviceContracts.findIndex(c => c.id === id);
    if (index !== -1) {
        const oldGaugeIds = serviceContracts[index].gaugeIds;
        const newGaugeIds = data.gaugeIds;
        const affectedGaugeIds = [...new Set([...oldGaugeIds, ...newGaugeIds])];

        serviceContracts[index] = {
            ...serviceContracts[index],
            ...data,
            startDate: data.startDate.toISOString(),
            endDate: data.endDate?.toISOString(),
        }
        
        // Update links on gauges
        affectedGaugeIds.forEach(gid => {
            const gauge = _getGaugeById(gid);
            if (gauge) {
                if (newGaugeIds.includes(gid)) {
                    gauge.serviceContractId = id;
                } else if (gauge.serviceContractId === id) {
                    gauge.serviceContractId = undefined;
                }
            }
        });

        return { success: true, affectedGaugeIds };
    }
    return { success: false, affectedGaugeIds: [] };
}


export async function deleteServiceContract(id: string) {
    const contract = _getServiceContractById(id);
    if (contract) {
        // Unlink from gauges
        contract.gaugeIds.forEach(gid => {
            const gauge = _getGaugeById(gid);
            if(gauge && gauge.serviceContractId === id) {
                gauge.serviceContractId = undefined;
            }
        });
        serviceContracts = serviceContracts.filter(c => c.id !== id);
    }
}

    