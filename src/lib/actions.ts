
'use server';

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
    getCompanyInfo as getCompanyInfoFromData,
    getRolePermissions as getRolePermissionsFromData,
    getAllLogs as getAllLogsFromData,
    addGauge, updateGauge, deleteGauge as deleteGaugeData, 
    markNotificationSent as markNotificationSentData, 
    addCalibrationRecord, updateCalibrationRecord, deleteCalibrationRecord as deleteCalibrationRecordData, 
    addCorporation, updateCorporation, deleteCorporation as deleteCorporationData, 
    setGaugeBlockedStatus, 
    addPerson, updatePerson, deletePerson as deletePersonData, 
    updateRolePermissions as updateRolePermissionsData,
    sendGaugeForService, returnGaugeFromService, 
    addServiceContract, updateServiceContract, deleteServiceContract as deleteServiceContractData,
    updateCompanyInfo as updateCompanyInfoData,
} from './data';
import type { GaugeFormData, CorporationFormData, PersonFormData, UserRole, Permission, ServiceFormData, CompanyInfo, ServiceContractFormData, CalibrationRecordFormData } from './types';


// --- DATA FETCHING ACTIONS ---

export function getAllGauges() {
    return getAllGaugesFromData();
}
export function getGaugeById(id: string) {
    return getGaugeByIdFromData(id);
}
export function getAllPeople() {
    return getAllPeopleFromData();
}
export function getPersonById(id: string) {
    return getPersonByIdFromData(id);
}
export function getAllCorporations() {
    return getAllCorporationsFromData();
}
export function getCorporationById(id: string) {
    return getCorporationByIdFromData(id);
}
export function getAllServiceContracts() {
    return getAllServiceContractsFromData();
}
export function getServiceContractById(id: string) {
    return getServiceContractByIdFromData(id);
}
export function getCalibrationRecordById(gaugeId: string, recordId: string) {
    return getCalibrationRecordByIdFromData(gaugeId, recordId);
}
export function getCompanyInfo() {
    return getCompanyInfoFromData();
}
export function getRolePermissions() {
    return getRolePermissionsFromData();
}
export function getAllLogs() {
    return getAllLogsFromData();
}


// --- MUTATION ACTIONS ---

export function createGaugeAction(rawFormData: GaugeFormData) {
  try {
    addGauge(rawFormData);
  } catch (error) {
    console.error("Failed to create gauge:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown database error';
    return {
      success: false,
      message: `Database Error: Failed to Create Gauge. Reason: ${errorMessage}`,
    };
  }
  return { success: true };
}


export function updateGaugeAction(id: string, formData: GaugeFormData) {
  try {
    updateGauge(id, formData);
  } catch (error) {
    return {
      success: false,
      message: 'Database Error: Failed to Update Gauge.',
    };
  }
  return { success: true };
}


export function deleteGaugeAction(id: string) {
    try {
        deleteGaugeData(id);
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to Delete Gauge.' };
    }
}

export function markNotificationSentAction(id: string) {
    try {
        markNotificationSentData(id);
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to mark notification as sent.' };
    }
}

export function setGaugeBlockedAction(id: string, isBlocked: boolean, reason?: string) {
    try {
        const result = setGaugeBlockedStatus(id, isBlocked, reason);
        if (result.success) {
            return { success: true, newStatus: result.newStatus };
        }
        return { success: false, message: 'Failed to update blocked status.' };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to set gauge blocked status.' };
    }
}

export function addCalibrationRecordAction(gaugeId: string, formData: CalibrationRecordFormData) {
    try {
        addCalibrationRecord(gaugeId, formData);
    } catch (error) {
         return {
            success: false,
            message: error instanceof Error ? error.message : 'Database Error: Failed to Add Calibration Record.',
        };
    }
    return { success: true };
}

export function updateCalibrationRecordAction(gaugeId: string, recordId: string, formData: CalibrationRecordFormData) {
    try {
        updateCalibrationRecord(gaugeId, recordId, formData);
    } catch (error) {
         return {
            success: false,
            message: error instanceof Error ? error.message : 'Database Error: Failed to Update Calibration Record.',
        };
    }
    return { success: true };
}

export function deleteCalibrationRecordAction(gaugeId: string, recordId: string) {
    try {
        deleteCalibrationRecordData(gaugeId, recordId);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to delete calibration record.',
        };
    }
}


export function createCorporationAction(formData: CorporationFormData) {
    try {
        addCorporation(formData);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to create service provider.',
        };
    }
}

export function updateCorporationAction(id: string, formData: CorporationFormData) {
    try {
        updateCorporation(id, formData);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update service provider.',
        };
    }
}

export function deleteCorporationAction(id: string) {
    try {
        deleteCorporationData(id);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to delete service provider.',
        };
    }
}


export function createPersonAction(formData: PersonFormData) {
    try {
        addPerson(formData);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to create person.',
        };
    }
}

export function updatePersonAction(id: string, formData: PersonFormData) {
    try {
        updatePerson(id, formData);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update person.',
        };
    }
}

export function deletePersonAction(id: string) {
    try {
        deletePersonData(id);
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete person.";
        return {
            success: false,
            message,
        };
    }
}

export function updateRolePermissionsAction(role: UserRole, permissions: Permission[]) {
    if (role !== 'User') {
         return { success: false, message: 'Only User role permissions can be modified.' };
    }
    try {
        updateRolePermissionsData(role, permissions);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update permissions.',
        };
    }
}

export async function resetAllDataAction() {
    // This is a mock implementation
    return new Promise<{ success: boolean; message?: string }>((resolve) => {
        setTimeout(() => {
            console.log("Resetting all application data...");
            resolve({ success: true });
        }, 1000);
    });
}

export function updateCompanyInfoAction(formData: CompanyInfo) {
    try {
        updateCompanyInfoData(formData);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update company information.',
        };
    }
}


export function sendGaugeForServiceAction(gaugeId: string, formData: ServiceFormData) {
     try {
        sendGaugeForService(gaugeId, formData);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Database Error: Failed to send gauge for service.';
        return {
            success: false,
            message: errorMessage
        };
    }
}

export function returnGaugeFromServiceAction(gaugeId: string) {
     try {
        returnGaugeFromService(gaugeId);
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Database Error: Failed to return gauge from service.';
        return {
            success: false,
            message: errorMessage
        };
    }
}

export function addServiceContractAction(formData: ServiceContractFormData) {
    try {
        addServiceContract(formData);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to create service contract.',
        };
    }
}

export function updateServiceContractAction(id: string, formData: ServiceContractFormData) {
    try {
        const { affectedGaugeIds } = updateServiceContract(id, formData);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update service contract.',
        };
    }
}


export function deleteServiceContractAction(id: string) {
    try {
        deleteServiceContractData(id);
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to Delete Service Contract.' };
    }
}
