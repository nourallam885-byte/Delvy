// This file is now deprecated for data fetching and will be removed or repurposed.
// All data fetching should go through `data-service.ts`.
// For now, it provides a client-side copy of data to avoid breaking the existing client components
// that import from it directly. This should be refactored.

import type { MenuItem, MenuCategory, SiteSettings } from '@/types';
import { initialMenuData, initialSiteSettings } from '@/lib/initial-data';


const RESTAURANT_PHONE_NUMBER = '01095492131';
const RESTAURANT_NAME = 'مطعم لحظة';


// This function is intended to be used on the client-side as a temporary solution.
// Ideally, client components should fetch data via server actions or an API route.
export function getMenuData_from_client(): { categories: MenuCategory[], allItems: MenuItem[], restaurantName: string, restaurantPhone: string, siteSettings: SiteSettings } {
    const categories: MenuCategory[] = initialMenuData.map((category) => ({
        ...category,
        items: category.items.map(item => ({
            ...item,
            prices: item.prices.map(p => ({ label: p.label, price: p.price }))
        }))
    }));

    const allItems = categories.flatMap(c => c.items);

    return { categories, allItems, restaurantName: RESTAURANT_NAME, restaurantPhone: RESTAURANT_PHONE_NUMBER, siteSettings: initialSiteSettings };
}
