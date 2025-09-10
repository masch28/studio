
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

let nextGaugeId = 1;
let nextCorpId = 1;
let nextPersonId = 1;
let nextContractId = 1;

const today = new Date();

export const people: Person[] = [
    { id: `person-${nextPersonId++}`, name: 'John Doe', email: 'john.doe@example.com', role: 'Admin' },
    { id: `person-${nextPersonId++}`, name: 'Jane Smith', email: 'jane.smith@example.com', role: 'User' },
    { id: `person-${nextPersonId++}`, name: 'Peter Jones', email: 'peter.jones@example.com', role: 'User' },
    { id: `person-${nextPersonId++}`, name: 'Mary Williams', email: 'mary.williams@example.com', role: 'Contact' },
    { id: `person-${nextPersonId++}`, name: 'David Brown', email: 'david.brown@example.com', role: 'Contact' },
  ];

export const corporations: Corporation[] = [
    { id: `corp-${nextCorpId++}`, name: 'Precision Metrology', contactPerson: 'Dr. Evelyn Reed', email: 'e.reed@precisionmetrology.com', phone: '555-0101', address: '123 Measurement Ave', city: 'Metropolis', state: 'CA', zip: '90210' },
    { id: `corp-${nextCorpId++}`, name: 'ACME Torque Labs', contactPerson: 'Wile E. Coyote', email: 'w.coyote@acmetorque.com', phone: '555-0102', address: '456 Anvil Rd', city: 'Desert Gulch', state: 'AZ', zip: '85001' },
    { id: `corp-${nextCorpId++}`, name: 'Quantum Measurement Inc.', contactPerson: 'Dr. Alistair Finch', email: 'a.finch@quantmeasure.com', phone: '555-0103', address: '789 Quantum Leap', city: 'Photon Creek', state: 'NM', zip: '87544' },
    { id: `corp-${nextCorpId++}`, name: 'Stellar Calibration', contactPerson: 'Stella Nova', email: 's.nova@stellarcal.com', phone: '555-0104', address: '101 Galaxy Way', city: 'Star City', state: 'TX', zip: '75001' },
];

export const gauges: Gauge[] = [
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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
      calibrationFrequency: 'Annually'as FrequencyOption,
      lastCalibrationDate: sub(today, { days: 10 }).toISOString(),
      nextCalibrationDate: '', status: 'OK', // Will be calculated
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

// Add sample history
gauges.forEach(gauge => {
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

export const rolePermissions: RolePermissions = {
    Admin: [...PERMISSIONS],
    User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges'],
    Contact: []
};

export const serviceContracts: ServiceContract[] = [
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
