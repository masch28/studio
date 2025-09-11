
import { add as dateAdd, differenceInDays } from 'date-fns';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  Timestamp,
  orderBy,
  limit,
} from 'firebase/firestore';
import { adminDb } from './firebase-admin';
import type {
  Gauge,
  GaugeStatus,
  CalibrationRecord,
  Person,
  Corporation,
  GaugeFormData,
  FrequencyOption,
  CalibrationRecordFormData,
  CorporationFormData,
  PersonFormData,
  UserRole,
  Permission,
  RolePermissions,
  LogEntry,
  ServiceFormData,
  ServiceContract,
  CompanyInfo,
  ServiceContractFormData,
} from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';

if (!adminDb) {
    throw new Error("Firebase Admin SDK is not initialized.");
}

// Firestore collection references
const gaugesCol = collection(adminDb, 'gauges');
const peopleCol = collection(adminDb, 'people');
const corporationsCol = collection(adminDb, 'corporations');
const settingsDoc = (path: string) => doc(adminDb, `settings/${path}`);
const logsCol = collection(adminDb, 'logs');
const contractsCol = collection(adminDb, 'serviceContracts');

// --- Helper Functions ---

// Converts Firestore Timestamps to ISO strings in a nested object
const convertTimestampsToISO = (obj: any): any => {
    if (!obj) return obj;
    if (Array.isArray(obj)) {
        return obj.map(item => convertTimestampsToISO(item));
    }
    if (typeof obj === 'object' && obj !== null) {
        if (obj instanceof Timestamp) {
            return obj.toDate().toISOString();
        }
        const newObj: { [key: string]: any } = {};
        for (const key in obj) {
            newObj[key] = convertTimestampsToISO(obj[key]);
        }
        return newObj;
    }
    return obj;
};

function calculateCalibrationDetails(
  gaugeId: string,
  gaugeData: any
): { nextCalibrationDate: string; status: GaugeStatus } {
  const lastCalibrationDate = (gaugeData.lastCalibrationDate as Timestamp).toDate();
  const calibrationFrequency = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption];
  const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: calibrationFrequency });
  
  if (gaugeData.isBlocked) {
    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'Blocked' };
  }
  
  if (gaugeData.serviceProviderId) {
    return { nextCalibrationDate: nextCalibrationDate.toISOString(), status: 'In Service' };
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


async function joinGaugeData(docSnap: FirebaseFirestore.DocumentSnapshot): Promise<Gauge> {
    const gaugeData = docSnap.data();
    if (!gaugeData) {
        throw new Error(`Gauge data not found for doc: ${docSnap.id}`);
    }

    const gaugeId = docSnap.id;
    const { nextCalibrationDate, status } = calculateCalibrationDetails(gaugeId, gaugeData);

    // Fetch related documents in parallel
    const [
        responsibleSnap,
        calibratingCorporationSnap,
        serviceProviderSnap,
        historySnap,
        contractSnap,
    ] = await Promise.all([
        gaugeData.responsibleId ? getDoc(doc(peopleCol, gaugeData.responsibleId)) : Promise.resolve(null),
        gaugeData.calibratingCorporationId ? getDoc(doc(corporationsCol, gaugeData.calibratingCorporationId)) : Promise.resolve(null),
        gaugeData.serviceProviderId ? getDoc(doc(corporationsCol, gaugeData.serviceProviderId)) : Promise.resolve(null),
        getDocs(query(collection(adminDb!, `gauges/${gaugeId}/calibrationHistory`), orderBy('date', 'desc'))),
        gaugeData.serviceContractId ? getDoc(doc(contractsCol, gaugeData.serviceContractId)) : Promise.resolve(null),
    ]);

    let replacementGaugeData = null;
    if (gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement') {
        const replacementSnap = await getDoc(doc(gaugesCol, gaugeData.replacementGaugeId));
        if(replacementSnap.exists()) {
            const rg = replacementSnap.data();
            replacementGaugeData = { id: replacementSnap.id, name: rg.name, itemNumber: rg.itemNumber } as Gauge;
        }
    }
    
    let serviceContractData = undefined;
    if(contractSnap?.exists()){
        const sc = contractSnap.data();
        const scProviderSnap = sc.serviceProviderId ? await getDoc(doc(corporationsCol, sc.serviceProviderId)) : null;
        serviceContractData = {
            id: contractSnap.id,
            ...sc,
            serviceProvider: scProviderSnap?.exists() ? { id: scProviderSnap.id, ...scProviderSnap.data() } : undefined,
        }
    }


    const joinedData: Gauge = {
        id: gaugeId,
        ...gaugeData,
        nextCalibrationDate,
        status,
        responsible: responsibleSnap?.exists() ? { id: responsibleSnap.id, ...responsibleSnap.data() } : undefined,
        calibratingCorporation: calibratingCorporationSnap?.exists() ? { id: calibratingCorporationSnap.id, ...calibratingCorporationSnap.data() } : undefined,
        serviceProvider: serviceProviderSnap?.exists() ? { id: serviceProviderSnap.id, ...serviceProviderSnap.data() } : undefined,
        calibrationHistory: historySnap.docs.map(d => ({ id: d.id, gaugeId, ...d.data() })),
        replacementGauge: replacementGaugeData,
        serviceContract: serviceContractData,
    };
    
    // Firestore Timestamps need to be converted to strings for client-side consumption
    return convertTimestampsToISO(joinedData);
}

// --- Gauge Functions ---
export async function getAllGauges(): Promise<Gauge[]> {
  if (!adminDb) return [];
  const snapshot = await getDocs(query(gaugesCol, orderBy('name')));
  return Promise.all(snapshot.docs.map(joinGaugeData));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  if (!adminDb) return undefined;
  const docSnap = await getDoc(doc(gaugesCol, id));
  if (!docSnap.exists()) {
    return undefined;
  }
  return joinGaugeData(docSnap);
}

export async function addGauge(gaugeData: GaugeFormData): Promise<{ id: string }> {
  const dataWithTimestamp = {
    ...gaugeData,
    lastCalibrationDate: Timestamp.fromDate(new Date(gaugeData.lastCalibrationDate)),
    purchaseDate: gaugeData.purchaseDate ? Timestamp.fromDate(new Date(gaugeData.purchaseDate)) : null,
    isBlocked: false,
    notificationsSent: 0
  };
  const docRef = await addDoc(gaugesCol, dataWithTimestamp);

  // Add initial calibration record
  const historyCol = collection(adminDb!, `gauges/${docRef.id}/calibrationHistory`);
  await addDoc(historyCol, {
      date: dataWithTimestamp.lastCalibrationDate,
      technician: 'System',
      notes: 'Initial record created with gauge.',
      asFound: 0,
      asLeft: 0,
      isOOT: false,
      type: 'Internal'
  });
  
  return { id: docRef.id };
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<{ success: boolean }> {
  const dataWithTimestamp = {
    ...gaugeData,
    lastCalibrationDate: Timestamp.fromDate(new Date(gaugeData.lastCalibrationDate)),
    purchaseDate: gaugeData.purchaseDate ? Timestamp.fromDate(new Date(gaugeData.purchaseDate)) : null,
  };
  await updateDoc(doc(gaugesCol, id), dataWithTimestamp as any);
  return { success: true };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
  const batch = writeBatch(adminDb!);
  // Delete subcollection
  const historyCol = collection(adminDb!, `gauges/${id}/calibrationHistory`);
  const historySnap = await getDocs(historyCol);
  historySnap.docs.forEach(d => batch.delete(d.ref));
  // Delete main document
  batch.delete(doc(gaugesCol, id));
  await batch.commit();
  return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
  const gaugeDoc = await getDoc(doc(gaugesCol, id));
  if(gaugeDoc.exists()){
    const currentSent = gaugeDoc.data().notificationsSent || 0;
    await updateDoc(doc(gaugesCol, id), { notificationsSent: currentSent + 1 });
    return { success: true };
  }
  return { success: false };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    const gaugeRef = doc(gaugesCol, id);
    const updateData: any = { isBlocked };
    if (isBlocked) {
        updateData.blockReason = reason;
    } else {
        updateData.blockReason = null;
    }
    await updateDoc(gaugeRef, updateData);
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
}

export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): Promise<{ success: true }> {
    const dataWithTimestamp = {
        ...serviceData,
        sentForServiceDate: Timestamp.fromDate(new Date(serviceData.sentForServiceDate)),
        expectedReturnDate: serviceData.expectedReturnDate ? Timestamp.fromDate(new Date(serviceData.expectedReturnDate)) : null,
    };
    await updateDoc(doc(gaugesCol, gaugeId), dataWithTimestamp as any);
    return { success: true };
}

export async function returnGaugeFromService(gaugeId: string): Promise<{ success: true }> {
    await updateDoc(doc(gaugesCol, gaugeId), {
        serviceProviderId: null,
        sentForServiceDate: null,
        expectedReturnDate: null,
        replacementGaugeId: null,
        serviceNotes: null,
    });
    return { success: true };
}

// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{ id: string }> {
  const historyCol = collection(adminDb!, `gauges/${gaugeId}/calibrationHistory`);
  const dataWithTimestamp = {
    ...recordData,
    date: Timestamp.fromDate(new Date(recordData.date)),
  };
  const docRef = await addDoc(historyCol, dataWithTimestamp);

  // Update last calibration date on the gauge
  const historySnap = await getDocs(query(historyCol, orderBy('date', 'desc'), limit(1)));
  if (!historySnap.empty) {
    const latestRecord = historySnap.docs[0].data();
    await updateDoc(doc(gaugesCol, gaugeId), { 
        lastCalibrationDate: latestRecord.date,
        notificationsSent: 0,
    });
  }
  
  return { id: docRef.id };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
  const historyCol = collection(adminDb!, `gauges/${gaugeId}/calibrationHistory`);
  const dataWithTimestamp = {
    ...recordData,
    date: Timestamp.fromDate(new Date(recordData.date)),
  };
  await updateDoc(doc(historyCol, recordId), dataWithTimestamp as any);

  // Update last calibration date on the gauge
  const historySnap = await getDocs(query(historyCol, orderBy('date', 'desc'), limit(1)));
  if (!historySnap.empty) {
    const latestRecord = historySnap.docs[0].data();
    await updateDoc(doc(gaugesCol, gaugeId), { lastCalibrationDate: latestRecord.date });
  }
    
  return { success: true };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
  const historyCol = collection(adminDb!, `gauges/${gaugeId}/calibrationHistory`);
  await deleteDoc(doc(historyCol, recordId));

  const historySnap = await getDocs(query(historyCol, orderBy('date', 'desc'), limit(1)));
  if (!historySnap.empty) {
      const latestRecord = historySnap.docs[0].data();
      await updateDoc(doc(gaugesCol, gaugeId), { lastCalibrationDate: latestRecord.date });
  } else {
      // If no records are left, we have to do something... maybe reset to an initial state?
      // For now, we'll just leave it, but this could be a problem.
      console.warn(`All calibration records for gauge ${gaugeId} were deleted.`);
  }

  return { success: true };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  if (!gauge) return undefined;
  
  const recordDoc = await getDoc(doc(adminDb!, `gauges/${gaugeId}/calibrationHistory`, recordId));
  if(!recordDoc.exists()) return undefined;

  return { 
      gauge,
      record: convertTimestampsToISO({id: recordId, gaugeId, ...recordDoc.data()})
    };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
  if (!adminDb) return [];
  const snapshot = await getDocs(query(corporationsCol, orderBy('name')));
  return snapshot.docs.map(d => convertTimestampsToISO({ id: d.id, ...d.data() }));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  if (!adminDb) return undefined;
  const docSnap = await getDoc(doc(corporationsCol, id));
  if (!docSnap.exists()) return undefined;
  return convertTimestampsToISO({ id, ...docSnap.data() });
}

export async function addCorporation(corporationData: CorporationFormData): Promise<{ id: string }> {
  const docRef = await addDoc(corporationsCol, corporationData);
  return { id: docRef.id };
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<{ success: boolean }> {
  await updateDoc(doc(corporationsCol, id), corporationData);
  return { success: true };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  // Unset this corporation from any gauges that might be using it
  const batch = writeBatch(adminDb!);
  const q = query(gaugesCol, where('calibratingCorporationId', '==', id));
  const querySnapshot = await getDocs(q);
  querySnapshot.forEach(d => {
    batch.update(d.ref, { calibratingCorporationId: null, calibrationType: 'Internal' });
  });

  batch.delete(doc(corporationsCol, id));
  await batch.commit();
  return { success: true };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
  if (!adminDb) return [];
  const snapshot = await getDocs(query(peopleCol, orderBy('name')));
  return snapshot.docs.map(d => convertTimestampsToISO({ id: d.id, ...d.data() }));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  if (!adminDb) return undefined;
  const docSnap = await getDoc(doc(peopleCol, id));
  if (!docSnap.exists()) return undefined;
  return convertTimestampsToISO({ id, ...docSnap.data() });
}

export async function addPerson(personData: PersonFormData): Promise<{ id: string }> {
  const docRef = await addDoc(peopleCol, personData);
  return { id: docRef.id };
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<{ success: boolean }> {
  await updateDoc(doc(peopleCol, id), personData as any);
  return { success: true };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
    // Find a fallback person (first admin or first person)
    const adminQuery = query(peopleCol, where('role', '==', 'Admin'), limit(1));
    let fallbackSnap = await getDocs(adminQuery);
    if(fallbackSnap.empty || (fallbackSnap.docs[0].id === id && fallbackSnap.size === 1)){
        const allQuery = query(peopleCol, limit(2));
        fallbackSnap = await getDocs(allQuery);
    }
    const fallbackDoc = fallbackSnap.docs.find(d => d.id !== id);
    if(!fallbackDoc){
        throw new Error("Cannot delete the last person in the system.");
    }
    const fallbackId = fallbackDoc.id;

    // Reassign gauges
    const batch = writeBatch(adminDb!);
    const q = query(gaugesCol, where('responsibleId', '==', id));
    const gaugeSnaps = await getDocs(q);
    gaugeSnaps.forEach(d => {
        batch.update(d.ref, { responsibleId: fallbackId });
    });

    batch.delete(doc(peopleCol, id));
    await batch.commit();

    return { success: true };
}


// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    if (!adminDb) return [];
    const snapshot = await getDocs(query(logsCol, orderBy('timestamp', 'desc'), limit(100)));
    return snapshot.docs.map(d => convertTimestampsToISO({id: d.id, ...d.data()}));
}

export async function createLogEntry(data: Omit<LogEntry, 'id' | 'timestamp'>): Promise<{ id: string }> {
  const newLog = {
    ...data,
    timestamp: Timestamp.now()
  };
  const docRef = await addDoc(logsCol, newLog);
  return { id: docRef.id };
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    if (!adminDb) return { Admin: [], User: [], Contact: []};
    const docSnap = await getDoc(settingsDoc('permissions'));
    if(docSnap.exists()){
        return docSnap.data() as RolePermissions;
    }
    // Default permissions
    return {
        Admin: [...PERMISSIONS],
        User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges'],
        Contact: [],
    };
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
    await updateDoc(settingsDoc('permissions'), { [role]: perms });
    return { success: true };
}

export async function getCompanyInfo(): Promise<any> {
    if (!adminDb) return { name: 'ACME Corporation', address: '123 Main St', city: 'Anytown, USA 12345', logoUrl: 'https://placehold.co/200x50?text=ACME+Corp' };
    const docSnap = await getDoc(settingsDoc('company'));
    if(docSnap.exists()){
        return docSnap.data();
    }
    // Default info
    return {
        name: 'ACME Corporation',
        address: '123 Main St',
        city: 'Anytown, USA 12345',
        logoUrl: 'https://placehold.co/200x50?text=ACME+Corp'
    };
}

export async function updateCompanyInfo(data: any): Promise<{ success: boolean }> {
    await updateDoc(settingsDoc('company'), data, { merge: true });
    return { success: true };
}

// --- SERVICE CONTRACT FUNCTIONS ---

export async function getAllServiceContracts(): Promise<any[]> {
    if (!adminDb) return [];
    const snapshot = await getDocs(query(contractsCol, orderBy('contractId')));
    return Promise.all(snapshot.docs.map(async d => {
        const contract = d.data();
        const providerSnap = contract.serviceProviderId ? await getDoc(doc(corporationsCol, contract.serviceProviderId)) : null;

        let gaugeInfo: any[] = [];
        if(contract.gaugeIds && contract.gaugeIds.length > 0){
             const gaugeQuery = query(gaugesCol, where('__name__', 'in', contract.gaugeIds));
             const gaugeSnaps = await getDocs(gaugeQuery);
             gaugeInfo = gaugeSnaps.docs.map(g => ({id: g.id, name: g.data().name, itemNumber: g.data().itemNumber}));
        }

        return convertTimestampsToISO({
            id: d.id,
            ...contract,
            serviceProvider: providerSnap?.exists() ? { id: providerSnap.id, ...providerSnap.data() } : undefined,
            gauges: gaugeInfo,
        });
    }));
}


export async function getServiceContractById(id: string): Promise<any | undefined> {
    if (!adminDb) return undefined;
    const contractSnap = await getDoc(doc(contractsCol, id));
    if(!contractSnap.exists()) return undefined;

    const contract = contractSnap.data();
    const providerSnap = contract.serviceProviderId ? await getDoc(doc(corporationsCol, contract.serviceProviderId)) : null;

    let gaugeInfo: any[] = [];
    if(contract.gaugeIds && contract.gaugeIds.length > 0){
        const gaugeQuery = query(gaugesCol, where('__name__', 'in', contract.gaugeIds));
        const gaugeSnaps = await getDocs(gaugeQuery);
        gaugeInfo = gaugeSnaps.docs.map(g => ({id: g.id, name: g.data().name, itemNumber: g.data().itemNumber}));
    }

    return convertTimestampsToISO({
        id: contractSnap.id,
        ...contract,
        serviceProvider: providerSnap?.exists() ? { id: providerSnap.id, ...providerSnap.data() } : undefined,
        gauges: gaugeInfo,
    });
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<{ id: string }> {
    const { gaugeIds, ...rest } = contractData;
    const dataWithTimestamps = {
        ...rest,
        gaugeIds,
        startDate: Timestamp.fromDate(new Date(contractData.startDate)),
        endDate: contractData.endDate ? Timestamp.fromDate(new Date(contractData.endDate)) : null,
    };
    const docRef = await addDoc(contractsCol, dataWithTimestamps);

    const batch = writeBatch(adminDb!);
    gaugeIds.forEach((gaugeId: string) => {
        batch.update(doc(gaugesCol, gaugeId), { serviceContractId: docRef.id });
    });
    await batch.commit();

    return { id: docRef.id };
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    const contractRef = doc(contractsCol, id);
    const oldContractSnap = await getDoc(contractRef);
    if (!oldContractSnap.exists()) throw new Error("Contract not found");

    const oldGaugeIds = oldContractSnap.data().gaugeIds || [];
    const { gaugeIds: newGaugeIds, ...rest } = contractData;
    const dataWithTimestamps = {
        ...rest,
        newGaugeIds,
        startDate: Timestamp.fromDate(new Date(contractData.startDate)),
        endDate: contractData.endDate ? Timestamp.fromDate(new Date(contractData.endDate)) : null,
    };
    
    await updateDoc(contractRef, dataWithTimestamps as any);

    const affectedGaugeIds = new Set([...oldGaugeIds, ...newGaugeIds]);
    const batch = writeBatch(adminDb!);

    // Unlink old gauges no longer in contract
    const gaugesToUnlink = oldGaugeIds.filter((gid: string) => !newGaugeIds.includes(gid));
    gaugesToUnlink.forEach((gaugeId: string) => {
        batch.update(doc(gaugesCol, gaugeId), { serviceContractId: null });
    });

    // Link new gauges
    newGaugeIds.forEach((gaugeId: string) => {
        batch.update(doc(gaugesCol, gaugeId), { serviceContractId: id });
    });
    
    await batch.commit();

    return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
}


export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    const contractRef = doc(contractsCol, id);
    const contractSnap = await getDoc(contractRef);
    if(contractSnap.exists()){
        const batch = writeBatch(adminDb!);
        const gaugeIds = contractSnap.data().gaugeIds || [];
        gaugeIds.forEach((gaugeId: string) => {
            batch.update(doc(gaugesCol, gaugeId), { serviceContractId: null });
        });
        batch.delete(contractRef);
        await batch.commit();
    }
    return { success: true };
}


export async function resetAllData(): Promise<{ success: boolean }> {
  // This is a dangerous operation, so we'll be careful.
  // In a real app, you'd want to back up data first or restrict this to admins.
  const collections = [gaugesCol, peopleCol, corporationsCol, logsCol, contractsCol];
  const batch = writeBatch(adminDb!);

  for (const coll of collections) {
      const snapshot = await getDocs(coll);
      snapshot.docs.forEach(d => {
          if(coll.id === 'gauges'){
              // need to delete subcollection
              const historyCollection = collection(adminDb!, `gauges/${d.id}/calibrationHistory`);
              // This is inefficient, but for a seed reset it's ok.
              getDocs(historyCollection).then(historySnaps => {
                  historySnaps.forEach(histDoc => batch.delete(histDoc.ref));
              })
          }
          batch.delete(d.ref)
      });
  }

  // Delete settings docs
  batch.delete(settingsDoc('permissions'));
  batch.delete(settingsDoc('company'));
  
  await batch.commit();

  console.log('Database cleared. Now seeding...');

  // Now, re-seed the database
  const seedBatch = writeBatch(adminDb!);
  
  // Seed people
  const peopleSeed = (await import('../../seed-data/people.json')).default;
  Object.entries(peopleSeed).forEach(([id, data]) => {
    seedBatch.set(doc(peopleCol, id), data);
  });

  // Seed corporations
  const corpsSeed = (await import('../../seed-data/corporations.json')).default;
  Object.entries(corpsSeed).forEach(([id, data]) => {
    seedBatch.set(doc(corporationsCol, id), data);
  });
  
  // Seed gauges and their history
  const gaugesSeed = (await import('../../seed-data/gauges.json')).default;
  const historySeed = (await import('../../seed-data/gauge-history.json')).default;

  for (const [id, data] of Object.entries(gaugesSeed) as [string, any][]) {
    const dataWithTimestamps = {
        ...data,
        lastCalibrationDate: Timestamp.fromDate(new Date(data.lastCalibrationDate)),
        purchaseDate: data.purchaseDate ? Timestamp.fromDate(new Date(data.purchaseDate)) : null,
        sentForServiceDate: data.sentForServiceDate ? Timestamp.fromDate(new Date(data.sentForServiceDate)) : null,
        expectedReturnDate: data.expectedReturnDate ? Timestamp.fromDate(new Date(data.expectedReturnDate)) : null,
    };
    seedBatch.set(doc(gaugesCol, id), dataWithTimestamps);

    if (historySeed[id as keyof typeof historySeed]) {
        const gaugeHistory = historySeed[id as keyof typeof historySeed];
        for (const [histId, histData] of Object.entries(gaugeHistory) as [string, any][]) {
            const historyRef = doc(adminDb!, `gauges/${id}/calibrationHistory/${histId}`);
            seedBatch.set(historyRef, {
                ...histData,
                date: Timestamp.fromDate(new Date(histData.date)),
            });
        }
    }
  }

  // Seed contracts
  const contractsSeed = (await import('../../seed-data/serviceContracts.json')).default;
  for(const [id, data] of Object.entries(contractsSeed) as [string, any][]){
      seedBatch.set(doc(contractsCol, id), {
          ...data,
          startDate: Timestamp.fromDate(new Date(data.startDate)),
      });
  }
  
  // Seed settings
  seedBatch.set(settingsDoc('permissions'), {
      Admin: [...PERMISSIONS],
      User: ['canCreateEditGauges', 'canAddCalibrationRecords', 'canBlockGauges'],
      Contact: [],
  });
  seedBatch.set(settingsDoc('company'), {
    name: 'ACME Corporation',
    address: '123 Main St',
    city: 'Anytown, USA 12345',
    logoUrl: 'https://placehold.co/200x50?text=ACME+Corp'
  });

  await seedBatch.commit();
  console.log('Database re-seeded.');
  
  return { success: true };
}
