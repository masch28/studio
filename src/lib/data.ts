

'use server';

import { add, differenceInDays, sub } from 'date-fns';
import type { Gauge, GaugeStatus, GaugeFormData, CalibrationRecord, CalibrationRecordFormData, Corporation, CorporationFormData, Person, PersonFormData, UserRole, RolePermissions, Permission, ServiceFormData, ServiceContract, ServiceContractFormData } from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';

const today = new Date();

let people: Person[] = [];
let corporations: Corporation[] = [];
let gauges: (Omit<Gauge, 'responsible' | 'calibratingCorporation' | 'serviceProvider' | 'replacementGauge' | 'serviceContract'> & { responsibleId: string; calibratingCorporationId?: string; serviceProviderId?: string; replacementGaugeId?: string; serviceContractId?: string })[] = [];
let calibrationHistory: CalibrationRecord[] = [];
let rolePermissions: RolePermissions = {};
let serviceContracts: (Omit<ServiceContract, 'gauges' | 'serviceProvider'> & { serviceProviderId: string })[] = [];

const seedData = () => {
    people = [
        { id: 'person-1', name: 'John Doe', email: 'john.doe@example.com', role: 'Admin' },
        { id: 'person-2', name: 'Jane Smith', email: 'jane.smith@example.com', role: 'User' },
        { id: 'person-3', name: 'Peter Jones', email: 'peter.jones@example.com', role: 'User' },
        { id: 'person-4', name: 'Mary Williams', email: 'mary.williams@example.com', role: 'Contact' },
        { id: 'person-5', name: 'David Brown', email: 'david.brown@example.com', role: 'Contact' },
    ];

    corporations = [
        { id: 'corp-1', name: 'Precision Metrology', contactPerson: 'Dr. Evelyn Reed', email: 'e.reed@precisionmetrology.com', phone: '555-0101', address: '123 Measurement Ave', city: 'Metropolis', state: 'CA', zip: '90210' },
        { id: 'corp-2', name: 'ACME Torque Labs', contactPerson: 'Wile E. Coyote', email: 'w.coyote@acmetorque.com', phone: '555-0102', address: '456 Anvil Rd', city: 'Desert Gulch', state: 'AZ', zip: '85001' },
        { id: 'corp-3', name: 'Quantum Measurement Inc.', contactPerson: 'Dr. Alistair Finch', email: 'a.finch@quantmeasure.com', phone: '555-0103', address: '789 Quantum Leap', city: 'Photon Creek', state: 'NM', zip: '87544' },
        { id: 'corp-4', name: 'Stellar Calibration', contactPerson: 'Stella Nova', email: 's.nova@stellarcal.com', phone: '555-0104', address: '101 Galaxy Way', city: 'Star City', state: 'TX', zip: '75001' },
    ];

    gauges = [
        { id: '1', name: 'Digital Caliper 6"', serialNumber: 'SN-001A', itemNumber: 'MIT-500-196-30', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 1', responsibleId: 'person-1', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 15 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/1/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm', calibrationHistory: [] },
        { id: '2', name: 'Micrometer 0-1"', serialNumber: 'SN-002B', itemNumber: 'STA-1-216', supplier: 'Starrett', type: 'Micrometer', location: 'Machine Shop', responsibleId: 'person-2', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 340 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/2/600/400`, calibrationType: 'External', calibratingCorporationId: 'corp-1', approvedMeasurements: '±0.005 mm', serviceContractId: 'sc-1', calibrationHistory: [] },
        { id: '3', name: 'Pressure Gauge 100psi', serialNumber: 'SN-003C', itemNumber: 'ASH-100-PSI', supplier: 'Ashcroft', type: 'Pressure Gauge', location: 'Test Bench A', responsibleId: 'person-3', calibrationFrequency: 'Quarterly', lastCalibrationDate: sub(today, { days: 100 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/3/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '98-102 PSI', calibrationHistory: [] },
        { 
            id: '4', 
            name: 'Torque Wrench 50-250 ft-lb', 
            serialNumber: 'SN-004D', 
            itemNumber: 'SN-QD3RN250', 
            supplier: 'Snap-on', 
            type: 'Torque Wrench', 
            location: 'Assembly Line 2', 
            responsibleId: 'person-4', 
            calibrationFrequency: 'Annually', 
            lastCalibrationDate: sub(today, { days: 200 }).toISOString(), 
            notificationsSent: 0, 
            isBlocked: false, 
            imageUrl: `https://picsum.photos/seed/4/600/400`, 
            calibrationType: 'External', 
            calibratingCorporationId: 'corp-2', 
            approvedMeasurements: '', 
            calibrationHistory: [],
            serviceProviderId: 'corp-2',
            sentForServiceDate: sub(today, { days: 15 }).toISOString(),
            expectedReturnDate: sub(today, { days: 5 }).toISOString(),
        },
        { id: '5', name: 'Digital Caliper 12"', serialNumber: 'SN-005E', itemNumber: 'MIT-500-173', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 2', responsibleId: 'person-1', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 25 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/5/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.03 mm', calibrationHistory: [] },
        { id: '6', name: 'Micrometer 1-2"', serialNumber: 'SN-006F', itemNumber: 'BR-54-872-002', supplier: 'Brown & Sharpe', type: 'Micrometer', location: 'QC Department', responsibleId: 'person-5', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 400 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/6/600/400`, calibrationType: 'External', calibratingCorporationId: 'corp-1', approvedMeasurements: '', serviceContractId: 'sc-1', calibrationHistory: [] },
        { id: '7', name: 'Pressure Gauge 500psi', serialNumber: 'SN-007G', itemNumber: 'DWY-DPG-005', supplier: 'Dwyer', type: 'Pressure Gauge', location: 'Hydraulics Dept', responsibleId: 'person-2', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 175 }).toISOString(), notificationsSent: 0, isBlocked: true, blockReason: 'Damaged during use. Sent for repair.', imageUrl: `https://picsum.photos/seed/7/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '495-505 PSI', calibrationHistory: [] },
        { id: '8', name: 'Digital Caliper 8"', serialNumber: 'SN-008H', itemNumber: 'FOW-74-101-108', supplier: 'Fowler', type: 'Caliper', location: 'Lab 1', responsibleId: 'person-1', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 90 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/8/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm', calibrationHistory: [] },
    ];
    
    serviceContracts = [
        { id: 'sc-1', contractId: 'SC-2024-MET-01', serviceProviderId: 'corp-1', startDate: sub(today, {days: 180}).toISOString(), cost: 1200, notes: 'Annual contract with Precision Metrology for all micrometers and high-precision calipers.', gaugeIds: ['6', '2'] }
    ];
    
    gauges.forEach(gauge => {
        const contract = serviceContracts.find(sc => sc.gaugeIds.includes(gauge.id));
        if (contract) {
            gauge.serviceContractId = contract.id;
        }
    });

    calibrationHistory = [
        { id: 'cal-1', gaugeId: '1', date: sub(today, { days: 15 }).toISOString(), technician: 'John Doe', notes: 'Routine check.', asFound: 0.01, asLeft: 0.01, isOOT: false, type: 'Internal', calibrationMethod: 'SOP-CAL-001' },
        { id: 'cal-2', gaugeId: '1', date: sub(today, { days: 195 }).toISOString(), technician: 'John Doe', notes: 'Routine check.', asFound: 0.01, asLeft: 0.01, isOOT: false, type: 'Internal', calibrationMethod: 'SOP-CAL-001' },
        { id: 'cal-3', gaugeId: '2', date: sub(today, { days: 340 }).toISOString(), technician: 'Precision Metrology', notes: 'External calibration.', asFound: null, asLeft: null, isOOT: null, type: 'External', certificateUrl: 'https://example.com/sample.pdf' },
        { id: 'cal-4', gaugeId: '3', date: sub(today, { days: 100 }).toISOString(), technician: 'Peter Jones', notes: 'Adjusted.', asFound: 103, asLeft: 100, isOOT: true, type: 'Internal', calibrationMethod: 'SOP-CAL-002' },
        { id: 'cal-5', gaugeId: '3', date: sub(today, { days: 190 }).toISOString(), technician: 'Peter Jones', notes: 'Checked.', asFound: 99.5, asLeft: 99.5, isOOT: false, type: 'Internal', calibrationMethod: 'SOP-CAL-002' },
    ];

    gauges.forEach(gauge => {
        gauge.calibrationHistory = calibrationHistory
            .filter(record => record.gaugeId === gauge.id)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });

    rolePermissions = {
      Admin: [...PERMISSIONS],
      User: ['canAddCalibrationRecords'],
      Contact: [],
    };
};

// Initialize data on first load
seedData();

export async function resetData() {
    seedData();
}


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

  const daysUntilDue = differenceInDays(nextCalibrationDate, today);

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

const joinGaugeData = (gauge: (Omit<Gauge, 'responsible' | 'calibratingCorporation' | 'serviceProvider' | 'replacementGauge' | 'serviceContract'> & { responsibleId: string; calibratingCorporationId?: string; serviceProviderId?: string, replacementGaugeId?: string, serviceContractId?: string }) ): Gauge => {
    const responsible = people.find(p => p.id === gauge.responsibleId);
    if (!responsible) {
        throw new Error(`Data integrity issue: Responsible person with ID ${gauge.responsibleId} not found for gauge ${gauge.id}`);
    }

    const calibratingCorporation = gauge.calibratingCorporationId ? corporations.find(c => c.id === gauge.calibratingCorporationId) : undefined;
    const serviceProvider = gauge.serviceProviderId ? corporations.find(c => c.id === gauge.serviceProviderId) : undefined;
    
    let replacementGauge: Gauge | undefined;
    if(gauge.replacementGaugeId && gauge.replacementGaugeId !== 'provider-replacement') {
        const tempGauge = gauges.find(g => g.id === gauge.replacementGaugeId);
        if (tempGauge) {
            replacementGauge = joinGaugeData(tempGauge);
        }
    }
    
    const lastCalDate = new Date(gauge.lastCalibrationDate);
    const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
    const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, gauge.isBlocked, !!gauge.serviceProviderId);
    
    const contract = serviceContracts.find(sc => sc.id === gauge.serviceContractId);
    let joinedContract: ServiceContract | undefined;
    if (contract) {
      const contractProvider = corporations.find(c => c.id === contract.serviceProviderId);
      if (contractProvider) {
        joinedContract = {
          ...contract,
          serviceProvider: contractProvider,
          gauges: [], // Avoid circular dependency in this helper
        }
      }
    }


    return {
        ...gauge,
        responsible,
        calibratingCorporation,
        serviceProvider,
        replacementGauge,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        status,
        serviceContract: joinedContract,
    };
};


// GAUGE FUNCTIONS

export async function getAllGauges(): Promise<Gauge[]> {
    const processedGauges = gauges.map(joinGaugeData);
    return processedGauges.sort((a, b) => new Date(b.lastCalibrationDate).getTime() - new Date(a.lastCalibrationDate).getTime());
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const gauge = gauges.find(g => g.id === id);
    if (!gauge) return undefined;
    return joinGaugeData(gauge);
}

export async function addGauge(gaugeData: Omit<GaugeFormData, 'hasServiceContract'>): Promise<Gauge> {
    const newId = `gauge-${Date.now()}`;
    const responsible = people.find(p => p.id === gaugeData.responsibleId);
    if (!responsible) throw new Error("Responsible person not found");

    const newGaugeData = {
        id: newId,
        name: gaugeData.name,
        serialNumber: gaugeData.serialNumber,
        itemNumber: gaugeData.itemNumber,
        supplier: gaugeData.supplier,
        type: gaugeData.type,
        location: gaugeData.location,
        responsibleId: gaugeData.responsibleId,
        calibrationFrequency: gaugeData.calibrationFrequency,
        lastCalibrationDate: new Date(gaugeData.lastCalibrationDate).toISOString(),
        isBlocked: false,
        notificationsSent: 0,
        calibrationHistory: [],
        imageUrl: gaugeData.imageUrl || `https://picsum.photos/seed/${newId}/600/400`,
        calibrationType: gaugeData.calibrationType,
        calibratingCorporationId: gaugeData.calibratingCorporationId,
        calibrationMethod: gaugeData.calibrationMethod,
        approvedMeasurements: gaugeData.approvedMeasurements,
    };
    gauges.push(newGaugeData);

    // Add first record based on form data
    addCalibrationRecord(newId, {
        date: new Date(gaugeData.lastCalibrationDate),
        technician: responsible.name, 
        notes: 'Initial record created with gauge.',
        asFound: 0,
        asLeft: 0,
        isOOT: false,
        type: 'Internal',
    });

    return joinGaugeData(newGaugeData);
}

export async function updateGauge(id: string, gaugeData: Omit<GaugeFormData, 'hasServiceContract'>): Promise<Gauge | undefined> {
    const gaugeIndex = gauges.findIndex(g => g.id === id);
    if (gaugeIndex === -1) return undefined;

    const updatedGaugeData = {
        ...gauges[gaugeIndex],
        ...gaugeData,
        lastCalibrationDate: new Date(gaugeData.lastCalibrationDate).toISOString(),
    };
    gauges[gaugeIndex] = updatedGaugeData;
    return joinGaugeData(updatedGaugeData);
}


export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    const initialLength = gauges.length;
    gauges = gauges.filter(g => g.id !== id);
    calibrationHistory = calibrationHistory.filter(c => c.gaugeId !== id);
    return { success: gauges.length < initialLength };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    const gauge = gauges.find(g => g.id === id);
    if (gauge) {
        gauge.notificationsSent = (gauge.notificationsSent || 0) + 1;
        return { success: true };
    }
    return { success: false };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    const gauge = gauges.find(g => g.id === id);
    if (gauge) {
        gauge.isBlocked = isBlocked;
        if (isBlocked) {
            gauge.blockReason = reason;
        } else {
            gauge.blockReason = undefined;
        }
         const lastCalDate = new Date(gauge.lastCalibrationDate);
        const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
        const { status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, gauge.isBlocked, !!gauge.serviceProviderId);
        return { success: true, newStatus: status };
    }
    return { success: false };
}

export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const gaugeIndex = gauges.findIndex(g => g.id === gaugeId);
    if (gaugeIndex === -1) throw new Error("Gauge not found");
    
    if (gauges[gaugeIndex].isBlocked) throw new Error("A blocked gauge cannot be sent for service.");
    if (gauges[gaugeIndex].serviceProviderId) throw new Error("Gauge is already out for service.");

    gauges[gaugeIndex] = {
        ...gauges[gaugeIndex],
        serviceProviderId: serviceData.serviceProviderId,
        sentForServiceDate: serviceData.sentForServiceDate.toISOString(),
        expectedReturnDate: serviceData.expectedReturnDate?.toISOString(),
        replacementGaugeId: serviceData.replacementGaugeId,
        serviceNotes: serviceData.serviceNotes,
    }
}

export async function returnGaugeFromService(gaugeId: string) {
    const gaugeIndex = gauges.findIndex(g => g.id === gaugeId);
    if (gaugeIndex === -1) throw new Error("Gauge not found");
    
    gauges[gaugeIndex] = {
        ...gauges[gaugeIndex],
        serviceProviderId: undefined,
        sentForServiceDate: undefined,
        expectedReturnDate: undefined,
        replacementGaugeId: undefined,
        serviceNotes: undefined,
    }
}


const updateGaugeLastCalibration = (gaugeId: string) => {
    const gauge = gauges.find(g => g.id === gaugeId);
    if (!gauge) return;

    const gaugeHistory = calibrationHistory.filter(r => r.gaugeId === gaugeId);
    if (gaugeHistory.length > 0) {
        const latestRecord = gaugeHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
        gauge.lastCalibrationDate = latestRecord.date;
        gauge.notificationsSent = 0;
    } else {
        // This case should ideally not happen if we always have at least an initial record.
        // If it does, we might need a default behavior, like setting a very old date.
        gauge.lastCalibrationDate = new Date('1970-01-01').toISOString();
    }
     gauge.calibrationHistory = gaugeHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};


export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<CalibrationRecord> {
    const gauge = gauges.find(g => g.id === gaugeId);
    if (!gauge) {
        throw new Error('Gauge not found');
    }
    if (gauge.isBlocked) {
        throw new Error("Cannot add calibration record to a blocked gauge.");
    }

    const newRecord: CalibrationRecord = {
        ...recordData,
        id: `cal-${Date.now()}`,
        gaugeId,
        date: new Date(recordData.date).toISOString(),
    };

    calibrationHistory.push(newRecord);
    updateGaugeLastCalibration(gaugeId);
    return newRecord;
}


export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<CalibrationRecord> {
    const recordIndex = calibrationHistory.findIndex(r => r.id === recordId && r.gaugeId === gaugeId);
    if (recordIndex === -1) {
        throw new Error('Calibration record not found');
    }
    const updatedRecord = {
        ...calibrationHistory[recordIndex],
        ...recordData,
        date: new Date(recordData.date).toISOString(),
    };

    calibrationHistory[recordIndex] = updatedRecord;
    updateGaugeLastCalibration(gaugeId);
    return updatedRecord;
}


export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    const initialLength = calibrationHistory.length;
    calibrationHistory = calibrationHistory.filter(r => r.id !== recordId);
    if (calibrationHistory.length < initialLength) {
        updateGaugeLastCalibration(gaugeId);
        return { success: true };
    }
    return { success: false };
}


export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  if (!gauge) {
    return undefined;
  }
  const record = calibrationHistory.find(r => r.id === recordId);
  if (!record) {
    return undefined;
  }
  return { gauge, record };
}


// CORPORATION DATA FUNCTIONS
export async function getAllCorporations(): Promise<Corporation[]> {
  return corporations.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  return corporations.find(c => c.id === id);
}

export async function addCorporation(corporationData: CorporationFormData): Promise<Corporation> {
    const newCorporation: Corporation = {
        id: `corp-${Date.now()}`,
        name: corporationData.name,
        contactPerson: corporationData.contactPerson,
        email: corporationData.email,
        phone: corporationData.phone,
        address: corporationData.address,
        city: corporationData.city,
        state: corporationData.state,
        zip: corporationData.zip,
    };
    corporations.push(newCorporation);
    return newCorporation;
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<Corporation | undefined> {
    const corpIndex = corporations.findIndex(c => c.id === id);
    if (corpIndex === -1) return undefined;
    
    const updatedCorporation: Corporation = { 
        ...corporations[corpIndex], 
        ...corporationData,
        id
    };
    corporations[corpIndex] = updatedCorporation;

    return updatedCorporation;
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
    const corpToDelete = corporations.find(c => c.id === id);
    if (!corpToDelete) return { success: false };

    corporations = corporations.filter(c => c.id !== id);

    gauges.forEach(gauge => {
        if (gauge.calibratingCorporationId === corpToDelete.id) {
            gauge.calibrationType = 'Internal';
            gauge.calibratingCorporationId = undefined;
        }
    });

    return { success: true };
}

// PEOPLE DATA FUNCTIONS
export async function getAllPeople(): Promise<Person[]> {
    return people.sort((a,b) => a.name.localeCompare(b.name));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  return people.find(c => c.id === id);
}

export async function addPerson(personData: PersonFormData): Promise<Person> {
    const newPerson: Person = {
        ...personData,
        id: `person-${Date.now()}`,
    };
    people.push(newPerson);
    return newPerson;
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<Person | undefined> {
    const personIndex = people.findIndex(p => p.id === id);
    if (personIndex === -1) return undefined;
    
    const updatedPerson = { ...people[personIndex], ...personData };
    people[personIndex] = updatedPerson;
    return updatedPerson;
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
    const gaugeUsingPerson = gauges.find(g => g.responsibleId === id);
    if(gaugeUsingPerson) {
      throw new Error("Cannot delete a person who is currently responsible for a gauge.");
    }
    const initialLength = people.length;
    people = people.filter(p => p.id !== id);
    return { success: people.length < initialLength };
}

// PERMISSIONS FUNCTIONS
export async function getRolePermissions(): Promise<RolePermissions> {
    return rolePermissions;
}

export async function updateRolePermissions(role: UserRole, permissions: Permission[]): Promise<{ success: boolean }> {
    if (role === 'Admin' || role === 'Contact') {
        // Do not allow changing Admin or Contact permissions from the UI
        return { success: false };
    }
    rolePermissions[role] = permissions;
    return { success: true };
}

// SERVICE CONTRACT FUNCTIONS
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    return serviceContracts.map(contract => ({
        ...contract,
        gauges: contract.gaugeIds.map(id => joinGaugeData(gauges.find(g => g.id === id)!)).filter(Boolean),
        serviceProvider: corporations.find(c => c.id === contract.serviceProviderId)!
    })).sort((a,b) => a.contractId.localeCompare(b.contractId));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const contract = serviceContracts.find(sc => sc.id === id);
    if (!contract) return undefined;
    return {
        ...contract,
        gauges: contract.gaugeIds.map(id => joinGaugeData(gauges.find(g => g.id === id)!)).filter(Boolean),
        serviceProvider: corporations.find(c => c.id === contract.serviceProviderId)!
    };
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<ServiceContract> {
    const newContractData = {
        ...contractData,
        id: `sc-${Date.now()}`,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate?.toISOString(),
    };
    const newContract = newContractData as Omit<ServiceContract, 'gauges' | 'serviceProvider'> & { serviceProviderId: string };
    
    serviceContracts.push(newContract);
    
    // Update gauges
    newContract.gaugeIds.forEach(gaugeId => {
        const gauge = gauges.find(g => g.id === gaugeId);
        if (gauge) {
            gauge.serviceContractId = newContract.id;
        }
    });

    return { ...newContract, gauges: [], serviceProvider: corporations.find(c => c.id === newContract.serviceProviderId)! };
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    const contractIndex = serviceContracts.findIndex(sc => sc.id === id);
    if (contractIndex === -1) throw new Error("Contract not found");

    const oldContract = serviceContracts[contractIndex];
    const allAffectedGaugeIds = new Set([...oldContract.gaugeIds, ...contractData.gaugeIds]);
    
    const updatedContractData = { 
      ...oldContract, 
      ...contractData,
      startDate: contractData.startDate.toISOString(),
      endDate: contractData.endDate?.toISOString(),
    };
    
    const updatedContract = updatedContractData as Omit<ServiceContract, 'gauges' | 'serviceProvider'> & { serviceProviderId: string };
    serviceContracts[contractIndex] = updatedContract;

    // Find gauges to remove from contract
    const gaugesToRemove = oldContract.gaugeIds.filter(id => !updatedContract.gaugeIds.includes(id));
    gaugesToRemove.forEach(gaugeId => {
        const gauge = gauges.find(g => g.id === gaugeId);
        if (gauge) {
            gauge.serviceContractId = undefined;
        }
    });

    // Find gauges to add/update on contract
    updatedContract.gaugeIds.forEach(gaugeId => {
        const gauge = gauges.find(g => g.id === gaugeId);
        if (gauge) {
            gauge.serviceContractId = updatedContract.id;
        }
    });

    return { success: true, affectedGaugeIds: Array.from(allAffectedGaugeIds) };
}


export async function deleteServiceContract(id: string): Promise<{ success: boolean }> {
    const contractIndex = serviceContracts.findIndex(sc => sc.id === id);
    if (contractIndex === -1) return { success: false };

    const contractToDelete = serviceContracts[contractIndex];
    serviceContracts.splice(contractIndex, 1);

    // Update gauges that were part of the contract
    contractToDelete.gaugeIds.forEach(gaugeId => {
         const gauge = gauges.find(g => g.id === gaugeId);
        if (gauge) {
            gauge.serviceContractId = undefined;
        }
    });
    
    return { success: true };
}
    

    




    



