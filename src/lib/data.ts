
'use server';

import { add, sub, differenceInDays } from 'date-fns';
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
import { createLogEntry as createLogEntryFromLogging } from './logging';

// Mock Data
let gauges: Gauge[] = [];
let corporations: Corporation[] = [];
let people: Person[] = [];
let rolePermissions: RolePermissions = {};
let logs: LogEntry[] = [];
let serviceContracts: ServiceContract[] = [];

let nextGaugeId = 1;
let nextCorpId = 1;
let nextPersonId = 1;
let nextLogId = 1;
let nextContractId = 1;

const today = new Date();

const calculateCalibrationDetails = (
  lastCalibrationDate: Date,
  calibrationFrequency: number,
  isBlocked: boolean,
  isInService: boolean
): { nextCalibrationDate: Date; status: GaugeStatus } => {
  const nextCalibrationDate = add(lastCalibrationDate, { days: calibrationFrequency });

  if (isInService) {
    return { nextCalibrationDate, status: 'In Service' };
  }
  
  if (isBlocked) {
    return { nextCalibrationDate, status: 'Blocked' };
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

  return { nextCalibrationDate, status };
};


function joinGaugeData(gauge: Gauge): Gauge {
  const responsiblePerson = people.find((p) => p.id === (gauge as any).responsibleId);
  const calibratingCorp = corporations.find((c) => c.id === (gauge as any).calibratingCorporationId);
  const serviceProvider = corporations.find((c) => c.id === (gauge as any).serviceProviderId);
  const contract = serviceContracts.find((c) => c.id === (gauge as any).serviceContractId);
  const replacementGauge = gauges.find(g => g.id === gauge.replacementGaugeId);

  const { nextCalibrationDate, status } = calculateCalibrationDetails(
    new Date(gauge.lastCalibrationDate),
    FREQUENCY_OPTIONS[gauge.calibrationFrequency],
    gauge.isBlocked,
    !!gauge.serviceProvider
  );
  
  const enrichedContract = contract ? { ...contract, serviceProvider: corporations.find(c => c.id === (contract as any).serviceProviderId)! } : undefined;

  return {
    ...gauge,
    responsible: responsiblePerson!,
    calibratingCorporation: calibratingCorp,
    serviceProvider: serviceProvider,
    serviceContract: enrichedContract,
    replacementGauge: replacementGauge,
    nextCalibrationDate: nextCalibrationDate.toISOString(),
    status,
  };
}

function joinContractData(contract: ServiceContract): ServiceContract {
    const serviceProvider = corporations.find(c => c.id === (contract as any).serviceProviderId)!;
    const contractGauges = gauges.filter(g => (g as any).serviceContractId === contract.id);

    return {
        ...contract,
        serviceProvider,
        gauges: contractGauges,
    };
}


// --- GAUGE FUNCTIONS ---
export async function getAllGauges(): Promise<Gauge[]> {
  return Promise.resolve(gauges.map(joinGaugeData));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  const gauge = gauges.find((g) => g.id === id);
  return Promise.resolve(gauge ? joinGaugeData(gauge) : undefined);
}

export async function addGauge(gaugeData: GaugeFormData): Promise<Gauge> {
  const newGauge: any = {
    id: `gauge-${nextGaugeId++}`,
    ...gaugeData,
    lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString(),
    calibrationHistory: [],
    isBlocked: false,
    notificationsSent: 0,
  };
  
  newGauge.responsibleId = gaugeData.responsibleId;
  newGauge.calibratingCorporationId = gaugeData.calibratingCorporationId;
  
  gauges.push(newGauge);

  // Add initial calibration record
  addCalibrationRecord(newGauge.id, {
    date: new Date(newGauge.lastCalibrationDate),
    technician: 'System',
    notes: 'Initial record created with gauge.',
    asFound: 0,
    asLeft: 0,
    isOOT: false,
    type: 'Internal',
  });

  return Promise.resolve(joinGaugeData(newGauge));
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<Gauge> {
  const gaugeIndex = gauges.findIndex((g) => g.id === id);
  if (gaugeIndex === -1) throw new Error('Gauge not found');
  
  const updatedGauge: any = {
    ...gauges[gaugeIndex],
    ...gaugeData,
    lastCalibrationDate: gaugeData.lastCalibrationDate.toISOString(),
    responsibleId: gaugeData.responsibleId,
    calibratingCorporationId: gaugeData.calibratingCorporationId,
  };

  gauges[gaugeIndex] = updatedGauge;
  return Promise.resolve(joinGaugeData(updatedGauge));
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
  const gaugeIndex = gauges.findIndex((g) => g.id === id);
  if (gaugeIndex === -1) throw new Error('Gauge not found');
  gauges.splice(gaugeIndex, 1);
  return Promise.resolve({ success: true });
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    const gauge = gauges.find(g => g.id === id);
    if(gauge) {
        gauge.notificationsSent++;
        return Promise.resolve({ success: true });
    }
    return Promise.resolve({ success: false });
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    const gauge = gauges.find(g => g.id === id);
    if(gauge) {
        gauge.isBlocked = isBlocked;
        gauge.blockReason = reason;
        const { status } = calculateCalibrationDetails(
            new Date(gauge.lastCalibrationDate),
            FREQUENCY_OPTIONS[gauge.calibrationFrequency],
            gauge.isBlocked,
            !!gauge.serviceProvider
        );
        gauge.status = status;
        return Promise.resolve({ success: true, newStatus: status });
    }
     return Promise.resolve({ success: false });
}


export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const gauge = gauges.find(g => g.id === gaugeId);
    if (!gauge) throw new Error('Gauge not found');

    gauge.serviceProvider = corporations.find(c => c.id === serviceData.serviceProviderId);
    (gauge as any).serviceProviderId = serviceData.serviceProviderId;
    gauge.sentForServiceDate = serviceData.sentForServiceDate.toISOString();
    gauge.expectedReturnDate = serviceData.expectedReturnDate?.toISOString();
    gauge.replacementGaugeId = serviceData.replacementGaugeId;
    gauge.serviceNotes = serviceData.serviceNotes;
}


export async function returnGaugeFromService(gaugeId: string) {
    const gauge = gauges.find(g => g.id === gaugeId);
    if (!gauge) throw new Error('Gauge not found');

    gauge.serviceProvider = undefined;
    (gauge as any).serviceProviderId = undefined;
    gauge.sentForServiceDate = undefined;
    gauge.expectedReturnDate = undefined;
    gauge.replacementGaugeId = undefined;
    gauge.serviceNotes = undefined;
}


// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<CalibrationRecord> {
  const gauge = gauges.find((g) => g.id === gaugeId);
  if (!gauge) throw new Error('Gauge not found');

  const newRecord: CalibrationRecord = {
    id: `cal-${Date.now()}`,
    gaugeId: gaugeId,
    ...recordData,
    date: recordData.date.toISOString(),
  };

  gauge.calibrationHistory.push(newRecord);
  gauge.calibrationHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  // Update last calibration date
  gauge.lastCalibrationDate = new Date(recordData.date).toISOString();
  gauge.notificationsSent = 0; // Reset notifications

  return Promise.resolve(newRecord);
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<CalibrationRecord> {
    const gauge = gauges.find(g => g.id === gaugeId);
    if(!gauge) throw new Error('Gauge not found');

    const recordIndex = gauge.calibrationHistory.findIndex(r => r.id === recordId);
    if(recordIndex === -1) throw new Error('Record not found');

    const updatedRecord = {
        ...gauge.calibrationHistory[recordIndex],
        ...recordData,
        date: recordData.date.toISOString(),
    };

    gauge.calibrationHistory[recordIndex] = updatedRecord;
    
    // Recalculate last calibration date on gauge
    gauge.calibrationHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    gauge.lastCalibrationDate = gauge.calibrationHistory[0].date;

    return Promise.resolve(updatedRecord);
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    const gauge = gauges.find(g => g.id === gaugeId);
    if(!gauge) throw new Error('Gauge not found');

    gauge.calibrationHistory = gauge.calibrationHistory.filter(r => r.id !== recordId);
    
    // Recalculate last calibration date
     gauge.calibrationHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
     gauge.lastCalibrationDate = gauge.calibrationHistory.length > 0 ? gauge.calibrationHistory[0].date : new Date('1970-01-01').toISOString();

    return Promise.resolve({ success: true });
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  const record = gauge?.calibrationHistory.find(r => r.id === recordId);
  if (!gauge || !record) return undefined;
  return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
  return Promise.resolve([...corporations]);
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  return Promise.resolve(corporations.find((c) => c.id === id));
}

export async function addCorporation(corporationData: CorporationFormData): Promise<Corporation> {
  const newCorporation: Corporation = {
    id: `corp-${nextCorpId++}`,
    ...corporationData,
  };
  corporations.push(newCorporation);
  return Promise.resolve(newCorporation);
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<Corporation> {
  const corpIndex = corporations.findIndex((c) => c.id === id);
  if (corpIndex === -1) throw new Error('Corporation not found');
  corporations[corpIndex] = { ...corporations[corpIndex], ...corporationData };
  return Promise.resolve(corporations[corpIndex]);
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  const corpIndex = corporations.findIndex((c) => c.id === id);
  if (corpIndex === -1) throw new Error('Corporation not found');
  corporations.splice(corpIndex, 1);
  return Promise.resolve({ success: true });
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
  return Promise.resolve([...people]);
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  return Promise.resolve(people.find((p) => p.id === id));
}

export async function addPerson(personData: PersonFormData): Promise<Person> {
  const newPerson: Person = {
    id: `person-${nextPersonId++}`,
    ...personData,
  };
  people.push(newPerson);
  return Promise.resolve(newPerson);
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<Person> {
  const personIndex = people.findIndex((p) => p.id === id);
  if (personIndex === -1) throw new Error('Person not found');
  people[personIndex] = { ...people[personIndex], ...personData };
  return Promise.resolve(people[personIndex]);
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
  const isResponsible = gauges.some(g => (g as any).responsibleId === id);
  if (isResponsible) {
      throw new Error("Cannot delete a person who is currently responsible for a gauge.");
  }
  const personIndex = people.findIndex((p) => p.id === id);
  if (personIndex === -1) throw new Error('Person not found');
  people.splice(personIndex, 1);
  return Promise.resolve({ success: true });
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    return Promise.resolve([...logs].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<LogEntry> {
    const newLog: LogEntry = {
        id: `log-${nextLogId++}`,
        timestamp: new Date().toISOString(),
        ...data
    };
    logs.push(newLog);
    return Promise.resolve(newLog);
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    return Promise.resolve(rolePermissions);
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<RolePermissions> {
    rolePermissions[role] = perms;
    return Promise.resolve(rolePermissions);
}


// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    return Promise.resolve(serviceContracts.map(joinContractData));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const contract = serviceContracts.find(c => c.id === id);
    return Promise.resolve(contract ? joinContractData(contract) : undefined);
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<ServiceContract> {
    const newContract: any = {
        id: `contract-${nextContractId++}`,
        ...contractData,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate?.toISOString(),
    };
    newContract.serviceProviderId = contractData.serviceProviderId;
    serviceContracts.push(newContract);
    
    // Link gauges
    contractData.gaugeIds.forEach(gaugeId => {
        const gauge = gauges.find(g => g.id === gaugeId);
        if (gauge) {
            (gauge as any).serviceContractId = newContract.id;
        }
    });

    return Promise.resolve(joinContractData(newContract));
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    const contractIndex = serviceContracts.findIndex(c => c.id === id);
    if (contractIndex === -1) throw new Error('Contract not found');

    const oldGaugeIds = serviceContracts[contractIndex].gaugeIds || [];

    const updatedContract: any = {
        ...serviceContracts[contractIndex],
        ...contractData,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate?.toISOString(),
        serviceProviderId: contractData.serviceProviderId,
    };
    serviceContracts[contractIndex] = updatedContract;

    const affectedGaugeIds = Array.from(new Set([...oldGaugeIds, ...contractData.gaugeIds]));

    // Unlink old gauges
    oldGaugeIds.forEach(gaugeId => {
        if (!contractData.gaugeIds.includes(gaugeId)) {
            const gauge = gauges.find(g => g.id === gaugeId);
            if (gauge) (gauge as any).serviceContractId = undefined;
        }
    });
    // Link new gauges
    contractData.gaugeIds.forEach(gaugeId => {
        const gauge = gauges.find(g => g.id === gaugeId);
        if (gauge) (gauge as any).serviceContractId = id;
    });

    return Promise.resolve({ success: true, affectedGaugeIds });
}


export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    const contractIndex = serviceContracts.findIndex(c => c.id === id);
    if (contractIndex === -1) throw new Error("Contract not found");

    const contract = serviceContracts[contractIndex];
    
    // Unlink gauges
    if (contract.gaugeIds) {
        contract.gaugeIds.forEach(gaugeId => {
            const gauge = gauges.find(g => g.id === gaugeId);
            if (gauge) (gauge as any).serviceContractId = undefined;
        });
    }

    serviceContracts.splice(contractIndex, 1);
    return Promise.resolve({ success: true });
}


// --- SEEDING ---
export async function resetData() {
  console.log('Resetting all data to initial seed.');
  
  nextGaugeId = 1;
  nextCorpId = 1;
  nextPersonId = 1;
  nextLogId = 1;
  nextContractId = 1;

  people = [
    { id: `person-${nextPersonId++}`, name: 'John Doe', email: 'john.doe@example.com', role: 'Admin' },
    { id: `person-${nextPersonId++}`, name: 'Jane Smith', email: 'jane.smith@example.com', role: 'User' },
    { id: `person-${nextPersonId++}`, name: 'Peter Jones', email: 'peter.jones@example.com', role: 'User' },
    { id: `person-${nextPersonId++}`, name: 'Mary Williams', email: 'mary.williams@example.com', role: 'Contact' },
    { id: `person-${nextPersonId++}`, name: 'David Brown', email: 'david.brown@example.com', role: 'Contact' },
  ];

  corporations = [
    { id: `corp-${nextCorpId++}`, name: 'Precision Metrology', contactPerson: 'Dr. Evelyn Reed', email: 'e.reed@precisionmetrology.com', phone: '555-0101', address: '123 Measurement Ave', city: 'Metropolis', state: 'CA', zip: '90210' },
    { id: `corp-${nextCorpId++}`, name: 'ACME Torque Labs', contactPerson: 'Wile E. Coyote', email: 'w.coyote@acmetorque.com', phone: '555-0102', address: '456 Anvil Rd', city: 'Desert Gulch', state: 'AZ', zip: '85001' },
    { id: `corp-${nextCorpId++}`, name: 'Quantum Measurement Inc.', contactPerson: 'Dr. Alistair Finch', email: 'a.finch@quantmeasure.com', phone: '555-0103', address: '789 Quantum Leap', city: 'Photon Creek', state: 'NM', zip: '87544' },
    { id: `corp-${nextCorpId++}`, name: 'Stellar Calibration', contactPerson: 'Stella Nova', email: 's.nova@stellarcal.com', phone: '555-0104', address: '101 Galaxy Way', city: 'Star City', state: 'TX', zip: '75001' },
  ];

  gauges = [
    {
      id: `gauge-${nextGaugeId++}`,
      name: 'Digital Caliper 6"',
      serialNumber: 'SN-001A',
      itemNumber: 'MIT-500-196-30',
      supplier: 'Mitutoyo',
      type: 'Caliper',
      location: 'Lab 1',
      responsible: people[0],
      calibrationFrequency: 'Semi-annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 175 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 1,
      isBlocked: false,
      calibrationType: 'Internal',
      calibrationMethod: 'SOP-CAL-001',
      approvedMeasurements: '±0.02 mm',
      imageUrl: `https://picsum.photos/seed/1/600/400`,
    },
    {
      id: `gauge-${nextGaugeId++}`,
      name: 'Micrometer 0-1"',
      serialNumber: 'SN-002B',
      itemNumber: 'STA-1-216',
      supplier: 'Starrett',
      type: 'Micrometer',
      location: 'Machine Shop',
      responsible: people[1],
      calibrationFrequency: 'Annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 360 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 0,
      isBlocked: false,
      calibrationType: 'External',
      calibratingCorporation: corporations[0],
      approvedMeasurements: '±0.005 mm',
      imageUrl: `https://picsum.photos/seed/2/600/400`,
    },
    {
      id: `gauge-${nextGaugeId++}`,
      name: 'Pressure Gauge 100psi',
      serialNumber: 'SN-003C',
      itemNumber: 'ASH-100-PSI',
      supplier: 'Ashcroft',
      type: 'Pressure Gauge',
      location: 'Test Bench A',
      responsible: people[2],
      calibrationFrequency: 'Quarterly' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 100 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 2,
      isBlocked: true,
      blockReason: 'Damaged during use. Awaiting repair.',
      calibrationType: 'Internal',
      calibrationMethod: 'SOP-CAL-002',
      approvedMeasurements: '98-102 PSI',
      imageUrl: `https://picsum.photos/seed/3/600/400`,
    },
    {
      id: `gauge-${nextGaugeId++}`,
      name: 'Torque Wrench 50-250 ft-lb',
      serialNumber: 'SN-004D',
      itemNumber: 'SN-QD3RN250',
      supplier: 'Snap-on',
      type: 'Torque Wrench',
      location: 'Assembly Line 2',
      responsible: people[3],
      calibrationFrequency: 'Annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 400 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 3,
      isBlocked: false,
      calibrationType: 'External',
      calibratingCorporation: corporations[1],
      approvedMeasurements: '',
      imageUrl: `https://picsum.photos/seed/4/600/400`,
    },
     {
      id: `gauge-${nextGaugeId++}`,
      name: 'Digital Caliper 12"',
      serialNumber: 'SN-005E',
      itemNumber: 'MIT-500-173',
      supplier: 'Mitutoyo',
      type: 'Caliper',
      location: 'Lab 2',
      responsible: people[0],
      calibrationFrequency: 'Annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 20 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 0,
      isBlocked: false,
      calibrationType: 'Internal',
      calibrationMethod: 'SOP-CAL-001',
      approvedMeasurements: '±0.03 mm',
      imageUrl: `https://picsum.photos/seed/5/600/400`,
    },
    {
      id: `gauge-${nextGaugeId++}`,
      name: 'Micrometer 1-2"',
      serialNumber: 'SN-006F',
      itemNumber: 'BR-54-872-002',
      supplier: 'Brown & Sharpe',
      type: 'Micrometer',
      location: 'QC Department',
      responsible: people[4],
      calibrationFrequency: 'Annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 50 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 0,
      isBlocked: false,
      calibrationType: 'External',
      calibratingCorporation: corporations[0],
      approvedMeasurements: '',
      imageUrl: `https://picsum.photos/seed/6/600/400`,
    },
     {
      id: `gauge-${nextGaugeId++}`,
      name: 'Height Gauge 0-300mm',
      serialNumber: 'SN-007G',
      itemNumber: 'Fowler-54-174-212',
      supplier: 'Fowler',
      type: 'Height Gauge',
      location: 'QC Department',
      responsible: people[1],
      calibrationFrequency: 'Annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 30 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 0,
      isBlocked: false,
      calibrationType: 'External',
      calibratingCorporation: corporations[2],
      approvedMeasurements: '±0.02 mm',
      imageUrl: `https://picsum.photos/seed/7/600/400`,
    },
     {
      id: `gauge-${nextGaugeId++}`,
      name: 'Depth Gauge 0-150mm',
      serialNumber: 'SN-008H',
      itemNumber: 'MIT-571-211-10',
      supplier: 'Mitutoyo',
      type: 'Depth Gauge',
      location: 'Lab 1',
      responsible: people[0],
      calibrationFrequency: 'Semi-annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 200 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 0,
      isBlocked: false,
      calibrationType: 'Internal',
      calibrationMethod: 'SOP-CAL-003',
      approvedMeasurements: '±0.025 mm',
      imageUrl: `https://picsum.photos/seed/8/600/400`,
    },
     {
      id: `gauge-${nextGaugeId++}`,
      name: 'Temperature Gauge',
      serialNumber: 'SN-009I',
      itemNumber: 'FLUKE-1524',
      supplier: 'Fluke',
      type: 'Temperatur Gauge',
      location: 'Oven Room',
      responsible: people[2],
      calibrationFrequency: 'Annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 15 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 0,
      isBlocked: false,
      calibrationType: 'External',
      calibratingCorporation: corporations[3],
      approvedMeasurements: '±0.5°C',
      imageUrl: `https://picsum.photos/seed/9/600/400`,
    },
    {
      id: `gauge-${nextGaugeId++}`,
      name: 'Digital Height Gauge',
      serialNumber: 'SN-010J',
      itemNumber: 'MIT-570-312',
      supplier: 'Mitutoyo',
      type: 'Height Gauge',
      location: 'Shipping Dept',
      responsible: people[1],
      calibrationFrequency: 'Annually' as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 10 }).toISOString(),
      calibrationHistory: [],
      notificationsSent: 0,
      isBlocked: false,
      calibrationType: 'External',
      calibratingCorporation: corporations[3],
      approvedMeasurements: '±0.02mm',
      imageUrl: `https://picsum.photos/seed/10/600/400`,
      serviceProvider: corporations[3],
      sentForServiceDate: sub(today, {days: 10}).toISOString(),
      expectedReturnDate: add(today, {days: 20}).toISOString(),
      serviceNotes: 'Standard yearly calibration requested.',
    },
  ];
  
  // Add foreign keys
  gauges.forEach(g => {
      (g as any).responsibleId = g.responsible.id;
      if (g.calibratingCorporation) {
        (g as any).calibratingCorporationId = g.calibratingCorporation.id;
      }
      if (g.serviceProvider) {
          (g as any).serviceProviderId = g.serviceProvider.id;
      }
  });


  // Add sample history
  gauges.forEach(gauge => {
      if (gauge.calibrationHistory.length > 0) return; // Don't add if already has history
      for(let i=1; i<=3; i++) {
          const recordDate = sub(new Date(gauge.lastCalibrationDate), { days: i * FREQUENCY_OPTIONS[gauge.calibrationFrequency] });
          gauge.calibrationHistory.push({
              id: `cal-${gauge.id}-${i}`,
              gaugeId: gauge.id,
              date: recordDate.toISOString(),
              technician: 'John Doe',
              notes: 'Routine calibration',
              asFound: 0.01 + (Math.random() * 0.01),
              asLeft: 0.01,
              isOOT: Math.random() > 0.8,
              type: gauge.calibrationType,
              certificateUrl: gauge.calibrationType === 'External' ? 'https://example.com/sample.pdf' : null,
          });
      }
       gauge.calibrationHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  });

  // Seed permissions
  rolePermissions = {
    Admin: [...PERMISSIONS],
    User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges'],
    Contact: []
  };

  // Seed contracts
  serviceContracts = [
    {
        id: `contract-${nextContractId++}`,
        contractId: 'SC-2024-001',
        serviceProviderId: corporations[0].id,
        serviceProvider: corporations[0],
        startDate: sub(today, {days: 180}).toISOString(),
        cost: 2500,
        gaugeIds: [gauges[1].id, gauges[5].id],
        notes: 'Standard annual contract for micrometers.'
    }
  ];

  // Link contracts to gauges
  serviceContracts.forEach(c => {
    c.gaugeIds.forEach(gid => {
        const gauge = gauges.find(g => g.id === gid);
        if (gauge) {
            (gauge as any).serviceContractId = c.id;
        }
    });
  });

  console.log('Sample data re-initialized.');
}

// Initial seed
resetData();
