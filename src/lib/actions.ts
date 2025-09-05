
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { addGauge, updateGauge, deleteGauge as deleteGaugeData, markNotificationSent as markNotificationSentData, addCalibrationRecord } from './data';
import type { GaugeFormData, CalibrationRecordFormData } from './types';
import { GAUGE_TYPES, GAUGE_FREQUENCIES, CALIBRATION_TYPES } from './types';

const gaugeFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters.'),
  serialNumber: z.string().min(1, 'Serial number is required.'),
  itemNumber: z.string().min(1, 'Item number is required.'),
  supplier: z.string().min(1, 'Supplier is required.'),
  type: z.enum(GAUGE_TYPES),
  location: z.string().min(1, 'Location is required.'),
  responsible: z.string().min(1, 'Responsible person is required.'),
  calibrationFrequency: z.enum(GAUGE_FREQUENCIES),
  lastCalibrationDate: z.coerce.date(),
  imageUrl: z.string().optional(),
  calibrationType: z.enum(CALIBRATION_TYPES),
  calibratingCorporation: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.calibrationType === 'External' && (!data.calibratingCorporation || data.calibratingCorporation.length < 1)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['calibratingCorporation'],
            message: 'Calibrating corporation is required for external calibrations.',
        });
    }
});

const calibrationRecordSchema = z.object({
  date: z.coerce.date(),
  technician: z.string().min(1, 'Technician name is required.'),
  asFound: z.coerce.number(),
  asLeft: z.coerce.number(),
  isOOT: z.boolean(),
  notes: z.string().optional(),
});


export async function createGaugeAction(formData: GaugeFormData) {
  const validatedFields = gaugeFormSchema.safeParse(formData);

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    await addGauge(validatedFields.data);
  } catch (error) {
    return {
      message: 'Database Error: Failed to Create Gauge.',
    };
  }

  revalidatePath('/dashboard');
  return { success: true };
}


export async function updateGaugeAction(id: string, formData: GaugeFormData) {
  const validatedFields = gaugeFormSchema.safeParse(formData);

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    await updateGauge(id, validatedFields.data);
  } catch (error) {
    return {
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
        return { message: 'Database Error: Failed to Delete Gauge.' };
    }
}

export async function markNotificationSentAction(id: string) {
    try {
        await markNotificationSentData(id);
        revalidatePath(`/dashboard/gauges/${id}`);
        revalidatePath('/dashboard');
        return { success: true };
    } catch (error) {
        return { message: 'Database Error: Failed to mark notification as sent.' };
    }
}

export async function addCalibrationRecordAction(gaugeId: string, formData: CalibrationRecordFormData) {
    const validatedFields = calibrationRecordSchema.safeParse(formData);

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        await addCalibrationRecord(gaugeId, validatedFields.data);
    } catch (error) {
         return {
            message: error instanceof Error ? error.message : 'Database Error: Failed to Add Calibration Record.',
        };
    }

    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/gauges/${gaugeId}`);
    return { success: true };
}
