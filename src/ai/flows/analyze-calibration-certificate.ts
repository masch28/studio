// Analyze Calibration Certificate Flow
'use server';
/**
 * @fileOverview Analyzes a calibration certificate PDF to extract key information.
 *
 * - analyzeCalibrationCertificate - A function that extracts calibration data from a PDF.
 * - AnalyzeCalibrationCertificateInput - The input type for the function.
 * - AnalyzeCalibrationCertificateOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeCalibrationCertificateInputSchema = z.object({
  certificatePdf: z
    .string()
    .describe(
      "A PDF file of a calibration certificate, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:application/pdf;base64,<encoded_data>'."
    ),
});
export type AnalyzeCalibrationCertificateInput = z.infer<typeof AnalyzeCalibrationCertificateInputSchema>;

const AnalyzeCalibrationCertificateOutputSchema = z.object({
  asFound: z.number().optional().describe("The 'as found' measurement value from the certificate."),
  asLeft: z.number().optional().describe("The 'as left' measurement value from the certificate."),
  isOOT: z.boolean().optional().describe("Whether the certificate indicates the gauge was 'Out of Tolerance'."),
  notes: z.string().optional().describe("Any relevant notes or summary from the certificate."),
});
export type AnalyzeCalibrationCertificateOutput = z.infer<typeof AnalyzeCalibrationCertificateOutputSchema>;

export async function analyzeCalibrationCertificate(input: AnalyzeCalibrationCertificateInput): Promise<AnalyzeCalibrationCertificateOutput> {
  return analyzeCalibrationCertificateFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeCalibrationCertificatePrompt',
  input: {schema: AnalyzeCalibrationCertificateInputSchema},
  output: {schema: AnalyzeCalibrationCertificateOutputSchema},
  prompt: `You are an expert at analyzing calibration certificates. Your task is to extract specific information from the provided PDF certificate.

  Analyze the attached PDF: {{media url=certificatePdf}}

  Extract the following information:
  - The "as found" and "as left" measurement values. If they are not present, do not invent them.
  - Determine if the gauge was "Out of Tolerance" (OOT). This might be explicitly stated or implied if adjustments were made.
  - Provide a brief summary of any notes or comments.
  
  Provide ONLY the data in the format requested. Do not add any conversational text or pleasantries.`,
});

const analyzeCalibrationCertificateFlow = ai.defineFlow(
  {
    name: 'analyzeCalibrationCertificateFlow',
    inputSchema: AnalyzeCalibrationCertificateInputSchema,
    outputSchema: AnalyzeCalibrationCertificateOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
