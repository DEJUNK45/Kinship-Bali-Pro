'use server';
/**
 * @fileOverview Generates a personalized tour itinerary using Genkit.
 *
 * - generateTourItinerary - A function that generates a personalized tour itinerary.
 * - TourItineraryInput - The input type for the generateTourItinerary function.
 * - TourItineraryOutput - The return type for the generateTourItinerary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TourItineraryInputSchema = z.object({
  tourTitle: z.string().describe('The title of the tour.'),
  tourDescription: z.string().describe('The description of the tour.'),
  tourDuration: z.string().describe('The duration of the tour.'),
  userPreferences: z
    .string()
    .describe(
      'Any specific preferences or interests of the user that should be considered when generating the itinerary.'
    ),
});
export type TourItineraryInput = z.infer<typeof TourItineraryInputSchema>;

const TourItineraryOutputSchema = z.object({
  itinerary: z
    .string()
    .describe('A detailed, personalized itinerary for the tour.'),
});
export type TourItineraryOutput = z.infer<typeof TourItineraryOutputSchema>;

export async function generateTourItinerary(
  input: TourItineraryInput
): Promise<TourItineraryOutput> {
  return tourItineraryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'tourItineraryPrompt',
  input: {schema: TourItineraryInputSchema},
  output: {schema: TourItineraryOutputSchema},
  prompt: `You are an expert travel assistant specializing in creating personalized tour itineraries.

  Based on the tour details and user preferences, generate a detailed itinerary that maximizes the user's enjoyment of the tour.

  Tour Title: {{{tourTitle}}}
  Tour Description: {{{tourDescription}}}
  Tour Duration: {{{tourDuration}}}
  User Preferences: {{{userPreferences}}}

  Itinerary:`,
});

const tourItineraryFlow = ai.defineFlow(
  {
    name: 'tourItineraryFlow',
    inputSchema: TourItineraryInputSchema,
    outputSchema: TourItineraryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
