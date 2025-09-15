
import { add as dateAdd, differenceInDays } from 'date-fns';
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
import * as admin from 'firebase-admin';

function getDb() {
    if (!adminDb) {
        throw new Error("Firebase Admin DB is not initialized. Data operations will fail.");
    }
    return adminDb;
}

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
        gaugeData.responsibleId ? getPersonById(gaugeData.responsibleId) : Promise.resolve(undefined),
        gaugeData.calibratingCorporationId ? getCorporationById(gaugeData.calibratingCorporationId) : Promise.resolve(undefined),
        gaugeData.serviceProviderId ? getCorporationById(gaugeData.serviceProviderId) : Promise.resolve(undefined),
        getCalibrationHistory(doc.id),
        gaugeData.serviceContractId ? getServiceContractById(gaugeData.serviceContractId) : Promise.resolve(undefined),
        (gaugeData.replacementGaugeId && gaugeData.replacementGaugeId !== 'provider-replacement') ? getGaugeById(gaugeData.replacementGaugeId) : Promise.resolve(undefined)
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
    const db = getDb();
    const contractData = doc.data() as any;
     const [serviceProvider, gauges] = await Promise.all([
        getCorporationById(contractData.serviceProviderId),
        Promise.all(contractData.gaugeIds.map(async (gid: string) => {
            const gaugeDoc = await db.collection('gauges').doc(gid).get();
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
    const snapshot = await getDb().collection('gauges').get();
    if (snapshot.empty) {
        return [];
    }
    return Promise.all(snapshot.docs.map(doc => docToGauge(doc)));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const doc = await getDb().collection('gauges').doc(id).get();
    return doc.exists ? docToGauge(doc) : undefined;
}

export async function addGauge(gaugeData: GaugeFormData): Promise<{ id: string }> {
    const { id } = await getDb().collection('gauges').add({ ...gaugeData, isBlocked: false, notificationsSent: 0 });
    await createLogEntry({ user: 'Admin', action: 'Create Gauge', details: `Created gauge ${gaugeData.name}` });
    return { id };
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<{ success: boolean }> {
    await getDb().collection('gauges').doc(id).update(gaugeData as any);
    await createLogEntry({ user: 'Admin', action: 'Update Gauge', details: `Updated gauge ${gaugeData.name}` });
    return { success: true };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    const gaugeRef = getDb().collection('gauges').doc(id);
    await gaugeRef.delete();
    
    const historySnapshot = await gaugeRef.collection('calibrationHistory').get();
    const batch = getDb().batch();
    historySnapshot.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();

    await createLogEntry({ user: 'Admin', action: 'Delete Gauge', details: `Deleted gauge ID ${id}` });
    return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    await getDb().collection('gauges').doc(id).update({
        notificationsSent: admin.firestore.FieldValue.increment(1)
    });
    return { success: true };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    await getDb().collection('gauges').doc(id).update({ isBlocked, blockReason: reason || null });
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
}


// --- SERVICE & REPLACEMENT ---
export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): Promise<{ success: true }> {
    await getDb().collection('gauges').doc(gaugeId).update(serviceData as any);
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
    await getDb().collection('gauges').doc(gaugeId).update(updates);
    return { success: true };
}


// --- CALIBRATION RECORD FUNCTIONS ---
async function getCalibrationHistory(gaugeId: string): Promise<CalibrationRecord[]> {
    const historyCollection = getDb().collection('gauges').doc(gaugeId).collection('calibrationHistory');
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
    const db = getDb();
    const historyCollection = db.collection('gauges').doc(gaugeId).collection('calibrationHistory');
    const { id } = await historyCollection.add(recordData);
    
    await db.collection('gauges').doc(gaugeId).update({
        lastCalibrationDate: recordData.date,
        notificationsSent: 0
    });
    
    return { id };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
    const db = getDb();
    const historyCollection = db.collection('gauges').doc(gaugeId).collection('calibrationHistory');
    await historyCollection.doc(recordId).update(recordData as any);
    
    const allRecords = await getCalibrationHistory(gaugeId);
    const sortedHistory = allRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    if (sortedHistory.length > 0) {
        await db.collection('gauges').doc(gaugeId).update({
            lastCalibrationDate: new Date(sortedHistory[0].date)
        });
    }
    
    return { success: true };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    const db = getDb();
    const historyCollection = db.collection('gauges').doc(gaugeId).collection('calibrationHistory');
    await historyCollection.doc(recordId).delete();

    const allRecords = await getCalibrationHistory(gaugeId);
    const sortedHistory = allRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
     if (sortedHistory.length > 0) {
        await db.collection('gauges').doc(gaugeId).update({
            lastCalibrationDate: new Date(sortedHistory[0].date)
        });
    }
    
    return { success: true };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) return undefined;
    const recordDoc = await getDb().collection('gauges').doc(gaugeId).collection('calibrationHistory').doc(recordId).get();
    if (!recordDoc.exists) return undefined;
    const recordData = recordDoc.data() as any;
    const record = { id: recordDoc.id, ...recordData, date: recordData.date.toDate().toISOString() } as CalibrationRecord;
    return { gauge, record };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
    const snapshot = await getDb().collection('corporations').get();
    return Promise.all(snapshot.docs.map(doc => docToCorporation(doc)));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
    const doc = await getDb().collection('corporations').doc(id).get();
    return doc.exists ? docToCorporation(doc) : undefined;
}

export async function addCorporation(data: CorporationFormData): Promise<{ id: string }> {
    const { id } = await getDb().collection('corporations').add(data);
    return { id };
}

export async function updateCorporation(id: string, data: CorporationFormData): Promise<{ success: boolean }> {
    await getDb().collection('corporations').doc(id).update(data);
    return { success: true };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
    await getDb().collection('corporations').doc(id).delete();
    return { success: true };
}

// --- PEOPLE FUNCTIONS ---
export async function getAllPeople(): Promise<Person[]> {
    const snapshot = await getDb().collection('people').get();
    return Promise.all(snapshot.docs.map(doc => docToPerson(doc)));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
    const doc = await getDb().collection('people').doc(id).get();
    return doc.exists ? docToPerson(doc) : undefined;
}

export async function addPerson(data: PersonFormData): Promise<{ id: string }> {
    const { id } = await getDb().collection('people').add(data);
    return { id };
}

export async function updatePerson(id: string, data: PersonFormData): Promise<{ success: boolean }> {
    await getDb().collection('people').doc(id).update(data);
    return { success: true };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
    const querySnapshot = await getDb().collection('gauges').where('responsibleId', '==', id).limit(1).get();
    if (!querySnapshot.empty) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    await getDb().collection('people').doc(id).delete();
    return { success: true };
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    const snapshot = await getDb().collection('logs').orderBy('timestamp', 'desc').get();
    return snapshot.docs.map(doc => doc.data() as LogEntry);
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    const doc = await getDb().collection('settings').doc('permissions').get();
    if (!doc.exists) return { Admin: [...PERMISSIONS], User: [], Contact: [] };
    return doc.data() as RolePermissions;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]): Promise<{ success: true }> {
    await getDb().collection('settings').doc('permissions').set({ [role]: perms }, { merge: true });
    return { success: true };
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
     const doc = await getDb().collection('settings').doc('companyInfo').get();
    if (!doc.exists) return { name: '', address: '', city: '', logoUrl: '' };
    return doc.data() as CompanyInfo;
}

export async function updateCompanyInfo(data: CompanyInfo): Promise<{ success: boolean }> {
    await getDb().collection('settings').doc('companyInfo').set(data, { merge: true });
    return { success: true };
}

// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const snapshot = await getDb().collection('serviceContracts').get();
    return Promise.all(snapshot.docs.map(doc => docToServiceContract(doc)));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const doc = await getDb().collection('serviceContracts').doc(id).get();
    return doc.exists ? docToServiceContract(doc) : undefined;
}

export async function addServiceContract(data: ServiceContractFormData): Promise<{ id: string }> {
    const db = getDb();
    const { id } = await db.collection('serviceContracts').add(data);
    const batch = db.batch();
    data.gaugeIds.forEach(gid => {
        const gaugeRef = db.collection('gauges').doc(gid);
        batch.update(gaugeRef, { serviceContractId: id });
    });
    await batch.commit();
    return { id };
}

export async function updateServiceContract(id: string, data: ServiceContractFormData): Promise<{ success: boolean; affectedGaugeIds: string[] }> {
    const db = getDb();
    const contractRef = db.collection('serviceContracts').doc(id);
    const oldDoc = await contractRef.get();
    const oldGaugeIds = oldDoc.data()?.gaugeIds || [];
    const newGaugeIds = data.gaugeIds || [];
    const affectedGaugeIds = new Set([...oldGaugeIds, ...newGaugeIds]);

    await contractRef.update(data as any);

    const batch = db.batch();
    // Remove contract from old gauges
    oldGaugeIds.filter((gid: string) => !newGaugeIds.includes(gid)).forEach((gid: string) => {
        const gaugeRef = db.collection('gauges').doc(gid);
        batch.update(gaugeRef, { serviceContractId: admin.firestore.FieldValue.delete() });
    });
    // Add contract to new gauges
    newGaugeIds.forEach((gid: string) => {
        const gaugeRef = db.collection('gauges').doc(gid);
        batch.update(gaugeRef, { serviceContractId: id });
    });
    await batch.commit();

    return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
}

export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    const db = getDb();
    const contractRef = db.collection('serviceContracts').doc(id);
    const doc = await contractRef.get();
    if(doc.exists){
        const gaugeIds = doc.data()?.gaugeIds || [];
        const batch = db.batch();
        gaugeIds.forEach((gid: string) => {
            const gaugeRef = db.collection('gauges').doc(gid);
            batch.update(gaugeRef, { serviceContractId: admin.firestore.FieldValue.delete() });
        });
        await batch.commit();
        await contractRef.delete();
    }
    return { success: true };
}
