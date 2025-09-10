
'use server';

import { add, differenceInDays } from 'date-fns';
import {
  Gauge,
  GaugeStatus,
  GaugeFormData,
  CalibrationRecord,
  CalibrationRecordFormData,
  Person,
  Corporation,
  CorporationFormData,
  PersonFormData,
  FrequencyOption,
  UserRole,
  RolePermissions,
  Permission,
  LogEntry,
  ServiceFormData,
  ServiceContract,
  ServiceContractFormData,
} from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';
import { createLogEntry } from './logging';

// In-memory data stores
let gaugesData = require('../../../seed-data/gauges.json');
let peopleData = require('../../../seed-data/people.json');
let corporationsData = require('../../../seed-data/corporations.json');
let historyData = require('../../../seed-data/gauge-history.json');
let serviceContractsData = require('../../../seed-data/serviceContracts.json');
let logsData: LogEntry[] = [];
let rolePermissionsData: RolePermissions = {
  Admin: [...PERMISSIONS],
  User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges', 'canManageContracts'],
  Contact: [],
};


// --- HELPERS ---

const calculateCalibrationDetails = (
  lastCalibrationDate: Date,
  calibrationFrequency: number,
  isBlocked: boolean,
  serviceProviderId?: string
): { nextCalibrationDate: string; status: GaugeStatus } => {
  const nextCalibrationDate = add(lastCalibrationDate, { days: calibrationFrequency });
  
  if (serviceProviderId) {
    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'In Service' };
  }

  if (isBlocked) {
    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'Blocked' };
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
};


async function joinGaugeData(gaugeId: string, gaugeData: any): Promise<Gauge> {
  const responsible = peopleData[gaugeData.responsibleId] ? { id: gaugeData.responsibleId, ...peopleData[gaugeData.responsibleId] } : null;
  const calibratingCorporation = corporationsData[gaugeData.calibratingCorporationId] ? { id: gaugeData.calibratingCorporationId, ...corporationsData[gaugeData.calibratingCorporationId] } : undefined;
  const serviceProvider = corporationsData[gaugeData.serviceProviderId] ? { id: gaugeData.serviceProviderId, ...corporationsData[gaugeData.serviceProviderId] } : undefined;
  
  const historyRecords = historyData[gaugeId] ? Object.keys(historyData[gaugeId]).map(key => ({
    id: key,
    ...historyData[gaugeId][key]
  })) : [];
  
  historyRecords.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const { nextCalibrationDate, status } = calculateCalibrationDetails(
    new Date(gaugeData.lastCalibrationDate),
    FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption],
    gaugeData.isBlocked,
    gaugeData.serviceProviderId
  );
  
  let replacementGauge: Gauge | undefined = undefined;
  if(gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement') {
    const replacementGaugeData = gaugesData[gaugeData.replacementGaugeId];
    if (replacementGaugeData) {
      replacementGauge = await joinGaugeData(gaugeData.replacementGaugeId, replacementGaugeData);
    }
  }

  let serviceContract: ServiceContract | undefined = undefined;
  if(gaugeData.serviceContractId) {
    const contractData = serviceContractsData[gaugeData.serviceContractId];
    if(contractData) {
      const provider = corporationsData[contractData.serviceProviderId];
      serviceContract = {
        id: gaugeData.serviceContractId,
        ...contractData,
        serviceProvider: {id: contractData.serviceProviderId, ...provider}
      } as ServiceContract;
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
    calibrationHistory: historyRecords,
    replacementGauge,
    serviceContract
  } as Gauge;
}

// --- GAUGE FUNCTIONS ---
export async function getAllGauges(): Promise<Gauge[]> {
  const allGauges = await Promise.all(Object.keys(gaugesData).map(id => joinGaugeData(id, gaugesData[id])));
  return allGauges;
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  const gaugeData = gaugesData[id];
  if (!gaugeData) {
    return undefined;
  }
  return joinGaugeData(id, gaugeData);
}

export async function addGauge(gaugeData: GaugeFormData): Promise<{id: string}> {
  const newId = `gauge-${Date.now()}`;
  gaugesData[newId] = { ...gaugeData, lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString(), isBlocked: false, notificationsSent: 0 };
  
  const historyId = `calibrationHistory-${Date.now()}`;
  if (!historyData[newId]) {
    historyData[newId] = {};
  }
  historyData[newId][historyId] = {
    date: gaugeData.lastCalibrationDate.toISOString(),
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
  if (gaugesData[id]) {
    gaugesData[id] = { ...gaugesData[id], ...gaugeData, lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString() };
    return { success: true };
  }
  return { success: false };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
  if (gaugesData[id]) {
    delete gaugesData[id];
    if(historyData[id]){
      delete historyData[id];
    }
    return { success: true };
  }
  return { success: false };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
  if (gaugesData[id]) {
    gaugesData[id].notificationsSent = (gaugesData[id].notificationsSent || 0) + 1;
    return { success: true };
  }
  return { success: false };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
  if (gaugesData[id]) {
    gaugesData[id].isBlocked = isBlocked;
    gaugesData[id].blockReason = reason;
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
  }
  return { success: false };
}

export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
  if (gaugesData[gaugeId]) {
    gaugesData[gaugeId] = {
      ...gaugesData[gaugeId],
      serviceProviderId: serviceData.serviceProviderId,
      sentForServiceDate: serviceData.sentForServiceDate.toISOString(),
      expectedReturnDate: serviceData.expectedReturnDate?.toISOString(),
      replacementGaugeId: serviceData.replacementGaugeId,
      serviceNotes: serviceData.serviceNotes,
    };
    return { success: true };
  }
  return { success: false, message: "Gauge not found."};
}

export async function returnGaugeFromService(gaugeId: string) {
  if (gaugesData[gaugeId]) {
      gaugesData[gaugeId].serviceProviderId = undefined;
      gaugesData[gaugeId].sentForServiceDate = undefined;
      gaugesData[gaugeId].expectedReturnDate = undefined;
      gaugesData[gaugeId].replacementGaugeId = undefined;
      gaugesData[gaugeId].serviceNotes = undefined;
      return { success: true };
  }
  return { success: false, message: "Gauge not found."};
}


// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{id: string}> {
  if (!gaugesData[gaugeId]) {
    throw new Error('Gauge not found');
  }
  const newRecordId = `calibrationHistory-${Date.now()}`;
  if (!historyData[gaugeId]) {
    historyData[gaugeId] = {};
  }
  historyData[gaugeId][newRecordId] = { ...recordData, date: recordData.date.toISOString() };
  gaugesData[gaugeId].lastCalibrationDate = recordData.date.toISOString();
  gaugesData[gaugeId].notificationsSent = 0;

  return { id: newRecordId };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
  if (historyData[gaugeId] && historyData[gaugeId][recordId]) {
    historyData[gaugeId][recordId] = { ...recordData, date: recordData.date.toISOString() };

    const records = Object.values(historyData[gaugeId]).map(r => ({...r, date: new Date(r.date)}));
    records.sort((a,b) => b.date.getTime() - a.date.getTime());
    
    if (records.length > 0) {
      gaugesData[gaugeId].lastCalibrationDate = records[0].date.toISOString();
    }
    
    return { success: true };
  }
  return { success: false };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
  if (historyData[gaugeId] && historyData[gaugeId][recordId]) {
    delete historyData[gaugeId][recordId];
    
    const records = Object.values(historyData[gaugeId]).map(r => ({...r, date: new Date(r.date)}));
    records.sort((a,b) => b.date.getTime() - a.date.getTime());

    const newLastDate = records.length > 0 ? records[0].date : new Date('1970-01-01');
    gaugesData[gaugeId].lastCalibrationDate = newLastDate.toISOString();
    
    return { success: true };
  }
  return { success: false };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  const record = gauge?.calibrationHistory.find(r => r.id === recordId);
  if (!gauge || !record) return undefined;
  return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
  return Object.keys(corporationsData).map(id => ({ id, ...corporationsData[id] }));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  if (corporationsData[id]) {
    return { id, ...corporationsData[id] };
  }
  return undefined;
}

export async function addCorporation(corporationData: CorporationFormData): Promise<{id: string}> {
  const newId = `corp-${Date.now()}`;
  corporationsData[newId] = corporationData;
  return {id: newId};
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<{ success: boolean }> {
  if (corporationsData[id]) {
    corporationsData[id] = corporationData;
    return { success: true };
  }
  return { success: false };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  if (corporationsData[id]) {
    delete corporationsData[id];
    return { success: true };
  }
  return { success: false };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
  return Object.keys(peopleData).map(id => ({ id, ...peopleData[id] }));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  if (peopleData[id]) {
    return { id, ...peopleData[id] };
  }
  return undefined;
}

export async function addPerson(personData: PersonFormData): Promise<{id: string}> {
  const newId = `person-${Date.now()}`;
  peopleData[newId] = personData;
  return {id: newId};
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<{ success: boolean }> {
  if (peopleData[id]) {
    peopleData[id] = personData;
    return { success: true };
  }
  return { success: false };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
  if (Object.values(gaugesData).some((g: any) => g.responsibleId === id)) {
    throw new Error('Cannot delete a person who is currently responsible for a gauge.');
  }
  if (peopleData[id]) {
    delete peopleData[id];
    return { success: true };
  }
  return { success: false };
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
  return logsData.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{id: string}> {
  const newId = `log-${Date.now()}`;
  const newLog = {
    id: newId,
    ...data,
    timestamp: new Date().toISOString()
  };
  logsData.push(newLog);
  return { id: newId };
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
  return rolePermissionsData;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
  rolePermissionsData[role] = perms;
  return { success: true };
}

// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const contracts = Object.keys(serviceContractsData).map(id => {
        const contract = serviceContractsData[id];
        const provider = corporationsData[contract.serviceProviderId];
        const associatedGauges = Object.keys(gaugesData).filter(gaugeId => gaugesData[gaugeId].serviceContractId === id).map(gaugeId => ({id: gaugeId, ...gaugesData[gaugeId]}));
        return {
            id,
            ...contract,
            serviceProvider: {id: contract.serviceProviderId, ...provider},
            gauges: associatedGauges
        }
    });
    return contracts as ServiceContract[];
}


export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
  const contract = serviceContractsData[id];
  if (!contract) return undefined;
  
  const provider = corporationsData[contract.serviceProviderId];
  const associatedGauges = Object.keys(gaugesData).filter(gaugeId => gaugesData[gaugeId].serviceContractId === id).map(gaugeId => ({id: gaugeId, ...gaugesData[gaugeId]}));

  return {
      id,
      ...contract,
      serviceProvider: {id: contract.serviceProviderId, ...provider},
      gauges: associatedGauges
  } as ServiceContract
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<{id: string}> {
  const newId = `contract-${Date.now()}`;
  const newContract = {
      ...contractData,
      startDate: contractData.startDate.toISOString(),
      endDate: contractData.endDate?.toISOString()
  };
  serviceContractsData[newId] = newContract;

  contractData.gaugeIds.forEach(gaugeId => {
      if(gaugesData[gaugeId]) {
          gaugesData[gaugeId].serviceContractId = newId;
      }
  });

  return { id: newId };
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    if(!serviceContractsData[id]) return { success: false, affectedGaugeIds: [] };

    const oldGaugeIds = Object.keys(gaugesData).filter(gId => gaugesData[gId].serviceContractId === id);

    const updatedContract = {
        ...contractData,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate?.toISOString(),
    };
    serviceContractsData[id] = updatedContract;

    const newGaugeIds = contractData.gaugeIds;
    const allAffectedIds = new Set([...oldGaugeIds, ...newGaugeIds]);

    // Unlink old gauges no longer in contract
    oldGaugeIds.forEach(gaugeId => {
        if (!newGaugeIds.includes(gaugeId)) {
            gaugesData[gaugeId].serviceContractId = undefined;
        }
    });

    // Link new gauges
    newGaugeIds.forEach(gaugeId => {
        if (gaugesData[gaugeId]) {
            gaugesData[gaugeId].serviceContractId = id;
        }
    });
    
    return { success: true, affectedGaugeIds: Array.from(allAffectedIds) };
}


export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    if (serviceContractsData[id]) {
        Object.keys(gaugesData).forEach(gaugeId => {
            if(gaugesData[gaugeId].serviceContractId === id) {
                gaugesData[gaugeId].serviceContractId = undefined;
            }
        });
        delete serviceContractsData[id];
        return { success: true };
    }
    return { success: false };
}


// --- DANGER ZONE ---
export async function resetData() {
  gaugesData = require('../../../seed-data/gauges.json');
  peopleData = require('../../../seed-data/people.json');
  corporationsData = require('../../../seed-data/corporations.json');
  historyData = require('../../../seed-data/gauge-history.json');
  serviceContractsData = require('../../../seed-data/serviceContracts.json');
  logsData = [];
  rolePermissionsData = {
    Admin: [...PERMISSIONS],
    User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges', 'canManageContracts'],
    Contact: [],
  };
  return { success: true };
}
