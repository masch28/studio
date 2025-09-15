

'use server';

import { db } from './firebase-config';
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
  runTransaction,
  Timestamp,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';

import { add as dateAdd, differenceInDays } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import type { 
    Gauge, GaugeStatus, CalibrationRecord, Person, Corporation, 
    GaugeFormData, FrequencyOption, CalibrationRecordFormData, 
    CorporationFormData, PersonFormData, UserRole, Permission, 
    RolePermissions, LogEntry, ServiceFormData, ServiceContract,
    CompanyInfo, ServiceContractFormData
} from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';
import { createLogEntry } from './logging';

// Collection References
const gaugesCol = collection(db, 'gauges');
const peopleCol = collection(db, 'people');
const corporationsCol = collection(db, 'corporations');
const contractsCol = collection(db, 'serviceContracts');
const settingsDoc = doc(db, 'settings', 'app-settings');

const getDocById = async <T>(collectionName: string, id: string): Promise<T | undefined> => {
    if (!id) return undefined;
    const docRef = doc(db, collectionName, id);
    const docSnap = await getDoc(docRef);
    if(docSnap.exists()) {
        const data = docSnap.data();
        // Convert Timestamps
        Object.keys(data).forEach(key => {
            if (data[key] instanceof Timestamp) {
                data[key] = data[key].toDate().toISOString();
            }
        });
        return { id: docSnap.id, ...data } as T;
    }
    return undefined;
};

const getGaugeStatus = (gauge: Gauge): GaugeStatus => {
  if (gauge.isBlocked) return 'Blocked';
  if (gauge.serviceProviderId) return 'In Service';
  
  const nextCalibrationDate = new Date(gauge.nextCalibrationDate);
  const today = new Date();
  today.setHours(0,0,0,0);
  
  const daysUntilDue = differenceInDays(nextCalibrationDate, today);

  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue <= 30) return 'Due Soon';
  return 'OK';
};

const toTimestamp = (date: Date | string) => {
    return Timestamp.fromDate(new Date(date));
};

const fromTimestamp = (timestamp: Timestamp): string => {
    return timestamp.toDate().toISOString();
};

const enrichGauge = async (gauge: any): Promise<Gauge> => {
    if (!gauge) return gauge;
    const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency as FrequencyOption];
    const lastCalibrationDate = new Date(gauge.lastCalibrationDate);
    const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: frequencyInDays });

    const [responsible, calibratingCorporation, serviceProvider, calibrationHistory, serviceContractData, replacementGauge] = await Promise.all([
        getPersonById(gauge.responsibleId),
        gauge.calibratingCorporationId ? getCorporationById(gauge.calibratingCorporationId) : Promise.resolve(undefined),
        gauge.serviceProviderId ? getCorporationById(gauge.serviceProviderId) : Promise.resolve(undefined),
        getCalibrationHistory(gauge.id),
        gauge.serviceContractId ? getServiceContractById(gauge.serviceContractId) : Promise.resolve(undefined),
        (gauge.replacementGaugeId && gauge.replacementGaugeId !== 'provider-replacement') ? getGaugeById(gauge.replacementGaugeId) : Promise.resolve(undefined)
    ]);
    
    // We already have a partially enriched contract from getServiceContractById, which is enough for the gauge page.
    const serviceContract = serviceContractData;
    
    const enriched = {
        ...gauge,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        responsible: responsible!,
        calibratingCorporation,
        serviceProvider,
        calibrationHistory: calibrationHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        serviceContract,
        replacementGauge,
    } as Gauge;
    
    enriched.status = getGaugeStatus(enriched);
    return enriched;
};

// --- GAUGE FUNCTIONS ---

export async function getAllGauges(): Promise<Gauge[]> {
  const snapshot = await getDocs(gaugesCol);
  const gaugePromises = snapshot.docs.map(doc => {
      const data = doc.data();
      Object.keys(data).forEach(key => {
        if (data[key] instanceof Timestamp) {
            data[key] = data[key].toDate().toISOString();
        }
      });
      return enrichGauge({ id: doc.id, ...data } as any);
  });
  return Promise.all(gaugePromises);
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  const docRef = doc(gaugesCol, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data();
    Object.keys(data).forEach(key => {
        if (data[key] instanceof Timestamp) {
            data[key] = data[key].toDate().toISOString();
        }
    });
    return enrichGauge({ id: docSnap.id, ...data } as any);
  }
  return undefined;
}

export async function addGauge(gaugeData: GaugeFormData) {
    const { responsibleId, calibratingCorporationId, serviceContractId, ...rest } = gaugeData;
            
    const docData: any = {
        ...rest,
        responsibleId: responsibleId,
        calibratingCorporationId: calibratingCorporationId || null,
        serviceContractId: serviceContractId || null,
        lastCalibrationDate: toTimestamp(gaugeData.lastCalibrationDate),
        purchaseDate: gaugeData.purchaseDate ? toTimestamp(gaugeData.purchaseDate) : null,
        isBlocked: false,
        notificationsSent: 0,
    };

    const newGaugeRef = await addDoc(gaugesCol, docData);

    // If a contract is linked, update the contract document as well.
    if (serviceContractId) {
        const contractRef = doc(db, 'serviceContracts', serviceContractId);
        await updateDoc(contractRef, {
            gaugeIds: arrayUnion(newGaugeRef.id)
        });
    }

    await createLogEntry({ user: 'Admin', action: 'Create Gauge', details: `Created gauge ${gaugeData.name} (${newGaugeRef.id})` });
}


export async function updateGauge(id: string, gaugeData: GaugeFormData) {
    try {
        await runTransaction(db, async (transaction) => {
            const gaugeRef = doc(db, 'gauges', id);
            const gaugeSnap = await transaction.get(gaugeRef);
            if (!gaugeSnap.exists()) {
                throw "Document does not exist!";
            }
            
            const oldData = gaugeSnap.data();
            const oldContractId = oldData.serviceContractId;
            const newContractId = gaugeData.serviceContractId;

            const { responsibleId, calibratingCorporationId, serviceContractId, ...rest } = gaugeData;
            const docData: any = {
                ...rest,
                responsibleId: responsibleId,
                calibratingCorporationId: calibratingCorporationId || null,
                serviceContractId: serviceContractId || null,
                lastCalibrationDate: toTimestamp(gaugeData.lastCalibrationDate),
                purchaseDate: gaugeData.purchaseDate ? toTimestamp(gaugeData.purchaseDate) : null,
            };
            transaction.update(gaugeRef, docData);

            // If the contract has changed, update the relevant contract documents
            if (oldContractId !== newContractId) {
                // Remove from old contract if it exists
                if (oldContractId) {
                    const oldContractRef = doc(db, 'serviceContracts', oldContractId);
                    transaction.update(oldContractRef, { gaugeIds: arrayRemove(id) });
                }
                // Add to new contract if it exists
                if (newContractId) {
                    const newContractRef = doc(db, 'serviceContracts', newContractId);
                    transaction.update(newContractRef, { gaugeIds: arrayUnion(id) });
                }
            }
        });
        await createLogEntry({ user: 'Admin', action: 'Update Gauge', details: `Updated gauge ${gaugeData.name} (${id})` });
    } catch (e) {
        console.error("Transaction failed: ", e);
        throw e;
    }
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
  const docRef = doc(gaugesCol, id);
  await deleteDoc(docRef);
  // Also delete history subcollection
  const historyCol = collection(docRef, 'calibrationHistory');
  const historySnap = await getDocs(historyCol);
  const batch = writeBatch(db);
  historySnap.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
  await createLogEntry({ user: 'Admin', action: 'Delete Gauge', details: `Deleted gauge ID ${id}` });
  return { success: true };
}

export async function markNotificationSent(id: string) {
  const docRef = doc(gaugesCol, id);
  const gaugeSnap = await getDoc(docRef);
  if (gaugeSnap.exists()) {
      const currentSent = gaugeSnap.data().notificationsSent || 0;
      await updateDoc(docRef, { notificationsSent: currentSent + 1 });
  }
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string) {
    const docRef = doc(gaugesCol, id);
    await updateDoc(docRef, { 
        isBlocked, 
        blockReason: reason || null 
    });
    const updatedGauge = await getGaugeById(id);
    return { success: true, newStatus: updatedGauge?.status };
}


// --- SERVICE & REPLACEMENT ---
export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData) {
    const docRef = doc(gaugesCol, gaugeId);
    await updateDoc(docRef, {
        serviceProviderId: serviceData.serviceProviderId,
        sentForServiceDate: toTimestamp(serviceData.sentForServiceDate),
        expectedReturnDate: serviceData.expectedReturnDate ? toTimestamp(serviceData.expectedReturnDate) : null,
        replacementGaugeId: serviceData.replacementGaugeId || null,
        serviceNotes: serviceData.serviceNotes || null,
    });
}

export async function returnGaugeFromService(gaugeId: string) {
    const docRef = doc(gaugesCol, gaugeId);
    await updateDoc(docRef, {
        serviceProviderId: null,
        sentForServiceDate: null,
        expectedReturnDate: null,
        replacementGaugeId: null,
        serviceNotes: null,
    });
}


// --- CALIBRATION RECORD FUNCTIONS ---
async function getCalibrationHistory(gaugeId: string): Promise<CalibrationRecord[]> {
  const historyCol = collection(doc(gaugesCol, gaugeId), 'calibrationHistory');
  const snapshot = await getDocs(historyCol);
  return snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
          id: doc.id,
          ...data,
          date: fromTimestamp(data.date),
      } as CalibrationRecord;
  });
}

export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData) {
    await runTransaction(db, async (transaction) => {
        const gaugeRef = doc(gaugesCol, gaugeId);
        const historyCol = collection(gaugeRef, 'calibrationHistory');

        const newRecord = {
            ...recordData,
            date: toTimestamp(recordData.date)
        };
        transaction.set(doc(historyCol), newRecord);
        
        transaction.update(gaugeRef, { 
            lastCalibrationDate: toTimestamp(recordData.date),
            notificationsSent: 0 
        });
        
        await createLogEntry({ user: 'Admin', action: 'Add Calibration Record', details: `Added record for gauge ID ${gaugeId}` });
    });
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData) {
     await runTransaction(db, async (transaction) => {
        const gaugeRef = doc(gaugesCol, gaugeId);
        const recordRef = doc(collection(gaugeRef, 'calibrationHistory'), recordId);
        
        transaction.update(recordRef, {
            ...recordData,
            date: toTimestamp(recordData.date)
        });

        // Check if this is the latest record and update gauge if necessary
        const historyCol = collection(gaugeRef, 'calibrationHistory');
        const historySnap = await getDocs(historyCol);
        const allRecords = historySnap.docs.map(d => ({id: d.id, ...d.data()}));
        
        let latestDate = new Date(recordData.date);
        allRecords.forEach(rec => {
            if(rec.id !== recordId) {
                const recDate = (rec.date as Timestamp).toDate();
                if (recDate > latestDate) {
                    latestDate = recDate;
                }
            }
        });
        transaction.update(gaugeRef, { lastCalibrationDate: toTimestamp(latestDate) });
    });
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string) {
    await runTransaction(db, async (transaction) => {
        const gaugeRef = doc(gaugesCol, gaugeId);
        const recordRef = doc(collection(gaugeRef, 'calibrationHistory'), recordId);
        transaction.delete(recordRef);

        const historyCol = collection(gaugeRef, 'calibrationHistory');
        const historySnap = await getDocs(query(historyCol));
        const remainingRecords = historySnap.docs.filter(d => d.id !== recordId).map(d => (d.data().date as Timestamp).toDate());
        
        if (remainingRecords.length > 0) {
            const latestDate = new Date(Math.max.apply(null, remainingRecords.map(d => d.getTime())));
            transaction.update(gaugeRef, { lastCalibrationDate: toTimestamp(latestDate) });
        }
    });
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) return;
    const recordRef = doc(collection(doc(gaugesCol, gaugeId), 'calibrationHistory'), recordId);
    const recordSnap = await getDoc(recordRef);
    if (!recordSnap.exists()) return;

    const data = recordSnap.data();
    const record = {
        id: recordSnap.id,
        ...data,
        date: fromTimestamp(data.date),
    } as CalibrationRecord;

    return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
  const snapshot = await getDocs(corporationsCol);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Corporation));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  return getDocById<Corporation>('corporations', id);
}

export async function addCorporation(data: CorporationFormData) {
    await addDoc(corporationsCol, data);
}

export async function updateCorporation(id: string, data: CorporationFormData) {
    const docRef = doc(corporationsCol, id);
    await updateDoc(docRef, data);
}

export async function deleteCorporation(id: string) {
    const docRef = doc(corporationsCol, id);
    await deleteDoc(docRef);

    // Un-assign from gauges
    const q = query(gaugesCol, where('calibratingCorporationId', '==', id));
    const gaugeSnap = await getDocs(q);
    const batch = writeBatch(db);
    gaugeSnap.forEach(doc => {
        batch.update(doc.ref, { calibratingCorporationId: null, calibrationType: 'Internal' });
    });
    await batch.commit();
}


// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
  const snapshot = await getDocs(peopleCol);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Person));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
  return getDocById<Person>('people', id);
}

export async function addPerson(data: PersonFormData) {
    await addDoc(peopleCol, data);
}

export async function updatePerson(id: string, data: PersonFormData) {
    const docRef = doc(peopleCol, id);
    await updateDoc(docRef, data);
}

export async function deletePerson(id: string) {
    const q = query(gaugesCol, where('responsibleId', '==', id));
    const gaugeSnap = await getDocs(q);
    if(!gaugeSnap.empty) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    await deleteDoc(doc(peopleCol, id));
}


// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
  const logsCol = collection(settingsDoc, 'logs');
  const snapshot = await getDocs(query(logsCol));
  return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: fromTimestamp(doc.data().timestamp)
  } as LogEntry));
}


// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
  const docSnap = await getDoc(settingsDoc);
  if (docSnap.exists() && docSnap.data().rolePermissions) {
      return docSnap.data().rolePermissions;
  }
  return { Admin: [...PERMISSIONS], User: [], Contact: [] };
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]) {
    await updateDoc(settingsDoc, { [`rolePermissions.${role}`]: perms }, { merge: true });
    return { success: true };
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
  const docSnap = await getDoc(settingsDoc);
  if (docSnap.exists() && docSnap.data().companyInfo) {
      return docSnap.data().companyInfo;
  }
  return { name: '', address: '', city: '', logoUrl: '' };
}

export async function updateCompanyInfo(data: CompanyInfo) {
    await updateDoc(settingsDoc, { companyInfo: data }, { merge: true });
    return { success: true };
}

// --- SERVICE CONTRACTS ---

async function enrichServiceContract (contract: any): Promise<ServiceContract> {
    const serviceProvider = await getCorporationById(contract.serviceProviderId);
    
    // For performance, we only fetch minimal gauge data for contract lists/details.
    // The full gauge object is not needed here.
    const gaugePromises = (contract.gaugeIds || []).map(async (gid: string) => {
        const gauge = await getDocById<Gauge>('gauges', gid);
        return gauge ? { id: gauge.id, name: gauge.name, itemNumber: gauge.itemNumber } : null;
    });
    const gauges = (await Promise.all(gaugePromises)).filter(Boolean);

    return {
        ...contract,
        serviceProvider: serviceProvider!,
        gauges: gauges as Pick<Gauge, 'id' | 'name' | 'itemNumber'>[]
    };
}


export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const snapshot = await getDocs(contractsCol);
    const contractPromises = snapshot.docs.map(doc => {
        const data = doc.data();
        Object.keys(data).forEach(key => {
            if (data[key] instanceof Timestamp) {
                data[key] = data[key].toDate().toISOString();
            }
        });
        return enrichServiceContract({ id: doc.id, ...data } as any);
    });
    return Promise.all(contractPromises);
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const docRef = doc(contractsCol, id);
    const docSnap = await getDoc(docRef);
    if(docSnap.exists()){
        const data = docSnap.data();
        Object.keys(data).forEach(key => {
            if (data[key] instanceof Timestamp) {
                data[key] = data[key].toDate().toISOString();
            }
        });
        return enrichServiceContract({ id: docSnap.id, ...data } as any);
    }
}

export async function addServiceContract(data: ServiceContractFormData) {
    try {
        await runTransaction(db, async (transaction) => {
            const contractCol = collection(db, 'serviceContracts');
            const newContractRef = doc(contractCol); // Create a new ref with a unique ID

            const docData = {
                ...data,
                startDate: toTimestamp(data.startDate),
                endDate: data.endDate ? toTimestamp(data.endDate) : null
            };
            transaction.set(newContractRef, docData);

            data.gaugeIds.forEach(gid => {
                const gaugeRef = doc(gaugesCol, gid);
                transaction.update(gaugeRef, { serviceContractId: newContractRef.id });
            });
        });
    } catch (e) {
        console.error("Add Service Contract Transaction failed: ", e);
        throw e;
    }
}

export async function updateServiceContract(id: string, data: ServiceContractFormData): Promise<{ success: boolean; affectedGaugeIds: string[] }> {
    const affectedGaugeIds: string[] = [];
    try {
        await runTransaction(db, async (transaction) => {
            const contractRef = doc(db, 'serviceContracts', id);
            const contractSnap = await transaction.get(contractRef);
            if (!contractSnap.exists()) {
                throw "Service Contract not found!";
            }
            const oldGaugeIds = contractSnap.data().gaugeIds || [];

            const docData = {
                ...data,
                startDate: toTimestamp(data.startDate),
                endDate: data.endDate ? toTimestamp(data.endDate) : null,
            };
            transaction.update(contractRef, docData);
            
            const allAffectedIds = [...new Set([...oldGaugeIds, ...data.gaugeIds])];
            affectedGaugeIds.push(...allAffectedIds);

            for (const gid of allAffectedIds) {
                const gaugeRef = doc(gaugesCol, gid);
                if (data.gaugeIds.includes(gid) && !oldGaugeIds.includes(gid)) {
                    // Added to contract
                    transaction.update(gaugeRef, { serviceContractId: id });
                } else if (!data.gaugeIds.includes(gid) && oldGaugeIds.includes(gid)) {
                    // Removed from contract
                    transaction.update(gaugeRef, { serviceContractId: null });
                }
            }
        });
        return { success: true, affectedGaugeIds };
    } catch (e) {
        console.error("Update Service Contract Transaction failed: ", e);
        throw e;
    }
}


export async function deleteServiceContract(id: string) {
    try {
        await runTransaction(db, async (transaction) => {
            const contractRef = doc(db, 'serviceContracts', id);
            const contractSnap = await transaction.get(contractRef);

            if (!contractSnap.exists()) {
                console.warn(`Contract with id ${id} not found for deletion.`);
                return;
            }

            const gaugeIds = contractSnap.data().gaugeIds || [];

            for (const gid of gaugeIds) {
                const gaugeRef = doc(gaugesCol, gid);
                transaction.update(gaugeRef, { serviceContractId: null });
            }

            transaction.delete(contractRef);
        });
    } catch (e) {
        console.error("Delete Service Contract Transaction failed: ", e);
        throw e;
    }
}

    