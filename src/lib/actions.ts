
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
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
    resetAllData
} from './data';
import type { GaugeFormData, CorporationFormData, PersonFormData, UserRole, Permission, ServiceFormData, CompanyInfo, ServiceContractFormData } from './types';
import { GAUGE_TYPES, GAUGE_FREQUENCIES, CALIBRATION_TYPES, USER_ROLES } from './types';
import { createLogEntry } from './logging';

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
export async function getCompanyInfo() {
    return getCompanyInfoFromData();
}
export async function getRolePermissions() {
    return getRolePermissionsFromData();
}


// --- MUTATION ACTIONS ---

const gaugeFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters.'),
  serialNumber: z.string().min(1, 'Serial number is required.'),
  itemNumber: z.string().min(1, 'Item number is required.'),
  supplier: z.string().min(1, 'Supplier is required.'),
  type: z.enum(GAUGE_TYPES, { required_error: 'Please select a gauge type.' }),
  location: z.string().min(1, 'Location is required.'),
  responsibleId: z.string().min(1, 'Responsible person is required.'),
  calibrationFrequency: z.enum(GAUGE_FREQUENCIES, { required_error: 'Please select a frequency.' }),
  lastCalibrationDate: z.coerce.date({ required_error: 'Last calibration date is required.' }),
  imageUrl: z.string().optional(),
  calibrationType: z.enum(CALIBRATION_TYPES, { required_error: 'Please select a calibration type.' }),
  calibratingCorporationId: z.string().optional().nullable(),
  calibrationMethod: z.string().optional(),
  approvedMeasurements: z.string().optional(),
  purchaseDate: z.coerce.date().optional().nullable(),
  acquisitionCost: z.coerce.number().optional().nullable(),
}).superRefine((data, ctx) => {
    if (data.calibrationType === 'External' && (!data.calibratingCorporationId || data.calibratingCorporationId.trim() === '')) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'A calibrating service provider is required for external calibrations.',
            path: ['calibratingCorporationId'],
        });
    }
});

const baseCalibrationSchema = z.object({
  date: z.coerce.date(),
  technician: z.string().min(1, 'Technician name is required.'),
  notes: z.string().optional(),
});

const internalSchema = baseCalibrationSchema.extend({
    type: z.literal('Internal'),
    asFound: z.coerce.number({ required_error: 'As Found value is required.' }),
    asLeft: z.coerce.number({ required_error: 'As Left value is required.' }),
    isOOT: z.boolean().default(false),
    certificateUrl: z.string().optional().nullable(),
    calibrationMethod: z.string().optional(),
});

const externalSchema = baseCalibrationSchema.extend({
    type: z.literal('External'),
    asFound: z.coerce.number().optional().nullable(),
    asLeft: z.coerce.number().optional().nullable(),
    isOOT: z.boolean().optional().nullable(),
    certificateUrl: z.string().min(1, { message: 'A PDF certificate is required.' }),
});

const calibrationRecordSchema = z.discriminatedUnion("type", [internalSchema, externalSchema]);

const corporationFormSchema = z.object({
    name: z.string().min(1, 'Corporation name is required.'),
    contactPerson: z.string().min(1, 'Contact person is required.'),
    email: z.string().email('Invalid email address.'),
    phone: z.string().min(1, 'Phone number is required.'),
    address: z.string().min(1, 'Address is required.'),
    city: z.string().min(1, 'City is required.'),
    zip: z.string().min(1, 'ZIP code is required.'),
});

const personFormSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  email: z.string().email('A valid email is required.'),
  role: z.enum(USER_ROLES, { required_error: 'A role is required.'}),
});

const serviceFormSchema = z.object({
  serviceProviderId: z.string().min(1, 'A service provider is required.'),
  sentForServiceDate: z.date({ required_error: 'Service date is required.' }),
  expectedReturnDate: z.date().optional(),
  replacementGaugeId: z.string().optional(),
  serviceNotes: z.string().optional(),
});

const contractFormSchema = z.object({
  contractId: z.string().min(1, 'Contract ID is required.'),
  serviceProviderId: z.string().min(1, 'A service provider is required.'),
  startDate: z.date({ required_error: 'Start date is required.' }),
  endDate: z.date().optional(),
  cost: z.coerce.number().min(0, 'Cost must be a positive number.'),
  notes: z.string().optional(),
  gaugeIds: z.array(z.string()).min(1, 'At least one gauge must be selected.'),
});

const companyInfoFormSchema = z.object({
    name: z.string().min(1, 'Company name is required.'),
    address: z.string().min(1, 'Address is required.'),
    city: z.string().min(1, 'City and ZIP code are required.'),
    logoUrl: z.string().optional(),
});


// TODO: Replace with actual current user
const getCurrentUser = () => 'Admin';

export async function createGaugeAction(rawFormData: z.infer<typeof gaugeFormSchema>) {
  const validatedFields = gaugeFormSchema.safeParse(rawFormData);
  
  if (!validatedFields.success) {
    return {
      success: false,
      message: `Invalid data provided. Errors: ${JSON.stringify(validatedFields.error.flatten().fieldErrors)}`,
    };
  }

  try {
    const data = { ...validatedFields.data };
    // Ensure mutually exclusive fields are handled
    if (data.calibrationType === 'Internal') data.calibratingCorporationId = null;
    if (data.calibrationType === 'External') data.calibrationMethod = '';

    const { id } = await addGauge(data as GaugeFormData);
    await createLogEntry({
        user: getCurrentUser(),
        action: 'Create Gauge',
        details: `Created new gauge: ${validatedFields.data.name} (ID: ${id})`,
    });
  } catch (error) {
    console.error("Failed to create gauge:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown database error';
    return {
      success: false,
      message: `Database Error: Failed to Create Gauge. Reason: ${errorMessage}`,
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/settings');
  return { success: true };
}


export async function updateGaugeAction(id: string, formData: z.infer<typeof gaugeFormSchema>) {
  const validatedFields = gaugeFormSchema.safeParse(formData);

  if (!validatedFields.success) {
    return {
       success: false,
       message: `Invalid data provided. Errors: ${JSON.stringify(validatedFields.error.flatten().fieldErrors)}`,
    };
  }

  try {
    const data = { ...validatedFields.data };
    if (data.calibrationType === 'Internal') data.calibratingCorporationId = null;
    if (data.calibrationType === 'External') data.calibrationMethod = '';

    await updateGauge(id, data as GaugeFormData);
    await createLogEntry({
        user: getCurrentUser(),
        action: 'Update Gauge',
        details: `Updated gauge: ${validatedFields.data.name} (ID: ${id})`,
    });
  } catch (error) {
    return {
      success: false,
      message: 'Database Error: Failed to Update Gauge.',
    };
  }

  revalidatePath('/dashboard');
  revalidatePath(`/dashboard/gauges/${id}`);
  revalidatePath('/dashboard/settings');
  return { success: true };
}


export async function deleteGaugeAction(id: string) {
    try {
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Delete Gauge',
            details: `Deleted gauge ID: ${id}`,
        });
        await deleteGaugeData(id);
        revalidatePath('/dashboard');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to Delete Gauge.' };
    }
}

export async function markNotificationSentAction(id: string) {
    try {
        await markNotificationSentData(id);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Send Notification',
            details: `Sent calibration reminder for gauge ID: ${id}`,
        });
        revalidatePath(`/dashboard/gauges/${id}`);
        revalidatePath('/dashboard');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to mark notification as sent.' };
    }
}

export async function setGaugeBlockedAction(id: string, isBlocked: boolean, reason?: string) {
    try {
        const result = await setGaugeBlockedStatus(id, isBlocked, reason);
        if (result.success) {
            await createLogEntry({
                user: getCurrentUser(),
                action: isBlocked ? 'Block Gauge' : 'Unblock Gauge',
                details: `Set gauge ID ${id} status to ${isBlocked ? 'Blocked' : 'Active'}. Reason: ${reason || 'N/A'}`,
            });
            revalidatePath(`/dashboard/gauges/${id}`);
            revalidatePath('/dashboard');
            revalidatePath('/dashboard/settings');
            return { success: true, newStatus: result.newStatus };
        }
        return { success: false, message: 'Failed to update blocked status.' };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to set gauge blocked status.' };
    }
}

export async function addCalibrationRecordAction(gaugeId: string, formData: z.infer<typeof calibrationRecordSchema>) {
    const validatedFields = calibrationRecordSchema.safeParse(formData);

    if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const { id } = await addCalibrationRecord(gaugeId, validatedFields.data);
         await createLogEntry({
            user: getCurrentUser(),
            action: 'Add Calibration Record',
            details: `Added record for gauge ID ${gaugeId}. Record ID: ${id}`,
        });
    } catch (error) {
         return {
            success: false,
            message: error instanceof Error ? error.message : 'Database Error: Failed to Add Calibration Record.',
        };
    }

    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/gauges/${gaugeId}`);
    revalidatePath('/dashboard/settings');
    return { success: true };
}

export async function updateCalibrationRecordAction(gaugeId: string, recordId: string, formData: z.infer<typeof calibrationRecordSchema>) {
    const validatedFields = calibrationRecordSchema.safeParse(formData);

    if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        await updateCalibrationRecord(gaugeId, recordId, validatedFields.data);
         await createLogEntry({
            user: getCurrentUser(),
            action: 'Update Calibration Record',
            details: `Updated record ID ${recordId} for gauge ID ${gaugeId}.`,
        });
    } catch (error) {
         return {
            success: false,
            message: error instanceof Error ? error.message : 'Database Error: Failed to Update Calibration Record.',
        };
    }

    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/gauges/${gaugeId}`);
    revalidatePath('/dashboard/settings');
    return { success: true };
}

export async function deleteCalibrationRecordAction(gaugeId: string, recordId: string) {
    try {
        await deleteCalibrationRecordData(gaugeId, recordId);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Delete Calibration Record',
            details: `Deleted record ID ${recordId} from gauge ID ${gaugeId}.`,
        });
        revalidatePath('/dashboard');
        revalidatePath(`/dashboard/gauges/${gaugeId}`);
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to delete calibration record.',
        };
    }
}


export async function createCorporationAction(formData: CorporationFormData) {
    const validatedFields = corporationFormSchema.safeParse(formData);
    if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    try {
        const { id } = await addCorporation(validatedFields.data);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Create Service Provider',
            details: `Created service provider: ${formData.name} (ID: ${id})`,
        });
        revalidatePath('/dashboard/service-providers');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to create service provider.',
        };
    }
}

export async function updateCorporationAction(id: string, formData: CorporationFormData) {
    const validatedFields = corporationFormSchema.safeParse(formData);
     if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    try {
        await updateCorporation(id, formData);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Update Service Provider',
            details: `Updated service provider: ${formData.name} (ID: ${id})`,
        });
        revalidatePath('/dashboard/service-providers');
        revalidatePath(`/dashboard/service-providers/${id}`);
        revalidatePath('/dashboard/gauges'); 
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update service provider.',
        };
    }
}

export async function deleteCorporationAction(id: string) {
    try {
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Delete Service Provider',
            details: `Deleted service provider ID: ${id}`,
        });
        await deleteCorporationData(id);
        revalidatePath('/dashboard/service-providers');
        revalidatePath('/dashboard');
        revalidatePath('/dashboard/gauges');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to delete service provider.',
        };
    }
}


export async function createPersonAction(formData: PersonFormData) {
    const validatedFields = personFormSchema.safeParse(formData);
    if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    try {
        const { id } = await addPerson(validatedFields.data);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Create Person',
            details: `Created person: ${formData.name} (ID: ${id})`,
        });
        revalidatePath('/dashboard/people');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to create person.',
        };
    }
}

export async function updatePersonAction(id: string, formData: PersonFormData) {
    const validatedFields = personFormSchema.safeParse(formData);
     if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    try {
        await updatePerson(id, formData);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Update Person',
            details: `Updated person: ${formData.name} (ID: ${id})`,
        });
        revalidatePath('/dashboard/people');
        revalidatePath(`/dashboard/people/${id}`);
        revalidatePath('/dashboard/gauges'); 
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update person.',
        };
    }
}

export async function deletePersonAction(id: string) {
    try {
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Delete Person',
            details: `Deleted person ID: ${id}`,
        });
        await deletePersonData(id);
        revalidatePath('/dashboard/people');
        revalidatePath('/dashboard');
        revalidatePath('/dashboard/gauges');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete person.";
        return {
            success: false,
            message,
        };
    }
}

export async function resetAllDataAction() {
    try {
        await resetAllData();
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Reset Application Data',
            details: 'The entire database was reset to its initial seed state.',
        });
        revalidatePath('/');
        return { success: true };
    } catch(error) {
        const message = error instanceof Error ? error.message : "An unknown error occurred.";
        return { success: false, message };
    }
}

export async function updateRolePermissionsAction(role: UserRole, permissions: Permission[]) {
    if (role !== 'User') {
         return { success: false, message: 'Only User role permissions can be modified.' };
    }
    try {
        await updateRolePermissionsData(role, permissions);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Update Permissions',
            details: `Updated permissions for role: ${role}.`,
        });
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update permissions.',
        };
    }
}

export async function updateCompanyInfoAction(formData: CompanyInfo) {
    const validatedFields = companyInfoFormSchema.safeParse(formData);
     if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        await updateCompanyInfoData(validatedFields.data);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Update Company Info',
            details: `Company information was updated.`,
        });
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update company information.',
        };
    }
}


export async function sendGaugeForServiceAction(gaugeId: string, formData: ServiceFormData) {
    const validatedFields = serviceFormSchema.safeParse(formData);
     if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
     try {
        await sendGaugeForService(gaugeId, validatedFields.data);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Send for Service',
            details: `Sent gauge ID ${gaugeId} for service.`,
        });
        revalidatePath('/dashboard');
        revalidatePath(`/dashboard/gauges/${gaugeId}`);
        revalidatePath('/dashboard/service');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Database Error: Failed to send gauge for service.';
        return {
            success: false,
            message: errorMessage
        };
    }
}

export async function returnGaugeFromServiceAction(gaugeId: string) {
     try {
        await returnGaugeFromService(gaugeId);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Return from Service',
            details: `Returned gauge ID ${gaugeId} from service.`,
        });
        revalidatePath('/dashboard');
        revalidatePath(`/dashboard/gauges/${gaugeId}`);
        revalidatePath('/dashboard/service');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Database Error: Failed to return gauge from service.';
        return {
            success: false,
            message: errorMessage
        };
    }
}

export async function addServiceContractAction(formData: z.infer<typeof contractFormSchema>) {
    const validatedFields = contractFormSchema.safeParse(formData);
    if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    try {
        const { id } = await addServiceContract(validatedFields.data as ServiceContractFormData);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Create Service Contract',
            details: `Created new contract: ${validatedFields.data.contractId} (ID: ${id})`,
        });
        revalidatePath('/dashboard/contracts');
        revalidatePath('/dashboard/settings');
        validatedFields.data.gaugeIds.forEach(gaugeId => {
            revalidatePath(`/dashboard/gauges/${gaugeId}`);
        });
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to create service contract.',
        };
    }
}

export async function updateServiceContractAction(id: string, formData: z.infer<typeof contractFormSchema>) {
    const validatedFields = contractFormSchema.safeParse(formData);
    if (!validatedFields.success) {
        return {
            success: false,
            message: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    try {
        const { affectedGaugeIds } = await updateServiceContract(id, validatedFields.data as ServiceContractFormData);
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Update Service Contract',
            details: `Updated contract: ${validatedFields.data.contractId} (ID: ${id})`,
        });
        revalidatePath('/dashboard/contracts');
        revalidatePath(`/dashboard/contracts/${id}`);
        revalidatePath('/dashboard/settings');
        affectedGaugeIds.forEach(gaugeId => {
             revalidatePath(`/dashboard/gauges/${gaugeId}`);
        });
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update service contract.',
        };
    }
}


export async function deleteServiceContractAction(id: string) {
    try {
        await createLogEntry({
            user: getCurrentUser(),
            action: 'Delete Service Contract',
            details: `Deleted service contract ID: ${id}`,
        });
        await deleteServiceContractData(id);
        revalidatePath('/dashboard/contracts');
        revalidatePath('/dashboard/gauges');
        revalidatePath('/dashboard/settings');
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to Delete Service Contract.' };
    }
}

    