import { Flame, Smile, Utensils, Leaf, Heart, GlassWater, Coffee } from 'lucide-react';

export const MOODS = [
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
