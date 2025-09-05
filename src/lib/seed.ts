
'use server';
import { writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { sub } from 'date-fns';
import type { Gauge, CalibrationRecord, Corporation, FrequencyOption } from '@/lib/types';
import { FREQUENCY_OPTIONS } from '@/lib/types';

const today = new Date();

const CORPORATION_DATA: Omit<Corporation, 'id'>[] = [
    { name: 'Precision Metrology', contactPerson: 'Dr. Evelyn Reed', email: 'e.reed@precisionmetrology.com', phone: '555-0101', address: '123 Measurement Ave', city: 'Metropolis', state: 'CA', zip: '90210' },
    { name: 'ACME Torque Labs', contactPerson: 'Wile E. Coyote', email: 'w.coyote@acmetorque.com', phone: '555-0102', address: '456 Anvil Rd', city: 'Desert Gulch', state: 'AZ', zip: '85001' },
    { name: 'Quantum Measurement Inc.', contactPerson: 'Dr. Alistair Finch', email: 'a.finch@quantmeasure.com', phone: '555-0103', address: '789 Quantum Leap', city: 'Photon Creek', state: 'NM', zip: '87544' },
    { name: 'Stellar Calibration', contactPerson: 'Stella Nova', email: 's.nova@stellarcal.com', phone: '555-0104', address: '101 Galaxy Way', city: 'Star City', state: 'TX', zip: '75001' },
];

const GAUGE_DATA: Omit<Gauge, 'id' | 'nextCalibrationDate' | 'status' | 'calibrationHistory'>[] = [
    { name: 'Digital Caliper 6"', serialNumber: 'SN-001A', itemNumber: 'MIT-500-196-30', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 1', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 15 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm', notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/1/600/400` },
    { name: 'Micrometer 0-1"', serialNumber: 'SN-002B', itemNumber: 'STA-1-216', supplier: 'Starrett', type: 'Micrometer', location: 'Machine Shop', responsible: 'Jane Smith', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 340 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'Precision Metrology', approvedMeasurements: '±0.005 mm', notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/2/600/400` },
    { name: 'Pressure Gauge 100psi', serialNumber: 'SN-003C', itemNumber: 'ASH-100-PSI', supplier: 'Ashcroft', type: 'Pressure Gauge', location: 'Test Bench A', responsible: 'Peter Jones', calibrationFrequency: 'Quarterly', lastCalibrationDate: sub(today, { days: 100 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '98-102 PSI', notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/3/600/400` },
    { name: 'Torque Wrench 50-250 ft-lb', serialNumber: 'SN-004D', itemNumber: 'SN-QD3RN250', supplier: 'Snap-on', type: 'Torque Wrench', location: 'Assembly Line 2', responsible: 'Mary Williams', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 200 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'ACME Torque Labs', approvedMeasurements: '', notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/4/600/400` },
    { name: 'Digital Caliper 12"', serialNumber: 'SN-005E', itemNumber: 'MIT-500-173', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 2', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 25 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.03 mm', notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/5/600/400` },
    { name: 'Micrometer 1-2"', serialNumber: 'SN-006F', itemNumber: 'BR-54-872-002', supplier: 'Brown & Sharpe', type: 'Micrometer', location: 'QC Department', responsible: 'David Brown', calibrationFrequency: 'Annually', lastCalibrationDate: sub(today, { days: 400 }).toISOString(), calibrationType: 'External', calibratingCorporation: 'Precision Metrology', approvedMeasurements: '', notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/6/600/400` },
    { name: 'Pressure Gauge 500psi', serialNumber: 'SN-007G', itemNumber: 'DWY-DPG-005', supplier: 'Dwyer', type: 'Pressure Gauge', location: 'Hydraulics Dept', responsible: 'Jane Smith', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 175 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '495-505 PSI', notificationsSent: 0, isBlocked: true, imageUrl: `https://picsum.photos/seed/7/600/400` },
    { name: 'Digital Caliper 8"', serialNumber: 'SN-008H', itemNumber: 'FOW-74-101-108', supplier: 'Fowler', type: 'Caliper', location: 'Lab 1', responsible: 'John Doe', calibrationFrequency: 'Semi-annually', lastCalibrationDate: sub(today, { days: 90 }).toISOString(), calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm', notificationsSent: 0, isBlocked: false, imageUrl: `https://picsum.photos/seed/8/600/400` },
];


const generateCalibrationHistory = (gaugeType: 'Internal' | 'External', lastCalibrationDate: Date, frequency: number, count: number): Omit<CalibrationRecord, 'id' | 'gaugeId'>[] => {
    const history: Omit<CalibrationRecord, 'id' | 'gaugeId'>[] = [];
    let currentDate = lastCalibrationDate;

    for (let i = 0; i < count; i++) {
        if (gaugeType === 'Internal') {
            const asFound = parseFloat((Math.random() * 0.1 - 0.05).toFixed(4));
            const isOOT = Math.abs(asFound) > 0.03;
            const asLeft = isOOT ? parseFloat((Math.random() * 0.02 - 0.01).toFixed(4)) : asFound;
            
            history.push({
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

export async function seedDatabase() {
    console.log('Starting to seed database...');
    const batch = writeBatch(db);

    // Seed Corporations
    console.log('Seeding corporations...');
    CORPORATION_DATA.forEach(corpData => {
        const corpRef = doc(db, 'corporations', (CORPORATION_DATA.indexOf(corpData) + 1).toString());
        batch.set(corpRef, corpData);
    });
    console.log('Corporations queued for batch write.');


    // Seed Gauges and their Calibration History
    console.log('Seeding gauges and calibration histories...');
    GAUGE_DATA.forEach(gaugeData => {
        const gaugeId = (GAUGE_DATA.indexOf(gaugeData) + 1).toString();
        const gaugeRef = doc(db, 'gauges', gaugeId);
        batch.set(gaugeRef, gaugeData);

        const lastCalDate = new Date(gaugeData.lastCalibrationDate);
        const frequencyInDays = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption];
        const history = generateCalibrationHistory(gaugeData.calibrationType, lastCalDate, frequencyInDays, 5);
        
        history.forEach(record => {
             const historyRef = doc(db, `gauges/${gaugeId}/calibrationHistory`, `cal-seed-${history.indexOf(record)}`);
             batch.set(historyRef, record);
        });
    });
    console.log('Gauges and histories queued for batch write.');

    // Commit the batch
    await batch.commit();
    console.log('Database seeded successfully!');
}
