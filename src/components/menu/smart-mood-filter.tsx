'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MenuItem } from '@/types';
import { cn } from '@/lib/utils';
import { Sparkles, Flame, Heart, Leaf, Utensils, Smile, GlassWater, Coffee } from 'lucide-react';

interface SmartMoodFilterProps {
    items: MenuItem[];
    activeMood: string | null;
    onMoodChange: (mood: string | null) => void;
}

// Mood definitions with keywords and styling
// Mood definitions with keywords and styling - Updated to match Admin Dashboard
const MOODS = [
    {
        id: 'spicy',
        label: 'حراق 🔥',
        color: 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200',
        icon: Flame
    },
    {
        id: 'cheesy',
        label: 'غرقانة جبنة 🧀',
        color: 'bg-yellow-100 text-yellow-700 border-yellow-200 hover:bg-yellow-200',
        icon: Smile
    },
    {
        id: 'meat_lover',
        label: 'أكيل لحوم 🥩',
        color: 'bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200',
        icon: Utensils
    },
    {
        id: 'chicken',
        label: 'عشاق الفراخ 🍗',
        color: 'bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-200',
        icon: Utensils
    },
    {
        id: 'seafood',
        label: 'سي فود 🍤',
        color: 'bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200',
        icon: Utensils
    },
    {
        id: 'healthy',
        label: 'خفيف وصحي 🥗',
        color: 'bg-green-100 text-green-700 border-green-200 hover:bg-green-200',
        icon: Leaf
    },
    {
        id: 'sweet',
        label: 'حاجة حلوة 🍫',
        color: 'bg-pink-100 text-pink-700 border-pink-200 hover:bg-pink-200',
        icon: Heart
    },
    // New Moods requested by user
    {
        id: 'refreshing',
        label: 'مشاريب منعشة 🍹',
        color: 'bg-cyan-100 text-cyan-700 border-cyan-200 hover:bg-cyan-200',
        icon: GlassWater
    },
    {
        id: 'hot',
        label: 'مشاريب سخنة ☕',
        color: 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200',
        icon: Coffee
    }
];

export const SmartMoodFilter = ({ items, activeMood, onMoodChange }: SmartMoodFilterProps) => {
    // Filter moods to only show ones that actually have matching items in the CURRENT filtered list
    // logic updated to check item.moods array instead of keywords
    const availableMoods = useMemo(() => {
        return MOODS.filter(mood => {
            return items.some(item => {
                return item.moods && item.moods.includes(mood.id);
            });
        });
    }, [items]);

    if (availableMoods.length === 0) return null;

    return (
        <section className="mb-8" aria-labelledby="mood-filter-heading">
            <div className="flex items-center gap-2 mb-4 justify-center">
                <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                <h2 id="mood-filter-heading" className="text-lg font-bold text-center">
                    مودك إيه النهاردة؟
                </h2>
                <Sparkles className="w-4 h-4 text-primary animate-pulse" />
            </div>

            <div className="flex flex-wrap justify-center gap-2">
                <AnimatePresence>
                    {availableMoods.map((mood) => {
                        const isActive = activeMood === mood.id;
                        const Icon = mood.icon;

                        return (
                            <motion.button
                                key={mood.id}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => onMoodChange(isActive ? null : mood.id)}
                                className={cn(
                                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-200 shadow-sm",
                                    isActive
                                        ? "bg-primary text-primary-foreground border-primary shadow-md ring-2 ring-primary/20"
                                        : mood.color
                                )}
                            >
                                {!isActive && <Icon className="w-3 h-3" />}
                                <span className="font-bold text-xs">{mood.label}</span>
                                {isActive && <motion.div layoutId="activeMoodIndicator" className="w-1 h-1 bg-white rounded-full ml-1" />}
                            </motion.button>
                        );
                    })}
                </AnimatePresence>

                {activeMood && (
                    <motion.button
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: 'auto' }}
                        exit={{ opacity: 0, width: 0 }}
                        onClick={() => onMoodChange(null)}
                        className="px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground font-medium underline decoration-dotted underline-offset-4"
                    >
                        إلغاء
                    </motion.button>
                )}
            </div>
        </section>
    );
};
