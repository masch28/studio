'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const QualityFeedInputSchema = z.object({
  topic: z.string().describe('The topic for the quality feed'),
});
export type QualityFeedInput = z.infer<typeof QualityFeedInputSchema>;

const QualityFeedOutputSchema = z.object({
  headline: z.string().describe('The headline for the quality feed'),
  body: z.string().describe('The body of the quality feed'),
});
export type QualityFeedOutput = z.infer<typeof QualityFeedOutputSchema>;

export async function generateQualityFeed(
  input: QualityFeedInput
): Promise<QualityFeedOutput> {
  const prompt = `You are an expert in quality management. Write a short, informative paragraph about the following topic: ${input.topic}. Include a catchy headline.`;

  const { output } = await ai.generate({
    prompt,
    model: 'googleai/gemini-1.5-flash',
    output: {
      schema: QualityFeedOutputSchema,
    },
  });
  return output!;
}
