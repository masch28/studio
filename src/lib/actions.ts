

'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { addGauge, updateGauge, deleteGauge as deleteGaugeData, markNotificationSent as markNotificationSentData, addCalibrationRecord, updateCalibrationRecord, deleteCalibrationRecord as deleteCalibrationRecordData, addCorporation, updateCorporation, deleteCorporation as deleteCorporationData, setGaugeBlockedStatus, addPerson, updatePerson, deletePerson as deletePersonData } from './data';
import type { CorporationFormData, PersonFormData } from './types';
import { GAUGE_TYPES, GAUGE_FREQUENCIES, CALIBRATION_TYPES, USER_ROLES } from './types';

const gaugeFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters.'),
  serialNumber: z.string().min(1, 'Serial number is required.'),
  itemNumber: z.string().min(1, 'Item number is required.'),
  supplier: z.string().min(1, 'Supplier is required.'),
  type: z.enum(GAUGE_TYPES),
  location: z.string().min(1, 'Location is required.'),
  responsibleId: z.string().min(1, 'Responsible person is required.'),
  calibrationFrequency: z.enum(GAUGE_FREQUENCIES),
  lastCalibrationDate: z.coerce.date(),
  imageUrl: z.string().optional(),
  calibrationType: z.enum(CALIBRATION_TYPES),
  calibratingCorporationId: z.string().optional(),
  calibrationMethod: z.string().optional(),
  approvedMeasurements: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.calibrationType === 'External' && (!data.calibratingCorporationId || data.calibratingCorporationId.length === 0)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'A calibrating corporation is required for external calibrations.',
            path: ['calibratingCorporationId'],
        });
    }
     if (data.calibrationType === 'Internal') {
        data.calibratingCorporationId = undefined;
    }
    if (data.calibrationType === 'External') {
        data.calibrationMethod = undefined;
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
    state: z.string().min(1, 'State is required.'),
    zip: z.string().min(1, 'ZIP code is required.'),
});

const personFormSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  email: z.string().email('A valid email is required.'),
  role: z.enum(USER_ROLES, { required_error: 'A role is required.'}),
});


export async function createGaugeAction(formData: z.infer<typeof gaugeFormSchema>) {
  const validatedFields = gaugeFormSchema.safeParse(formData);

  if (!validatedFields.success) {
    return {
      success: false,
      message: 'Invalid data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    await addGauge(validatedFields.data);
  } catch (error) {
    return {
      success: false,
      message: 'Database Error: Failed to Create Gauge.',
    };
  }

  revalidatePath('/dashboard');
  return { success: true };
}


export async function updateGaugeAction(id: string, formData: z.infer<typeof gaugeFormSchema>) {
  const validatedFields = gaugeFormSchema.safeParse(formData);

  if (!validatedFields.success) {
    return {
       success: false,
       message: 'Invalid data provided.',
       errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    await updateGauge(id, validatedFields.data);
  } catch (error) {
    return {
      success: false,
      message: 'Database Error: Failed to Update Gauge.',
    };
  }

  revalidatePath('/dashboard');
  revalidatePath(`/dashboard/gauges/${id}`);
  return { success: true };
}


export async function deleteGaugeAction(id: string) {
    try {
        await deleteGaugeData(id);
        revalidatePath('/dashboard');
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to Delete Gauge.' };
    }
}

export async function markNotificationSentAction(id: string) {
    try {
        await markNotificationSentData(id);
        revalidatePath(`/dashboard/gauges/${id}`);
        revalidatePath('/dashboard');
        return { success: true };
    } catch (error) {
        return { success: false, message: 'Database Error: Failed to mark notification as sent.' };
    }
}

export async function setGaugeBlockedAction(id: string, isBlocked: boolean, reason?: string) {
    try {
        const result = await setGaugeBlockedStatus(id, isBlocked, reason);
        if (result.success) {
            revalidatePath(`/dashboard/gauges/${id}`);
            revalidatePath('/dashboard');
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
        await addCalibrationRecord(gaugeId, validatedFields.data);
    } catch (error) {
         return {
            success: false,
            message: error instanceof Error ? error.message : 'Database Error: Failed to Add Calibration Record.',
        };
    }

    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/gauges/${gaugeId}`);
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
    } catch (error) {
         return {
            success: false,
            message: error instanceof Error ? error.message : 'Database Error: Failed to Update Calibration Record.',
        };
    }

    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/gauges/${gaugeId}`);
    return { success: true };
}

export async function deleteCalibrationRecordAction(gaugeId: string, recordId: string) {
    try {
        await deleteCalibrationRecordData(gaugeId, recordId);
        revalidatePath('/dashboard');
        revalidatePath(`/dashboard/gauges/${gaugeId}`);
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
        await addCorporation(validatedFields.data);
        revalidatePath('/dashboard/corporations');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to create corporation.',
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
        revalidatePath('/dashboard/corporations');
        revalidatePath(`/dashboard/corporations/${id}`);
        revalidatePath('/dashboard/gauges/*'); // Revalidate gauge pages in case a corp name changed
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to update corporation.',
        };
    }
}

export async function deleteCorporationAction(id: string) {
    try {
        await deleteCorporationData(id);
        revalidatePath('/dashboard/corporations');
        revalidatePath('/dashboard');
        revalidatePath('/dashboard/gauges/*');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to delete corporation.',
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
        await addPerson(validatedFields.data);
        revalidatePath('/dashboard/people');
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
        revalidatePath('/dashboard/people');
        revalidatePath(`/dashboard/people/${id}`);
        revalidatePath('/dashboard/gauges/*'); // Revalidate gauge pages in case a person's name changed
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
        await deletePersonData(id);
        revalidatePath('/dashboard/people');
        revalidatePath('/dashboard');
        revalidatePath('/dashboard/gauges/*');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: 'Database Error: Failed to delete person.',
        };
    }
}
