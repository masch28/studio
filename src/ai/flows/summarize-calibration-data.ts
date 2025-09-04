// Summarize Calibration Data Flow
'use server';
/**
 * @fileOverview Summarizes previous calibration records for a gauge and highlights potential out-of-spec conditions.
 *
 * - summarizeCalibrationData - A function that summarizes calibration data.
 * - SummarizeCalibrationDataInput - The input type for the summarizeCalibrationData function.
 * - SummarizeCalibrationDataOutput - The return type for the summarizeCalibrationData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeCalibrationDataInputSchema = z.object({
  gaugeName: z.string().describe('The name of the gauge.'),
  calibrationRecords: z.string().describe('A JSON string containing an array of calibration records for the gauge.'),
});
export type SummarizeCalibrationDataInput = z.infer<typeof SummarizeCalibrationDataInputSchema>;

const SummarizeCalibrationDataOutputSchema = z.object({
  summary: z.string().describe('A summary of the calibration records, highlighting potential out-of-spec conditions.'),
});
export type SummarizeCalibrationDataOutput = z.infer<typeof SummarizeCalibrationDataOutputSchema>;

export async function summarizeCalibrationData(input: SummarizeCalibrationDataInput): Promise<SummarizeCalibrationDataOutput> {
  return summarizeCalibrationDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeCalibrationDataPrompt',
  input: {schema: SummarizeCalibrationDataInputSchema},
  output: {schema: SummarizeCalibrationDataOutputSchema},
  prompt: `You are an AI assistant that summarizes previous calibration records for a selected gauge, highlighting potential out-of-spec conditions.

  Gauge Name: {{{gaugeName}}}
  Calibration Records: {{{calibrationRecords}}}
  
  Please provide a summary of the calibration records, highlighting any trends or potential issues. Be concise.
  `,
});

const summarizeCalibrationDataFlow = ai.defineFlow(
  {
    name: 'summarizeCalibrationDataFlow',
    inputSchema: SummarizeCalibrationDataInputSchema,
    outputSchema: SummarizeCalibrationDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
