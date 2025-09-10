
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
  Timestamp,
  runTransaction,
  DocumentReference,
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
  const gaugeId = gaugeDoc.id;

  const [
    responsibleDoc,
    calibratingCorporationDoc,
    serviceProviderDoc,
    contractDoc,
    historySnapshot,
  ] = await Promise.all([
    gaugeData.responsibleId ? getDoc(doc(db, 'people', gaugeData.responsibleId)) : Promise.resolve(null),
    gaugeData.calibratingCorporationId ? getDoc(doc(db, 'corporations', gaugeData.calibratingCorporationId)) : Promise.resolve(null),
    gaugeData.serviceProviderId ? getDoc(doc(db, 'corporations', gaugeData.serviceProviderId)) : Promise.resolve(null),
    gaugeData.serviceContractId ? getDoc(doc(db, 'serviceContracts', gaugeData.serviceContractId)) : Promise.resolve(null),
    getDocs(collection(db, 'gauge-history', gaugeId, 'calibrations')),
  ]);

  const calibrationHistory = historySnapshot.docs
    .map(d => ({
        id: d.id, 
        ...d.data(),
        date: (d.data().date as Timestamp).toDate().toISOString()
    } as CalibrationRecord))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const lastCalibrationDate = (gaugeData.lastCalibrationDate as Timestamp).toDate();

  const { nextCalibrationDate, status } = calculateCalibrationDetails(
    lastCalibrationDate,
    FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption],
    gaugeData.isBlocked,
    gaugeData.serviceProviderId
  );
  
  let replacementGauge: Gauge | undefined = undefined;
  if(gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement') {
      const replacementGaugeDoc = await getDoc(doc(db, 'gauges', gaugeData.replacementGaugeId));
      if (replacementGaugeDoc.exists()) {
           replacementGauge = (await joinGaugeData(replacementGaugeDoc)) as Gauge;
      }
  }
  
  let serviceContract: ServiceContract | undefined = undefined;
  if(contractDoc && contractDoc.exists()){
      const contractData = contractDoc.data();
      const contractProviderDoc = await getDoc(doc(db, 'corporations', contractData.serviceProviderId));
      if (contractProviderDoc.exists()) {
          serviceContract = {
              id: contractDoc.id,
              ...contractData,
              startDate: (contractData.startDate as Timestamp).toDate().toISOString(),
              endDate: contractData.endDate ? (contractData.endDate as Timestamp).toDate().toISOString() : undefined,
              serviceProvider: {id: contractProviderDoc.id, ...contractProviderDoc.data()} as Corporation,
          } as ServiceContract;
      }
  }


  const gauge: Gauge = {
    id: gaugeId,
    ...gaugeData,
    lastCalibrationDate: lastCalibrationDate.toISOString(),
    nextCalibrationDate,
    status,
    responsible: responsibleDoc?.exists() ? { id: responsibleDoc.id, ...responsibleDoc.data() } as Person : {} as Person,
    calibratingCorporation: calibratingCorporationDoc?.exists() ? { id: calibratingCorporationDoc.id, ...calibratingCorporationDoc.data() } as Corporation : undefined,
    serviceProvider: serviceProviderDoc?.exists() ? { id: serviceProviderDoc.id, ...serviceProviderDoc.data() } as Corporation : undefined,
    calibrationHistory,
    replacementGauge,
    serviceContract,
  };

  return gauge;
}

// --- GAUGE FUNCTIONS ---
export async function getAllGauges(): Promise<Gauge[]> {
  const gaugesSnapshot = await getDocs(collection(db, 'gauges'));
  return Promise.all(gaugesSnapshot.docs.map(joinGaugeData));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  const gaugeDoc = await getDoc(doc(db, 'gauges', id));
  if (!gaugeDoc.exists()) {
    return undefined;
  }
  return joinGaugeData(gaugeDoc);
}


export async function addGauge(gaugeData: GaugeFormData): Promise<{id: string}> {
  const { responsibleId, calibratingCorporationId, ...rest } = gaugeData;
  const newGaugeData = {
    ...rest,
    responsibleId,
    calibratingCorporationId: calibratingCorporationId ?? null,
    isBlocked: false,
    notificationsSent: 0,
  };
  const docRef = await addDoc(collection(db, 'gauges'), newGaugeData);

  await addDoc(collection(db, 'gauge-history', docRef.id, 'calibrations'), {
      date: newGaugeData.lastCalibrationDate,
      technician: 'System',
      notes: 'Initial record created with gauge.',
      asFound: 0,
      asLeft: 0,
      isOOT: false,
      type: 'Internal',
  });
  return { id: docRef.id };
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<{ success: boolean }> {
  await updateDoc(doc(db, 'gauges', id), gaugeData as any);
  return { success: true };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
  await deleteDoc(doc(db, 'gauges', id));
  // Note: Deleting subcollections is not automatic. This would require a Cloud Function for a production app.
  return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    const gaugeRef = doc(db, 'gauges', id);
    await runTransaction(db, async (transaction) => {
        const gaugeDoc = await transaction.get(gaugeRef);
        if(!gaugeDoc.exists()) throw new Error("Gauge not found!");
        const currentSent = gaugeDoc.data().notificationsSent || 0;
        transaction.update(gaugeRef, { notificationsSent: currentSent + 1 });
    });
    return { success: true };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    await updateDoc(doc(db, 'gauges', id), { isBlocked, blockReason: reason || null });
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
}


export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const gaugeRef = doc(db, 'gauges', gaugeId);
    await updateDoc(gaugeRef, {
        serviceProviderId: serviceData.serviceProviderId,
        sentForServiceDate: serviceData.sentForServiceDate,
        expectedReturnDate: serviceData.expectedReturnDate,
        replacementGaugeId: serviceData.replacementGaugeId,
        serviceNotes: serviceData.serviceNotes,
    });
}

export async function returnGaugeFromService(gaugeId: string) {
    const gaugeRef = doc(db, 'gauges', gaugeId);
     await updateDoc(gaugeRef, {
        serviceProviderId: null,
        sentForServiceDate: null,
        expectedReturnDate: null,
        replacementGaugeId: null,
        serviceNotes: null,
    });
}


// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{id: string}> {
  const newRecordRef = await addDoc(collection(db, 'gauge-history', gaugeId, 'calibrations'), recordData as any);
  
  // Update gauge's last calibration date
  await updateDoc(doc(db, 'gauges', gaugeId), {
    lastCalibrationDate: recordData.date,
    notificationsSent: 0,
  });

  return { id: newRecordRef.id };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
    const recordRef = doc(db, 'gauge-history', gaugeId, 'calibrations', recordId);
    await updateDoc(recordRef, recordData as any);

    // After updating, check if this is the latest record and update gauge if necessary
    const historySnapshot = await getDocs(collection(db, 'gauge-history', gaugeId, 'calibrations'));
    const records = historySnapshot.docs.map(d => ({ ...d.data(), date: (d.data().date as Timestamp).toDate() }));
    records.sort((a,b) => b.date.getTime() - a.date.getTime());
    
    if (records.length > 0) {
        await updateDoc(doc(db, 'gauges', gaugeId), { lastCalibrationDate: records[0].date });
    }

    return { success: true };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'gauge-history', gaugeId, 'calibrations', recordId));
    
     // Recalculate last calibration date
    const historySnapshot = await getDocs(collection(db, 'gauge-history', gaugeId, 'calibrations'));
    const records = historySnapshot.docs.map(d => ({ ...d.data(), date: (d.data().date as Timestamp).toDate() }));
    records.sort((a,b) => b.date.getTime() - a.date.getTime());

    const newLastDate = records.length > 0 ? records[0].date : new Date('1970-01-01');
    await updateDoc(doc(db, 'gauges', gaugeId), { lastCalibrationDate: newLastDate });
    
    return { success: true };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  const record = gauge?.calibrationHistory.find(r => r.id === recordId);
  if (!gauge || !record) return undefined;
  return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
  const snapshot = await getDocs(collection(db, 'corporations'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Corporation));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  const docRef = await getDoc(doc(db, 'corporations', id));
  return docRef.exists() ? { id: docRef.id, ...docRef.data() } as Corporation : undefined;
}

export async function addCorporation(corporationData: CorporationFormData): Promise<{id: string}> {
  const docRef = await addDoc(collection(db, 'corporations'), corporationData);
  return {id: docRef.id};
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<{ success: boolean }> {
  await updateDoc(doc(db, 'corporations', id), corporationData);
  return { success: true };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  await deleteDoc(doc(db, 'corporations', id));
  // In a real app, you might need to handle gauges that reference this corporation.
  return { success: true };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
  const snapshot = await getDocs(collection(db, 'people'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Person));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  const docRef = await getDoc(doc(db, 'people', id));
  return docRef.exists() ? { id: docRef.id, ...docRef.data() } as Person : undefined;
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
  const q = query(collection(db, 'gauges'), where('responsibleId', '==', id));
  const querySnapshot = await getDocs(q);
  if (!querySnapshot.empty) {
      throw new Error("Cannot delete a person who is currently responsible for a gauge.");
  }
  await deleteDoc(doc(db, 'people', id));
  return { success: true };
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    const snapshot = await getDocs(collection(db, 'logs'));
    const logs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: (doc.data().timestamp as Timestamp).toDate().toISOString()
    } as LogEntry));
    return logs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{id: string}> {
    const docRef = await addDoc(collection(db, 'logs'), {
        ...data,
        timestamp: new Date()
    });
    return { id: docRef.id };
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    const docRef = await getDoc(doc(db, 'settings', 'rolePermissions'));
    if (docRef.exists()) {
        return docRef.data() as RolePermissions;
    }
    // Default permissions if not set
    return {
      Admin: [...PERMISSIONS],
      User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges'],
      Contact: []
    };
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
    await updateDoc(doc(db, 'settings', 'rolePermissions'), { [role]: perms });
    return { success: true };
}

// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const contractsSnapshot = await getDocs(collection(db, 'serviceContracts'));
    
    return Promise.all(contractsSnapshot.docs.map(async (contractDoc) => {
        const contractData = contractDoc.data();
        const providerDoc = await getDoc(doc(db, 'corporations', contractData.serviceProviderId));
        
        const q = query(collection(db, 'gauges'), where('serviceContractId', '==', contractDoc.id));
        const gaugesSnapshot = await getDocs(q);
        const gauges = await Promise.all(gaugesSnapshot.docs.map(joinGaugeData));

        return {
            id: contractDoc.id,
            ...contractData,
            startDate: (contractData.startDate as Timestamp).toDate().toISOString(),
            endDate: contractData.endDate ? (contractData.endDate as Timestamp).toDate().toISOString() : undefined,
            serviceProvider: {id: providerDoc.id, ...providerDoc.data()} as Corporation,
            gauges,
        } as ServiceContract;
    }));
}


export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const contractDoc = await getDoc(doc(db, 'serviceContracts', id));
    if (!contractDoc.exists()) return undefined;

    const contractData = contractDoc.data();
    const providerDoc = await getDoc(doc(db, 'corporations', contractData.serviceProviderId));
    
    const q = query(collection(db, 'gauges'), where('serviceContractId', '==', contractDoc.id));
    const gaugesSnapshot = await getDocs(q);
    const gauges = await Promise.all(gaugesSnapshot.docs.map(joinGaugeData));

    return {
        id: contractDoc.id,
        ...contractData,
        startDate: (contractData.startDate as Timestamp).toDate().toISOString(),
        endDate: contractData.endDate ? (contractData.endDate as Timestamp).toDate().toISOString() : undefined,
        serviceProvider: { id: providerDoc.id, ...providerDoc.data() } as Corporation,
        gauges,
    } as ServiceContract;
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<{id: string}> {
    const { gaugeIds, ...rest } = contractData;
    const docRef = await addDoc(collection(db, 'serviceContracts'), rest);

    const batch = writeBatch(db);
    gaugeIds.forEach(gaugeId => {
        const gaugeRef = doc(db, 'gauges', gaugeId);
        batch.update(gaugeRef, { serviceContractId: docRef.id });
    });
    await batch.commit();
    return { id: docRef.id };
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    const { gaugeIds, ...rest } = contractData;
    const contractRef = doc(db, 'serviceContracts', id);
    const oldContractDoc = await getDoc(contractRef);
    const oldGaugeIds = (oldContractDoc.data()?.gaugeIds || []) as string[];

    await updateDoc(contractRef, rest);

    const batch = writeBatch(db);
    const allAffectedIds = new Set([...oldGaugeIds, ...gaugeIds]);

    // Unlink old gauges that are no longer in the contract
    oldGaugeIds.forEach(gaugeId => {
        if (!gaugeIds.includes(gaugeId)) {
            const gaugeRef = doc(db, 'gauges', gaugeId);
            batch.update(gaugeRef, { serviceContractId: null });
        }
    });

    // Link new gauges
    gaugeIds.forEach(gaugeId => {
        const gaugeRef = doc(db, 'gauges', gaugeId);
        batch.update(gaugeRef, { serviceContractId: id });
    });

    await batch.commit();

    return { success: true, affectedGaugeIds: Array.from(allAffectedIds) };
}


export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    const contractRef = doc(db, 'serviceContracts', id);
    
    // Unlink gauges first
    const q = query(collection(db, 'gauges'), where('serviceContractId', '==', id));
    const gaugesSnapshot = await getDocs(q);
    const batch = writeBatch(db);
    gaugesSnapshot.forEach(gaugeDoc => {
        batch.update(gaugeDoc.ref, { serviceContractId: null });
    });
    await batch.commit();

    await deleteDoc(contractRef);
    return { success: true };
}


// --- DANGER ZONE ---
export async function resetData() {
    // This is a dangerous operation, only for seeding/dev.
    // In a real app, this would be heavily protected.
    console.log('Resetting database is not implemented for Firestore to prevent accidental data loss.');
    return;
}
