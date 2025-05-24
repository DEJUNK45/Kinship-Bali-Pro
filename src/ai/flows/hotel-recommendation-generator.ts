// src/ai/flows/hotel-recommendation-generator.ts
'use server';

/**
 * @fileOverview A hotel recommendation generator AI agent.
 *
 * - generateRecommendations - A function that generates activity recommendations for a hotel.
 * - HotelRecommendationInput - The input type for the generateRecommendations function.
 * - HotelRecommendationOutput - The return type for the generateRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HotelRecommendationInputSchema = z.object({
  hotelName: z.string().describe('The name of the hotel.'),
  hotelLocation: z.string().describe('The location of the hotel.'),
});
export type HotelRecommendationInput = z.infer<typeof HotelRecommendationInputSchema>;

const HotelRecommendationOutputSchema = z.object({
  recommendations: z.string().describe('A list of recommended activities near the hotel.'),
});
export type HotelRecommendationOutput = z.infer<typeof HotelRecommendationOutputSchema>;

export async function generateRecommendations(input: HotelRecommendationInput): Promise<HotelRecommendationOutput> {
  return hotelRecommendationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'hotelRecommendationPrompt',
  input: {schema: HotelRecommendationInputSchema},
  output: {schema: HotelRecommendationOutputSchema},
  prompt: `You are a travel expert specializing in Bali. Based on the hotel name and location, provide a list of recommended activities, places to visit, and restaurants near the hotel.

Hotel Name: {{{hotelName}}}
Hotel Location: {{{hotelLocation}}}

Focus on local and unique experiences.

Output the recommendations in a markdown list.
`,
});

const hotelRecommendationFlow = ai.defineFlow(
  {
    name: 'hotelRecommendationFlow',
    inputSchema: HotelRecommendationInputSchema,
    outputSchema: HotelRecommendationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
