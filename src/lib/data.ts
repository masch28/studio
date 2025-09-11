import { add as dateAdd, differenceInDays } from 'date-fns';
import { adminDb } from './firebase-admin';
import type { 
    Gauge, GaugeStatus, CalibrationRecord, Person, Corporation, 
    GaugeFormData, FrequencyOption, CalibrationRecordFormData, 
    CorporationFormData, PersonFormData, UserRole, Permission, 
    RolePermissions, LogEntry, ServiceFormData, ServiceContract, 
    CompanyInfo, ServiceContractFormData 
} from './types';
import { FREQUENCY_OPTIONS, PERMISSIONS } from './types';
import { createLogEntry } from './logging';

// Firestore collection references
const gaugesCollection = adminDb!.collection('gauges');
const peopleCollection = adminDb!.collection('people');
const corpsCollection = adminDb!.collection('corporations');
const settingsCollection = adminDb!.collection('settings');
const contractsCollection = adminDb!.collection('serviceContracts');


// --- HELPER FUNCTIONS ---

function calculateCalibrationDetails(gaugeData: any): { nextCalibrationDate: string, status: GaugeStatus } {
    const lastCalibrationDate = new Date(gaugeData.lastCalibrationDate);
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
}

async function docToGauge(doc: FirebaseFirestore.DocumentSnapshot): Promise<Gauge> {
    const data = doc.data() as any;
    if (!data) throw new Error(`Gauge data is empty for doc ${doc.id}`);

    const { nextCalibrationDate, status } = calculateCalibrationDetails(data);
    
    const [responsible, calibratingCorporation, serviceProvider, serviceContract, replacementGauge] = await Promise.all([
        data.responsibleId ? docToPerson(await peopleCollection.doc(data.responsibleId).get()) : Promise.resolve(undefined),
        data.calibratingCorporationId ? docToCorporation(await corpsCollection.doc(data.calibratingCorporationId).get()) : Promise.resolve(undefined),
        data.serviceProviderId ? docToCorporation(await corpsCollection.doc(data.serviceProviderId).get()) : Promise.resolve(undefined),
        data.serviceContractId ? getServiceContractById(data.serviceContractId) : Promise.resolve(undefined),
        (data.replacementGaugeId && data.replacementGaugeId !== 'provider-replacement') ? getGaugeById(data.replacementGaugeId).then(g => g ? {id: g.id, name: g.name, itemNumber: g.itemNumber} : undefined) : Promise.resolve(undefined)
    ]);
    
    const historySnapshot = await gaugesCollection.doc(doc.id).collection('calibrationHistory').orderBy('date', 'desc').get();
    const calibrationHistory = historySnapshot.docs.map(hDoc => ({ id: hDoc.id, ...hDoc.data() } as CalibrationRecord));

    return {
        id: doc.id,
        ...data,
        nextCalibrationDate,
        status,
        responsible,
        calibratingCorporation,
        serviceProvider,
        calibrationHistory,
        serviceContract,
        replacementGauge,
    };
}


const docToPerson = (doc: FirebaseFirestore.DocumentSnapshot): Person => ({ id: doc.id, ...doc.data() } as Person);
const docToCorporation = (doc: FirebaseFirestore.DocumentSnapshot): Corporation => ({ id: doc.id, ...doc.data() } as Corporation);
const docToServiceContract = (doc: FirebaseFirestore.DocumentSnapshot): ServiceContract => ({ id: doc.id, ...doc.data() } as ServiceContract);
const docToLog = (doc: FirebaseFirestore.DocumentSnapshot): LogEntry => ({ id: doc.id, ...doc.data() } as LogEntry);


// --- GAUGE FUNCTIONS ---
export async function getAllGauges(): Promise<Gauge[]> {
    const snapshot = await gaugesCollection.get();
    return Promise.all(snapshot.docs.map(doc => docToGauge(doc)));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const doc = await gaugesCollection.doc(id).get();
    if (!doc.exists) return undefined;
    return docToGauge(doc);
}

export async function addGauge(gaugeData: GaugeFormData): Promise<{ id: string }> {
    const { lastCalibrationDate, purchaseDate, ...restData } = gaugeData;
    const docRef = await gaugesCollection.add({
        ...restData,
        lastCalibrationDate: lastCalibrationDate.toISOString(),
        purchaseDate: purchaseDate ? purchaseDate.toISOString() : null,
        isBlocked: false,
        notificationsSent: 0,
    });
    
    // Add initial calibration record
    await docRef.collection('calibrationHistory').add({
        date: new Date().toISOString(),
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
    const { lastCalibrationDate, purchaseDate, ...restData } = gaugeData;
    await gaugesCollection.doc(id).update({
        ...restData,
        lastCalibrationDate: lastCalibrationDate.toISOString(),
        purchaseDate: purchaseDate ? purchaseDate.toISOString() : null,
    });
    return { success: true };
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    await gaugesCollection.doc(id).delete();
    return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    await gaugesCollection.doc(id).update({
        notificationsSent: adminDb!.FieldValue.increment(1)
    });
    return { success: true };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason?: string): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    const updateData: { isBlocked: boolean, blockReason?: string } = { isBlocked };
    if (isBlocked) {
        updateData.blockReason = reason;
    } else {
        updateData.blockReason = adminDb!.FieldValue.delete() as any;
    }
    await gaugesCollection.doc(id).update(updateData);
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
}


// --- SERVICE & REPLACEMENT ---
export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData): Promise<{ success: true }> {
    const { sentForServiceDate, expectedReturnDate, ...rest } = serviceData;
    await gaugesCollection.doc(gaugeId).update({
        ...rest,
        sentForServiceDate: sentForServiceDate.toISOString(),
        expectedReturnDate: expectedReturnDate ? expectedReturnDate.toISOString() : adminDb!.FieldValue.delete(),
    });
    return { success: true };
}

export async function returnGaugeFromService(gaugeId: string): Promise<{ success: true }> {
    await gaugesCollection.doc(gaugeId).update({
        serviceProviderId: adminDb!.FieldValue.delete(),
        sentForServiceDate: adminDb!.FieldValue.delete(),
        expectedReturnDate: adminDb!.FieldValue.delete(),
        replacementGaugeId: adminDb!.FieldValue.delete(),
        serviceNotes: adminDb!.FieldValue.delete(),
    });
    return { success: true };
}


// --- CALIBRATION RECORD FUNCTIONS ---
export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<{ id: string }> {
    const { date, ...restData } = recordData;
    const historyRef = gaugesCollection.doc(gaugeId).collection('calibrationHistory');
    const docRef = await historyRef.add({ ...restData, date: date.toISOString() });
    
    // Update last calibration date on the gauge
    await gaugesCollection.doc(gaugeId).update({
        lastCalibrationDate: date.toISOString(),
        notificationsSent: 0,
    });
    
    return { id: docRef.id };
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData): Promise<{ success: boolean }> {
    const { date, ...restData } = recordData;
    await gaugesCollection.doc(gaugeId).collection('calibrationHistory').doc(recordId).update({
        ...restData,
        date: date.toISOString(),
    });

    // Recalculate and update last calibration date
    const historySnapshot = await gaugesCollection.doc(gaugeId).collection('calibrationHistory').orderBy('date', 'desc').limit(1).get();
    if (!historySnapshot.empty) {
        const lastDate = historySnapshot.docs[0].data().date;
        await gaugesCollection.doc(gaugeId).update({ lastCalibrationDate: lastDate });
    }
    
    return { success: true };
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string): Promise<{ success: boolean }> {
    await gaugesCollection.doc(gaugeId).collection('calibrationHistory').doc(recordId).delete();

    const historySnapshot = await gaugesCollection.doc(gaugeId).collection('calibrationHistory').orderBy('date', 'desc').limit(1).get();
    if (!historySnapshot.empty) {
        const lastDate = historySnapshot.docs[0].data().date;
        await gaugesCollection.doc(gaugeId).update({ lastCalibrationDate: lastDate });
    }
    return { success: true };
}

export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) return undefined;
    
    const recordDoc = await gaugesCollection.doc(gaugeId).collection('calibrationHistory').doc(recordId).get();
    if (!recordDoc.exists) return undefined;

    return { gauge, record: { id: recordId, ...recordDoc.data() } as CalibrationRecord };
}


// --- CORPORATION FUNCTIONS ---
export async function getAllCorporations(): Promise<Corporation[]> {
    const snapshot = await corpsCollection.get();
    return snapshot.docs.map(docToCorporation);
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
    const doc = await corpsCollection.doc(id).get();
    return doc.exists ? docToCorporation(doc) : undefined;
}

export async function addCorporation(data: CorporationFormData): Promise<{ id: string }> {
    const docRef = await corpsCollection.add(data);
    return { id: docRef.id };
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
    return snapshot.docs.map(docToPerson);
}

export async function getPersonById(id: string): Promise<Person | undefined> {
    const doc = await peopleCollection.doc(id).get();
    return doc.exists ? docToPerson(doc) : undefined;
}

export async function addPerson(data: PersonFormData): Promise<{ id: string }> {
    const docRef = await peopleCollection.add(data);
    return { id: docRef.id };
}

export async function updatePerson(id: string, data: PersonFormData): Promise<{ success: boolean }> {
    await peopleCollection.doc(id).update(data);
    return { success: true };
}

export async function deletePerson(id: string): Promise<{ success: boolean }> {
    await peopleCollection.doc(id).delete();
    return { success: true };
}

// --- LOGGING ---
export async function getAllLogs(): Promise<LogEntry[]> {
    const snapshot = await adminDb!.collection('logs').orderBy('timestamp', 'desc').limit(100).get();
    return snapshot.docs.map(docToLog);
}

// --- SETTINGS & PERMISSIONS ---
export async function getRolePermissions(): Promise<RolePermissions> {
    const doc = await settingsCollection.doc('permissions').get();
    return doc.exists ? doc.data() as RolePermissions : { Admin: PERMISSIONS, User: [], Contact: [] };
}

export async function updateRolePermissions(role: UserRole, permissions: Permission[]): Promise<{ success: true }> {
    await settingsCollection.doc('permissions').set({ [role]: permissions }, { merge: true });
    return { success: true };
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
    const doc = await settingsCollection.doc('companyInfo').get();
    if (doc.exists) {
        return doc.data() as CompanyInfo;
    }
    // Default info if not set
    return {
        name: 'My Company',
        address: '123 Main St',
        city: 'Anytown, USA',
        logoUrl: '',
    };
}

export async function updateCompanyInfo(data: CompanyInfo): Promise<{ success: boolean }> {
    await settingsCollection.doc('companyInfo').set(data, { merge: true });
    return { success: true };
}

// --- SERVICE CONTRACTS ---
export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    const snapshot = await contractsCollection.get();
    return Promise.all(snapshot.docs.map(async doc => {
        const data = doc.data() as any;
        const provider = data.serviceProviderId ? await getCorporationById(data.serviceProviderId) : undefined;
        const gauges = data.gaugeIds ? await Promise.all(data.gaugeIds.map(async (gid: string) => {
            const gDoc = await gaugesCollection.doc(gid).get();
            return gDoc.exists ? { id: gid, name: gDoc.data()!.name, itemNumber: gDoc.data()!.itemNumber } : null;
        })).then(res => res.filter(g => g !== null)) : [];
        return { id: doc.id, ...data, serviceProvider: provider, gauges };
    }));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    const doc = await contractsCollection.doc(id).get();
    if (!doc.exists) return undefined;
    const data = doc.data() as any;
    const provider = data.serviceProviderId ? await getCorporationById(data.serviceProviderId) : undefined;
    const gauges = data.gaugeIds ? await Promise.all(data.gaugeIds.map(async (gid: string) => {
        const gDoc = await gaugesCollection.doc(gid).get();
        return gDoc.exists ? { id: gid, name: gDoc.data()!.name, itemNumber: gDoc.data()!.itemNumber } : null;
    })).then(res => res.filter(g => g !== null)) : [];
    
    return { id: doc.id, ...data, serviceProvider: provider, gauges };
}

export async function addServiceContract(data: ServiceContractFormData): Promise<{ id: string }> {
    const { gaugeIds, ...restData } = data;
    const docRef = await contractsCollection.add({
        ...restData,
        gaugeIds: gaugeIds,
    });
    // Link gauges to this contract
    for (const gid of gaugeIds) {
        await gaugesCollection.doc(gid).update({ serviceContractId: docRef.id });
    }
    return { id: docRef.id };
}

export async function updateServiceContract(id: string, data: ServiceContractFormData): Promise<{ success: boolean; affectedGaugeIds: string[] }> {
    const contractRef = contractsCollection.doc(id);
    const oldDoc = await contractRef.get();
    const oldGaugeIds = oldDoc.data()?.gaugeIds || [];

    const { gaugeIds, ...restData } = data;
    await contractRef.update({ ...restData, gaugeIds });

    const affectedGaugeIds = new Set<string>([...oldGaugeIds, ...gaugeIds]);
    
    // Unlink old gauges no longer in contract
    const gaugesToUnlink = oldGaugeIds.filter((gid: string) => !gaugeIds.includes(gid));
    for (const gid of gaugesToUnlink) {
        await gaugesCollection.doc(gid).update({ serviceContractId: adminDb!.FieldValue.delete() });
    }

    // Link new gauges
    for (const gid of gaugeIds) {
        await gaugesCollection.doc(gid).update({ serviceContractId: id });
    }

    return { success: true, affectedGaugeIds: Array.from(affectedGaugeIds) };
}

export async function deleteServiceContract(id: string): Promise<{ success: true }> {
    const contractRef = contractsCollection.doc(id);
    const doc = await contractRef.get();
    if(doc.exists){
        const gaugeIds = doc.data()?.gaugeIds || [];
        for (const gid of gaugeIds) {
            await gaugesCollection.doc(gid).update({ serviceContractId: adminDb!.FieldValue.delete() });
        }
        await contractRef.delete();
    }
    return { success: true };
}
