
'use server';

import { genkit, Ai } from 'genkit';
import { googleAI, GoogleAI } from '@genkit-ai/googleai';
import { next } from '@genkit-ai/next';

// Initialize Genkit and the Google AI plugin
genkit({
  plugins: [
    googleAI({
        // The API key is specified in the .env.local file.
        // It is not necessary to specify it here.
    }),
    next(),
  ],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});

// Export the 'ai' object for use in other flows.
export const ai = new Ai();
