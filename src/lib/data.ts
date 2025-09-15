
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
        responsible: getPersonById(gauge.responsible as any as string)!,
        calibratingCorporation: gauge.calibrationType === 'External' ? getCorporationById(gauge.calibratingCorporation as any as string) : undefined,
        serviceProvider: gauge.serviceProviderId ? getCorporationById(gauge.serviceProviderId) : undefined,
        calibrationHistory: getCalibrationHistory(gauge.id),
        serviceContract: gauge.serviceContractId ? getServiceContractById(gauge.serviceContractId) : undefined,
        replacementGauge: (gauge.replacementGaugeId && gauge.replacementGaugeId !== 'provider-replacement') ? _getGaugeById(gauge.replacementGaugeId) : undefined,
    };
    
    enriched.status = getGaugeStatus(enriched);
    return enriched;
};


// --- INITIALIZATION ---
function initializeData() {
    people = Object.entries(peopleData).map(([id, person]) => ({ id, ...(person as any) }));
    corporations = Object.entries(corporationsData).map(([id, corp]) => ({ id, ...(corp as any) }));
    
    // Initial load without enrichment to avoid loops
    gauges = Object.entries(gaugesData).map(([id, gauge]) => ({
      id,
      ...gauge,
      responsibleId: (gauge as any).responsibleId,
    } as unknown as Gauge));

    serviceContracts = Object.entries(contractsData).map(([id, contract]) => {
        const contractWithId = { id, ...(contract as any) };
        return {
            ...contractWithId,
            serviceProvider: getCorporationById(contractWithId.serviceProviderId)!,
            gauges: contractWithId.gaugeIds.map((gid: string) => _getGaugeById(gid)).filter(Boolean) as any,
        }
    });
    
    // Now that everything is loaded, we can enrich the gauges
    gauges = gauges.map(g => enrichGauge(g));
}
initializeData();


// --- GAUGE FUNCTIONS ---
function _getGaugeById(id: string): Gauge | undefined {
  return gauges.find((g) => g.id === id);
}

export function getAllGauges(): Gauge[] {
  return gauges.map(enrichGauge);
}

export function getGaugeById(id: string): Gauge | undefined {
  const gauge = gauges.find((g) => g.id === id);
  return gauge ? enrichGauge(gauge) : undefined;
}

export function addGauge(gaugeData: GaugeFormData) {
  const newGauge: Gauge = {
    id: `gauge-${gauges.length + 1}`,
    ...gaugeData,
    isBlocked: false,
    notificationsSent: 0,
    calibrationHistory: [],
  } as unknown as Gauge;

  gauges.push(newGauge);
  createLogEntry({ user: 'Admin', action: 'Create Gauge', details: `Created gauge ${newGauge.name}` });
}

export function updateGauge(id: string, gaugeData: GaugeFormData) {
  const gaugeIndex = gauges.findIndex((g) => g.id === id);
  if (gaugeIndex !== -1) {
    gauges[gaugeIndex] = { ...gauges[gaugeIndex], ...gaugeData } as Gauge;
    createLogEntry({ user: 'Admin', action: 'Update Gauge', details: `Updated gauge ${gaugeData.name}` });
  }
}

export function deleteGauge(id: string): { success: boolean } {
  const initialLength = gauges.length;
  gauges = gauges.filter((g) => g.id !== id);
  if(gauges.length < initialLength) {
    createLogEntry({ user: 'Admin', action: 'Delete Gauge', details: `Deleted gauge ID ${id}` });
    return { success: true };
  }
  return { success: false };
}

export function markNotificationSent(id: string) {
  const gauge = getGaugeById(id);
  if (gauge) {
    gauge.notificationsSent += 1;
  }
}

export function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string) {
    const gauge = getGaugeById(id);
    if(gauge) {
        gauge.isBlocked = isBlocked;
        gauge.blockReason = isBlocked ? reason : undefined;
        return { success: true, newStatus: getGaugeStatus(gauge) };
    }
    return { success: false };
}


// --- SERVICE & REPLACEMENT ---
export function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const gauge = getGaugeById(gaugeId);
    if(gauge) {
        Object.assign(gauge, serviceData);
    }
}

export function returnGaugeFromService(gaugeId: string) {
    const gauge = getGaugeById(gaugeId);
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

export function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData) {
  const gauge = getGaugeById(gaugeId);
  if (gauge) {
    const newRecord: CalibrationRecord = {
      id: `cal-${gauge.calibrationHistory.length + 1}`,
      ...recordData,
      date: recordData.date.toISOString(),
    };
    gauge.calibrationHistory.push(newRecord);
    gauge.lastCalibrationDate = newRecord.date;
    gauge.notificationsSent = 0;
    createLogEntry({ user: 'Admin', action: 'Add Calibration Record', details: `Added record for gauge ${gauge.name}` });
  }
}

export function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData) {
  const gauge = getGaugeById(gaugeId);
  if (gauge) {
    const recordIndex = gauge.calibrationHistory.findIndex(r => r.id === recordId);
    if (recordIndex !== -1) {
      gauge.calibrationHistory[recordIndex] = {
        ...gauge.calibrationHistory[recordIndex],
        ...recordData,
        date: recordData.date.toISOString(),
      } as CalibrationRecord;

      gauge.calibrationHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      gauge.lastCalibrationDate = gauge.calibrationHistory[0].date;
    }
  }
}

export function deleteCalibrationRecord(gaugeId: string, recordId: string) {
   const gauge = getGaugeById(gaugeId);
    if (gauge) {
        gauge.calibrationHistory = gauge.calibrationHistory.filter(r => r.id !== recordId);
        gauge.calibrationHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if(gauge.calibrationHistory.length > 0) {
            gauge.lastCalibrationDate = gauge.calibrationHistory[0].date;
        }
    }
}

export function getCalibrationRecordById(gaugeId: string, recordId: string): { gauge: Gauge, record: CalibrationRecord } | undefined {
    const gauge = getGaugeById(gaugeId);
    if (!gauge) return;
    const record = gauge.calibrationHistory.find(r => r.id === recordId);
    if (!record) return;
    return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export function getAllCorporations(): Corporation[] {
  return corporations;
}

export function getCorporationById(id: string): Corporation | undefined {
  return corporations.find((c) => c.id === id);
}

export function addCorporation(data: CorporationFormData) {
    const newCorporation: Corporation = {
        id: `corp-${corporations.length + 1}`,
        ...data
    };
    corporations.push(newCorporation);
}

export function updateCorporation(id: string, data: CorporationFormData) {
    const index = corporations.findIndex(c => c.id === id);
    if (index !== -1) {
        corporations[index] = { ...corporations[index], ...data };
    }
}

export function deleteCorporation(id: string) {
    corporations = corporations.filter(c => c.id !== id);
    // Un-assign from gauges
    gauges.forEach(g => {
        if(g.calibratingCorporation?.id === id) {
            g.calibrationType = 'Internal';
            g.calibratingCorporation = undefined;
        }
    });
}


// --- PEOPLE FUNCTIONS ---
export function getAllPeople(): Person[] {
  return people;
}

export function getPersonById(id: string): Person | undefined {
  return people.find((p) => p.id === id);
}

export function addPerson(data: PersonFormData) {
    const newPerson: Person = {
        id: `person-${people.length + 1}`,
        ...data
    };
    people.push(newPerson);
}

export function updatePerson(id: string, data: PersonFormData) {
    const index = people.findIndex(p => p.id === id);
    if (index !== -1) {
        people[index] = { ...people[index], ...data };
    }
}

export function deletePerson(id: string) {
    const isResponsible = gauges.some(g => g.responsible.id === id);
    if (isResponsible) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    people = people.filter(p => p.id !== id);
}


// --- LOGGING ---
export function getAllLogs(): LogEntry[] {
    // In a real app, this would come from a persistent store
    return [];
}


// --- SETTINGS & PERMISSIONS ---
export function getRolePermissions(): RolePermissions {
  return rolePermissions;
}

export function updateRolePermissions(role: UserRole, perms: Permission[]) {
    rolePermissions[role] = perms;
    return { success: true };
}

export function getCompanyInfo(): CompanyInfo {
  return companyInfo;
}

export function updateCompanyInfo(data: CompanyInfo) {
    companyInfo = { ...companyInfo, ...data };
    return { success: true };
}

// --- SERVICE CONTRACTS ---
export function getAllServiceContracts(): ServiceContract[] {
    return serviceContracts;
}

export function getServiceContractById(id: string): ServiceContract | undefined {
    return serviceContracts.find(c => c.id === id);
}

export function addServiceContract(data: ServiceContractFormData) {
    const newContract: ServiceContract = {
        id: `contract-${serviceContracts.length + 1}`,
        ...data,
        startDate: data.startDate.toISOString(),
        endDate: data.endDate?.toISOString(),
        serviceProvider: getCorporationById(data.serviceProviderId)!,
        gauges: data.gaugeIds.map(gid => getGaugeById(gid)).filter(Boolean) as any,
    }
    serviceContracts.push(newContract);
    // Link to gauges
    data.gaugeIds.forEach(gid => {
        const gauge = getGaugeById(gid);
        if(gauge) gauge.serviceContractId = newContract.id;
    });
}

export function updateServiceContract(id: string, data: ServiceContractFormData): { success: boolean; affectedGaugeIds: string[] } {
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
            serviceProvider: getCorporationById(data.serviceProviderId)!,
            gauges: data.gaugeIds.map(gid => getGaugeById(gid)).filter(Boolean) as any,
        }
        
        // Update links on gauges
        affectedGaugeIds.forEach(gid => {
            const gauge = getGaugeById(gid);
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


export function deleteServiceContract(id: string) {
    const contract = getServiceContractById(id);
    if (contract) {
        // Unlink from gauges
        contract.gaugeIds.forEach(gid => {
            const gauge = getGaugeById(gid);
            if(gauge && gauge.serviceContractId === id) {
                gauge.serviceContractId = undefined;
            }
        });
        serviceContracts = serviceContracts.filter(c => c.id !== id);
    }
}
