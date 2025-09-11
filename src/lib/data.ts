
'use server';

import {
  add,
  differenceInDays,
  set,
  parseISO,
  isSameDay,
  isSameMonth,
  isToday,
} from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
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
} from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';
import gaugesData from '../../seed-data/gauges.json';
import peopleData from '../../seed-data/people.json';
import corporationsData from '../../seed-data/corporations.json';
import historyData from '../../seed-data/gauge-history.json';
import contractsData from '../../seed-data/serviceContracts.json';

// --- In-memory data store ---
let gauges: { [key: string]: any } = JSON.parse(JSON.stringify(gaugesData));
let people: { [key: string]: any } = JSON.parse(JSON.stringify(peopleData));
let corporations: { [key: string]: any } = JSON.parse(
  JSON.stringify(corporationsData)
);
let calibrationHistories: { [key: string]: { [key: string]: any } } =
  JSON.parse(JSON.stringify(historyData));
let serviceContracts: { [key: string]: any } = JSON.parse(JSON.stringify(contractsData));

let logs: LogEntry[] = [];

let companyInfo: CompanyInfo = {
  name: 'ACME Corporation',
  address: '123 Main St',
  city: 'Anytown, USA 12345',
  logoUrl: 'https://placehold.co/200x50?text=ACME+Corp'
}

let rolePermissions: RolePermissions = {
  Admin: [...PERMISSIONS],
  User: [
    'canCreateEditGauges',
    'canAddCalibrationRecords',
    'canBlockGauges',
  ],
  Contact: [],
};


// --- Helper Functions ---
function calculateCalibrationDetails(
  gaugeId: string,
  lastCalibrationDate: string,
  calibrationFrequency: number
): { nextCalibrationDate: string; status: GaugeStatus } {
  const gauge = gauges[gaugeId];
  const nextCalibrationDate = add(new Date(lastCalibrationDate), { days: calibrationFrequency });
  
  if (gauge.isBlocked) {
    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'Blocked' };
  }
  
  if (gauge.serviceProviderId) {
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
};


function joinGaugeData(gaugeId: string, gaugeData: any, isRecursiveCall: boolean = false): Gauge {
  const responsible = people[gaugeData.responsibleId]
    ? { id: gaugeData.responsibleId, ...people[gaugeData.responsibleId] }
    : null;
  const calibratingCorporation = corporations[gaugeData.calibratingCorporationId]
    ? { id: gaugeData.calibratingCorporationId, ...corporations[gaugeData.calibratingCorporationId] }
    : undefined;

  const history = calibrationHistories[gaugeId]
    ? Object.entries(calibrationHistories[gaugeId]).map(([id, record]) => ({
        id,
        gaugeId,
        ...record,
      }))
    : [];

  history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  const { nextCalibrationDate, status } = calculateCalibrationDetails(
    gaugeId,
    gaugeData.lastCalibrationDate,
    FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption]
  );
  
  const serviceContract = serviceContracts[gaugeData.serviceContractId];

  let replacementGauge = undefined;
  const replacementGaugeId = gaugeData.replacementGaugeId;
  if(replacementGaugeId && replacementGaugeId !== 'provider-replacement' && !isRecursiveCall) {
    replacementGauge = getGaugeById(replacementGaugeId, true);
  } else if (replacementGaugeId && replacementGaugeId !== 'provider-replacement' && isRecursiveCall) {
      const g = gauges[replacementGaugeId];
      if (g) {
          replacementGauge = {
            id: replacementGaugeId,
            name: g.name,
            itemNumber: g.itemNumber,
          } as Gauge
      }
  }


  return {
    id: gaugeId,
    ...gaugeData,
    nextCalibrationDate,
    status,
    responsible,
    calibratingCorporation,
    calibrationHistory: history,
    serviceProvider: corporations[gaugeData.serviceProviderId],
    replacementGauge,
    serviceContract: serviceContract ? {
        ...serviceContract,
        id: gaugeData.serviceContractId,
        serviceProvider: corporations[serviceContract.serviceProviderId]
    } : undefined
  };
}

// --- Gauge Functions ---
export async function getAllGauges(): Promise<Gauge[]> {
  return Object.entries(gauges).map(([id, gauge]) => joinGaugeData(id, gauge));
}

export async function getGaugeById(id: string, isRecursiveCall: boolean = false): Promise<Gauge | undefined> {
  const gaugeData = gauges[id];
  if (!gaugeData) {
    return undefined;
  }
  return joinGaugeData(id, gaugeData, isRecursiveCall);
}

export async function addGauge(gaugeData: GaugeFormData): Promise<{id: string}> {
  const id = `gauge-${uuidv4()}`;
  gauges[id] = gaugeData;
  calibrationHistories[id] = {};
  calibrationHistories[id][`history-${uuidv4()}`] = {
    date: gaugeData.lastCalibrationDate,
    technician: 'System',
    notes: 'Initial record created with gauge.',
    asFound: 0,
    asLeft: 0,
    isOOT: false,
    type: 'Internal'
  }
  return { id };
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<{ success: boolean }> {
  if (gauges[id]) {
    gauges[id] = { ...gauges[id], ...gaugeData };
    return { success: true };
  }
  return { success: false };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
  if (gauges[id]) {
    delete gauges[id];
    if (calibrationHistories[id]) {
      delete calibrationHistories[id];
    }
    return { success: true };
  }
  return { success: false };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
  if (gauges[id]) {
    gauges[id].notificationsSent = (gauges[id].notificationsSent || 0) + 1;
    return { success: true };
  }
  return { success: false };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    if (gauges[id]) {
        gauges[id].isBlocked = isBlocked;
        gauges[id].blockReason = isBlocked ? reason : undefined;
        const gauge = await getGaugeById(id);
        return { success: true, newStatus: gauge?.status };
    }
    return { success: false };
}

export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): Promise<{ success: true }> {
    if (gauges[gaugeId]) {
        gauges[gaugeId] = {
            ...gauges[gaugeId],
            ...serviceData,
        };
    }
    return { success: true };
}


export async function returnGaugeFromService(gaugeId: string): Promise<{ success: true }> {
    if (gauges[gaugeId]) {
        gauges[gaugeId].serviceProviderId = null;
        gauges[gaugeId].sentForServiceDate = null;
        gauges[gaugeId].expectedReturnDate = null;
        gauges[gaugeId].replacementGaugeId = null;
        gauges[gaugeId].serviceNotes = null;
    }
    return { success: true };
}

// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{id: string}> {
  const recordId = `history-${uuidv4()}`;
  if (!calibrationHistories[gaugeId]) {
    calibrationHistories[gaugeId] = {};
  }
  calibrationHistories[gaugeId][recordId] = recordData;

  // Update last calibration date on the gauge
  const existingRecords = Object.values(calibrationHistories[gaugeId]).map(r => ({ ...r, date: new Date(r.date) }));
  existingRecords.push({ ...recordData, date: new Date(recordData.date) });
  existingRecords.sort((a,b) => b.date.getTime() - a.date.getTime());
  
  if (gauges[gaugeId]) {
    gauges[gaugeId].lastCalibrationDate = existingRecords[0].date.toISOString();
    gauges[gaugeId].notificationsSent = 0; // Reset notifications
  }
  
  return {id: recordId};
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
  if (calibrationHistories[gaugeId] && calibrationHistories[gaugeId][recordId]) {
    calibrationHistories[gaugeId][recordId] = recordData;

    const allRecords = Object.values(calibrationHistories[gaugeId]).map(r => ({ ...r, date: new Date(r.date) }));
    allRecords.sort((a,b) => b.date.getTime() - a.date.getTime());
    if (gauges[gaugeId]) {
      gauges[gaugeId].lastCalibrationDate = allRecords[0].date.toISOString();
    }
    
    return { success: true };
  }
  return { success: false };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
  if (calibrationHistories[gaugeId] && calibrationHistories[gaugeId][recordId]) {
    delete calibrationHistories[gaugeId][recordId];
    
    const remainingRecords = Object.values(calibrationHistories[gaugeId]).map(r => ({ ...r, date: new Date(r.date) }));
    if (gauges[gaugeId]) {
      if(remainingRecords.length > 0) {
        remainingRecords.sort((a,b) => b.date.getTime() - a.date.getTime());
        gauges[gaugeId].lastCalibrationDate = remainingRecords[0].date.toISOString();
      } else {
        // No records left, create a new initial record.
        const newRecordId = `history-${uuidv4()}`;
        const newRecord = {
          date: new Date().toISOString(),
          technician: 'System',
          notes: 'Initial record created after all previous records were deleted.',
          asFound: 0,
          asLeft: 0,
          isOOT: false,
          type: 'Internal'
        };
        calibrationHistories[gaugeId][newRecordId] = newRecord;
        gauges[gaugeId].lastCalibrationDate = newRecord.date;
      }
    }
    return { success: true };
  }
  return { success: false };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  if (!gauge) return undefined;
  
  const record = gauge.calibrationHistory.find(r => r.id === recordId);
  if (!record) return undefined;

  return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
  return Object.entries(corporations).map(([id, corp]) => ({ id, ...corp }));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  const corp = corporations[id];
  return corp ? { id, ...corp } : undefined;
}

export async function addCorporation(corporationData: CorporationFormData): Promise<{id: string}> {
  const id = `corp-${uuidv4()}`;
  corporations[id] = corporationData;
  return { id };
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<{ success: boolean }> {
  if (corporations[id]) {
    corporations[id] = { ...corporations[id], ...corporationData };
    return { success: true };
  }
  return { success: false };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  if (corporations[id]) {
    delete corporations[id];
    // Also remove from any gauges that use it
    Object.keys(gauges).forEach(gaugeId => {
        if(gauges[gaugeId].calibratingCorporationId === id){
            gauges[gaugeId].calibratingCorporationId = undefined;
            gauges[gaugeId].calibrationType = 'Internal';
        }
    })
    return { success: true };
  }
  return { success: false };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
  return Object.entries(people).map(([id, person]) => ({ id, ...person }));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  const person = people[id];
  return person ? { id, ...person } : undefined;
}

export async function addPerson(personData: PersonFormData): Promise<{id: string}> {
  const id = `person-${uuidv4()}`;
  people[id] = personData;
  return {id};
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<{ success: boolean }> {
  if (people[id]) {
    people[id] = { ...people[id], ...personData };
    return { success: true };
  }
  return { success: false };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
    if(!people[id]) return { success: false };
    
    // Find a fallback person (first admin or first person)
    let fallbackId = Object.keys(people).find(pId => pId !== id && people[pId].role === 'Admin');
    if(!fallbackId) {
        fallbackId = Object.keys(people).find(pId => pId !== id);
    }

    if(fallbackId){
        // Reassign gauges
        Object.keys(gauges).forEach(gaugeId => {
            if(gauges[gaugeId].responsibleId === id){
                gauges[gaugeId].responsibleId = fallbackId;
            }
        });
    }

    delete people[id];
    return { success: true };
}


// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    return [...logs].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{id: string}> {
  const id = `log-${uuidv4()}`;
  const newLog = {
    id,
    ...data,
    timestamp: new Date().toISOString()
  };
  logs.unshift(newLog); // Add to the beginning
  if(logs.length > 100) logs.pop(); // Keep only last 100 logs
  return { id };
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    return rolePermissions;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
    rolePermissions[role] = perms;
    return { success: true };
}

export async function getCompanyInfo(): Promise<any> {
    return companyInfo;
}

export async function updateCompanyInfo(data: any): Promise<{ success: boolean }> {
    companyInfo = {...companyInfo, ...data};
    return { success: true };
}

// --- SERVICE CONTRACT FUNCTIONS ---

export async function getAllServiceContracts(): Promise<any[]> {
    return Object.entries(serviceContracts).map(([id, contract]) => ({
        id,
        ...contract,
        serviceProvider: corporations[contract.serviceProviderId],
        gauges: contract.gaugeIds.map((gaugeId: string) => {
          const g = gauges[gaugeId];
          if (!g) return null;
          // Return a minimal gauge object to prevent deep nesting issues
          return {
            id: gaugeId,
            name: g.name,
            itemNumber: g.itemNumber,
          };
        }).filter(Boolean),
    }));
}


export async function getServiceContractById(id: string): Promise<any | undefined> {
    const contract = serviceContracts[id];
    if(!contract) return undefined;
    return {
        id,
        ...contract,
        serviceProvider: corporations[contract.serviceProviderId],
         gauges: contract.gaugeIds.map((gaugeId: string) => {
          const g = gauges[gaugeId];
          if (!g) return null;
          return {
            id: gaugeId,
            name: g.name,
            itemNumber: g.itemNumber,
          };
        }).filter(Boolean),
    }
}

export async function addServiceContract(contractData: any): Promise<{id: string}> {
    const id = `contract-${uuidv4()}`;
    const { gaugeIds, ...rest } = contractData;
    serviceContracts[id] = { ...rest, gaugeIds };
    gaugeIds.forEach((gaugeId: string) => {
        if(gauges[gaugeId]) {
            gauges[gaugeId].serviceContractId = id;
        }
    })
    return { id };
}

export async function updateServiceContract(id: string, contractData: any): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    if (serviceContracts[id]) {
        const oldGaugeIds = serviceContracts[id].gaugeIds || [];
        const { gaugeIds: newGaugeIds, ...rest } = contractData;
        
        serviceContracts[id] = { ...serviceContracts[id], ...rest, gaugeIds: newGaugeIds };
        
        const affectedGaugeIds = new Set([...oldGaugeIds, ...newGaugeIds]);

        // Unlink old gauges
        oldGaugeIds.forEach((gaugeId: string) => {
            if(!newGaugeIds.includes(gaugeId) && gauges[gaugeId]){
                delete gauges[gaugeId].serviceContractId;
            }
        });

        // Link new gauges
        newGaugeIds.forEach((gaugeId: string) => {
            if(gauges[gaugeId]){
                gauges[gaugeId].serviceContractId = id;
            }
        });

        return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
    }
    return { success: false, affectedGaugeIds: [] };
}


export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    if (serviceContracts[id]) {
        const gaugeIds = serviceContracts[id].gaugeIds || [];
         gaugeIds.forEach((gaugeId: string) => {
            if(gauges[gaugeId]){
                delete gauges[gaugeId].serviceContractId;
            }
        });
        delete serviceContracts[id];
    }
    return { success: true };
}


// Utility to reset data to initial state for demo purposes
export async function resetAllData(): Promise<{ success: boolean }> {
  gauges = JSON.parse(JSON.stringify(gaugesData));
  people = JSON.parse(JSON.stringify(peopleData));
  corporations = JSON.parse(JSON.stringify(corporationsData));
  calibrationHistories = JSON.parse(JSON.stringify(historyData));
  serviceContracts = JSON.parse(JSON.stringify(contractsData));
  logs = [];
  rolePermissions = {
    Admin: [...PERMISSIONS],
    User: [
      'canCreateEditGauges',
      'canAddCalibrationRecords',
      'canBlockGauges',
    ],
    Contact: [],
  };
  return { success: true };
}
