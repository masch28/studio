
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, writeBatch, Timestamp } from 'firebase/firestore';
import { firebaseConfig } from './firebase-config';
import { gauges as sampleGauges, people as samplePeople, corporations as sampleCorporations, serviceContracts as sampleContracts, rolePermissions as sampleRolePermissions } from './data-sample';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function seedDatabase() {
  console.log('Starting database seed process...');

  try {
    // 1. Seed People
    console.log('Seeding people...');
    const peopleBatch = writeBatch(db);
    samplePeople.forEach((person) => {
      const docRef = doc(db, 'people', person.id);
      peopleBatch.set(docRef, person);
    });
    await peopleBatch.commit();
    console.log(`${samplePeople.length} people seeded.`);

    // 2. Seed Corporations
    console.log('Seeding corporations...');
    const corpBatch = writeBatch(db);
    sampleCorporations.forEach((corp) => {
      const docRef = doc(db, 'corporations', corp.id);
      corpBatch.set(docRef, corp);
    });
    await corpBatch.commit();
    console.log(`${sampleCorporations.length} corporations seeded.`);

    // 3. Seed Service Contracts
    console.log('Seeding service contracts...');
    const contractBatch = writeBatch(db);
    sampleContracts.forEach((contract) => {
        const { serviceProvider, gauges, ...contractData } = contract;
        const docRef = doc(db, 'serviceContracts', contract.id);
        contractBatch.set(docRef, {
            ...contractData,
            startDate: Timestamp.fromDate(new Date(contract.startDate)),
            endDate: contract.endDate ? Timestamp.fromDate(new Date(contract.endDate)) : null,
        });
    });
    await contractBatch.commit();
    console.log(`${sampleContracts.length} service contracts seeded.`);
    
    // 4. Link contracts to gauges in the sample data (in memory)
    sampleContracts.forEach(c => {
        c.gaugeIds.forEach(gid => {
            const gauge = sampleGauges.find(g => g.id === gid);
            if (gauge) {
                (gauge as any).serviceContractId = c.id;
            }
        });
    });

    // 5. Seed Gauges (without sub-collections first)
    console.log('Seeding gauges...');
    const gaugesBatch = writeBatch(db);
    for (const gauge of sampleGauges) {
        const { calibrationHistory, ...gaugeData } = gauge;
        const gaugeDocRef = doc(db, 'gauges', gauge.id);
        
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
        
        // Clean up object properties that shouldn't be in Firestore document
        delete (firestoreGaugeData as any).responsible;
        delete (firestoreGaugeData as any).calibratingCorporation;
        delete (firestoreGaugeData as any).serviceProvider;
        delete (firestoreGaugeData as any).serviceContract;
        delete (firestoreGaugeData as any).replacementGauge;
        delete (firestoreGaugeData as any).nextCalibrationDate;
        delete (firestoreGaugeData as any).status;

        gaugesBatch.set(gaugeDocRef, firestoreGaugeData);
    }
    await gaugesBatch.commit();
    console.log(`${sampleGauges.length} gauges seeded.`);

    // 6. Now, seed the calibration history sub-collections
    console.log('Seeding calibration histories...');
    for (const gauge of sampleGauges) {
        if (gauge.calibrationHistory && gauge.calibrationHistory.length > 0) {
            const historyBatch = writeBatch(db);
            gauge.calibrationHistory.forEach((record) => {
                const recordRef = doc(collection(db, 'gauges', gauge.id, 'calibrationHistory'), record.id);
                historyBatch.set(recordRef, {
                    ...record,
                    date: Timestamp.fromDate(new Date(record.date))
                });
            });
            await historyBatch.commit();
        }
    }
    console.log('Calibration histories seeded.');

    // 7. Seed Settings (Permissions)
    console.log('Seeding settings...');
    const settingsDocRef = doc(db, 'settings', 'permissions');
    await setDoc(settingsDocRef, sampleRolePermissions);
    console.log('Permissions settings seeded.');

    // 8. Seed logs (can be empty)
    const logsCol = collection(db, 'logs');
    const emptyLogDoc = doc(logsCol, 'initial_log');
    await setDoc(emptyLogDoc, {
      timestamp: Timestamp.now(),
      action: 'SEED',
      user: 'System',
      details: 'Database seeded successfully.'
    });
    console.log('Initial log entry created.');


    console.log('\nDatabase seeding completed successfully!');
    console.log('Please close this script now (Ctrl+C).');

  } catch (e) {
    console.error('Error seeding database: ', e);
    console.log('Please close this script now (Ctrl+C).');
  }
}

// Check for placeholder values before running
if (firebaseConfig.apiKey.startsWith('AIzaSyCR-') || firebaseConfig.apiKey.includes("YOUR_API_KEY")) {
    console.error("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!");
    console.error("!!! ERROR: Firebase configuration is missing or a placeholder. !!!");
    console.error("!!!                                                         !!!");
    console.error("!!! Please open 'src/lib/firebase-config.ts' and replace    !!!");
    console.error("!!! the placeholder values with your actual Firebase config.!!!");
    console.error("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!");
} else {
    seedDatabase();
}
