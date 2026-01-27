
'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { 
    getAllGauges as getAllGaugesFromData,
    getGaugeById as getGaugeByIdFromData,
    getAllPeople as getAllPeopleFromData,
    getPersonById as getPersonByIdFromData,
    getAllCorporations as getAllCorporationsFromData,
    getCorporationById as getCorporationByIdFromData,
    getAllServiceContracts as getAllServiceContractsFromData,
    getServiceContractById as getServiceContractByIdFromData,
    getCalibrationRecordById as getCalibrationRecordByIdFromData,
    getAllAudits as getAllAuditsFromData,
    getAuditById as getAuditByIdFromData,
    getAllBegehungen as getAllBegehungenFromData,
    getBegehungById as getBegehungByIdFromData,
    getCompanyInfo as getCompanyInfoFromData,
    getRolePermissions as getRolePermissionsFromData,
    getAllLogs as getAllLogsFromData,
    getAllTestPlans as getAllTestPlansFromData,
    getTestPlanById as getTestPlanByIdFromData,
    getAllGaugeTypes as getAllGaugeTypesFromData,
    getAllServiceProviderTypes as getAllServiceProviderTypesFromData,
    addServiceProviderType as addServiceProviderTypeFromData,
    updateServiceProviderType as updateServiceProviderTypeFromData,
    deleteServiceProviderType as deleteServiceProviderTypeFromData,
    getLicense as getLicenseFromData,
    updateLicenseKey as updateLicenseKeyData,
    resetLicenseKey as resetLicenseKeyData,
    addGaugeType as addGaugeTypeFromData,
    updateGaugeType as updateGaugeTypeFromData,
    deleteGaugeType as deleteGaugeTypeFromData,
    addGauge, updateGauge, deleteGauge as deleteGaugeData, 
    markNotificationSent as markNotificationSentData, 
    addCalibrationRecord as addCalibrationRecordFromData,
    updateCalibrationRecord, deleteCalibrationRecord as deleteCalibrationRecordData, 
    addCorporation, updateCorporation, deleteCorporation as deleteCorporationData, 
    setGaugeBlockedStatus, 
    addPerson, updatePerson, deletePerson as deletePersonData, 
    updateRolePermissions as updateRolePermissionsData,
    sendGaugeForService, returnGaugeFromService,
    addServiceContract, updateServiceContract, deleteServiceContract as deleteServiceContractData,
    updateCompanyInfo as updateCompanyInfoData,
    cancelService as cancelServiceData,
    addAudit,
    updateAudit as updateAuditData,
    deleteAudit as deleteAuditData,
    addTestPlan,
    updateTestPlan as updateTestPlanData,
    deleteTestPlan as deleteTestPlanData,
    authenticateUser,
    createPasswordResetToken as createPasswordResetTokenFromData,
    getResetTokenByToken as getResetTokenByTokenFromData,
    deleteResetToken as deleteResetTokenFromData,
    updateUserPassword as updateUserPasswordFromData,
    addTrackingNumberToGauge,
    findGaugeByItemNumber as findGaugeByItemNumberFromData,
    readDataFile as readDataFileFromData,
    writeDataFile as writeDataFileFromData,
    getAllMaterials as getAllMaterialsFromData,
    addMaterial as addMaterialFromData,
    updateMaterial as updateMaterialFromData,
    deleteMaterial as deleteMaterialFromData,
    toggleMaterialActive as toggleMaterialActiveFromData,
    getAllLabelFormats as getAllLabelFormatsFromData,
    addLabelFormat as addLabelFormatFromData,
    updateLabelFormat as updateLabelFormatFromData,
    deleteLabelFormat as deleteLabelFormatFromData,
    toggleLabelFormatActive as toggleLabelFormatActiveFromData,
    addSupplierEvaluation as addSupplierEvaluationFromData,
    updateSupplierEvaluation as updateSupplierEvaluationFromData,
    deleteSupplierEvaluation as deleteSupplierEvaluationFromData,
    getAllCertificateTypes as getAllCertificateTypesFromData,
    addCertificateType as addCertificateTypeFromData,
    updateCertificateType as updateCertificateTypeFromData,
    deleteCertificateType as deleteCertificateTypeFromData,
    getAllCertifyingBodies as getAllCertifyingBodiesFromData,
    addCertifyingBody as addCertifyingBodyFromData,
    updateCertifyingBody as updateCertifyingBodyFromData,
    deleteCertifyingBody as deleteCertifyingBodyFromData,
    addSupplierCertificate as addSupplierCertificateFromData,
    updateSupplierCertificate as updateSupplierCertificateFromData,
    deleteSupplierCertificate as deleteSupplierCertificateFromData,
    markCertificateReminderSentAction as markCertificateReminderSentFromData,
    getAllSystems as getAllSystemsFromData,
    getSystemById as getSystemByIdFromData,
    createSystem as createSystemFromData,
    updateSystem as updateSystemFromData,
    deleteSystem as deleteSystemFromData,
    getAllInspectionMethods as getAllInspectionMethodsFromData,
    addInspectionMethod as addInspectionMethodFromData,
    updateInspectionMethod as updateInspectionMethodFromData,
    deleteInspectionMethod as deleteInspectionMethodFromData,
    markSystemNotificationSent as markSystemNotificationSentData,
    setSystemBlockedStatus as setSystemBlockedStatusFromData,
    addBegehung as addBegehungFromData,
    updateBegehung as updateBegehungFromData,
    deleteBegehung as deleteBegehungFromData,
    addMassnahmeToBegehungPunkt as addMassnahmeToBegehungPunktFromData,
} from './data';
import type { Gauge, GaugeFormData, CorporationFormData, PersonFormData, UserRole, Permission, RolePermissions, LogEntry, ServiceFormData, ServiceContract, CompanyInfo, ServiceContractFormData, CalibrationRecordFormData, AuditFormData, TestPlanFormData, Person, Material, MaterialFormData, LabelFormat, LabelFormatFormData, ServiceProviderTypeObject, SupplierEvaluationFormData, CertificateTypeObject, CertificateTypeFormData, SupplierCertificateFormData, CertifyingBody, PlantSystemFormData, InspectionMethodObject, Begehung, BegehungFormData, Massnahme } from './types';
import fs from 'fs';
import fse from 'fs-extra';
import path from 'path';
import archiver from 'archiver';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

// --- SESSION / PERMISSION HELPERS ---

export async function getCurrentUser(): Promise<Person | null> {
    const userId = cookies().get('session_userId')?.value;
    if (!userId) {
        // Fallback to a mock user if no session is found, to avoid breaking core functionality
        // In a real production app, this should throw an error or redirect.
        return getPersonByIdFromData('person-1');
    }
    return getPersonByIdFromData(userId);
}


async function checkPermissions(permission: Permission): Promise<boolean> {
    const user = await getCurrentUser();
    if (!user) return false;
    
    const permissions = await getRolePermissions();
    return permissions[user.role]?.includes(permission) ?? false;
}


// --- AUTH ACTIONS ---

export async function loginAction(
  currentState: { error: string } | undefined,
  formData: FormData
) {
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (!email || !password) {
        return { error: 'E-Mail und Passwort sind erforderlich.' };
    }

    try {
        const user = await authenticateUser(email, password);
        // Set a session cookie
        cookies().set('session_userId', user.id, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24 * 7, // 1 week
            path: '/',
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unbekannter Fehler';
        return { error: message };
    }
    
    redirect('/dashboard/overview');
}

export async function logoutAction() {
    cookies().set('session_userId', '', { expires: new Date(0) });
    redirect('/login');
}


export async function requestPasswordResetAction(currentState: { success?: boolean, error?: string, message?: string } | undefined, formData: FormData) {
    const email = formData.get('email') as string;
    if (!email) {
        return { error: 'E-Mail ist erforderlich.' };
    }
    
    try {
        const resetUrl = await createPasswordResetTokenFromData(email);
        
        // In a real app, you would send an email here.
        // For this demo, we'll log it to the server console.
        console.log(`Password reset link for ${email}: ${resetUrl}`);
        
        return { success: true, message: 'Wenn ein Konto mit dieser E-Mail existiert, wurde ein Link zum Zurücksetzen des Passworts gesendet.' };

    } catch (error) {
        const message = error instanceof Error ? error.message : 'Ein unbekannter Fehler ist aufgetreten.';
         // In production, you wouldn't reveal if an email exists or not for security.
        return { success: true, message: 'Wenn ein Konto mit dieser E-Mail existiert, wurde ein Link zum Zurücksetzen des Passworts gesendet.' };
    }
}

export async function resetPasswordAction(currentState: { success?: boolean, error?: string, message?: string } | undefined, formData: FormData) {
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;
    const token = formData.get('token') as string;

    if (!password || !confirmPassword || !token) {
        return { error: 'Alle Felder sind erforderlich.' };
    }
    if (password.length < 8) {
        return { error: 'Das Passwort muss mindestens 8 Zeichen lang sein.' };
    }
    if (password !== confirmPassword) {
        return { error: 'Die Passwörter stimmen nicht überein.' };
    }

    try {
        await updateUserPasswordFromData(token, password);
        return { success: true, message: 'Ihr Passwort wurde erfolgreich zurückgesetzt. Sie können sich jetzt anmelden.' };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Ein unbekannter Fehler ist aufgetreten.';
        return { error: message };
    }
}


export async function findGaugeByItemNumberAction(
  currentState: { error?: string; success?: boolean; gaugeId?: string; },
  formData: FormData
) {
  let itemNumber = formData.get('itemNumber') as string;
  if (!itemNumber) {
    return { error: 'Bitte geben Sie eine Prüfmittelnummer ein.' };
  }
  
  if (!itemNumber.toLowerCase().startsWith('pm-')) {
    itemNumber = 'PM-' + itemNumber;
  }

  try {
    const gauge = await findGaugeByItemNumberFromData(itemNumber);
     if (gauge) {
      return { success: true, gaugeId: gauge.id };
    } else {
        return { error: `Kein Prüfmittel mit der Nummer "${itemNumber}" gefunden.` };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Ein unbekannter Fehler ist aufgetreten.';
    return { error: message };
  }
}


// --- DATA FETCHING ACTIONS ---

export async function getAllGauges() {
    return getAllGaugesFromData();
}
export async function getGaugeById(id: string) {
    return getGaugeByIdFromData(id);
}
export async function getAllPeople() {
    return getAllPeopleFromData();
}
export async function getPersonById(id: string) {
    return getPersonByIdFromData(id);
}
export async function getAllCorporations() {
    return getAllCorporationsFromData();
}
export async function getCorporationById(id: string) {
    return getCorporationByIdFromData(id);
}
export async function getAllServiceContracts() {
    return getAllServiceContractsFromData();
}
export async function getServiceContractById(id: string) {
    return getServiceContractByIdFromData(id);
}
export async function getAllAudits() {
    return getAllAuditsFromData();
}
export async function getAuditById(id: string) {
    return getAuditByIdFromData(id);
}
export async function getAllBegehungen() {
    return getAllBegehungenFromData();
}
export async function getBegehungById(id: string) {
    return getBegehungByIdFromData(id);
}
export async function getCompanyInfo() {
    return getCompanyInfoFromData();
}
export async function getRolePermissions() {
    return getRolePermissionsFromData();
}
export async function getAllLogs() {
    return await getAllLogsFromData();
}
export async function getAllTestPlans() {
    return await getAllTestPlansFromData();
}
export async function getTestPlanById(id: string) {
    return getTestPlanByIdFromData(id);
}
export async function getAllGaugeTypes() {
    return getAllGaugeTypesFromData();
}
export async function getResetTokenByToken(token: string) {
    return getResetTokenByTokenFromData(token);
}
export async function getLicense() {
    return getLicenseFromData();
}
export async function getAllMaterials(): Promise<Material[]> {
    return getAllMaterialsFromData();
}
export async function getAllLabelFormats(): Promise<LabelFormat[]> {
    return getAllLabelFormatsFromData();
}
export async function getAllServiceProviderTypes(): Promise<ServiceProviderTypeObject[]> {
    return getAllServiceProviderTypesFromData();
}

export async function getAllCertificateTypes(): Promise<CertificateTypeObject[]> {
    return getAllCertificateTypesFromData();
}
export async function getAllCertifyingBodies(): Promise<CertifyingBody[]> {
    return getAllCertifyingBodiesFromData();
}
export async function getAllSystems() {
    return getAllSystemsFromData();
}
export async function getSystemById(id: string): Promise<PlantSystem | undefined> {
    return getSystemByIdFromData(id);
}
export async function getAllInspectionMethods(): Promise<InspectionMethodObject[]> {
    return getAllInspectionMethodsFromData();
}

// --- MUTATION ACTIONS ---

export async function createBegehungAction(formData: any) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        const userId = user?.id || 'person-1';
        const newId = await addBegehungFromData(formData, userName, userId);
        return { success: true, id: newId };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function updateBegehungAction(id: string, formData: any) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateBegehungFromData(id, formData, userName);
        return { success: true, id: id };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function deleteBegehungAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteBegehungFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function addMassnahmeAction(begehungId: string, punktId: string, data: Omit<Massnahme, 'id' | 'createdAt' | 'updatedAt'>) {
     try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addMassnahmeToBegehungPunktFromData(begehungId, punktId, data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}


export async function createSystemAction(formData: PlantSystemFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await createSystemFromData(formData, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function updateSystemAction(id: string, formData: PlantSystemFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateSystemFromData(id, formData, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function deleteSystemAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteSystemFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function setSystemBlockedAction(id: string, isBlocked: boolean, reason: string | undefined, blockedDate: Date | undefined) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        const result = await setSystemBlockedStatusFromData(id, isBlocked, reason, blockedDate, userName);
        if (result.success) {
            return { success: true, newStatus: result.newStatus };
        }
        return { success: false, message: 'Failed to update blocked status.' };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message: `Database Error: Failed to set system blocked status. ${errorMessage}` };
    }
}


export async function updateLicenseKeyAction(key: string) {
    try {
        await updateLicenseKeyData(key);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function resetLicenseKeyAction() {
    try {
        await resetLicenseKeyData();
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function createGaugeAction(rawFormData: GaugeFormData) {
  try {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    await addGauge(rawFormData, userName);
    return { success: true };
  } catch (error) {
    console.error("Failed to create gauge:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown database error';
    return {
      success: false,
      message: `Database Error: Failed to Create Gauge. Reason: ${errorMessage}`,
    };
  }
}


export async function updateGaugeAction(id: string, formData: GaugeFormData) {
  try {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    await updateGauge(id, formData, userName);
    return { success: true };
  } catch (error) {
     const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      message: `Database Error: Failed to Update Gauge. ${errorMessage}`,
    };
  }
}


export async function deleteGaugeAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteGaugeData(id, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message: `Database Error: Failed to Delete Gauge. ${errorMessage}` };
    }
}

export async function markNotificationSentAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await markNotificationSentData(id, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message: `Database Error: Failed to mark notification as sent. ${errorMessage}` };
    }
}

export async function markSystemNotificationSentAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await markSystemNotificationSentData(id, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message: `Database Error: Failed to mark notification as sent. ${errorMessage}` };
    }
}


export async function setGaugeBlockedAction(id: string, isBlocked: boolean, reason: string | undefined, blockedDate: Date | undefined, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        const result = await setGaugeBlockedStatus(id, isBlocked, reason, blockedDate, userName);
        if (result.success) {
            return { success: true, newStatus: result.newStatus };
        }
        return { success: false, message: 'Failed to update blocked status.' };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message: `Database Error: Failed to set gauge blocked status. ${errorMessage}` };
    }
}

// --- CALIBRATION RECORDS ---
export async function getCalibrationRecordById(gaugeId: string, recordId: string) {
    return getCalibrationRecordByIdFromData(gaugeId, recordId);
}

export async function addCalibrationRecordAction(gaugeId: string, recordData: CalibrationRecordFormData, isReturnFromService: boolean) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addCalibrationRecordFromData(gaugeId, recordData, isReturnFromService, userName);
    } catch (error) {
         const errorMessage = error instanceof Error ? error.message : 'Unknown error';
         return {
            success: false,
            message: `Database Error: Failed to Add Calibration Record. ${errorMessage}`,
        };
    }
    return { success: true };
}

export async function updateCalibrationRecordAction(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateCalibrationRecord(gaugeId, recordId, recordData, userName);
    } catch (error) {
         const errorMessage = error instanceof Error ? error.message : 'Unknown error';
         return {
            success: false,
            message: `Database Error: Failed to Update Calibration Record. ${errorMessage}`,
        };
    }
    return { success: true };
}

export async function deleteCalibrationRecordAction(gaugeId: string, recordId: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteCalibrationRecordData(gaugeId, recordId, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to delete calibration record. ${errorMessage}`,
        };
    }
}


// --- AUDITS (SPECIAL TESTS) ---

export async function createAuditAction(formData: AuditFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addAudit(formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to create special audit. ${errorMessage}`,
        };
    }
}

export async function updateAuditAction(id: string, formData: AuditFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateAuditData(id, formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to update audit. ${errorMessage}`,
        };
    }
}

export async function deleteAuditAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteAuditData(id, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to delete audit. ${errorMessage}`,
        };
    }
}


// --- TEST PLANS ---

export async function createTestPlanAction(formData: TestPlanFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addTestPlan(formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to create test plan. ${errorMessage}`,
        };
    }
}

export async function updateTestPlanAction(id: string, formData: TestPlanFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateTestPlanData(id, formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to update test plan. ${errorMessage}`,
        };
    }
}

export async function deleteTestPlanAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteTestPlanData(id, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to delete test plan. ${errorMessage}`,
        };
    }
}


// --- GAUGE TYPES ---
export async function addGaugeTypeAction(name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return addGaugeTypeFromData(name, userName);
}

export async function updateGaugeTypeAction(id: string, name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return updateGaugeTypeFromData(id, name, userName);
}

export async function deleteGaugeTypeAction(id: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return deleteGaugeTypeFromData(id, userName);
}

// --- SERVICE PROVIDER TYPES ---
export async function addServiceProviderTypeAction(name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return addServiceProviderTypeFromData(name, userName);
}

export async function updateServiceProviderTypeAction(id: string, name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return updateServiceProviderTypeFromData(id, name, userName);
}

export async function deleteServiceProviderTypeAction(id: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return deleteServiceProviderTypeFromData(id, userName);
}

// --- PEOPLE ---

export async function createPersonAction(formData: PersonFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addPerson(formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to create person. ${errorMessage}`,
        };
    }
}

export async function updatePersonAction(id: string, formData: PersonFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updatePerson(id, formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to update person. ${errorMessage}`,
        };
    }
}

export async function deletePersonAction(id: string) {
    const hasPermission = await checkPermissions('canManagePeople');
    if (!hasPermission) {
        return { success: false, message: "Sie haben keine Berechtigung, Personen zu löschen." };
    }

    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deletePersonData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete person.";
        return {
            success: false,
            message,
        };
    }
}

// --- CORPORATIONS ---

export async function createCorporationAction(formData: CorporationFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addCorporation(formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to create service provider. ${errorMessage}`,
        };
    }
}

export async function updateCorporationAction(id: string, formData: CorporationFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateCorporation(id, formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to update service provider. ${errorMessage}`,
        };
    }
}

export async function deleteCorporationAction(id: string) {
    const hasPermission = await checkPermissions('canManageServiceProviders');
    if (!hasPermission) {
        return { success: false, message: "Sie haben keine Berechtigung, Dienstleister zu löschen." };
    }
    
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteCorporationData(id, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to delete service provider. ${errorMessage}`,
        };
    }
}


// --- SUPPLIER EVALUATIONS ---
export async function addSupplierEvaluationAction(data: SupplierEvaluationFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addSupplierEvaluationFromData(data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add supplier evaluation.";
        return { success: false, message };
    }
}

export async function updateSupplierEvaluationAction(corporationId: string, evaluationId: string, data: SupplierEvaluationFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateSupplierEvaluationFromData(corporationId, evaluationId, data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update supplier evaluation.";
        return { success: false, message };
    }
}

export async function deleteSupplierEvaluationAction(corporationId: string, evaluationId: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteSupplierEvaluationFromData(corporationId, evaluationId, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete supplier evaluation.";
        return { success: false, message };
    }
}


// --- SUPPLIER CERTIFICATES ---
export async function addSupplierCertificateAction(corporationId: string, data: SupplierCertificateFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addSupplierCertificateFromData(corporationId, data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add certificate.";
        return { success: false, message };
    }
}

export async function updateSupplierCertificateAction(corporationId: string, certificateId: string, data: SupplierCertificateFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateSupplierCertificateFromData(corporationId, certificateId, data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update certificate.";
        return { success: false, message };
    }
}

export async function deleteSupplierCertificateAction(corporationId: string, certificateId: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteSupplierCertificateFromData(corporationId, certificateId, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete certificate.";
        return { success: false, message };
    }
}



export async function markCertificateReminderSentAction(corporationId: string, certificateId: string, reset: boolean = false) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await markCertificateReminderSentFromData(corporationId, certificateId, userName, reset);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to mark reminder as sent.";
        return { success: false, message };
    }
}


// --- SERVICE CONTRACTS ---

export async function addServiceContractAction(formData: ServiceContractFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addServiceContract(formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to create service contract. ${errorMessage}`,
        };
    }
}

export async function updateServiceContractAction(id: string, formData: ServiceContractFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        const { affectedGaugeIds } = await updateServiceContract(id, formData, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to update service contract. ${errorMessage}`,
        };
    }
}


export async function deleteServiceContractAction(id: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteServiceContractData(id, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message: `Database Error: Failed to Delete Service Contract. ${errorMessage}` };
    }
}

// --- SERVICE & REPLACEMENT ---

export async function sendGaugeForServiceAction(gaugeId: string, formData: ServiceFormData) {
     try {
        const [gauge, serviceProvider, companyInfo, user] = await Promise.all([
            getGaugeById(gaugeId),
            getCorporationById(formData.serviceProviderId),
            getCompanyInfo(),
            getCurrentUser(),
        ]);
        
        if (!gauge || !serviceProvider) {
            throw new Error('Gauge or Service Provider not found');
        }
        
        // Fallback to a default user for now to avoid breaking the flow.
        // TODO: This should be a hard error in a real production system.
        const userName = user?.name || 'Admin';

        await sendGaugeForService(gaugeId, formData, userName);
        
        let mailtoLink: string | undefined = undefined;

        if (formData.sendEmailNotification && serviceProvider.email) {
            const subject = `Service-Ankündigung für Prüfmittel: ${gauge.name} (${gauge.itemNumber})`;
            const body = `Sehr geehrte Damen und Herren,

hiermit kündigen wir die Zusendung des folgenden Prüfmittels zur Kalibrierung/Service an:

- Prüfmittel: ${gauge.name}
- Prüfmittel-Nr.: ${gauge.itemNumber}
- Seriennummer: ${gauge.serialNumber || 'N/A'}
- Hersteller: ${gauge.supplier}

Versanddatum: ${format(formData.sentForServiceDate, 'P', { locale: de })}
Voraussichtliche Rücksendung: ${formData.expectedReturnDate ? format(formData.expectedReturnDate, 'P', { locale: de }) : 'Unbekannt'}

Anmerkungen:
${formData.serviceNotes || 'Keine'}

Rücksendeadresse:
${companyInfo?.name}
z.H. ${gauge.responsible?.name || ''}
${companyInfo?.address}
${companyInfo?.city}

Bitte senden Sie uns nach Erhalt eine Eingangsbestätigung.
            `.trim();

            mailtoLink = `mailto:${serviceProvider.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        }
        
        return { success: true, mailtoLink };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Database Error: Failed to send gauge for service.';
        return {
            success: false,
            message: errorMessage
        };
    }
}

export async function addTrackingNumberToAction(gaugeId: string, trackingNumber: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addTrackingNumberToGauge(gaugeId, trackingNumber, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to add tracking number.';
        return { success: false, message: errorMessage };
    }
}

export async function cancelServiceAction(gaugeId: string) {
     try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await cancelServiceData(gaugeId, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Database Error: Failed to cancel service.';
        return {
            success: false,
            message: errorMessage
        };
    }
}

export async function returnGaugeFromServiceAction(gaugeId: string, userName: string) {
     try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await returnGaugeFromService(gaugeId, userName);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Database Error: Failed to return gauge from service.';
        return {
            success: false,
            message: errorMessage
        };
    }
}

// --- MATERIALS ---
export async function addMaterialAction(data: MaterialFormData) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return addMaterialFromData(data, userName);
}

export async function updateMaterialAction(id: string, data: MaterialFormData) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return updateMaterialFromData(id, data, userName);
}

export async function deleteMaterialAction(id: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return deleteMaterialFromData(id, userName);
}

export async function toggleMaterialActiveAction(id: string, isActive: boolean) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return toggleMaterialActiveFromData(id, isActive, userName);
}


// --- LABEL FORMATS ---
export async function addLabelFormatAction(data: LabelFormatFormData) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return addLabelFormatFromData(data, userName);
}

export async function updateLabelFormatAction(id: string, data: LabelFormatFormData) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return updateLabelFormatFromData(id, data, userName);
}

export async function deleteLabelFormatAction(id: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return deleteLabelFormatFromData(id, userName);
}

export async function toggleLabelFormatActiveAction(id: string, isActive: boolean) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return toggleLabelFormatActiveFromData(id, isActive, userName);
}

// --- CERTIFICATE TYPES ---
export async function addCertificateTypeAction(data: CertificateTypeFormData) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return addCertificateTypeFromData(data, userName);
}

export async function updateCertificateTypeAction(id: string, data: CertificateTypeFormData) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return updateCertificateTypeFromData(id, data, userName);
}

export async function deleteCertificateTypeAction(id: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return deleteCertificateTypeFromData(id, userName);
}

// --- CERTIFYING BODIES ---
export async function addCertifyingBodyAction(name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return addCertifyingBodyFromData(name, userName);
}

export async function updateCertifyingBodyAction(id: string, name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return updateCertifyingBodyFromData(id, name, userName);
}

export async function deleteCertifyingBodyAction(id: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return deleteCertifyingBodyFromData(id, userName);
}

// --- SETTINGS & LOGS ---

export async function updateCompanyInfoAction(formData: Partial<CompanyInfo>) {
    try {
        await updateCompanyInfoData(formData);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to update company information. ${errorMessage}`,
        };
    }
}

export async function updateRolePermissionsAction(role: UserRole, perms: Permission[]) {
    if (role !== 'User') {
         return { success: false, message: 'Only User role permissions can be modified.' };
    }
    try {
        await updateRolePermissionsData(role, perms);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            message: `Database Error: Failed to update permissions. ${errorMessage}`,
        };
    }
}

// --- Carrier / Tracking ---

export async function getTrackingInfoAction(trackingNumber: string): Promise<{ success: boolean; data?: any; error?: string }> {
    return getTrackingInfoAction(trackingNumber);
}

// --- BACKUP ---

export async function downloadBackupFileAction(fileName: string): Promise<{ success: boolean; data?: any; message?: string }> {
    return downloadBackupFileAction(fileName);
}

export async function downloadProjectAsAction(): Promise<{ success: boolean; data?: string; message?: string }> {
  try {
    const sourceDir = process.cwd();
    const tempDir = path.join(sourceDir, '..', 'temp_project_zip');
    const zipFilePath = path.join(tempDir, 'qontrolx-source.zip');

    // Ensure temp directory exists and is empty
    await fse.ensureDir(tempDir);
    await fse.emptyDir(tempDir);

    const output = fs.createWriteStream(zipFilePath);
    const archive = archiver('zip', {
      zlib: { level: 9 } // Sets the compression level.
    });
    
    archive.pipe(output);

    // Add all files from the current directory, excluding specified ones
    archive.glob('**/*', {
      cwd: sourceDir,
      ignore: ['node_modules/**', '.next/**', '.git/**', 'qontrolx-source.zip', '../temp_project_zip/**']
    });

    await archive.finalize();

    const fileBuffer = await fs.promises.readFile(zipFilePath);
    const base64Data = fileBuffer.toString('base64');
    
    // Clean up temp file
    await fse.remove(tempDir);

    return { success: true, data: base64Data };

  } catch (error) {
    console.error(`Failed to create project archive:`, error);
    const message = error instanceof Error ? error.message : 'Unknown server error.';
    return { success: false, message };
  }
}


export async function importBackupFileAction(fileName: string, fileContent: string): Promise<{ success: boolean; message?: string }> {
    return importBackupFileAction(fileName, fileContent);
}

// --- Inspection Methods ---

export async function addInspectionMethodAction(name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return addInspectionMethodFromData(name, userName);
}

export async function updateInspectionMethodAction(id: string, name: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return updateInspectionMethodFromData(id, name, userName);
}

export async function deleteInspectionMethodAction(id: string) {
    const user = await getCurrentUser();
    const userName = user?.name || 'Admin';
    return deleteInspectionMethodFromData(id, userName);
}
