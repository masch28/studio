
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
    createBegehung as createBegehungFromData,
    updateBegehung as updateBegehungFromData,
    deleteBegehung as deleteBegehungFromData,
    getAllBegehungen as getAllBegehungenFromData,
    getBegehungById as getBegehungByIdFromData,
    addPunktToBegehung as addPunktToBegehungFromData,
    updatePunktInBegehung as updatePunktInBegehungFromData,
    addMassnahmeToPunkt as addMassnahmeToPunktFromData,
    createFollowUpBegehung as createFollowUpBegehungFromData,
} from './data';
import type { Gauge, GaugeFormData, CorporationFormData, PersonFormData, UserRole, Permission, ServiceFormData, CompanyInfo, ServiceContractFormData, CalibrationRecordFormData, AuditFormData, TestPlanFormData, Person, Material, MaterialFormData, LabelFormat, LabelFormatFormData, ServiceProviderTypeObject, SupplierEvaluationFormData, CertificateTypeObject, CertificateTypeFormData, SupplierCertificateFormData, CertifyingBody, PlantSystemFormData, InspectionMethodObject, PlantSystem, Begehung, BegehungFormData, Punkt, Massnahme } from './types';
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
export async function getCalibrationRecordById(gaugeId: string, recordId: string) {
    return getCalibrationRecordByIdFromData(gaugeId, recordId);
}
export async function getAllAudits() {
    return getAllAuditsFromData();
}
export async function getAuditById(id: string) {
    return getAuditByIdFromData(id);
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
export async function getAllBegehungen(): Promise<Begehung[]> {
    return getAllBegehungenFromData();
}
export async function getBegehungById(id: string): Promise<Begehung | undefined> {
    return getBegehungByIdFromData(id);
}


// --- MUTATION ACTIONS ---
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

// --- PERMISSIONS ---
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

// --- APP DATA ---
export async function resetAllDataAction() {
    // This is a mock implementation
    return new Promise<{ success: boolean; message?: string }>((resolve) => {
        setTimeout(() => {
            console.log("Resetting all application data...");
            resolve({ success: true });
        }, 1000);
    });
}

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

export async function addGaugeType(name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addGaugeTypeFromData(name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add gauge type.";
        return { success: false, message };
    }
}

export async function updateGaugeType(id: string, name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateGaugeTypeFromData(id, name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update gauge type.";
        return { success: false, message };
    }
}

export async function deleteGaugeType(id: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteGaugeTypeFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete gauge type.";
        return { success: false, message };
    }
}

export async function addMaterial(data: MaterialFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addMaterialFromData(data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add material.";
        return { success: false, message };
    }
}

export async function updateMaterial(id: string, data: MaterialFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateMaterialFromData(id, data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update material.";
        return { success: false, message };
    }
}

export async function deleteMaterial(id: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteMaterialFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete material.";
        return { success: false, message };
    }
}

export async function toggleMaterialActive(id: string, isActive: boolean) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await toggleMaterialActiveFromData(id, isActive, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to toggle material active state.";
        return { success: false, message };
    }
}


export async function addLabelFormat(data: LabelFormatFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addLabelFormatFromData(data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add label format.";
        return { success: false, message };
    }
}

export async function updateLabelFormat(id: string, data: LabelFormatFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateLabelFormatFromData(id, data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update label format.";
        return { success: false, message };
    }
}

export async function deleteLabelFormat(id: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteLabelFormatFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete label format.";
        return { success: false, message };
    }
}

export async function toggleLabelFormatActive(id: string, isActive: boolean) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await toggleLabelFormatActiveFromData(id, isActive, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to toggle label format active state.";
        return { success: false, message };
    }
}

export async function addServiceProviderType(name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addServiceProviderTypeFromData(name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add service provider type.";
        return { success: false, message };
    }
}

export async function updateServiceProviderType(id: string, name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateServiceProviderTypeFromData(id, name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update service provider type.";
        return { success: false, message };
    }
}

export async function deleteServiceProviderType(id: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteServiceProviderTypeFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete service provider type.";
        return { success: false, message };
    }
}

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


export async function addCertificateTypeAction(data: CertificateTypeFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addCertificateTypeFromData(data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add certificate type.";
        return { success: false, message };
    }
}

export async function updateCertificateTypeAction(id: string, data: CertificateTypeFormData) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateCertificateTypeFromData(id, data, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update certificate type.";
        return { success: false, message };
    }
}

export async function deleteCertificateTypeAction(id: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteCertificateTypeFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete certificate type.";
        return { success: false, message };
    }
}

export async function addCertifyingBodyAction(name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addCertifyingBodyFromData(name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add certifying body.";
        return { success: false, message };
    }
}

export async function updateCertifyingBodyAction(id: string, name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateCertifyingBodyFromData(id, name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update certifying body.";
        return { success: false, message };
    }
}

export async function deleteCertifyingBodyAction(id: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteCertifyingBodyFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete certifying body.";
        return { success: false, message };
    }
}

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


// --- Carrier / Tracking ---

let fedexAccessToken: { token: string; expiresAt: number } | null = null;

export async function getTrackingInfoAction(trackingNumber: string): Promise<{ success: boolean; data?: any; error?: string }> {
  'use server';

  const apiKey = process.env.FEDEX_API_KEY;
  const apiSecret = process.env.FEDEX_API_SECRET;


  if (!apiKey || apiKey === 'YOUR_API_KEY' || !apiSecret || apiSecret === 'YOUR_API_SECRET') {
    // Simulate a successful response with mock data if API key is not set
    console.warn("FedEx API Key/Secret not found or is a placeholder. Returning mock tracking data.");
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate network delay
    return {
      success: true,
      data: {
        "transactionId": "mock_tx_12345",
        "output": {
          "completeTrackResults": [
            {
              "trackingNumber": trackingNumber,
              "trackResults": [
                {
                  "trackingNumberInfo": {
                    "trackingNumber": trackingNumber,
                    "carrierCode": "FDXE"
                  },
                  "latestStatusDetail": {
                    "statusByLocale": "In Transit",
                    "description": "At local FedEx facility"
                  },
                  "scanEvents": [
                    {
                      "date": new Date().toISOString(),
                      "derivedStatus": "IN_TRANSIT",
                      "scanLocation": { "city": "Oldenburg", "countryCode": "DE" },
                      "eventDescription": "At local FedEx facility"
                    },
                    {
                      "date": new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
                      "derivedStatus": "IN_TRANSIT",
                      "scanLocation": { "city": "Bremen", "countryCode": "DE" },
                      "eventDescription": "Left FedEx origin facility"
                    },
                     {
                      "date": new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                      "derivedStatus": "PK",
                      "scanLocation": { "city": "Oldenburg", "countryCode": "DE" },
                      "eventDescription": "Picked up"
                    }
                  ]
                }
              ]
            }
          ]
        }
      }
    };
  }

  const getFedexToken = async (): Promise<string> => {
    if (fedexAccessToken && fedexAccessToken.expiresAt > Date.now()) {
      return fedexAccessToken.token;
    }

    const authResponse = await fetch("https://apis-sandbox.fedex.com/oauth/token", {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            'grant_type': 'client_credentials',
            'client_id': apiKey,
            'client_secret': apiSecret
        })
    });
    
    if (!authResponse.ok) {
        const errorText = await authResponse.text();
        console.error("FedEx Auth API Error:", errorText);
        throw new Error(`FedEx auth failed with status ${authResponse.status}`);
    }
    
    const authData = await authResponse.json();
    fedexAccessToken = {
      token: authData.access_token,
      expiresAt: Date.now() + (authData.expires_in - 300) * 1000, // Refresh 5 minutes before expiry
    };
    return fedexAccessToken.token;
  };

  const payload = {
    "includeDetailedScans": true,
    "trackingInfo": [ { "trackingNumberInfo": { "trackingNumber": trackingNumber } } ]
  };

  try {
    const accessToken = await getFedexToken();
    
    const trackResponse = await fetch("https://apis-sandbox.fedex.com/track/v1/trackingnumbers", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-locale': 'en_US',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload)
    });

    if (!trackResponse.ok) {
        if (trackResponse.status === 401) {
            // Token expired, clear it and retry once
            fedexAccessToken = null;
            const newAccessToken = await getFedexToken();
             const retryResponse = await fetch("https://apis-sandbox.fedex.com/track/v1/trackingnumbers", {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-locale': 'en_US', 'Authorization': `Bearer ${newAccessToken}` },
                body: JSON.stringify(payload)
            });
            if (!retryResponse.ok) {
                 const errorBody = await retryResponse.text();
                 console.error("FedEx Track API Retry Error:", errorBody);
                 throw new Error(`API retry failed with status ${retryResponse.status}`);
            }
             const data = await retryResponse.json();
             return { success: true, data: data };
        }
        const errorBody = await trackResponse.text();
        console.error("FedEx Track API Error:", errorBody);
        throw new Error(`API request failed with status ${trackResponse.status}`);
    }

    const data = await trackResponse.json();
    return { success: true, data: data };

  } catch (error) {
    console.error("Failed to fetch tracking info:", error);
    const message = error instanceof Error ? error.message : 'Unknown error during API call.';
    return { success: false, error: `Failed to fetch tracking info: ${message}` };
  }
}

// --- BACKUP ---

export async function downloadBackupFileAction(fileName: string): Promise<{ success: boolean; data?: any; message?: string }> {
  try {
    const data = await readDataFile(fileName);
    return { success: true, data };
  } catch (error) {
    console.error(`Failed to read backup file ${fileName}:`, error);
    const message = error instanceof Error ? error.message : 'Unknown server error.';
    return { success: false, message };
  }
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
    try {
        const parsedData = JSON.parse(fileContent);
        await writeDataFile(fileName, parsedData);
        return { success: true };
    } catch (error) {
        console.error(`Failed to import backup file ${fileName}:`, error);
        if (error instanceof SyntaxError) {
            return { success: false, message: 'Invalid JSON format in the uploaded file.' };
        }
        const message = error instanceof Error ? error.message : 'Unknown server error during import.';
        return { success: false, message };
    }
}

// --- Inspection Methods ---

export async function addInspectionMethod(name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await addInspectionMethodFromData(name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add inspection method.";
        return { success: false, message };
    }
}

export async function updateInspectionMethod(id: string, name: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await updateInspectionMethodFromData(id, name, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update inspection method.";
        return { success: false, message };
    }
}

export async function deleteInspectionMethod(id: string, userName: string) {
    try {
        const user = await getCurrentUser();
        const userName = user?.name || 'Admin';
        await deleteInspectionMethodFromData(id, userName);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete inspection method.";
        return { success: false, message };
    }
}

// --- Begehungen ---
export async function createBegehungAction(data: BegehungFormData) {
    try {
        const user = await getCurrentUser();
        if (!user) throw new Error("User not authenticated.");
        const newBegehung = await createBegehungFromData(data, user.id, user.name);
        return { success: true, begehung: newBegehung };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}


export async function updateBegehungAction(id: string, data: BegehungFormData) {
    try {
        const user = await getCurrentUser();
        if (!user) throw new Error("User not authenticated.");
        const updatedBegehung = await updateBegehungFromData(id, data, user.name);
        return { success: true, begehung: updatedBegehung };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function deleteBegehungAction(id: string) {
    try {
        const user = await getCurrentUser();
        if (!user) throw new Error("User not authenticated.");
        await deleteBegehungFromData(id, user.name);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}


export async function addPunktToBegehungAction(begehungId: string, punktData: Omit<Punkt, 'id' | 'createdAt' | 'updatedAt'>) {
    try {
        const newPunkt = await addPunktToBegehungFromData(begehungId, punktData);
        return { success: true, punkt: newPunkt };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}

export async function updatePunktInBegehungAction(begehungId: string, punktId: string, punktData: Partial<Punkt>) {
    try {
        const updatedPunkt = await updatePunktInBegehungFromData(begehungId, punktId, punktData);
        return { success: true, punkt: updatedPunkt };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, message };
    }
}


export async function addMassnahmeToPunktAction(begehungId: string, punktId: string, data: Omit<Massnahme, 'id'|'begehungId'|'punktId'|'createdAt'|'updatedAt'>, userName: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("User not authenticated.");
  await addMassnahmeToPunktFromData(begehungId, punktId, data, user.name);
  return { success: true };
}

export async function createFollowUpBegehungAction(sourceBegehungId: string): Promise<{ success: boolean; newBegehungId?: string; message?: string }> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('User not authenticated.');
    const newBegehungId = await createFollowUpBegehungFromData(sourceBegehungId, user.id, user.name);
    return { success: true, newBegehungId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message };
  }
}

    

    




    





