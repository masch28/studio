
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, writeBatch, query, orderBy, where } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';
import { add, sub, differenceInDays } from 'date-fns';
import type { Gauge, CalibrationRecord, GaugeStatus, GaugeFormData, CalibrationRecordFormData, Corporation, CorporationFormData } from '@/lib/types';
import { FREQUENCY_OPTIONS } from '@/lib/types';

const today = new Date();

const calculateCalibrationDetails = (
  lastCalibrationDate: Date,
  calibrationFrequency: number,
  isBlocked: boolean,
): { nextCalibrationDate: Date; status: GaugeStatus } => {
  const nextCalibrationDate = add(lastCalibrationDate, { days: calibrationFrequency });

  if (isBlocked) {
    return { nextCalibrationDate, status: 'Blocked' };
  }

  const daysUntilDue = differenceInDays(nextCalibrationDate, today);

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


// GAUGE FUNCTIONS
const gaugesCollection = collection(db, 'gauges');
const getGaugeDoc = (id: string) => doc(db, 'gauges', id);
const getCalibrationCollection = (gaugeId: string) => collection(db, `gauges/${gaugeId}/calibrationHistory`);

export async function getAllGauges(): Promise<Gauge[]> {
  const snapshot = await getDocs(query(gaugesCollection, orderBy('lastCalibrationDate', 'desc')));
  const gauges = await Promise.all(snapshot.docs.map(async (doc) => {
      const data = doc.data();
      const lastCalDate = new Date(data.lastCalibrationDate);
      const frequencyInDays = FREQUENCY_OPTIONS[data.calibrationFrequency as keyof typeof FREQUENCY_OPTIONS];
      const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, data.isBlocked);
      
      return {
          ...data,
          id: doc.id,
          nextCalibrationDate: nextCalibrationDate.toISOString(),
          status
      } as Gauge;
  }));
  return gauges;
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
    const gaugeDoc = await getDoc(getGaugeDoc(id));
    if (!gaugeDoc.exists()) {
        return undefined;
    }
    const data = gaugeDoc.data();
    
    const lastCalDate = new Date(data.lastCalibrationDate);
    const frequencyInDays = FREQUENCY_OPTIONS[data.calibrationFrequency as keyof typeof FREQUENCY_OPTIONS];
    const { nextCalibrationDate, status } = calculateCalibrationDetails(lastCalDate, frequencyInDays, data.isBlocked);

    const calibrationSnapshot = await getDocs(query(getCalibrationCollection(id), orderBy('date', 'desc')));
    const calibrationHistory = calibrationSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as CalibrationRecord[];

    return {
        ...data,
        id: gaugeDoc.id,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        status,
        calibrationHistory,
    } as Gauge;
}


async function uploadImage(gaugeId: string, dataUrl: string): Promise<string> {
    if (!dataUrl.startsWith('data:image')) {
        return dataUrl; // It's already a URL
    }
    const storageRef = ref(storage, `gauges/${gaugeId}/${new Date().getTime()}.jpg`);
    const uploadResult = await uploadString(storageRef, dataUrl, 'data_url');
    return getDownloadURL(uploadResult.ref);
}

export async function addGauge(gaugeData: GaugeFormData): Promise<Gauge> {
    const { imageUrl, ...restOfData } = gaugeData;
    
    const docRef = await addDoc(gaugesCollection, {
        ...restOfData,
        lastCalibrationDate: new Date(gaugeData.lastCalibrationDate).toISOString(),
        isBlocked: false,
        notificationsSent: 0,
        imageUrl: '', // temporary
    });

    let finalImageUrl = `https://picsum.photos/seed/${docRef.id}/600/400`;
    if (imageUrl) {
        finalImageUrl = await uploadImage(docRef.id, imageUrl);
    }
    
    await updateDoc(docRef, { imageUrl: finalImageUrl });

    // Add first record based on form data
    await addDoc(getCalibrationCollection(docRef.id), {
        date: new Date(gaugeData.lastCalibrationDate).toISOString(),
        technician: gaugeData.responsible, 
        notes: 'Initial record created with gauge.',
        asFound: 0,
        asLeft: 0,
        isOOT: false,
        type: 'Internal',
    });

    const newGauge = await getGaugeById(docRef.id);
    return newGauge!;
}

export async function updateGauge(id: string, gaugeData: GaugeFormData): Promise<Gauge | undefined> {
    const { imageUrl, ...restOfData } = gaugeData;
    const gaugeDocRef = getGaugeDoc(id);

    let finalImageUrl = gaugeData.imageUrl;
    if (imageUrl && imageUrl.startsWith('data:image')) {
        finalImageUrl = await uploadImage(id, imageUrl);
    }
    
    await updateDoc(gaugeDocRef, {
        ...restOfData,
        lastCalibrationDate: new Date(gaugeData.lastCalibrationDate).toISOString(),
        imageUrl: finalImageUrl,
    });
    
    return await getGaugeById(id);
}

export async function deleteGauge(id: string): Promise<{ success: boolean }> {
    const gaugeRef = getGaugeDoc(id);
    // Delete associated image from storage
    const gauge = await getGaugeById(id);
    if(gauge?.imageUrl && gauge.imageUrl.includes('firebasestorage')) {
        try {
            const imageRef = ref(storage, gauge.imageUrl);
            await deleteObject(imageRef);
        } catch (error) {
            console.warn("Could not delete image, it might not exist.", error)
        }
    }
    await deleteDoc(gaugeRef);
    return { success: true };
}

export async function markNotificationSent(id: string): Promise<{ success: boolean }> {
    const gaugeRef = await getGaugeById(id);
    if (!gaugeRef) return { success: false };
    await updateDoc(getGaugeDoc(id), { notificationsSent: (gaugeRef.notificationsSent || 0) + 1 });
    return { success: true };
}

export async function setGaugeBlockedStatus(id: string, isBlocked: boolean): Promise<{ success: boolean, newStatus?: GaugeStatus }> {
    await updateDoc(getGaugeDoc(id), { isBlocked });
    const gauge = await getGaugeById(id);
    return { success: true, newStatus: gauge?.status };
}

async function uploadCertificate(gaugeId: string, recordId: string, dataUrl: string): Promise<string> {
    if (!dataUrl.startsWith('data:application/pdf')) {
        return dataUrl;
    }
    const storageRef = ref(storage, `gauges/${gaugeId}/certificates/${recordId}.pdf`);
    const uploadResult = await uploadString(storageRef, dataUrl, 'data_url');
    return getDownloadURL(uploadResult.ref);
}

export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData): Promise<CalibrationRecord> {
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) {
        throw new Error('Gauge not found');
    }
     if (gauge.isBlocked) {
        throw new Error("Cannot add calibration record to a blocked gauge.");
    }
    
    const { certificateUrl, ...restOfData } = recordData;
    
    const calibrationCollectionRef = getCalibrationCollection(gaugeId);
    const newRecordRef = doc(calibrationCollectionRef); // Create a reference with a new ID
    
    let finalCertificateUrl: string | null = null;
    if (certificateUrl && recordData.type === 'External') {
        finalCertificateUrl = await uploadCertificate(gaugeId, newRecordRef.id, certificateUrl);
    }
    
    const newRecordData = {
        ...restOfData,
        date: new Date(recordData.date).toISOString(),
        certificateUrl: finalCertificateUrl,
    };
    
    await updateDoc(newRecordRef, newRecordData);
    
    const newRecord = { ...newRecordData, id: newRecordRef.id, gaugeId } as CalibrationRecord;
    
    // Check if it's the latest one and update the gauge
    const latestDate = new Date(gauge.calibrationHistory.reduce((max, r) => r.date > max ? r.date : max, gauge.lastCalibrationDate));
    
    if (new Date(newRecord.date) >= latestDate) {
        await updateDoc(getGaugeDoc(gaugeId), {
            lastCalibrationDate: newRecord.date,
            notificationsSent: 0,
        });
    }

    return newRecord;
}


export async function getCalibrationRecordById(gaugeId: string, recordId: string): Promise<{ gauge: Gauge, record: CalibrationRecord } | undefined> {
  const gauge = await getGaugeById(gaugeId);
  if (!gauge) {
    return undefined;
  }
  const recordDoc = await getDoc(doc(getCalibrationCollection(gaugeId), recordId));
  if (!recordDoc.exists()) {
    return undefined;
  }
  const record = { ...recordDoc.data(), id: recordDoc.id } as CalibrationRecord;
  return { gauge, record };
}


// CORPORATION DATA FUNCTIONS
const corporationsCollection = collection(db, 'corporations');
const getCorporationDoc = (id: string) => doc(db, 'corporations', id);

export async function getAllCorporations(): Promise<Corporation[]> {
  const snapshot = await getDocs(query(corporationsCollection, orderBy('name')));
  return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Corporation[];
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
  const docSnap = await getDoc(getCorporationDoc(id));
  return docSnap.exists() ? { ...docSnap.data(), id: docSnap.id } as Corporation : undefined;
}

export async function addCorporation(corporationData: CorporationFormData): Promise<Corporation> {
  const docRef = await addDoc(corporationsCollection, corporationData);
  return { ...corporationData, id: docRef.id };
}

export async function updateCorporation(id: string, corporationData: CorporationFormData): Promise<Corporation | undefined> {
  const docRef = getCorporationDoc(id);
  const oldCorpSnap = await getDoc(docRef);
  const oldName = oldCorpSnap.data()?.name;
  
  await updateDoc(docRef, corporationData as any);

  // If the name changed, we need to update all gauges that reference it
  if (oldName && oldName !== corporationData.name) {
     const q = query(gaugesCollection, where("calibratingCorporation", "==", oldName));
     const gaugeSnapshot = await getDocs(q);
     const batch = writeBatch(db);
     gaugeSnapshot.forEach(doc => {
         batch.update(doc.ref, { calibratingCorporation: corporationData.name });
     });
     await batch.commit();
  }
  
  return { ...corporationData, id };
}

export async function deleteCorporation(id: string): Promise<{ success: boolean }> {
    const corpToDeleteRef = getCorporationDoc(id);
    const corpSnap = await getDoc(corpToDeleteRef);
    const corpName = corpSnap.data()?.name;
    
    await deleteDoc(corpToDeleteRef);

    // Un-assign this corporation from any gauges
    if (corpName) {
        const q = query(gaugesCollection, where("calibratingCorporation", "==", corpName));
        const gaugeSnapshot = await getDocs(q);
        const batch = writeBatch(db);
        gaugeSnapshot.forEach(doc => {
            batch.update(doc.ref, { calibrationType: 'Internal', calibratingCorporation: null });
        });
        await batch.commit();
    }
  
  return { success: true };
}
