'use client';

import { useState, useMemo, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Search, Lightbulb, PlusCircle } from 'lucide-react';
import type { MenuItem, Price } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import type { SuggestBudgetMealOutput } from '@/ai/flows/suggest-budget-meal-flow';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';

type BudgetPlannerProps = {
    allItems: MenuItem[];
    onAddToCart: (item: MenuItem, price: Price) => void;
};

export function BudgetPlanner({ allItems, onAddToCart }: BudgetPlannerProps) {
    const [budget, setBudget] = useState('');
    const [results, setResults] = useState<SuggestBudgetMealOutput | null>(null);
    const { toast } = useToast();

    // Flatten items once when component mounts or items change
    const allPossibleItems = useMemo(() => allItems.flatMap(item =>
        item.prices.map(p => ({
            id: item.id,
            name: item.name,
            price: p.price,
            priceLabel: p.label,
            image: item.image,
        }))
    ), [allItems]);

    // Live search effect
    useEffect(() => {
        // Clear results if input is empty or invalid
        if (!budget || budget.trim() === '') {
            setResults(null);
            return;
        }

        const numericBudget = Number(budget);
        if (isNaN(numericBudget) || numericBudget <= 0) {
            setResults(null);
            return;
        }

        // Local filtering
        const filtered = allPossibleItems
            .filter(item => item.price <= numericBudget)
            .sort((a, b) => b.price - a.price); // High to low

        setResults({ itemsUnderBudget: filtered });

    }, [budget, allPossibleItems]);

    const handleAddItemToCart = (itemId: string, priceLabel: string) => {
        // Find the original item to pass back
        const originalItem = allItems.find(i => i.id === itemId);
        if (originalItem) {
            const price = originalItem.prices.find(p => p.label === priceLabel);
            if (price) {
                onAddToCart(originalItem, price);
            }
        }
    };


    return (
        <Card className="max-w-xl mx-auto shadow-sm bg-card/50 backdrop-blur-sm border-muted/20">
            <CardContent className="pt-4  pb-4 px-4">
                <div className="relative mb-4">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                        type="number"
                        placeholder="معاك كام؟ (جنيه)"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        className="text-base h-10 pr-9"
                    />
                </div>

                <AnimatePresence>
                    {results && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                        >
                            {results.itemsUnderBudget.length === 0 ? (
                                <div className="text-center py-4 text-muted-foreground text-sm">
                                    <p>مفيش حاجة بالسعر ده، زودها شوية.</p>
                                </div>
                            ) : (
                                <div>
                                    <h3 className="text-base font-bold mb-3 flex items-center gap-1.5 text-primary">
                                        <Lightbulb className="w-4 h-4" />
                                        <span>ترشيحاتنا ليك:</span>
                                    </h3>
                                    <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                                        {results.itemsUnderBudget.map((item, index) => (
                                            <motion.div
                                                key={`${item.id}-${item.priceLabel}`}
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ delay: index * 0.05 }}
                                            >
                                                <Card className="text-center overflow-hidden h-full flex flex-col hover:shadow-sm transition-shadow border-0 shadow-sm bg-background">
                                                    <div className="relative w-full h-24 bg-gray-50">
                                                        <Image
                                                            src={item.image || '/placeholder.png'}
                                                            alt={item.name}
                                                            fill
                                                            className="object-cover"
                                                        />
                                                    </div>
                                                    <div className="p-2 flex flex-col flex-grow">
                                                        <p className="font-semibold truncate w-full text-foreground text-sm">{item.name}</p>
                                                        <div className="flex justify-between items-center mt-auto pt-1">
                                                            <div className="text-right">
                                                                <p className="text-[10px] text-muted-foreground">{item.priceLabel}</p>
                                                                <p className="text-primary font-bold text-sm">{item.price} ج.م</p>
                                                            </div>
                                                            <Button
                                                                size="icon"
                                                                variant="secondary"
                                                                className="h-7 w-7 rounded-full hover:bg-primary hover:text-primary-foreground transition-colors"
                                                                onClick={() => handleAddItemToCart(item.id, item.priceLabel)}
                                                            >
                                                                <PlusCircle className="w-4 h-4" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </Card>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </CardContent>
        </Card>
    );
}
