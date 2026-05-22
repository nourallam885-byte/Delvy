
'use server';
/**
 * @fileOverview A flow to suggest meals based on a budget.
 *
 * - suggestBudgetMeal: A function that suggests meals.
 * - SuggestBudgetMealInput: The input type for the suggestBudgetMeal function.
 * - SuggestBudgetMealOutput: The return type for the suggestBudgetMeal function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import type { MenuItem } from '@/types';

const SuggestBudgetMealInputSchema = z.object({
  budget: z.number().describe('The total budget the user has.'),
  menuItems: z.custom<MenuItem[]>().describe('The list of all available menu items.'),
});
export type SuggestBudgetMealInput = z.infer<typeof SuggestBudgetMealInputSchema>;


const SuggestBudgetMealOutputSchema = z.object({
  itemsUnderBudget: z.array(z.object({
    id: z.string(),
    name: z.string(),
    price: z.number(),
    priceLabel: z.string(),
    image: z.string(),
  })).describe('A list of individual items that are under or equal to the budget.'),
});
export type SuggestBudgetMealOutput = z.infer<typeof SuggestBudgetMealOutputSchema>;

export async function suggestBudgetMeal(input: SuggestBudgetMealInput): Promise<SuggestBudgetMealOutput> {
  return suggestBudgetMealFlow(input);
}


// Here we define the Genkit flow
const suggestBudgetMealFlow = ai.defineFlow(
  {
    name: 'suggestBudgetMealFlow',
    inputSchema: SuggestBudgetMealInputSchema,
    outputSchema: SuggestBudgetMealOutputSchema,
  },
  async (input) => {

    // 1. Flatten all menu items with their different prices/sizes
    const allPossibleItems = input.menuItems.flatMap(item => 
        item.prices.map(p => ({
            id: item.id, 
            name: item.name,
            category: item.category, 
            price: p.price, 
            priceLabel: p.label, 
            image: item.image
        }))
    );

    // 2. Find individual items under budget
    const itemsUnderBudget = allPossibleItems
        .filter(item => item.price <= input.budget)
        .sort((a,b) => b.price - a.price); // Show most expensive first

    // 3. Return the results
    return {
        itemsUnderBudget: itemsUnderBudget.map(i => ({id: i.id, name: i.name, price: i.price, priceLabel: i.priceLabel, image: i.image})),
    };
  }
);
