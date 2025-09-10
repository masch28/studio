

'use server';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  documentId,
  runTransaction,
  Timestamp,
  DocumentReference,
  setDoc,
} from 'firebase/firestore';
import { db } from './firebase-config';
import { add, differenceInDays } from 'date-fns';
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

// --- HELPERS ---

const calculateCalibrationDetails = (
  lastCalibrationDate: Date,
  calibrationFrequency: number,
  isBlocked: boolean,
  serviceProviderId?: string
): { nextCalibrationDate: string; status: GaugeStatus } => {
  const nextCalibrationDate = add(lastCalibrationDate, { days: calibrationFrequency });
  
  if (serviceProviderId) {
    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'In Service' };
  }

  if (isBlocked) {
    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'Blocked' };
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


async function joinGaugeData(gaugeDoc: any): Promise<Gauge> {
    const gaugeData = gaugeDoc.data();

    // Fetch related documents in parallel
    const [
        responsibleDoc,
        calibratingCorpDoc,
        serviceProviderDoc,
        historySnapshot,
        serviceContractDoc,
        replacementGaugeDoc,
    ] = await Promise.all([
        gaugeData.responsibleId ? getDoc(doc(db, 'people', gaugeData.responsibleId)) : Promise.resolve(null),
        gaugeData.calibratingCorporationId ? getDoc(doc(db, 'corporations', gaugeData.calibratingCorporationId)) : Promise.resolve(null),
        gaugeData.serviceProviderId ? getDoc(doc(db, 'corporations', gaugeData.serviceProviderId)) : Promise.resolve(null),
        getDocs(collection(db, `gauges/${gaugeDoc.id}/calibrationHistory`)),
        gaugeData.serviceContractId ? getDoc(doc(db, 'serviceContracts', gaugeData.serviceContractId)) : Promise.resolve(null),
        (gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement') ? getDoc(doc(db, 'gauges', gaugeData.replacementGaugeId)) : Promise.resolve(null),
    ]);

    const responsible = responsibleDoc?.exists() ? { id: responsibleDoc.id, ...responsibleDoc.data() } as Person : null;
    const calibratingCorporation = calibratingCorpDoc?.exists() ? { id: calibratingCorpDoc.id, ...calibratingCorpDoc.data() } as Corporation : undefined;
    const serviceProvider = serviceProviderDoc?.exists() ? { id: serviceProviderDoc.id, ...serviceProviderDoc.data() } as Corporation : undefined;

    const calibrationHistory = historySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        date: (data.date as Timestamp).toDate().toISOString()
      };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const { nextCalibrationDate, status } = calculateCalibrationDetails(
      (gaugeData.lastCalibrationDate as Timestamp).toDate(),
      FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption],
      gaugeData.isBlocked,
      gaugeData.serviceProviderId
    );
    
    let serviceContract: ServiceContract | undefined = undefined;
    if(serviceContractDoc?.exists()) {
      const contractData = serviceContractDoc.data();
      const providerDoc = await getDoc(doc(db, 'corporations', contractData.serviceProviderId));
      if(providerDoc.exists()){
          serviceContract = {
            id: serviceContractDoc.id,
            ...contractData,
            startDate: (contractData.startDate as Timestamp).toDate().toISOString(),
            endDate: contractData.endDate ? (contractData.endDate as Timestamp).toDate().toISOString() : undefined,
            serviceProvider: {id: providerDoc.id, ...providerDoc.data()}
          } as ServiceContract
      }
    }
    
    let replacementGauge: Gauge | undefined = undefined;
    if (replacementGaugeDoc && replacementGaugeDoc.exists()) {
      const repGaugeData = replacementGaugeDoc.data();
      // Basic data, no deep join to avoid loops. Crucially, convert timestamps.
      replacementGauge = { 
          id: replacementGaugeDoc.id, 
          ...repGaugeData,
          lastCalibrationDate: (repGaugeData.lastCalibrationDate as Timestamp).toDate().toISOString(),
          // We don't need the full nested object for the replacement, just enough to display.
          // The status/next date can be simplified or omitted for the replacement representation.
          nextCalibrationDate: new Date().toISOString(), 
          status: 'OK',
          responsible: {} as Person,
          calibrationHistory: [],
      } as Gauge;
    }
    
    return {
        id: gaugeDoc.id,
        ...gaugeData,
        lastCalibrationDate: (gaugeData.lastCalibrationDate as Timestamp).toDate().toISOString(),
        nextCalibrationDate,
        status,
        responsible,
        calibratingCorporation,
        serviceProvider,
        calibrationHistory,
        sentForServiceDate: gaugeData.sentForServiceDate ? (gaugeData.sentForServiceDate as Timestamp).toDate().toISOString() : undefined,
        expectedReturnDate: gaugeData.expectedReturnDate ? (gaugeData.expectedReturnDate as Timestamp).toDate().toISOString() : undefined,
        replacementGauge,
        serviceContract,
    } as Gauge;
}


// --- GAUGE FUNCTIONS ---
export async function getAllGauges(): Promise<Gauge[]> {
  const gaugesSnapshot = await getDocs(collection(db, 'gauges'));
  const allGauges = await Promise.all(gaugesSnapshot.docs.map(doc => joinGaugeData(doc)));
  return allGauges;
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  const gaugeDoc = await getDoc(doc(db, 'gauges', id));
  if (!gaugeDoc.exists()) {
    return undefined;
  }
  return joinGaugeData(gaugeDoc);
}


export async function addGauge(gaugeData: GaugeFormData): Promise<{id: string}> {
  const { lastCalibrationDate, ...restOfData } = gaugeData;
  const newGaugeData = {
    ...restOfData,
    lastCalibrationDate: Timestamp.fromDate(lastCalibrationDate),
    isBlocked: false,
    notificationsSent: 0,
  };
  
  // Step 1: Create the main gauge document
  const newGaugeRef = await addDoc(collection(db, 'gauges'), newGaugeData);
  
  // Step 2: Add the initial history record in the subcollection of the newly created gauge
  const historyCollectionRef = collection(db, `gauges/${newGaugeRef.id}/calibrationHistory`);
  await addDoc(historyCollectionRef, {
    date: Timestamp.fromDate(lastCalibrationDate),
    technician: 'System',
    notes: 'Initial record created with gauge.',
    asFound: 0,
    asLeft: 0,
    isOOT: false,
    type: 'Internal'
  });

  return { id: newGaugeRef.id };
}


export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<{ success: boolean }> {
  const gaugeRef = doc(db, 'gauges', id);
  
  const { lastCalibrationDate, responsibleId, calibratingCorporationId, ...restOfData } = gaugeData;
  
  const updatePayload: { [key: string]: any } = { 
    ...restOfData,
    lastCalibrationDate: Timestamp.fromDate(lastCalibrationDate),
    responsibleId: responsibleId
  };
  
  if (gaugeData.calibratingCorporationId) {
    updatePayload.calibratingCorporationId = gaugeData.calibratingCorporationId;
  } else {
    updatePayload.calibratingCorporationId = null; 
  }

  await updateDoc(gaugeRef, updatePayload);
  
  return { success: true };
}


export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    const gaugeRef = doc(db, "gauges", id);
    // You might want to delete subcollections too, which requires more complex logic
    // For now, we just delete the main document.
    await deleteDoc(gaugeRef);
    return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
  const gaugeRef = doc(db, 'gauges', id);
  const gaugeSnap = await getDoc(gaugeRef);
  if (gaugeSnap.exists()) {
      const currentSent = gaugeSnap.data().notificationsSent || 0;
      await updateDoc(gaugeRef, { notificationsSent: currentSent + 1 });
      return { success: true };
  }
  return { success: false };
}


export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    const gaugeRef = doc(db, 'gauges', id);
    const updateData: {isBlocked: boolean, blockReason?: string} = { isBlocked };
    if (isBlocked) {
        updateData.blockReason = reason;
    } else {
        updateData.blockReason = ''; // Clear reason on unblock
    }
    await updateDoc(gaugeRef, updateData);
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
}


export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): Promise<{ success: true }> {
    const gaugeRef = doc(db, 'gauges', gaugeId);
    await updateDoc(gaugeRef, {
        serviceProviderId: serviceData.serviceProviderId,
        sentForServiceDate: Timestamp.fromDate(serviceData.sentForServiceDate),
        expectedReturnDate: serviceData.expectedReturnDate ? Timestamp.fromDate(serviceData.expectedReturnDate) : null,
        replacementGaugeId: serviceData.replacementGaugeId || null,
        serviceNotes: serviceData.serviceNotes || null,
    });
    return { success: true };
}


export async function returnGaugeFromService(gaugeId: string): Promise<{ success: true }> {
    const gaugeRef = doc(db, 'gauges', gaugeId);
    await updateDoc(gaugeRef, {
        serviceProviderId: null,
        sentForServiceDate: null,
        expectedReturnDate: null,
        replacementGaugeId: null,
        serviceNotes: null,
    });
    return { success: true };
}

// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{id: string}> {
  return await runTransaction(db, async (transaction) => {
    const gaugeRef = doc(db, 'gauges', gaugeId);
    const gaugeDoc = await transaction.get(gaugeRef);
    if (!gaugeDoc.exists()) {
      throw new Error("Gauge not found!");
    }

    const { date, ...restRecordData } = recordData;
    const recordPayload = {
      ...restRecordData,
      date: Timestamp.fromDate(date)
    };

    const historyCollectionRef = collection(db, `gauges/${gaugeId}/calibrationHistory`);
    const newRecordRef = doc(historyCollectionRef); // Get a new ref
    transaction.set(newRecordRef, recordPayload);

    // Update the gauge's last calibration date and reset notifications
    transaction.update(gaugeRef, { 
      lastCalibrationDate: Timestamp.fromDate(date),
      notificationsSent: 0,
    });
    
    return { id: newRecordRef.id };
  });
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
  return await runTransaction(db, async (transaction) => {
    const { date, ...restRecordData } = recordData;
    const recordPayload = {
      ...restRecordData,
      date: Timestamp.fromDate(date)
    };
    
    const recordRef = doc(db, `gauges/${gaugeId}/calibrationHistory`, recordId);
    transaction.update(recordRef, recordPayload);

    // After updating, check if this update affects the gauge's lastCalibrationDate
    const historyCollectionRef = collection(db, 'gauges', gaugeId, 'calibrationHistory');
    const historySnapshot = await getDocs(query(historyCollectionRef)); // This has to be outside transaction
    const records = historySnapshot.docs.map(d => ({...d.data(), date: (d.data().date as Timestamp).toDate()}));
    records.sort((a,b) => b.date.getTime() - a.date.getTime());
    
    if (records.length > 0) {
      const gaugeRef = doc(db, 'gauges', gaugeId);
      // Re-run the update of lastCalibrationDate inside the transaction if needed, but it's tricky.
      // For simplicity, we just update it. A more robust solution might be needed if many parallel updates happen.
      transaction.update(gaugeRef, { lastCalibrationDate: Timestamp.fromDate(records[0].date) });
    }
    
    return { success: true };
  });
}


export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
  const recordRef = doc(db, `gauges/${gaugeId}/calibrationHistory`, recordId);
  await deleteDoc(recordRef);
  
  // Recalculate last calibration date
  const historyCollectionRef = collection(db, 'gauges', gaugeId, 'calibrationHistory');
  const historySnapshot = await getDocs(query(historyCollectionRef));
  const records = historySnapshot.docs.map(d => ({...d.data(), date: (d.data().date as Timestamp).toDate()}));
  records.sort((a,b) => b.date.getTime() - a.date.getTime());

  const newLastDate = records.length > 0 ? records[0].date : new Date('1970-01-01');
  const gaugeRef = doc(db, 'gauges', gaugeId);
  await updateDoc(gaugeRef, { lastCalibrationDate: Timestamp.fromDate(newLastDate) });

  return { success: true };
}


export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  const recordDoc = await getDoc(doc(db, `gauges/${gaugeId}/calibrationHistory`, recordId));
  
  if (!gauge || !recordDoc.exists()) return undefined;
  
  const recordData = recordDoc.data();
  const record = {
    id: recordDoc.id,
    ...recordData,
    date: (recordData.date as Timestamp).toDate().toISOString(),
  } as CalibrationRecord;

  return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
  const snapshot = await getDocs(collection(db, 'corporations'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Corporation));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  const docRef = doc(db, 'corporations', id);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Corporation : undefined;
}

export async function addCorporation(corporationData: CorporationFormData): Promise<{id: string}> {
  const docRef = await addDoc(collection(db, 'corporations'), corporationData);
  return {id: docRef.id};
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<{ success: boolean }> {
  await updateDoc(doc(db, 'corporations', id), corporationData as any);
  return { success: true };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  await deleteDoc(doc(db, 'corporations', id));
  // Note: This does not automatically un-assign the corporation from gauges.
  // A more robust implementation would use a cloud function to handle this.
  return { success: true };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
  const snapshot = await getDocs(collection(db, 'people'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Person));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  const docRef = doc(db, 'people', id);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Person : undefined;
}

export async function addPerson(personData: PersonFormData): Promise<{id: string}> {
  const docRef = await addDoc(collection(db, 'people'), personData);
  return {id: docRef.id};
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<{ success: boolean }> {
  await updateDoc(doc(db, 'people', id), personData);
  return { success: true };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
  // Check if person is responsible for any gauges
  const q = query(collection(db, 'gauges'), where('responsibleId', '==', id));
  const snapshot = await getDocs(q);
  if (!snapshot.empty) {
    throw new Error('Cannot delete a person who is currently responsible for one or more gauges.');
  }
  await deleteDoc(doc(db, 'people', id));
  return { success: true };
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
  const snapshot = await getDocs(collection(db, 'logs'));
  const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), timestamp: (doc.data().timestamp as Timestamp).toDate().toISOString() } as LogEntry));
  return logs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{id: string}> {
  const newLog = {
    ...data,
    timestamp: Timestamp.now()
  };
  const docRef = await addDoc(collection(db, 'logs'), newLog);
  return { id: docRef.id };
}


// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    const docRef = doc(db, 'settings', 'rolePermissions');
    const docSnap = await getDoc(docRef);
    if(docSnap.exists()){
        return docSnap.data() as RolePermissions;
    }
    // Return default if not found
    return {
      Admin: [...PERMISSIONS],
      User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges', 'canManageContracts'],
      Contact: [],
    };
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
  const docRef = doc(db, 'settings', 'rolePermissions');
  await updateDoc(docRef, { [role]: perms });
  return { success: true };
}

// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const contractsSnapshot = await getDocs(collection(db, 'serviceContracts'));
    const contracts = await Promise.all(contractsSnapshot.docs.map(async (docRef) => {
        const contractData = docRef.data();
        const providerDoc = await getDoc(doc(db, 'corporations', contractData.serviceProviderId));
        const provider = providerDoc.exists() ? {id: providerDoc.id, ...providerDoc.data()} as Corporation : null;

        const gaugesQuery = query(collection(db, 'gauges'), where('serviceContractId', '==', docRef.id));
        const gaugesSnapshot = await getDocs(gaugesQuery);
        const gauges = gaugesSnapshot.docs.map(d => {
            const gaugeData = d.data();
            return {
                id: d.id, 
                ...gaugeData,
                lastCalibrationDate: (gaugeData.lastCalibrationDate as Timestamp).toDate().toISOString(),
                sentForServiceDate: gaugeData.sentForServiceDate ? (gaugeData.sentForServiceDate as Timestamp).toDate().toISOString() : undefined,
                expectedReturnDate: gaugeData.expectedReturnDate ? (gaugeData.expectedReturnDate as Timestamp).toDate().toISOString() : undefined,
                // These fields are not deeply joined for this view, but dates must be converted
                nextCalibrationDate: new Date().toISOString(), 
                responsible: {} as Person,
                calibrationHistory: [],
            }
        }) as Gauge[];

        return {
            id: docRef.id,
            ...contractData,
            startDate: (contractData.startDate as Timestamp).toDate().toISOString(),
            endDate: contractData.endDate ? (contractData.endDate as Timestamp).toDate().toISOString() : undefined,
            serviceProvider: provider,
            gauges: gauges
        } as ServiceContract;
    }));
    return contracts.filter(c => c.serviceProvider !== null);
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
  const contractDoc = await getDoc(doc(db, 'serviceContracts', id));
  if (!contractDoc.exists()) return undefined;
  
  const contractData = contractDoc.data();
  const providerDoc = await getDoc(doc(db, 'corporations', contractData.serviceProviderId));
  const provider = providerDoc.exists() ? {id: providerDoc.id, ...providerDoc.data()} as Corporation : undefined;

  const gaugesQuery = query(collection(db, 'gauges'), where('serviceContractId', '==', id));
  const gaugesSnapshot = await getDocs(gaugesQuery);
  const gauges = gaugesSnapshot.docs.map(d => {
    const gaugeData = d.data();
    return {
        id: d.id, 
        ...gaugeData,
        lastCalibrationDate: (gaugeData.lastCalibrationDate as Timestamp).toDate().toISOString(),
        sentForServiceDate: gaugeData.sentForServiceDate ? (gaugeData.sentForServiceDate as Timestamp).toDate().toISOString() : undefined,
        expectedReturnDate: gaugeData.expectedReturnDate ? (gaugeData.expectedReturnDate as Timestamp).toDate().toISOString() : undefined,
        // These fields are not deeply joined for this view, but dates must be converted
        nextCalibrationDate: new Date().toISOString(), 
        responsible: {} as Person,
        calibrationHistory: [],
    }
  }) as Gauge[];

  return {
      id,
      ...contractData,
      startDate: (contractData.startDate as Timestamp).toDate().toISOString(),
      endDate: contractData.endDate ? (contractData.endDate as Timestamp).toDate().toISOString() : undefined,
      serviceProvider: provider,
      gauges
  } as ServiceContract
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<{id: string}> {
    const batch = writeBatch(db);
    
    const { gaugeIds, startDate, endDate, ...restData } = contractData;
    const newContractData = {
        ...restData,
        startDate: Timestamp.fromDate(startDate),
        endDate: endDate ? Timestamp.fromDate(endDate) : null,
    };
    
    const newContractRef = doc(collection(db, 'serviceContracts'));
    batch.set(newContractRef, newContractData);

    gaugeIds.forEach(gaugeId => {
        const gaugeRef = doc(db, 'gauges', gaugeId);
        batch.update(gaugeRef, { serviceContractId: newContractRef.id });
    });

    await batch.commit();
    return { id: newContractRef.id };
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    const batch = writeBatch(db);
    const contractRef = doc(db, 'serviceContracts', id);

    // Get current state to find out which gauges to unlink
    const currentGaugesQuery = query(collection(db, 'gauges'), where('serviceContractId', '==', id));
    const currentGaugesSnapshot = await getDocs(currentGaugesQuery);
    const oldGaugeIds = currentGaugesSnapshot.docs.map(d => d.id);
    
    const { gaugeIds: newGaugeIds, startDate, endDate, ...restData } = contractData;
    const updatedContractData = {
        ...restData,
        startDate: Timestamp.fromDate(startDate),
        endDate: endDate ? Timestamp.fromDate(endDate) : null,
    };
    batch.update(contractRef, updatedContractData);

    const affectedGaugeIds = new Set([...oldGaugeIds, ...newGaugeIds]);

    // Unlink old gauges
    oldGaugeIds.forEach(gaugeId => {
        if (!newGaugeIds.includes(gaugeId)) {
            const gaugeRef = doc(db, 'gauges', gaugeId);
            batch.update(gaugeRef, { serviceContractId: null });
        }
    });

    // Link new gauges
    newGaugeIds.forEach(gaugeId => {
        const gaugeRef = doc(db, 'gauges', gaugeId);
        batch.update(gaugeRef, { serviceContractId: id });
    });
    
    await batch.commit();
    return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
}


export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    const batch = writeBatch(db);
    const contractRef = doc(db, 'serviceContracts', id);

    const gaugesQuery = query(collection(db, 'gauges'), where('serviceContractId', '==', id));
    const gaugesSnapshot = await getDocs(gaugesQuery);
    gaugesSnapshot.forEach(gaugeDoc => {
        batch.update(gaugeDoc.ref, { serviceContractId: null });
    });
    
    batch.delete(contractRef);
    await batch.commit();
    return { success: true };
}


// --- DANGER ZONE ---
export async function resetData() {
    try {
        const gauges = require('../../../seed-data/gauges.json');
        const people = require('../../../seed-data/people.json');
        const corporations = require('../../../seed-data/corporations.json');
        const gaugeHistory = require('../../../seed-data/gauge-history.json');
        const serviceContracts = require('../../../seed-data/serviceContracts.json');
        
        const batch = writeBatch(db);

        // Clear existing collections
        const collectionsToDelete = ['gauges', 'people', 'corporations', 'logs', 'serviceContracts'];
        for (const coll of collectionsToDelete) {
            const snapshot = await getDocs(collection(db, coll));
            snapshot.docs.forEach(doc => batch.delete(doc.ref));
        }
        await batch.commit();
        
        // Start a new batch for seeding
        const seedBatch = writeBatch(db);

        // Seed people
        for (const id in people) {
            seedBatch.set(doc(db, 'people', id), people[id]);
        }

        // Seed corporations
        for (const id in corporations) {
            seedBatch.set(doc(db, 'corporations', id), corporations[id]);
        }
        
        // Seed gauges and their history
        for (const id in gauges) {
            const gaugeData = gauges[id];
            const { lastCalibrationDate, expectedReturnDate, sentForServiceDate, ...rest } = gaugeData;
            const gaugeDocRef = doc(db, 'gauges', id);
            
            const seedPayload: any = {...rest};
            if(lastCalibrationDate) seedPayload.lastCalibrationDate = Timestamp.fromDate(new Date(lastCalibrationDate));
            if(expectedReturnDate) seedPayload.expectedReturnDate = Timestamp.fromDate(new Date(expectedReturnDate));
            if(sentForServiceDate) seedPayload.sentForServiceDate = Timestamp.fromDate(new Date(sentForServiceDate));
            
            seedBatch.set(gaugeDocRef, seedPayload);
            
             // Seed history for this gauge
            if (gaugeHistory[id]) {
                for (const historyId in gaugeHistory[id]) {
                    const historyData = gaugeHistory[id][historyId];
                    const historyDocRef = doc(db, `gauges/${id}/calibrationHistory`, historyId);
                    seedBatch.set(historyDocRef, {
                        ...historyData,
                        date: Timestamp.fromDate(new Date(historyData.date))
                    });
                }
            }
        }
        
        // Seed Service Contracts
        for (const id in serviceContracts) {
            const contractData = serviceContracts[id];
            const { startDate, ...rest } = contractData;
            const contractDocRef = doc(db, 'serviceContracts', id);
            seedBatch.set(contractDocRef, {
                ...rest,
                startDate: Timestamp.fromDate(new Date(startDate))
            });
        }
        
        // Set default permissions
        seedBatch.set(doc(db, 'settings', 'rolePermissions'), {
          Admin: [...PERMISSIONS],
          User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges', 'canManageContracts'],
          Contact: [],
        });


        await seedBatch.commit();
        return { success: true };
    } catch(e) {
        console.error("Error resetting data:", e);
        // This is a more informative error message that can be caught in the action.
        if (e instanceof Error) {
            throw new Error(`Failed to reset data due to a server error: ${e.message}`);
        }
        throw new Error('An unknown error occurred during data reset.');
    }
}
