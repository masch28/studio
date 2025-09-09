
'use server';

import { collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, writeBatch, query, where } from 'firebase/firestore';
import { add } from 'date-fns';
import { db } from './firebase';
import type { Gauge, GaugeStatus, GaugeFormData, CalibrationRecord, CalibrationRecordFormData, Corporation, CorporationFormData, Person, PersonFormData, UserRole, RolePermissions, Permission, ServiceFormData, ServiceContract, ServiceContractFormData } from './types';
import { FREQUENCY_OPTIONS } from './types';
import { createLogEntry } from './logging';

const today = new Date();

const calculateCalibrationDetails = (
  lastCalibrationDate: Date,
  calibrationFrequency: number,
  isBlocked: boolean,
  isInService: boolean
): { nextCalibrationDate: Date; status: GaugeStatus } => {
  const nextCalibrationDate = add(lastCalibrationDate, { days: calibrationFrequency });

  if (isInService) {
    return { nextCalibrationDate, status: 'In Service' };
  }

  if (isBlocked) {
    return { nextCalibrationDate, status: 'Blocked' };
  }

  const daysUntilDue = Math.floor((nextCalibrationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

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

// Helper function to create a map from a collection snapshot
const createMapFromSnapshot = <T extends { id: string }>(snapshot: any): Map<string, T> => {
  const map = new Map<string, T>();
  snapshot.docs.forEach((doc: any) => {
    map.set(doc.id, { id: doc.id, ...doc.data() } as T);
  });
  return map;
};

// GAUGE FUNCTIONS
export async function getAllGauges(): Promise<Gauge[]> {
    const gaugesSnapshot = await getDocs(collection(db, 'gauges'));
    const peopleSnapshot = await getDocs(collection(db, 'people'));
    const corporationsSnapshot = await getDocs(collection(db, 'corporations'));
    const contractsSnapshot = await getDocs(collection(db, 'serviceContracts'));

    const peopleMap = createMapFromSnapshot<Person>(peopleSnapshot);
    const corporationsMap = createMapFromSnapshot<Corporation>(corporationsSnapshot);
    const contractsMap = createMapFromSnapshot<ServiceContract>(contractsSnapshot);

    const gauges = await Promise.all(gaugesSnapshot.docs.map(async (gaugeDoc) => {
        const data = gaugeDoc.data();
        const calibrationHistorySnapshot = await getDocs(collection(db, `gauges/${gaugeDoc.id}/calibrationHistory`));
        const calibrationHistory = calibrationHistorySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as CalibrationRecord)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const lastCalDate = new Date(data.lastCalibrationDate);
        const frequencyInDays = FREQUENCY_OPTIONS[data.calibrationFrequency as keyof typeof FREQUENCY_OPTIONS];
        const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, data.isBlocked, !!data.serviceProviderId);

        let replacementGauge: Gauge | undefined;
        if (data.replacementGaugeId && data.replacementGaugeId !== 'provider-replacement') {
             replacementGauge = await getGaugeById(data.replacementGaugeId);
        }

        return {
            id: gaugeDoc.id,
            ...data,
            responsible: peopleMap.get(data.responsibleId),
            calibratingCorporation: corporationsMap.get(data.calibratingCorporationId),
            serviceProvider: corporationsMap.get(data.serviceProviderId),
            serviceContract: contractsMap.get(data.serviceContractId),
            replacementGauge,
            calibrationHistory,
            nextCalibrationDate: nextCalibrationDate.toISOString(),
            status,
        } as Gauge;
    }));
    
    return gauges.sort((a, b) => new Date(b.lastCalibrationDate).getTime() - new Date(a.lastCalibrationDate).getTime());
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const gaugeDoc = await getDoc(doc(db, 'gauges', id));
    if (!gaugeDoc.exists()) return undefined;

    const data = gaugeDoc.data();
    
    // Batch fetches for related data
    const [
        responsible,
        calibratingCorporation,
        serviceProvider,
        serviceContractDoc,
        calibrationHistorySnapshot
    ] = await Promise.all([
        data.responsibleId ? getDoc(doc(db, 'people', data.responsibleId)) : null,
        data.calibratingCorporationId ? getDoc(doc(db, 'corporations', data.calibratingCorporationId)) : null,
        data.serviceProviderId ? getDoc(doc(db, 'corporations', data.serviceProviderId)) : null,
        data.serviceContractId ? getDoc(doc(db, 'serviceContracts', data.serviceContractId)) : null,
        getDocs(collection(db, `gauges/${gaugeDoc.id}/calibrationHistory`))
    ]);

    const calibrationHistory = calibrationHistorySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as CalibrationRecord)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const lastCalDate = new Date(data.lastCalibrationDate);
    const frequencyInDays = FREQUENCY_OPTIONS[data.calibrationFrequency as keyof typeof FREQUENCY_OPTIONS];
    const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, data.isBlocked, !!data.serviceProviderId);
    
    let serviceContract;
    if (serviceContractDoc?.exists()) {
        const contractData = serviceContractDoc.data();
        const contractProviderDoc = contractData.serviceProviderId ? await getDoc(doc(db, 'corporations', contractData.serviceProviderId)) : null;
        serviceContract = { 
            id: serviceContractDoc.id, 
            ...contractData, 
            serviceProvider: contractProviderDoc?.exists() ? contractProviderDoc.data() : undefined
        } as ServiceContract;
    }
    
    let replacementGauge: Gauge | undefined;
    if (data.replacementGaugeId && data.replacementGaugeId !== 'provider-replacement') {
        replacementGauge = await getGaugeById(data.replacementGaugeId);
    }
    
    return {
        id: gaugeDoc.id,
        ...data,
        responsible: responsible?.exists() ? responsible.data() : undefined,
        calibratingCorporation: calibratingCorporation?.exists() ? calibratingCorporation.data() : undefined,
        serviceProvider: serviceProvider?.exists() ? serviceProvider.data() : undefined,
        serviceContract,
        replacementGauge,
        calibrationHistory,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        status,
    } as Gauge;
}


export async function addGauge(gaugeData: Omit<GaugeFormData, 'hasServiceContract'>): Promise<any> {
    const { responsibleId, calibratingCorporationId, lastCalibrationDate, ...restOfData } = gaugeData;

    const newGaugeRef = await addDoc(collection(db, 'gauges'), {
        ...restOfData,
        responsibleId,
        calibratingCorporationId: calibratingCorporationId || null,
        lastCalibrationDate: new Date(lastCalibrationDate).toISOString(),
        isBlocked: false,
        notificationsSent: 0,
    });
    
    // Add initial calibration record
    await addDoc(collection(db, `gauges/${newGaugeRef.id}/calibrationHistory`), {
        date: new Date(lastCalibrationDate).toISOString(),
        technician: 'System',
        notes: 'Initial record created with gauge.',
        asFound: 0,
        asLeft: 0,
        isOOT: false,
        type: 'Internal',
    });

    return { id: newGaugeRef.id, ...gaugeData };
}

export async function updateGauge(id: string, gaugeData: Omit<GaugeFormData, 'hasServiceContract'>): Promise<any> {
     const { responsibleId, calibratingCorporationId, lastCalibrationDate, ...restOfData } = gaugeData;
    await updateDoc(doc(db, 'gauges', id), {
        ...restOfData,
        responsibleId,
        calibratingCorporationId: calibratingCorporationId || null,
        lastCalibrationDate: new Date(lastCalibrationDate).toISOString(),
    });
    return { id, ...gaugeData };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    const historyQuery = collection(db, `gauges/${id}/calibrationHistory`);
    const historySnapshot = await getDocs(historyQuery);
    const batch = writeBatch(db);
    historySnapshot.forEach(doc => batch.delete(doc.ref));
    batch.delete(doc(db, 'gauges', id));
    await batch.commit();
    return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    const gaugeRef = doc(db, 'gauges', id);
    const gaugeDoc = await getDoc(gaugeRef);
    if (gaugeDoc.exists()) {
        const currentSent = gaugeDoc.data().notificationsSent || 0;
        await updateDoc(gaugeRef, { notificationsSent: currentSent + 1 });
        return { success: true };
    }
    return { success: false };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    const gaugeRef = doc(db, 'gauges', id);
    const gaugeDoc = await getDoc(gaugeRef);

    if (gaugeDoc.exists()) {
        const data = gaugeDoc.data();
        await updateDoc(gaugeRef, { 
            isBlocked: isBlocked, 
            blockReason: reason || null 
        });

        const lastCalDate = new Date(data.lastCalibrationDate);
        const frequencyInDays = FREQUENCY_OPTIONS[data.calibrationFrequency as keyof typeof FREQUENCY_OPTIONS];
        const { status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, isBlocked, !!data.serviceProviderId);

        return { success: true, newStatus: status };
    }
    return { success: false };
}


export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const gaugeRef = doc(db, 'gauges', gaugeId);
    await updateDoc(gaugeRef, {
        serviceProviderId: serviceData.serviceProviderId,
        sentForServiceDate: serviceData.sentForServiceDate.toISOString(),
        expectedReturnDate: serviceData.expectedReturnDate?.toISOString() || null,
        replacementGaugeId: serviceData.replacementGaugeId || null,
        serviceNotes: serviceData.serviceNotes || null,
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

export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<any> {
    const newRecordRef = await addDoc(collection(db, `gauges/${gaugeId}/calibrationHistory`), {
        ...recordData,
        date: new Date(recordData.date).toISOString(),
    });
    
    // Update last calibration date on gauge
    const gaugeRef = doc(db, 'gauges', gaugeId);
    await updateDoc(gaugeRef, {
        lastCalibrationDate: new Date(recordData.date).toISOString(),
        notificationsSent: 0,
    });

    return { id: newRecordRef.id, ...recordData };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<any> {
    const recordRef = doc(db, `gauges/${gaugeId}/calibrationHistory`, recordId);
    await updateDoc(recordRef, {
        ...recordData,
        date: new Date(recordData.date).toISOString(),
    });

    // Recalculate last calibration date on gauge
    const historySnapshot = await getDocs(query(collection(db, `gauges/${gaugeId}/calibrationHistory`)));
    const latestRecord = historySnapshot.docs
      .map(d => d.data() as CalibrationRecord)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    if (latestRecord) {
        await updateDoc(doc(db, 'gauges', gaugeId), {
            lastCalibrationDate: latestRecord.date,
        });
    }

    return { id: recordId, ...recordData };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, `gauges/${gaugeId}/calibrationHistory`, recordId));
    // Recalculate last calibration date
    const historySnapshot = await getDocs(query(collection(db, `gauges/${gaugeId}/calibrationHistory`)));
     const latestRecord = historySnapshot.docs
      .map(d => d.data() as CalibrationRecord)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    await updateDoc(doc(db, 'gauges', gaugeId), {
        lastCalibrationDate: latestRecord ? latestRecord.date : new Date('1970-01-01').toISOString()
    });

    return { success: true };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  const recordDoc = await getDoc(doc(db, `gauges/${gaugeId}/calibrationHistory`, recordId));
  if (!gauge || !recordDoc.exists()) return undefined;
  return { gauge, record: { id: recordDoc.id, ...recordDoc.data() } as CalibrationRecord };
}


// CORPORATION FUNCTIONS
export async function getAllCorporations(): Promise<Corporation[]> {
  const snapshot = await getDocs(collection(db, 'corporations'));
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Corporation)).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  const docSnap = await getDoc(doc(db, 'corporations', id));
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Corporation : undefined;
}

export async function addCorporation(corporationData: CorporationFormData): Promise<Corporation> {
  const newDocRef = await addDoc(collection(db, 'corporations'), corporationData);
  return { id: newDocRef.id, ...corporationData };
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<Corporation> {
  await updateDoc(doc(db, 'corporations', id), corporationData);
  return { id, ...corporationData };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
  await deleteDoc(doc(db, 'corporations', id));
  // In a real app, you'd handle unsetting this corporation from gauges
  return { success: true };
}


// PEOPLE FUNCTIONS
export async function getAllPeople(): Promise<Person[]> {
  const snapshot = await getDocs(collection(db, 'people'));
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Person)).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  const docSnap = await getDoc(doc(db, 'people', id));
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Person : undefined;
}

export async function addPerson(personData: PersonFormData): Promise<Person> {
  const newDocRef = await addDoc(collection(db, 'people'), personData);
  return { id: newDocRef.id, ...personData };
}

export async function updatePerson(id: string, personData: PersonFormData): Promise<Person> {
  await updateDoc(doc(db, 'people', id), personData);
  return { id, ...personData };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
  // Check if person is responsible for any gauges
  const q = query(collection(db, "gauges"), where("responsibleId", "==", id));
  const querySnapshot = await getDocs(q);
  if (!querySnapshot.empty) {
    throw new Error("Cannot delete a person who is currently responsible for a gauge.");
  }
  await deleteDoc(doc(db, 'people', id));
  return { success: true };
}

// SETTINGS & PERMISSIONS
export async function getRolePermissions(): Promise<RolePermissions> {
    const docSnap = await getDoc(doc(db, 'settings', 'rolePermissions'));
    return docSnap.exists() ? docSnap.data() as RolePermissions : {};
}

export async function updateRolePermissions(role: UserRole, permissions: Permission[]): Promise<{ success: boolean }> {
    await updateDoc(doc(db, 'settings', 'rolePermissions'), { [role]: permissions });
    return { success: true };
}


// SERVICE CONTRACT FUNCTIONS
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const contractsSnapshot = await getDocs(collection(db, 'serviceContracts'));
    const corporationsSnapshot = await getDocs(collection(db, 'corporations'));
    const corporationsMap = createMapFromSnapshot<Corporation>(corporationsSnapshot);
    const gauges = await getAllGauges(); // This might be inefficient if there are many gauges
    const gaugesMap = new Map(gauges.map(g => [g.id, g]));

    const contracts = contractsSnapshot.docs.map(d => {
        const data = d.data();
        const contractGauges = data.gaugeIds ? data.gaugeIds.map((id: string) => gaugesMap.get(id)).filter(Boolean) : [];
        return {
            id: d.id,
            ...data,
            serviceProvider: corporationsMap.get(data.serviceProviderId),
            gauges: contractGauges
        } as ServiceContract;
    });

    return contracts.sort((a, b) => a.contractId.localeCompare(b.contractId));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const contractDoc = await getDoc(doc(db, 'serviceContracts', id));
    if (!contractDoc.exists()) return undefined;
    
    const data = contractDoc.data();
    const provider = data.serviceProviderId ? await getCorporationById(data.serviceProviderId) : undefined;
    
    const gaugePromises = data.gaugeIds ? data.gaugeIds.map((id: string) => getGaugeById(id)) : [];
    const gauges = (await Promise.all(gaugePromises)).filter(Boolean) as Gauge[];
    
    return {
        id: contractDoc.id,
        ...data,
        serviceProvider: provider,
        gauges: gauges
    } as ServiceContract;
}

export async function addServiceContract(contractData: ServiceContractFormData): Promise<any> {
    const { gaugeIds, ...rest } = contractData;
    const newDocRef = await addDoc(collection(db, 'serviceContracts'), {
        ...rest,
        gaugeIds,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate?.toISOString() || null,
    });
    
    // Update gauges
    const batch = writeBatch(db);
    gaugeIds.forEach(id => {
        batch.update(doc(db, 'gauges', id), { serviceContractId: newDocRef.id });
    });
    await batch.commit();

    return { id: newDocRef.id, ...contractData };
}

export async function updateServiceContract(id: string, contractData: ServiceContractFormData): Promise<{ success: boolean, affectedGaugeIds: string[] }> {
    const contractRef = doc(db, 'serviceContracts', id);
    const oldContractDoc = await getDoc(contractRef);
    const oldGaugeIds = oldContractDoc.data()?.gaugeIds || [];
    
    const { gaugeIds, ...rest } = contractData;

    await updateDoc(contractRef, {
        ...rest,
        gaugeIds,
        startDate: contractData.startDate.toISOString(),
        endDate: contractData.endDate?.toISOString() || null,
    });
    
    const affectedGaugeIds = Array.from(new Set([...oldGaugeIds, ...gaugeIds]));
    const batch = writeBatch(db);

    // Remove from old gauges
    oldGaugeIds.filter((gid: string) => !gaugeIds.includes(gid)).forEach((gid: string) => {
        batch.update(doc(db, 'gauges', gid), { serviceContractId: null });
    });
    // Add to new gauges
    gaugeIds.forEach((gid: string) => {
        batch.update(doc(db, 'gauges', gid), { serviceContractId: id });
    });
    await batch.commit();

    return { success: true, affectedGaugeIds };
}

export async function deleteServiceContract(id: string): Promise<{ success: boolean }> {
    const contractRef = doc(db, 'serviceContracts', id);
    const contractDoc = await getDoc(contractRef);
    const gaugeIds = contractDoc.data()?.gaugeIds || [];

    const batch = writeBatch(db);
    gaugeIds.forEach((gid: string) => {
        batch.update(doc(db, 'gauges', gid), { serviceContractId: null });
    });
    batch.delete(contractRef);
    await batch.commit();

    return { success: true };
}


// RESET FUNCTION
export async function resetData() {
    // This is a placeholder. In a real app, you would have a more robust seeding mechanism
    // or this function would be protected.
    console.log("Resetting data is a complex operation and should be handled with care, often with a dedicated seeding script.");
}
