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
import { adminDb } from './firebase-admin';

if (!adminDb) {
    console.error("Firebase Admin DB is not initialized. Data operations will fail.");
}

// Firestore collection references
const gaugesCollection = adminDb!.collection('gauges');
const peopleCollection = adminDb!.collection('people');
const corpsCollection = adminDb!.collection('corporations');
const settingsCollection = adminDb!.collection('settings');
const contractsCollection = adminDb!.collection('serviceContracts');
const logsCollection = adminDb!.collection('logs');


// --- HELPER FUNCTIONS ---

const getGaugeStatus = (gauge: any): GaugeStatus => {
  const nextCalibrationDate = new Date(gauge.nextCalibrationDate);
  if (gauge.isBlocked) return 'Blocked';
  if (gauge.serviceProviderId) return 'In Service';
  const daysUntilDue = differenceInDays(nextCalibrationDate, new Date());
  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue <= 30) return 'Due Soon';
  return 'OK';
};

const docToGauge = async (doc: FirebaseFirestore.DocumentSnapshot): Promise<Gauge> => {
    const gaugeData = doc.data() as any;
    const calibrationFrequency = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption];
    const lastCalibrationDate = gaugeData.lastCalibrationDate.toDate();
    const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: calibrationFrequency });

    const [
        responsible,
        calibratingCorporation,
        serviceProvider,
        calibrationHistory,
        serviceContract,
        replacementGauge
    ] = await Promise.all([
        gaugeData.responsibleId ? docToPerson(await peopleCollection.doc(gaugeData.responsibleId).get()) : Promise.resolve(undefined),
        gaugeData.calibratingCorporationId ? docToCorporation(await corpsCollection.doc(gaugeData.calibratingCorporationId).get()) : Promise.resolve(undefined),
        gaugeData.serviceProviderId ? docToCorporation(await corpsCollection.doc(gaugeData.serviceProviderId).get()) : Promise.resolve(undefined),
        getCalibrationHistory(doc.id),
        gaugeData.serviceContractId ? getServiceContractById(gaugeData.serviceContractId) : Promise.resolve(undefined),
        (gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement') ? docToGauge(await gaugesCollection.doc(gaugeData.replacementGaugeId).get()) : Promise.resolve(undefined)
    ]);
    
    const enriched = {
        ...gaugeData,
        id: doc.id,
        lastCalibrationDate: lastCalibrationDate.toISOString(),
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        purchaseDate: gaugeData.purchaseDate?.toDate().toISOString() ?? null,
        sentForServiceDate: gaugeData.sentForServiceDate?.toDate().toISOString() ?? null,
        expectedReturnDate: gaugeData.expectedReturnDate?.toDate().toISOString() ?? null,
        responsible,
        calibratingCorporation,
        serviceProvider,
        calibrationHistory,
        serviceContract,
        replacementGauge: replacementGauge ? { id: replacementGauge.id, name: replacementGauge.name, itemNumber: replacementGauge.itemNumber } : undefined,
    };

    enriched.status = getGaugeStatus(enriched);
    return enriched as Gauge;
}

const docToPerson = async (doc: FirebaseFirestore.DocumentSnapshot): Promise<Person> => {
    const data = doc.data();
    return { ...data, id: doc.id } as Person;
}

const docToCorporation = async (doc: FirebaseFirestore.DocumentSnapshot): Promise<Corporation> => {
    const data = doc.data();
    return { ...data, id: doc.id } as Corporation;
}

const docToServiceContract = async (doc: FirebaseFirestore.DocumentSnapshot): Promise<ServiceContract> => {
    const contractData = doc.data() as any;
     const [serviceProvider, gauges] = await Promise.all([
        docToCorporation(await corpsCollection.doc(contractData.serviceProviderId).get()),
        Promise.all(contractData.gaugeIds.map(async (gid: string) => {
            const gaugeDoc = await gaugesCollection.doc(gid).get();
            const gaugeData = gaugeDoc.data();
            return { id: gid, name: gaugeData?.name, itemNumber: gaugeData?.itemNumber };
        }))
    ]);

    return {
        ...contractData,
        id: doc.id,
        startDate: contractData.startDate.toDate().toISOString(),
        endDate: contractData.endDate?.toDate().toISOString(),
        serviceProvider,
        gauges,
    } as ServiceContract;
}

// --- GAUGE FUNCTIONS ---
export async function getAllGauges(): Promise<Gauge[]> {
    const snapshot = await gaugesCollection.get();
    return Promise.all(snapshot.docs.map(doc => docToGauge(doc)));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const doc = await gaugesCollection.doc(id).get();
    return doc.exists ? docToGauge(doc) : undefined;
}

export async function addGauge(gaugeData: GaugeFormData): Promise<{ id: string }> {
    const { id } = await gaugesCollection.add({ ...gaugeData, isBlocked: false, notificationsSent: 0 });
    await createLogEntry({ user: 'Admin', action: 'Create Gauge', details: `Created gauge ${gaugeData.name}` });
    return { id };
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<{ success: boolean }> {
    await gaugesCollection.doc(id).update(gaugeData as any);
    await createLogEntry({ user: 'Admin', action: 'Update Gauge', details: `Updated gauge ${gaugeData.name}` });
    return { success: true };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    await gaugesCollection.doc(id).delete();
    // Also delete history subcollection
    const historySnapshot = await gaugesCollection.doc(id).collection('calibrationHistory').get();
    const batch = adminDb!.batch();
    historySnapshot.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();

    await createLogEntry({ user: 'Admin', action: 'Delete Gauge', details: `Deleted gauge ID ${id}` });
    return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    await gaugesCollection.doc(id).update({
        notificationsSent: admin.firestore.FieldValue.increment(1)
    });
    return { success: true };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    await gaugesCollection.doc(id).update({ isBlocked, blockReason: reason || null });
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
}


// --- SERVICE & REPLACEMENT ---
export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): Promise<{ success: true }> {
    await gaugesCollection.doc(gaugeId).update(serviceData as any);
    return { success: true };
}

export async function returnGaugeFromService(gaugeId: string): Promise<{ success: true }> {
    const updates = {
        serviceProviderId: admin.firestore.FieldValue.delete(),
        sentForServiceDate: admin.firestore.FieldValue.delete(),
        expectedReturnDate: admin.firestore.FieldValue.delete(),
        replacementGaugeId: admin.firestore.FieldValue.delete(),
        serviceNotes: admin.firestore.FieldValue.delete(),
    };
    await gaugesCollection.doc(gaugeId).update(updates);
    return { success: true };
}


// --- CALIBRATION RECORD FUNCTIONS ---
async function getCalibrationHistory(gaugeId: string): Promise<CalibrationRecord[]> {
    const historyCollection = gaugesCollection.doc(gaugeId).collection('calibrationHistory');
    const snapshot = await historyCollection.get();
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            date: data.date.toDate().toISOString(),
        } as CalibrationRecord;
    });
}

export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{ id: string }> {
    const historyCollection = gaugesCollection.doc(gaugeId).collection('calibrationHistory');
    const { id } = await historyCollection.add(recordData);
    
    await gaugesCollection.doc(gaugeId).update({
        lastCalibrationDate: recordData.date,
        notificationsSent: 0
    });
    
    return { id };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
    const historyCollection = gaugesCollection.doc(gaugeId).collection('calibrationHistory');
    await historyCollection.doc(recordId).update(recordData as any);
    
    const allRecords = await getCalibrationHistory(gaugeId);
    const sortedHistory = allRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    if (sortedHistory.length > 0) {
        await gaugesCollection.doc(gaugeId).update({
            lastCalibrationDate: new Date(sortedHistory[0].date)
        });
    }
    
    return { success: true };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    const historyCollection = gaugesCollection.doc(gaugeId).collection('calibrationHistory');
    await historyCollection.doc(recordId).delete();

    const allRecords = await getCalibrationHistory(gaugeId);
    const sortedHistory = allRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
     if (sortedHistory.length > 0) {
        await gaugesCollection.doc(gaugeId).update({
            lastCalibrationDate: new Date(sortedHistory[0].date)
        });
    }
    // If no records left, should we revert to a default? For now, we leave it as is.
    
    return { success: true };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) return undefined;
    const recordDoc = await gaugesCollection.doc(gaugeId).collection('calibrationHistory').doc(recordId).get();
    if (!recordDoc.exists) return undefined;
    const recordData = recordDoc.data() as any;
    const record = { id: recordDoc.id, ...recordData, date: recordData.date.toDate().toISOString() } as CalibrationRecord;
    return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
    const snapshot = await corpsCollection.get();
    return Promise.all(snapshot.docs.map(doc => docToCorporation(doc)));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
    const doc = await corpsCollection.doc(id).get();
    return doc.exists ? docToCorporation(doc) : undefined;
}

export async function addCorporation(data: CorporationFormData): Promise<{ id: string }> {
    const { id } = await corpsCollection.add(data);
    return { id };
}

export async function updateCorporation(id: string, data: CorporationFormData): Promise<{ success: boolean }> {
    await corpsCollection.doc(id).update(data);
    return { success: true };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
    await corpsCollection.doc(id).delete();
    return { success: true };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
    const snapshot = await peopleCollection.get();
    return Promise.all(snapshot.docs.map(doc => docToPerson(doc)));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
    const doc = await peopleCollection.doc(id).get();
    return doc.exists ? docToPerson(doc) : undefined;
}

export async function addPerson(data: PersonFormData): Promise<{ id: string }> {
    const { id } = await peopleCollection.add(data);
    return { id };
}

export async function updatePerson(id: string, data: PersonFormData): Promise<{ success: boolean }> {
    await peopleCollection.doc(id).update(data);
    return { success: true };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
    const querySnapshot = await gaugesCollection.where('responsibleId', '==', id).limit(1).get();
    if (!querySnapshot.empty) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    await peopleCollection.doc(id).delete();
    return { success: true };
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    const snapshot = await logsCollection.orderBy('timestamp', 'desc').get();
    return snapshot.docs.map(doc => doc.data() as LogEntry);
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    const doc = await settingsCollection.doc('permissions').get();
    if (!doc.exists) return { Admin: [...PERMISSIONS], User: [], Contact: [] };
    return doc.data() as RolePermissions;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
    await settingsCollection.doc('permissions').set({ [role]: perms }, { merge: true });
    return { success: true };
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
     const doc = await settingsCollection.doc('companyInfo').get();
    if (!doc.exists) return { name: '', address: '', city: '', logoUrl: '' };
    return doc.data() as CompanyInfo;
}

export async function updateCompanyInfo(data: CompanyInfo): Promise<{ success: boolean }> {
    await settingsCollection.doc('companyInfo').set(data, { merge: true });
    return { success: true };
}

// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const snapshot = await contractsCollection.get();
    return Promise.all(snapshot.docs.map(doc => docToServiceContract(doc)));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const doc = await contractsCollection.doc(id).get();
    return doc.exists ? docToServiceContract(doc) : undefined;
}

export async function addServiceContract(data: ServiceContractFormData): Promise<{ id: string }> {
    const { id } = await contractsCollection.add(data);
    const batch = adminDb!.batch();
    data.gaugeIds.forEach(gid => {
        const gaugeRef = gaugesCollection.doc(gid);
        batch.update(gaugeRef, { serviceContractId: id });
    });
    await batch.commit();
    return { id };
}

export async function updateServiceContract(id: string, data: ServiceContractFormData): Promise<{ success: boolean; affectedGaugeIds: string[] }> {
    const contractRef = contractsCollection.doc(id);
    const oldDoc = await contractRef.get();
    const oldGaugeIds = oldDoc.data()?.gaugeIds || [];
    const newGaugeIds = data.gaugeIds || [];
    const affectedGaugeIds = new Set([...oldGaugeIds, ...newGaugeIds]);

    await contractRef.update(data as any);

    const batch = adminDb!.batch();
    // Remove contract from old gauges
    oldGaugeIds.filter((gid: string) => !newGaugeIds.includes(gid)).forEach((gid: string) => {
        const gaugeRef = gaugesCollection.doc(gid);
        batch.update(gaugeRef, { serviceContractId: admin.firestore.FieldValue.delete() });
    });
    // Add contract to new gauges
    newGaugeIds.forEach((gid: string) => {
        const gaugeRef = gaugesCollection.doc(gid);
        batch.update(gaugeRef, { serviceContractId: id });
    });
    await batch.commit();

    return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
}

export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    const contractRef = contractsCollection.doc(id);
    const doc = await contractRef.get();
    if(doc.exists){
        const gaugeIds = doc.data()?.gaugeIds || [];
        const batch = adminDb!.batch();
        gaugeIds.forEach((gid: string) => {
            const gaugeRef = gaugesCollection.doc(gid);
            batch.update(gaugeRef, { serviceContractId: admin.firestore.FieldValue.delete() });
        });
        await batch.commit();
        await contractRef.delete();
    }
    return { success: true };
}
