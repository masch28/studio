
'use server';

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, writeBatch, Timestamp } from 'firebase/firestore';
import { firebaseConfig } from './firebase-config';
import { 
    gauges as sampleGauges, 
    people as samplePeople, 
    corporations as sampleCorporations, 
    serviceContracts as sampleContracts, 
    rolePermissions as sampleRolePermissions 
} from './data-sample';

async function seedDatabase() {
  console.log('--- Starting Database Seed Process ---');
  
  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  try {
    // --- 1. Seed People ---
    console.log('\nSeeding people...');
    for (const person of samplePeople) {
      const docRef = doc(db, 'people', person.id);
      await setDoc(docRef, person);
    }
    console.log(` -> ${samplePeople.length} people seeded successfully.`);

    // --- 2. Seed Corporations ---
    console.log('\nSeeding corporations...');
    for (const corp of sampleCorporations) {
      const docRef = doc(db, 'corporations', corp.id);
      await setDoc(docRef, corp);
    }
    console.log(` -> ${sampleCorporations.length} corporations seeded successfully.`);

    // --- 3. Seed Service Contracts ---
    console.log('\nSeeding service contracts...');
     for (const contract of sampleContracts) {
        const { serviceProvider, gauges, ...contractData } = contract; // Exclude nested objects
        const docRef = doc(db, 'serviceContracts', contract.id);
        await setDoc(docRef, {
            ...contractData,
            startDate: Timestamp.fromDate(new Date(contract.startDate)),
            endDate: contract.endDate ? Timestamp.fromDate(new Date(contract.endDate)) : null,
        });
    }
    console.log(` -> ${sampleContracts.length} service contracts seeded successfully.`);
    
    // --- 4. Link Contracts to Gauges (in-memory) before seeding gauges ---
    sampleGauges.forEach(gauge => {
        const contract = sampleContracts.find(c => c.gaugeIds.includes(gauge.id));
        if (contract) {
            (gauge as any).serviceContractId = contract.id;
        }
    });

    // --- 5. Seed Gauges and their Sub-collections ---
    console.log('\nSeeding gauges and their calibration histories...');
    for (const gauge of sampleGauges) {
        const { calibrationHistory, ...gaugeData } = gauge;
        const gaugeDocRef = doc(db, 'gauges', gauge.id);
        
        // Prepare main gauge document data
        const firestoreGaugeData = {
            ...gaugeData,
            lastCalibrationDate: Timestamp.fromDate(new Date(gauge.lastCalibrationDate)),
            responsibleId: gauge.responsible.id,
            calibratingCorporationId: gauge.calibratingCorporation?.id || null,
            serviceProviderId: gauge.serviceProvider?.id || null,
            sentForServiceDate: gauge.sentForServiceDate ? Timestamp.fromDate(new Date(gauge.sentForServiceDate)) : null,
            expectedReturnDate: gauge.expectedReturnDate ? Timestamp.fromDate(new Date(gauge.expectedReturnDate)) : null,
            serviceContractId: (gauge as any).serviceContractId || null,
        };
        
        // Clean up object properties that shouldn't be in the main Firestore document
        delete (firestoreGaugeData as any).responsible;
        delete (firestoreGaugeData as any).calibratingCorporation;
        delete (firestoreGaugeData as any).serviceProvider;
        delete (firestoreGaugeData as any).serviceContract;
        delete (firestoreGaugeData as any).replacementGauge;
        delete (firestoreGaugeData as any).nextCalibrationDate;
        delete (firestoreGaugeData as any).status;

        // Set the main gauge document first and wait for it to complete
        await setDoc(gaugeDocRef, firestoreGaugeData);
        
        // NOW, create a new batch ONLY for the sub-collection
        if (calibrationHistory && calibrationHistory.length > 0) {
            const historyBatch = writeBatch(db);
            calibrationHistory.forEach((record) => {
                const recordRef = doc(collection(db, 'gauges', gauge.id, 'calibrationHistory'), record.id);
                historyBatch.set(recordRef, {
                    ...record,
                    date: Timestamp.fromDate(new Date(record.date))
                });
            });
             await historyBatch.commit();
        }
        console.log(`  - Seeded gauge: ${gauge.name}`);
    }
    console.log(` -> ${sampleGauges.length} gauges and their histories seeded successfully.`);

    // --- 6. Seed Settings (Permissions) ---
    console.log('\nSeeding settings...');
    const settingsDocRef = doc(db, 'settings', 'permissions');
    await setDoc(settingsDocRef, sampleRolePermissions);
    console.log(' -> Permissions settings seeded successfully.');

    // --- 7. Seed Initial Log ---
    const logsCol = collection(db, 'logs');
    const emptyLogDoc = doc(logsCol, 'initial_log');
    await setDoc(emptyLogDoc, {
      timestamp: Timestamp.now(),
      action: 'SEED',
      user: 'System',
      details: 'Database seeded successfully.'
    });
    console.log(' -> Initial log entry created.');

    console.log('\n--- Database Seeding Completed Successfully! ---');

  } catch (e) {
    console.error('\n--- An Error Occurred During Seeding ---');
    console.error(e);
    console.error('--- Please check the error message above. ---');
    process.exit(1);
  }
}

seedDatabase().then(() => {
    // The script will now exit automatically after all awaits are resolved.
    console.log('Seed script finished execution.');
    process.exit(0);
}).catch((e) => {
    console.error('Seeding script failed:', e);
    process.exit(1);
});
