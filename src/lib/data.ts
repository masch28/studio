
'use server';

import { add, differenceInDays, sub } from 'date-fns';
import type { Gauge, GaugeStatus, GaugeFormData, CalibrationRecord, CalibrationRecordFormData, Corporation, CorporationFormData } from './types';
import { FREQUENCY_OPTIONS } from './types';

const today = new Date();

let corporations: Corporation[] = [
    { id: 'corp-1', name: 'Precision Metrology', contactPerson: 'Dr. Evelyn Reed', email: 'e.reed@precisionmetrology.com', phone: '555-0101', address: '123 Measurement Ave', city: 'Metropolis', state: 'CA', zip: '90210' },
    { id: 'corp-2', name: 'ACME Torque Labs', contactPerson: 'Wile E. Coyote', email: 'w.coyote@acmetorque.com', phone: '555-0102', address: '456 Anvil Rd', city: 'Desert Gulch', state: 'AZ', zip: '85001' },
    { id: 'corp-3', name: 'Quantum Measurement Inc.', contactPerson: 'Dr. Alistair Finch', email: 'a.finch@quantmeasure.com', phone: '555-0103', address: '789 Quantum Leap', city: 'Photon Creek', state: 'NM', zip: '87544' },
    { id: 'corp-4', name: 'Stellar Calibration', contactPerson: 'Stella Nova', email: 's.nova@stellarcal.com', phone: '555-0104', address: '101 Galaxy Way', city: 'Star City', state: 'TX', zip: '75001' },
];


let gauges: Gauge[] = [
    { id: '1', name: 'Digital Caliper 6"', serialNumber: 'SN-001A', itemNumber: 'MIT-500-196-30', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 1', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 15 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/1/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm' },
    { id: '2', name: 'Micrometer 0-1"', serialNumber: 'SN-002B', itemNumber: 'STA-1-216', supplier: 'Starrett', type: 'Micrometer', location: 'Machine Shop', responsible: 'Jane Smith', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 340 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/2/600/400`, calibrationType: 'External', calibratingCorporation: 'Precision Metrology', approvedMeasurements: '±0.005 mm' },
    { id: '3', name: 'Pressure Gauge 100psi', serialNumber: 'SN-003C', itemNumber: 'ASH-100-PSI', supplier: 'Ashcroft', type: 'Pressure Gauge', location: 'Test Bench A', responsible: 'Peter Jones', calibrationFrequency: 'Quarterly', lastCalibrationDate: sub(today, { days: 100 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/3/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '98-102 PSI' },
    { id: '4', name: 'Torque Wrench 50-250 ft-lb', serialNumber: 'SN-004D', itemNumber: 'SN-QD3RN250', supplier: 'Snap-on', type: 'Torque Wrench', location: 'Assembly Line 2', responsible: 'Mary Williams', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 200 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/4/600/400`, calibrationType: 'External', calibratingCorporation: 'ACME Torque Labs', approvedMeasurements: '' },
    { id: '5', name: 'Digital Caliper 12"', serialNumber: 'SN-005E', itemNumber: 'MIT-500-173', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 2', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 25 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/5/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.03 mm' },
    { id: '6', name: 'Micrometer 1-2"', serialNumber: 'SN-006F', itemNumber: 'BR-54-872-002', supplier: 'Brown & Sharpe', type: 'Micrometer', location: 'QC Department', responsible: 'David Brown', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 400 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/6/600/400`, calibrationType: 'External', calibratingCorporation: 'Precision Metrology', approvedMeasurements: '' },
    { id: '7', name: 'Pressure Gauge 500psi', serialNumber: 'SN-007G', itemNumber: 'DWY-DPG-005', supplier: 'Dwyer', type: 'Pressure Gauge', location: 'Hydraulics Dept', responsible: 'Jane Smith', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 175 }).toISOString(), notificationsSent: 0, isBlocked: true, blockReason: 'Damaged during use. Sent for repair.', imageUrl: `https://picsum.photos/seed/7/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '495-505 PSI' },
    { id: '8', name: 'Digital Caliper 8"', serialNumber: 'SN-008H', itemNumber: 'FOW-74-101-108', supplier: 'Fowler', type: 'Caliper', location: 'Lab 1', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 90 }).toISOString(), notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/8/600/400`, calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm' },
].map(g => ({
    ...g,
    calibrationHistory: [], // Initially empty, will be populated below
} as Gauge));


let calibrationHistory: CalibrationRecord[] = [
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


// GAUGE FUNCTIONS

export async function getAllGauges(): Promise<Gauge[]> {
    const processedGauges = gauges.map(gauge => {
        const lastCalDate = new Date(gauge.lastCalibrationDate);
        const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
        const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, gauge.isBlocked);

        return {
            ...gauge,
            nextCalibrationDate: nextCalibrationDate.toISOString(),
            status,
        };
    });
    return processedGauges.sort((a, b) => new Date(b.lastCalibrationDate).getTime() - new Date(a.lastCalibrationDate).getTime());
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const gauge = gauges.find(g => g.id === id);
    if (!gauge) return undefined;

    const lastCalDate = new Date(gauge.lastCalibrationDate);
    const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
    const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, gauge.isBlocked);

    return {
        ...gauge,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        status,
    };
}

export async function addGauge(gaugeData: GaugeFormData): Promise<Gauge> {
    const newId = `gauge-${Date.now()}`;
    const newGauge: Gauge = {
        id: newId,
        ...gaugeData,
        lastCalibrationDate: new Date(gaugeData.lastCalibrationDate).toISOString(),
        isBlocked: false,
        notificationsSent: 0,
        calibrationHistory: [],
        imageUrl: gaugeData.imageUrl || `https://picsum.photos/seed/${newId}/600/400`,
        // These are set by the form, just need to satisfy the type
        nextCalibrationDate: '',
        status: 'OK',
    };
    gauges.push(newGauge);

    // Add first record based on form data
    addCalibrationRecord(newId, {
        date: new Date(gaugeData.lastCalibrationDate),
        technician: gaugeData.responsible, 
        notes: 'Initial record created with gauge.',
        asFound: 0,
        asLeft: 0,
        isOOT: false,
        type: 'Internal',
    });

    return newGauge;
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<Gauge | undefined> {
    const gaugeIndex = gauges.findIndex(g => g.id === id);
    if (gaugeIndex === -1) return undefined;

    const updatedGauge = {
        ...gauges[gaugeIndex],
        ...gaugeData,
        lastCalibrationDate: new Date(gaugeData.lastCalibrationDate).toISOString(),
    };
    gauges[gaugeIndex] = updatedGauge;
    return updatedGauge;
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
        const { status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, gauge.isBlocked);
        return { success: true, newStatus: status };
    }
    return { success: false };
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
        ...corporationData,
        id: `corp-${Date.now()}`,
    };
    corporations.push(newCorporation);
    return newCorporation;
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<Corporation | undefined> {
    const corpIndex = corporations.findIndex(c => c.id === id);
    if (corpIndex === -1) return undefined;
    
    const oldName = corporations[corpIndex].name;
    const updatedCorporation = { ...corporationData, id };
    corporations[corpIndex] = updatedCorporation;

    if (oldName !== updatedCorporation.name) {
        gauges.forEach(gauge => {
            if (gauge.calibratingCorporation === oldName) {
                gauge.calibratingCorporation = updatedCorporation.name;
            }
        });
    }

    return updatedCorporation;
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
    const corpToDelete = corporations.find(c => c.id === id);
    if (!corpToDelete) return { success: false };

    corporations = corporations.filter(c => c.id !== id);

    gauges.forEach(gauge => {
        if (gauge.calibratingCorporation === corpToDelete.name) {
            gauge.calibrationType = 'Internal';
            gauge.calibratingCorporation = undefined;
        }
    });

    return { success: true };
}

// USER/RESPONSIBLE FUNCTIONS
export async function getResponsiblePeople(): Promise<string[]> {
    const allGauges = await getAllGauges();
    const uniqueNames = [...new Set(allGauges.map(g => g.responsible))];
    return uniqueNames.sort((a,b) => a.localeCompare(b));
}
