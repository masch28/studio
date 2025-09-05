



import { add, sub, differenceInDays } from 'date-fns';
import type { Gauge, CalibrationRecord, GaugeStatus, GaugeFormData, CalibrationRecordFormData, Corporation, CorporationFormData } from '@/lib/types';
import { GAUGE_TYPES, FREQUENCY_OPTIONS } from '@/lib/types';

let today = new Date();

const calculateCalibrationDetails = (
  lastCalibrationDate: Date,
  calibrationFrequency: number,
  isBlocked: boolean,
): { nextCalibrationDate: Date; status: GaugeStatus } => {
  const nextCalibrationDate = add(lastCalibrationDate, { days: calibrationFrequency });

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

const generateCalibrationHistory = (gaugeId: string, gaugeType: 'Internal' | 'External', lastCalibrationDate: Date, frequency: number, count: number): CalibrationRecord[] => {
    const history: CalibrationRecord[] = [];
    let currentDate = lastCalibrationDate;

    for (let i = 0; i < count; i++) {
        if (gaugeType === 'Internal') {
            const asFound = parseFloat((Math.random() * 0.1 - 0.05).toFixed(4)); // -0.05 to +0.05
            const isOOT = Math.abs(asFound) > 0.03;
            const asLeft = isOOT ? parseFloat((Math.random() * 0.02 - 0.01).toFixed(4)) : asFound; // "fix" if OOT
            
            history.push({
                id: `cal-${gaugeId}-${i}`,
                gaugeId: gaugeId,
                date: currentDate.toISOString(),
                technician: ['Alice', 'Bob', 'Charlie'][Math.floor(Math.random() * 3)],
                notes: isOOT ? 'Adjustments made to bring within tolerance.' : 'Within tolerance, no adjustment needed.',
                asFound: asFound,
                asLeft: asLeft,
                isOOT: isOOT,
                type: 'Internal',
                calibrationMethod: `SOP-CAL-00${(i % 3) + 1}`
            });
        } else {
             history.push({
                id: `cal-${gaugeId}-${i}`,
                gaugeId: gaugeId,
                date: currentDate.toISOString(),
                technician: ['Precision Metrology', 'ACME Torque Labs'][Math.floor(Math.random() * 2)],
                notes: 'External calibration performed.',
                asFound: null,
                asLeft: null,
                isOOT: null,
                type: 'External',
                certificateUrl: 'https://example.com/sample.pdf'
            });
        }
        currentDate = sub(currentDate, {days: frequency});
    }
    return history.reverse();
}

const CORPORATION_DATA: Corporation[] = [
    { id: '1', name: 'Precision Metrology', contactPerson: 'Dr. Evelyn Reed', email: 'e.reed@precisionmetrology.com', phone: '555-0101', address: '123 Measurement Ave', city: 'Metropolis', state: 'CA', zip: '90210' },
    { id: '2', name: 'ACME Torque Labs', contactPerson: 'Wile E. Coyote', email: 'w.coyote@acmetorque.com', phone: '555-0102', address: '456 Anvil Rd', city: 'Desert Gulch', state: 'AZ', zip: '85001' },
    { id: '3', name: 'Quantum Measurement Inc.', contactPerson: 'Dr. Alistair Finch', email: 'a.finch@quantmeasure.com', phone: '555-0103', address: '789 Quantum Leap', city: 'Photon Creek', state: 'NM', zip: '87544' },
    { id: '4', name: 'Stellar Calibration', contactPerson: 'Stella Nova', email: 's.nova@stellarcal.com', phone: '555-0104', address: '101 Galaxy Way', city: 'Star City', state: 'TX', zip: '75001' },
];

let corporations: Corporation[] = [...CORPORATION_DATA];


const GAUGE_DATA: Omit<Gauge, 'nextCalibrationDate' | 'status' | 'calibrationHistory' | 'notificationsSent' | 'isBlocked'>[] = [
    { id: '1', name: 'Digital Caliper 6"', serialNumber: 'SN-001A', itemNumber: 'MIT-500-196-30', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 1', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 15 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm' },
    { id: '2', name: 'Micrometer 0-1"', serialNumber: 'SN-002B', itemNumber: 'STA-1-216', supplier: 'Starrett', type: 'Micrometer', location: 'Machine Shop', responsible: 'Jane Smith', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 340 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'Precision Metrology', approvedMeasurements: '±0.005 mm' },
    { id: '3', name: 'Pressure Gauge 100psi', serialNumber: 'SN-003C', itemNumber: 'ASH-100-PSI', supplier: 'Ashcroft', type: 'Pressure Gauge', location: 'Test Bench A', responsible: 'Peter Jones', calibrationFrequency: 'Quarterly', lastCalibrationDate: sub(today, { days: 100 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '98-102 PSI' },
    { id: '4', name: 'Torque Wrench 50-250 ft-lb', serialNumber: 'SN-004D', itemNumber: 'SN-QD3RN250', supplier: 'Snap-on', type: 'Torque Wrench', location: 'Assembly Line 2', responsible: 'Mary Williams', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 200 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'ACME Torque Labs' },
    { id: '5', name: 'Digital Caliper 12"', serialNumber: 'SN-005E', itemNumber: 'MIT-500-173', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 2', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 25 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.03 mm' },
    { id: '6', name: 'Micrometer 1-2"', serialNumber: 'SN-006F', itemNumber: 'BR-54-872-002', supplier: 'Brown & Sharpe', type: 'Micrometer', location: 'QC Department', responsible: 'David Brown', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 400 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'Precision Metrology' },
    { id: '7', name: 'Pressure Gauge 500psi', serialNumber: 'SN-007G', itemNumber: 'DWY-DPG-005', supplier: 'Dwyer', type: 'Hydraulics Dept', responsible: 'Jane Smith', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 175 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '495-505 PSI' },
    { id: '8', name: 'Digital Caliper 8"', serialNumber: 'SN-008H', itemNumber: 'FOW-74-101-108', supplier: 'Fowler', type: 'Caliper', location: 'Lab 1', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 90 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm' },
    { id: '9', name: 'Torque Wrench 20-100 Nm', serialNumber: 'SN-009I', itemNumber: 'CDI-1002MFRMH', supplier: 'CDI Torque', type: 'Torque Wrench', location: 'R&D Lab', responsible: 'Emily Davis', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 10 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'ACME Torque Labs' },
    { id: '10', name: 'Micrometer 2-3"', serialNumber: 'SN-010J', itemNumber: 'MIT-103-140', supplier: 'Mitutoyo', type: 'Micrometer', location: 'Machine Shop', responsible: 'Jane Smith', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 360 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'Precision Metrology' },
    { id: '11', name: 'Pressure Gauge 30psi', serialNumber: 'SN-011K', itemNumber: 'WIKA-213-30PSI', supplier: 'WIKA', type: 'Pressure Gauge', location: 'Clean Room', responsible: 'Peter Jones', calibrationFrequency: 'Quarterly', lastCalibrationDate: sub(today, { days: 80 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-003', approvedMeasurements: '29.5-30.5 PSI' },
    { id: '12', name: 'Digital Caliper 4"', serialNumber: 'SN-012L', itemNumber: 'STA-799A-4/100', supplier: 'Starrett', type: 'Caliper', location: 'QC Department', responsible: 'David Brown', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 190 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001' },
    { id: '13', name: 'Micrometer 0-25mm', serialNumber: 'SN-013M', itemNumber: 'MIT-293-340-30', supplier: 'Mitutoyo', type: 'Micrometer', location: 'Lab 2', responsible: 'John Doe', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 50 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'Precision Metrology', approvedMeasurements: '±0.004 mm' },
    { id: '14', name: 'Pressure Gauge 1000psi', serialNumber: 'SN-014N', itemNumber: 'ASH-B4-1000PSI', supplier: 'Ashcroft', type: 'Pressure Gauge', location: 'High Pressure Test', responsible: 'Jane Smith', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 150 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002' },
    { id: '15', name: 'Torque Wrench 10-50 ft-lb', serialNumber: 'SN-015O', itemNumber: 'PROTO-J6062C', supplier: 'Proto', type: 'Torque Wrench', location: 'Assembly Line 1', responsible: 'Mary Williams', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 30 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'ACME Torque Labs' },
];


let gauges: Gauge[] = GAUGE_DATA.map((gauge, index) => {
  const isBlocked = index === 6; // Block gauge with id '7' for demonstration
  const lastCalDate = new Date(gauge.lastCalibrationDate);
  const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
  const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, isBlocked);
  const calibrationHistory = generateCalibrationHistory(gauge.id, gauge.calibrationType, lastCalDate, frequencyInDays, 5);

  return {
    ...gauge,
    nextCalibrationDate: nextCalibrationDate.toISOString(),
    status,
    isBlocked,
    calibrationHistory,
    notificationsSent: 0,
    imageUrl: gauge.imageUrl || `https://picsum.photos/seed/${gauge.id}/600/400`,
  };
});

export async function getAllGauges(): Promise<Gauge[]> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 500));
  return gauges.sort((a, b) => new Date(b.lastCalibrationDate).getTime() - new Date(a.lastCalibrationDate).getTime());
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 200));
  const gauge = gauges.find(gauge => gauge.id === id);
  if (gauge) {
      gauge.calibrationHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
  return gauge;
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 200));
  const gauge = await getGaugeById(gaugeId);
  if (!gauge) {
    return undefined;
  }
  const record = gauge.calibrationHistory.find(r => r.id === recordId);
  if (!record) {
    return undefined;
  }
  return { gauge, record };
}

export async function addGauge(gaugeData: GaugeFormData): Promise<Gauge> {
    await new Promise(resolve => setTimeout(resolve, 300));
    today = new Date();
    const newId = (Math.max(...gauges.map(g => parseInt(g.id))) + 1).toString();
    const lastCalibrationDate = new Date(gaugeData.lastCalibrationDate);
    const frequencyInDays = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency];
    const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalibrationDate, frequencyInDays, false);
    const newGauge: Gauge = {
        id: newId,
        ...gaugeData,
        lastCalibrationDate: lastCalibrationDate.toISOString(),
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        status,
        isBlocked: false,
        calibrationHistory: [], // Start with empty history
        notificationsSent: 0,
        imageUrl: gaugeData.imageUrl || `https://picsum.photos/seed/${newId}/600/400`,
    };
    // Add first record based on form data
    const firstRecord: CalibrationRecord = {
        id: `cal-${newId}-0`,
        gaugeId: newId,
        date: lastCalibrationDate.toISOString(),
        technician: gaugeData.responsible, 
        notes: 'Initial record created with gauge.',
        asFound: 0,
        asLeft: 0,
        isOOT: false,
        type: 'Internal',
    }
    newGauge.calibrationHistory.push(firstRecord);
    
    gauges.push(newGauge);
    return newGauge;
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<Gauge | undefined> {
    await new Promise(resolve => setTimeout(resolve, 300));
    today = new Date();
    const gaugeIndex = gauges.findIndex(g => g.id === id);
    if (gaugeIndex === -1) {
        return undefined;
    }
    const originalGauge = gauges[gaugeIndex];
    const lastCalibrationDate = new Date(gaugeData.lastCalibrationDate);
    const frequencyInDays = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency];
    const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalibrationDate, frequencyInDays, originalGauge.isBlocked);

    const updatedGauge: Gauge = {
        ...originalGauge,
        ...gaugeData,
        lastCalibrationDate: lastCalibrationDate.toISOString(),
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        status,
        imageUrl: gaugeData.imageUrl || originalGauge.imageUrl,
    };
    gauges[gaugeIndex] = updatedGauge;
    return updatedGauge;
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const initialLength = gauges.length;
    gauges = gauges.filter(g => g.id !== id);
    return { success: gauges.length < initialLength };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    await new Promise(resolve => setTimeout(resolve, 100));
    const gaugeIndex = gauges.findIndex(g => g.id === id);
    if (gaugeIndex === -1) {
        return { success: false };
    }
    gauges[gaugeIndex].notificationsSent++;
    return { success: true };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    await new Promise(resolve => setTimeout(resolve, 300));
    today = new Date();
    const gaugeIndex = gauges.findIndex(g => g.id === id);
    if (gaugeIndex === -1) {
        return { success: false };
    }
    const gauge = gauges[gaugeIndex];
    gauge.isBlocked = isBlocked;
    
    const lastCalDate = new Date(gauge.lastCalibrationDate);
    const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
    const { status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, isBlocked);
    gauge.status = status;

    return { success: true, newStatus: status };
}


export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<CalibrationRecord> {
    await new Promise(resolve => setTimeout(resolve, 300));
    today = new Date();
    const gaugeIndex = gauges.findIndex(g => g.id === gaugeId);
    if (gaugeIndex === -1) {
        throw new Error('Gauge not found');
    }
    
    const gauge = gauges[gaugeIndex];

    if (gauge.isBlocked) {
        throw new Error("Cannot add calibration record to a blocked gauge.");
    }
    
    const newRecord: CalibrationRecord = {
        id: `cal-${gaugeId}-${gauge.calibrationHistory.length}`,
        gaugeId: gaugeId,
        ...recordData,
        date: new Date(recordData.date).toISOString(),
    };

    gauge.calibrationHistory.push(newRecord);

    // After adding a new record, check if it's the latest one
    const latestCalibrationDate = gauge.calibrationHistory.reduce((latest, record) => {
        const recordDate = new Date(record.date);
        return recordDate > latest ? recordDate : latest;
    }, new Date(0));

    // If the new record is the most recent, update the gauge's main calibration dates and status
    if (new Date(newRecord.date).getTime() >= latestCalibrationDate.getTime()) {
        const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
        const { nextCalibrationDate, status } = calculateCalibrationDetails(new Date(newRecord.date), frequencyInDays, gauge.isBlocked);
        gauge.lastCalibrationDate = newRecord.date;
        gauge.nextCalibrationDate = nextCalibrationDate.toISOString();
        gauge.status = status;
        gauge.notificationsSent = 0; // Reset notification count on new calibration
    }

    return newRecord;
}

// Corporation Data Functions

export async function getAllCorporations(): Promise<Corporation[]> {
  await new Promise(resolve => setTimeout(resolve, 300));
  return corporations;
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 200));
  return corporations.find(c => c.id === id);
}

export async function addCorporation(corporationData: CorporationFormData): Promise<Corporation> {
  await new Promise(resolve => setTimeout(resolve, 300));
  const newId = (Math.max(0, ...corporations.map(c => parseInt(c.id))) + 1).toString();
  const newCorporation: Corporation = {
    id: newId,
    ...corporationData,
  };
  corporations.push(newCorporation);
  return newCorporation;
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<Corporation | undefined> {
  await new Promise(resolve => setTimeout(resolve, 300));
  const corpIndex = corporations.findIndex(c => c.id === id);
  if (corpIndex === -1) {
    return undefined;
  }
  const originalCorporation = corporations[corpIndex];
  const updatedCorporation = { ...originalCorporation, ...corporationData };
  corporations[corpIndex] = updatedCorporation;
  
  // Also update the name in any gauges that use this corporation
  gauges.forEach(g => {
    if (g.calibratingCorporation === originalCorporation.name) {
      g.calibratingCorporation = updatedCorporation.name;
    }
  });

  return updatedCorporation;
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  await new Promise(resolve => setTimeout(resolve, 300));
  const corpToDelete = corporations.find(c => c.id === id);
  if (!corpToDelete) {
      return { success: false };
  }
  const initialLength = corporations.length;
  corporations = corporations.filter(c => c.id !== id);
  // Also un-assign this corporation from any gauges
  gauges.forEach(g => {
    if (g.calibratingCorporation === corpToDelete.name) {
      g.calibrationType = 'Internal';
      g.calibratingCorporation = undefined;
    }
  });
  return { success: corporations.length < initialLength };
}
