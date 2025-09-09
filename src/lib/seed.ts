
'use server';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { sub } from 'date-fns';
import type { Person, Corporation, GaugeFormData, CalibrationRecord, RolePermissions } from '@/lib/types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from '@/lib/types';

const today = new Date();

const PEOPLE_DATA: Omit<Person, 'id'>[] = [
    { name: 'John Doe', email: 'john.doe@example.com', role: 'Admin' },
    { name: 'Jane Smith', email: 'jane.smith@example.com', role: 'User' },
    { name: 'Peter Jones', email: 'peter.jones@example.com', role: 'User' },
    { name: 'Mary Williams', email: 'mary.williams@example.com', role: 'Contact' },
    { name: 'David Brown', email: 'david.brown@example.com', role: 'Contact' },
];

const CORPORATION_DATA: Omit<Corporation, 'id'>[] = [
    { name: 'Precision Metrology', contactPerson: 'Dr. Evelyn Reed', email: 'e.reed@precisionmetrology.com', phone: '555-0101', address: '123 Measurement Ave', city: 'Metropolis', state: 'CA', zip: '90210' },
    { name: 'ACME Torque Labs', contactPerson: 'Wile E. Coyote', email: 'w.coyote@acmetorque.com', phone: '555-0102', address: '456 Anvil Rd', city: 'Desert Gulch', state: 'AZ', zip: '85001' },
    { name: 'Quantum Measurement Inc.', contactPerson: 'Dr. Alistair Finch', email: 'a.finch@quantmeasure.com', phone: '555-0103', address: '789 Quantum Leap', city: 'Photon Creek', state: 'NM', zip: '87544' },
    { name: 'Stellar Calibration', contactPerson: 'Stella Nova', email: 's.nova@stellarcal.com', phone: '555-0104', address: '101 Galaxy Way', city: 'Star City', state: 'TX', zip: '75001' },
];

const getGaugeData = (peopleIds: string[], corpIds: string[]): Omit<GaugeFormData, 'lastCalibrationDate'>[] => [
    { name: 'Digital Caliper 6"', serialNumber: 'SN-001A', itemNumber: 'MIT-500-196-30', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 1', responsibleId: peopleIds[0], calibrationFrequency: 'Semi-annually', calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.02 mm', imageUrl: `https://picsum.photos/seed/1/600/400` },
    { name: 'Micrometer 0-1"', serialNumber: 'SN-002B', itemNumber: 'STA-1-216', supplier: 'Starrett', type: 'Micrometer', location: 'Machine Shop', responsibleId: peopleIds[1], calibrationFrequency: 'Annually', calibrationType: 'External', calibratingCorporationId: corpIds[0], approvedMeasurements: '±0.005 mm', imageUrl: `https://picsum.photos/seed/2/600/400` },
    { name: 'Pressure Gauge 100psi', serialNumber: 'SN-003C', itemNumber: 'ASH-100-PSI', supplier: 'Ashcroft', type: 'Pressure Gauge', location: 'Test Bench A', responsibleId: peopleIds[2], calibrationFrequency: 'Quarterly', calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-002', approvedMeasurements: '98-102 PSI', imageUrl: `https://picsum.photos/seed/3/600/400` },
    { name: 'Torque Wrench 50-250 ft-lb', serialNumber: 'SN-004D', itemNumber: 'SN-QD3RN250', supplier: 'Snap-on', type: 'Torque Wrench', location: 'Assembly Line 2', responsibleId: peopleIds[3], calibrationFrequency: 'Annually', calibrationType: 'External', calibratingCorporationId: corpIds[1], approvedMeasurements: '', imageUrl: `https://picsum.photos/seed/4/600/400` },
    { name: 'Digital Caliper 12"', serialNumber: 'SN-005E', itemNumber: 'MIT-500-173', supplier: 'Mitutoyo', type: 'Caliper', location: 'Lab 2', responsibleId: peopleIds[0], calibrationFrequency: 'Semi-annually', calibrationType: 'Internal', calibrationMethod: 'SOP-CAL-001', approvedMeasurements: '±0.03 mm', imageUrl: `https://picsum.photos/seed/5/600/400` },
    { name: 'Micrometer 1-2"', serialNumber: 'SN-006F', itemNumber: 'BR-54-872-002', supplier: 'Brown & Sharpe', type: 'Micrometer', location: 'QC Department', responsibleId: peopleIds[4], calibrationFrequency: 'Annually', calibrationType: 'External', calibratingCorporationId: corpIds[0], approvedMeasurements: '', imageUrl: `https://picsum.photos/seed/6/600/400` },
];

const getCalibrationHistoryData = (gaugeId: string, type: 'Internal' | 'External', date: string): Omit<CalibrationRecord, 'id' | 'gaugeId'>[] => {
    return [{
        date: date,
        technician: type === 'Internal' ? 'John Doe' : 'External Lab',
        notes: 'Initial calibration.',
        asFound: 0.01,
        asLeft: 0.01,
        isOOT: false,
        type: type,
        certificateUrl: type === 'External' ? 'https://example.com/sample.pdf' : null,
    }];
};

const getRolePermissionsData = (): RolePermissions => ({
    Admin: [...PERMISSIONS],
    User: ['canAddCalibrationRecords'],
    Contact: [],
});


async function seedDatabase() {
    console.log('Starting to seed database...');
    const batch = writeBatch(db);

    // Seed People
    const peopleIds = await Promise.all(PEOPLE_DATA.map(async (data) => {
        const ref = doc(collection(db, 'people'));
        batch.set(ref, data);
        return ref.id;
    }));
    console.log(`${peopleIds.length} people queued.`);

    // Seed Corporations
    const corpIds = await Promise.all(CORPORATION_DATA.map(async (data) => {
        const ref = doc(collection(db, 'corporations'));
        batch.set(ref, data);
        return ref.id;
    }));
    console.log(`${corpIds.length} corporations queued.`);

    // Seed Gauges
    const GAUGE_SEED_DATA = getGaugeData(peopleIds, corpIds);
    await Promise.all(GAUGE_SEED_DATA.map(async (data, index) => {
        const lastCalibrationDate = sub(today, { days: (index * 40) + 15 });
        const gaugeRef = doc(collection(db, 'gauges'));
        batch.set(gaugeRef, {
            ...data,
            lastCalibrationDate: lastCalibrationDate.toISOString(),
            isBlocked: false,
            notificationsSent: 0,
        });

        // Seed initial calibration history
        const historyData = getCalibrationHistoryData(gaugeRef.id, data.calibrationType, lastCalibrationDate.toISOString());
        historyData.forEach(record => {
            const historyRef = doc(collection(db, `gauges/${gaugeRef.id}/calibrationHistory`));
            batch.set(historyRef, record);
        });
    }));
    console.log(`${GAUGE_SEED_DATA.length} gauges and their histories queued.`);

    // Seed Permissions
    const permissionsRef = doc(db, 'settings', 'rolePermissions');
    batch.set(permissionsRef, getRolePermissionsData());
    console.log('Role permissions queued.');

    try {
        await batch.commit();
        console.log('Database seeded successfully!');
    } catch (e) {
        console.error("Error writing batch to Firestore: ", e);
    }
}

seedDatabase();
