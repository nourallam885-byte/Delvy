

import { db } from '@/lib/firebase';
import { collection, getDocs, doc, writeBatch, getDoc, setDoc, updateDoc, deleteDoc, query, orderBy, where, increment, serverTimestamp, limit, Timestamp } from 'firebase/firestore';
import type { Credentials, MenuItem, MenuCategory, SiteSettings, ColorPalette, OfferSlide, Branch, MoodConfig, UnifiedItem } from '@/types';
import { initialSiteSettings } from '@/lib/initial-data';
import { defaultColorPalettes } from '@/lib/color-palettes';

import { v4 as uuidv4 } from 'uuid';
import type { CsvRow } from '@/types';

// --- Bulk Import ---
export async function bulkSaveMenuData(branchId: string, csvData: CsvRow[], existingCategories: MenuCategory[]) {
    const batch = writeBatch(db);
    const categoryMap = new Map<string, MenuCategory>(existingCategories.map(c => [c.name, c]));
    const itemsMap = new Map<string, MenuItem>();

    // 1. Process categories first
    for (const row of csvData) {
        if (!row.Category) continue;
        // Trim category name to avoid duplicates with spaces
        const categoryName = row.Category.trim();
        if (!categoryMap.has(categoryName)) {
            const newCategoryId = `cat-${uuidv4()}`;
            const newCategory: MenuCategory = {
                id: newCategoryId,
                name: categoryName,
                image: 'https://picsum.photos/300/200', // Default image
                displayOrder: categoryMap.size + 1,
                items: [],
            };
            categoryMap.set(categoryName, newCategory);
            // Save to BRANCH specific subcollection
            const categoryDocRef = doc(db, `branches/${branchId}/categories`, newCategoryId);
            batch.set(categoryDocRef, {
                id: newCategory.id,
                name: newCategory.name,
                image: newCategory.image,
                displayOrder: newCategory.displayOrder
            });
        }
    }

    // 2. Fetch all existing items to avoid duplicates and merge prices
    // Fetch from BRANCH specific items collection
    const allItemsSnapshot = await getDocs(collection(db, `branches/${branchId}/items`));
    allItemsSnapshot.docs.forEach(docSnap => {
        const item = docSnap.data() as MenuItem;
        // Find category object to get ID
        const category = existingCategories.find(c => c.id === item.category) || Array.from(categoryMap.values()).find(c => c.id === item.category);

        if (category) {
            const uniqueItemKey = `${category.id}-${item.name}`;
            itemsMap.set(uniqueItemKey, item);
        }
    });

    let itemDisplayOrderCounter = allItemsSnapshot.size;

    // 3. Process rows to create or update items
    for (const row of csvData) {
        if (!row.Category || !row.ItemName || !row.Price || !row.PriceLabel) continue;

        const categoryName = row.Category.trim();
        const category = categoryMap.get(categoryName);
        if (!category) continue;

        const price = parseFloat(row.Price);
        if (isNaN(price)) continue;

        const itemName = row.ItemName.trim();
        const uniqueItemKey = `${category.id}-${itemName}`;

        if (itemsMap.has(uniqueItemKey)) {
            // Update existing item: Add price if new label
            const existingItem = itemsMap.get(uniqueItemKey)!;

            // Normalize labels for comparison
            const rowLabel = row.PriceLabel.trim();
            if (!existingItem.prices.some(p => p.label === rowLabel)) {
                existingItem.prices.push({ label: rowLabel, price: price });
            }
            // Update optional fields if present in CSV
            if (row.ImageURL) existingItem.image = row.ImageURL;
            if (row.Description) existingItem.description = row.Description;
        } else {
            // Create new item
            const newItem: MenuItem = {
                id: `item-${uuidv4()}`,
                name: itemName,
                category: category.id,
                description: row.Description || '',
                image: row.ImageURL || `https://picsum.photos/seed/${uniqueItemKey}/300/300`,
                prices: [{ label: row.PriceLabel.trim(), price: price }],
                displayOrder: itemDisplayOrderCounter++,
                images: [],
            };
            itemsMap.set(uniqueItemKey, newItem);
        }
    }

    // 4. Add all items to the batch
    for (const item of itemsMap.values()) {
        const itemDocRef = doc(db, `branches/${branchId}/items`, item.id);
        batch.set(itemDocRef, item, { merge: true });
    }

    await batch.commit();
    await updateAggregatedBranchData(branchId);
}


// --- Branch Management ---
export async function getBranches(): Promise<Branch[]> {
    try {
        const branchesSnapshot = await getDocs(query(collection(db, 'branches')));
        if (branchesSnapshot.empty) {
            return [];
        }
        const branches = branchesSnapshot.docs.map(doc => doc.data() as Branch);

        // Sort in memory to handle mixed cases (some have displayOrder, some don't)
        return branches.sort((a, b) => {
            const orderA = a.displayOrder ?? 9999;
            const orderB = b.displayOrder ?? 9999;
            if (orderA !== orderB) return orderA - orderB;
            return a.name.localeCompare(b.name);
        });
    } catch (error) {
        console.error("Error fetching branches:", error);
        return [];
    }
}

export async function updateBranchOrder(branches: { id: string, displayOrder: number }[]) {
    const batch = writeBatch(db);
    branches.forEach(branch => {
        const docRef = doc(db, 'branches', branch.id);
        batch.update(docRef, { displayOrder: branch.displayOrder });
    });
    await batch.commit();
}

export async function addBranch(branch: Omit<Branch, 'id'>) {
    const branchRef = doc(db, 'branches', branch.slug);
    const branchDoc = await getDoc(branchRef);
    if (branchDoc.exists()) {
        throw new Error('Branch with this slug already exists.');
    }

    // Get max display order
    const allBranches = await getBranches();
    const maxOrder = allBranches.reduce((max, b) => Math.max(max, b.displayOrder || 0), 0);

    const newBranch: Branch = {
        ...branch,
        id: branch.slug,
        displayOrder: maxOrder + 1
    };
    await setDoc(branchRef, newBranch);

    // Seed this new branch with initial (mostly empty) settings
    const settingsDocRef = doc(db, `branches/${branch.slug}/settings`, 'site');
    // If this is the VERY first branch, seed it with the default admin credentials.
    // Otherwise, copy credentials from an existing branch to maintain a single login.
    let settingsToSeed: SiteSettings = {
        ...initialSiteSettings,
        restaurantName: newBranch.name,
    };

    if (allBranches.length > 1) { // More than the one we just added (reusing allBranches from above)
        // Since we just added a branch, and we fetched allBranches BEFORE adding, the new branch is NOT in allBranches variables.
        // So if allBranches.length > 0, it means there ARE other branches.
        const otherBranch = allBranches[0];
        if (otherBranch) {
            const otherSettingsDoc = await getDoc(doc(db, `branches/${otherBranch.id}/settings`, 'site'));
            if (otherSettingsDoc.exists()) {
                const otherSettings = otherSettingsDoc.data() as SiteSettings;
                settingsToSeed.adminUsername = otherSettings.adminUsername;
                settingsToSeed.adminPassword = otherSettings.adminPassword;
                // Also copy global theme settings
                settingsToSeed.lightTheme = otherSettings.lightTheme;
                settingsToSeed.darkTheme = otherSettings.darkTheme;
                settingsToSeed.enableThemeCustomization = otherSettings.enableThemeCustomization;
            }
        }
    }

    await setDoc(settingsDocRef, settingsToSeed);
}

export async function updateBranch(branchId: string, data: Partial<Omit<Branch, 'id' | 'slug'>>) {
    if (!branchId) {
        throw new Error('Branch ID is required for update.');
    }
    const branchRef = doc(db, 'branches', branchId);
    await updateDoc(branchRef, data);

    // Also update the restaurant name in the branch's settings
    if (data.name) {
        const settingsRef = doc(db, `branches/${branchId}/settings`, 'site');
        await updateDoc(settingsRef, { restaurantName: data.name });
    }
}

/**
 * Renames a branch by migrating all its data to a new slug (document ID),
 * then deleting the original. Firestore doesn't support renaming, so this
 * is a full copy-then-delete operation.
 */
export async function renameBranch(oldBranchId: string, newSlug: string, updates?: { name?: string; image?: string }) {
    if (!newSlug || newSlug === oldBranchId) {
        throw new Error('الرابط الجديد يجب أن يكون مختلفاً عن القديم.');
    }

    // Ensure the new slug isn't already taken
    const newBranchRef = doc(db, 'branches', newSlug);
    const newBranchSnap = await getDoc(newBranchRef);
    if (newBranchSnap.exists()) {
        throw new Error('يوجد فرع آخر بهذا الرابط بالفعل.');
    }

    // Fetch old branch document
    const oldBranchRef = doc(db, 'branches', oldBranchId);
    const oldBranchSnap = await getDoc(oldBranchRef);
    if (!oldBranchSnap.exists()) {
        throw new Error('الفرع القديم غير موجود.');
    }

    const oldBranchData = oldBranchSnap.data() as Branch;

    // Create the new branch document with the updated slug/id
    const newBranchData: Branch = {
        ...oldBranchData,
        id: newSlug,
        slug: newSlug,
        ...(updates?.name  !== undefined && { name: updates.name }),
        ...(updates?.image !== undefined && { image: updates.image }),
    };
    await setDoc(newBranchRef, newBranchData);

    // Copy every subcollection
    const collectionsToMigrate = ['settings', 'categories', 'items', 'offers', 'price_logs'];
    for (const collName of collectionsToMigrate) {
        const sourceSnap = await getDocs(collection(db, `branches/${oldBranchId}/${collName}`));
        if (sourceSnap.empty) continue;

        const batch = writeBatch(db);
        sourceSnap.forEach(docSnap => {
            const destRef = doc(db, `branches/${newSlug}/${collName}`, docSnap.id);
            batch.set(destRef, docSnap.data());
        });
        await batch.commit();
    }

    // Keep restaurantName in settings in sync if name changed
    if (updates?.name) {
        const settingsRef = doc(db, `branches/${newSlug}/settings`, 'site');
        const settingsSnap = await getDoc(settingsRef);
        if (settingsSnap.exists()) {
            await updateDoc(settingsRef, { restaurantName: updates.name });
        }
    }

    // Rebuild the aggregated cache for the new branch
    await updateAggregatedBranchData(newSlug);

    // Delete the old branch and all its subcollections
    await deleteBranch(oldBranchId);
}


export async function deleteBranch(branchId: string) {
    const batch = writeBatch(db);

    const branchDocRef = doc(db, 'branches', branchId);
    batch.delete(branchDocRef);

    // It's better to list subcollections explicitly
    const collectionsToDelete = ['categories', 'items', 'offers', 'settings'];
    for (const coll of collectionsToDelete) {
        const subCollRef = collection(db, `branches/${branchId}/${coll}`);
        const snapshot = await getDocs(subCollRef);
        snapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
    }

    await batch.commit();
}


// --- Authentication ---
// --- Authentication ---
// verifyCredentials removed - using Firebase Auth now
export async function verifyCredentials(credentials: Partial<Credentials>): Promise<boolean> {
    // Use Firebase Auth on client side
    return false;
}


// --- Aggregation Logic ---
async function updateAggregatedBranchData(branchId: string) {
    try {
        console.log(`Aggregating data for branch: ${branchId}`);
        // 1. Fetch all data like getMenuData does
        const categoriesQuery = query(collection(db, `branches/${branchId}/categories`), orderBy("displayOrder"));
        const categoriesSnapshot = await getDocs(categoriesQuery);
        const categories: MenuCategory[] = categoriesSnapshot.docs.map(doc => ({ ...doc.data(), items: [] } as unknown as MenuCategory));

        const itemsSnapshot = await getDocs(collection(db, `branches/${branchId}/items`));
        const allItems: MenuItem[] = itemsSnapshot.docs.map(doc => doc.data() as MenuItem);

        const offersSnapshot = await getDocs(collection(db, `branches/${branchId}/offers`));
        const offers: OfferSlide[] = offersSnapshot.docs.map(doc => doc.data() as OfferSlide);

        const moodSettings = await getMoodSettings();

        // Map items to categories
        const categoryMap = new Map<string, MenuCategory>(categories.map(c => [c.id, c]));
        allItems.forEach(item => {
            const category = categoryMap.get(item.category);
            if (category) {
                category.items.push(item);
            }
        });

        // Sort items within each category
        categoryMap.forEach(category => {
            category.items.sort((a, b) => a.displayOrder - b.displayOrder);
        });

        const finalSettingsDoc = await getDoc(doc(db, `branches/${branchId}/settings`, 'site'));
        const siteSettings = finalSettingsDoc.exists() ? finalSettingsDoc.data() as SiteSettings : initialSiteSettings;
        if (siteSettings.adminPassword) delete siteSettings.adminPassword;

        const aggregatedData = {
            categories: Array.from(categoryMap.values()),
            siteSettings,
            offers,
            moodSettings,
            lastUpdated: serverTimestamp()
        };

        // Save to aggregated document
        await setDoc(doc(db, `branches/${branchId}/data_aggregated`, 'main'), aggregatedData);
        console.log(`Successfully aggregated data for branch: ${branchId}`);
    } catch (error) {
        console.error(`Failed to aggregate data for branch ${branchId}:`, error);
    }
}

// --- Data Fetching ---
export async function getMenuData(branchId: string): Promise<{ categories: MenuCategory[], siteSettings: SiteSettings, offers: OfferSlide[], moodSettings: MoodConfig }> {
    try {
        // Try to fetch aggregated data first
        const aggregatedDoc = await getDoc(doc(db, `branches/${branchId}/data_aggregated`, 'main'));

        if (aggregatedDoc.exists()) {
            const data = aggregatedDoc.data();
            return {
                categories: data.categories as MenuCategory[],
                siteSettings: data.siteSettings as SiteSettings,
                offers: data.offers as OfferSlide[],
                moodSettings: data.moodSettings as MoodConfig || { isEnabledGlobal: false, enabledBranches: [] }
            };
        }

        // Fallback: Fetch individually (and trigger aggregation for next time)
        console.log("Aggregated data not found. Fetching from subcollections...");
        const branchDoc = await getDoc(doc(db, 'branches', branchId));
        if (!branchDoc.exists()) {
            console.warn(`Branch with id ${branchId} not found.`);
            const safeSettings = { ...initialSiteSettings };
            delete safeSettings.adminPassword;
            return { categories: [], siteSettings: safeSettings, offers: [], moodSettings: { isEnabledGlobal: false, enabledBranches: [] } };
        }

        const categoriesQuery = query(collection(db, `branches/${branchId}/categories`), orderBy("displayOrder"));
        const categoriesSnapshot = await getDocs(categoriesQuery);
        const categories: MenuCategory[] = categoriesSnapshot.docs.map(doc => ({ ...doc.data(), items: [] } as unknown as MenuCategory));

        const itemsSnapshot = await getDocs(collection(db, `branches/${branchId}/items`));
        const allItems: MenuItem[] = itemsSnapshot.docs.map(doc => doc.data() as MenuItem);

        const offersSnapshot = await getDocs(collection(db, `branches/${branchId}/offers`));
        const offers: OfferSlide[] = offersSnapshot.docs.map(doc => doc.data() as OfferSlide);

        const moodSettings = await getMoodSettings();

        const categoryMap = new Map<string, MenuCategory>(categories.map(c => [c.id, c]));
        allItems.forEach(item => {
            const category = categoryMap.get(item.category);
            if (category) {
                category.items.push(item);
            }
        });

        categoryMap.forEach(category => {
            category.items.sort((a, b) => a.displayOrder - b.displayOrder);
        });

        const finalSettingsDoc = await getDoc(doc(db, `branches/${branchId}/settings`, 'site'));
        const siteSettings = finalSettingsDoc.exists() ? finalSettingsDoc.data() as SiteSettings : initialSiteSettings;
        if (siteSettings.adminPassword) delete siteSettings.adminPassword;

        // Trigger aggregation in background
        updateAggregatedBranchData(branchId);

        return { categories: Array.from(categoryMap.values()), siteSettings, offers, moodSettings };
    } catch (error) {
        console.error(`Error fetching menu data for branch ${branchId}:`, error);
        const safeSettings = { ...initialSiteSettings };
        delete safeSettings.adminPassword;
        return { categories: [], siteSettings: safeSettings, offers: [], moodSettings: { isEnabledGlobal: false, enabledBranches: [] } };
    }
}


// --- Data Modification ---

export async function saveCategory(branchId: string, category: Omit<MenuCategory, 'items'>) {
    const categoryDocRef = doc(db, `branches/${branchId}/categories`, category.id);
    await setDoc(categoryDocRef, category, { merge: true });
    await updateAggregatedBranchData(branchId);
}

export async function saveItem(branchId: string, item: MenuItem, updateAllBranches: boolean = false) {
    const itemDocRef = doc(db, `branches/${branchId}/items`, item.id);
    await setDoc(itemDocRef, item, { merge: true });

    if (updateAllBranches) {
        const allBranches = await getBranches();
        const otherBranches = allBranches.filter(b => b.id !== branchId);
        const batch = writeBatch(db);
        let updatesCount = 0;

        for (const branch of otherBranches) {
            const q = query(collection(db, `branches/${branch.id}/items`), where('name', '==', item.name));
            const snapshot = await getDocs(q);
            snapshot.forEach(docSnap => {
                batch.update(docSnap.ref, { image: item.image, images: item.images });
                updatesCount++;
            });
            // Note: We are NOT calling updateAggregatedBranchData for all other branches here to avoid massive fan-out latency.
            // Ideally, those branches should be marked as 'dirty' or we accept eventual consistency.
            // For now, we only update the current branch's aggregate.
        }
        if (updatesCount > 0) await batch.commit();
    }
    await updateAggregatedBranchData(branchId);
}

export async function saveOffer(branchId: string, offer: OfferSlide) {
    const offerDocRef = doc(db, `branches/${branchId}/offers`, offer.id);
    await setDoc(offerDocRef, offer, { merge: true });
    await updateAggregatedBranchData(branchId);
}

export async function saveSiteSettings(branchId: string, settings: Partial<SiteSettings>) {
    const settingsDocRef = doc(db, `branches/${branchId}/settings`, 'site');
    const settingsToSave: Partial<SiteSettings> = { ...settings };
    if (!settingsToSave.adminPassword) delete settingsToSave.adminPassword;
    await setDoc(settingsDocRef, settingsToSave, { merge: true });
    await updateAggregatedBranchData(branchId);
}

export async function deleteItem(branchId: string, itemId: string) {
    const itemDocRef = doc(db, `branches/${branchId}/items`, itemId);
    await deleteDoc(itemDocRef);
    await updateAggregatedBranchData(branchId);
}

export async function deleteOffer(branchId: string, offerId: string) {
    const offerDocRef = doc(db, `branches/${branchId}/offers`, offerId);
    await deleteDoc(offerDocRef);
    await updateAggregatedBranchData(branchId);
}

export async function deleteCategory(branchId: string, categoryId: string, itemIds: string[]) {
    const batch = writeBatch(db);
    const categoryDocRef = doc(db, `branches/${branchId}/categories`, categoryId);
    batch.delete(categoryDocRef);
    itemIds.forEach(itemId => {
        const itemDocRef = doc(db, `branches/${branchId}/items`, itemId);
        batch.delete(itemDocRef);
    });
    await batch.commit();
    await updateAggregatedBranchData(branchId);
}

export async function updateCategoryOrder(branchId: string, categories: { id: string, displayOrder: number }[]) {
    const batch = writeBatch(db);
    categories.forEach(cat => {
        const docRef = doc(db, `branches/${branchId}/categories`, cat.id);
        batch.update(docRef, { displayOrder: cat.displayOrder });
    });
    await batch.commit();
    await updateAggregatedBranchData(branchId);
}

export async function updateItemOrder(branchId: string, items: { id: string, displayOrder: number }[]) {
    const batch = writeBatch(db);
    items.forEach(item => {
        const docRef = doc(db, `branches/${branchId}/items`, item.id);
        batch.update(docRef, { displayOrder: item.displayOrder });
    });
    await batch.commit();
    await updateAggregatedBranchData(branchId);
}

// Function to manually trigger sync (exported)
export async function syncBranchData(branchId: string) {
    await updateAggregatedBranchData(branchId);
}




// --- Theme/Palette Functions (Global) ---

export async function getCustomPalettes(): Promise<ColorPalette[]> {
    try {
        const q = query(collection(db, 'palettes'), orderBy('name'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => doc.data() as ColorPalette);
    } catch (error) {
        console.error("Error fetching custom palettes:", error);
        return [];
    }
}


export async function saveCustomPalette(palette: ColorPalette) {
    const paletteDocRef = doc(db, 'palettes', palette.id!);
    await setDoc(paletteDocRef, palette, { merge: true });
}

export async function deleteCustomPalette(paletteId: string) {
    const paletteDocRef = doc(db, 'palettes', paletteId);
    await deleteDoc(paletteDocRef);
}

// --- Import Logic ---

export async function importFromBranch(
    targetBranchId: string,
    itemsToImport: MenuItem[],
    categoryMapping: Record<string, string>, // sourceCatId -> targetCatId or 'NEW'
    sourceCategories: MenuCategory[], // To look up names for new categories
    newCategoryNames?: Record<string, string> // sourceCatId -> customName (optional)
) {
    const batch = writeBatch(db);

    // 1. Resolve Categories
    // We need to keep track of sourceCategoryId -> finalTargetCategoryId
    const finalCategoryMapping: Record<string, string> = {};

    // We need current categories to check displayOrder for new ones
    // But for simplicity, we'll just append them at the end or use 100+
    const targetCategoriesSnapshot = await getDocs(collection(db, `branches/${targetBranchId}/categories`));
    let nextDisplayOrder = targetCategoriesSnapshot.size + 1;

    // Process unique source categories involved
    const involvedSourceCategoryIds = new Set(itemsToImport.map(i => i.category));

    for (const sourceCatId of Array.from(involvedSourceCategoryIds)) {
        const action = categoryMapping[sourceCatId];

        if (!action) {
            continue;
        }

        if (action === 'NEW') {
            const sourceCat = sourceCategories.find(c => c.id === sourceCatId);
            if (sourceCat) {
                // Create new category
                const newCatId = `cat-${uuidv4()}`;
                const newCatRef = doc(db, `branches/${targetBranchId}/categories`, newCatId);

                // Use custom name if provided, otherwise fallback to source name
                const finalName = newCategoryNames?.[sourceCatId] || sourceCat.name;

                batch.set(newCatRef, {
                    id: newCatId,
                    name: finalName,
                    image: sourceCat.image,
                    displayOrder: nextDisplayOrder++,
                });

                finalCategoryMapping[sourceCatId] = newCatId;
            }
        } else {
            // Mapping to existing
            finalCategoryMapping[sourceCatId] = action;
        }
    }

    // 2. Import Items
    // Fetch existing items in target to avoid exact duplicates (by name + category)
    const targetItemsSnapshot = await getDocs(collection(db, `branches/${targetBranchId}/items`));
    const targetItems = targetItemsSnapshot.docs.map(d => d.data() as MenuItem);

    const targetItemsMap = new Set(targetItems.map(i => `${i.category}-${i.name.trim().toLowerCase()}`));

    for (const item of itemsToImport) {
        const targetCatId = finalCategoryMapping[item.category];
        if (!targetCatId) continue; // Category not resolved

        // Check duplicate
        const uniqueKey = `${targetCatId}-${item.name.trim().toLowerCase()}`;
        if (targetItemsMap.has(uniqueKey)) {
            // Skip duplicate
            continue;
        }

        const newItemId = `item-${uuidv4()}`;
        const newItemRef = doc(db, `branches/${targetBranchId}/items`, newItemId);

        const newItemData: MenuItem = {
            ...item,
            id: newItemId,
            category: targetCatId, // Remap category
        };

        batch.set(newItemRef, newItemData);
        // Add to local set to prevent dupes within the same import batch
        targetItemsMap.add(uniqueKey);
    }

    await batch.commit();
}


// --- Mood Feature Functions ---

export async function getMoodSettings(): Promise<MoodConfig> {
    try {
        const docRef = doc(db, 'global_settings', 'moods');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data() as MoodConfig;
        }
        return { isEnabledGlobal: false, enabledBranches: [] };
    } catch (error) {
        console.error("Error fetching mood settings:", error);
        return { isEnabledGlobal: false, enabledBranches: [] };
    }
}

export async function saveMoodSettings(settings: MoodConfig) {
    const docRef = doc(db, 'global_settings', 'moods');
    await setDoc(docRef, settings, { merge: true });
}



export async function getUnifiedItems(): Promise<UnifiedItem[]> {
    const branches = await getBranches(); // Already sorted by displayOrder
    // Helper to track which branches we've counted for each item key
    const itemMap = new Map<string, UnifiedItem & { _seenBranchIds: Set<string> }>();

    for (const branch of branches) {
        const itemsSnap = await getDocs(collection(db, `branches/${branch.id}/items`));
        itemsSnap.forEach(doc => {
            const item = doc.data() as MenuItem;
            // Normalize key: lowercase name ONLY
            const key = item.name.trim().toLowerCase();

            if (!itemMap.has(key)) {
                // First time seeing this item. 
                // Since branches are sorted by displayOrder, this is the "First Branch".
                // We take the image and details from here.
                itemMap.set(key, {
                    key,
                    name: item.name,
                    description: item.description,
                    image: item.image,
                    moods: item.moods || [],
                    branchCount: 1,
                    _seenBranchIds: new Set([branch.id])
                });
            } else {
                const existing = itemMap.get(key)!;

                // Only increment count if we haven't counted this branch yet
                if (!existing._seenBranchIds.has(branch.id)) {
                    existing._seenBranchIds.add(branch.id);
                    existing.branchCount = existing._seenBranchIds.size;
                }

                // IMAGE PRIORITY LOGIC:
                // If the existing image is a "placeholder" (picsum/placehold.co),
                // and the CURRENT item (from a lower priority branch) has a "real" image,
                // we UPGRADE the image to the real one.
                const isExistingPlaceholder = existing.image?.includes('picsum') || existing.image?.includes('placehold.co');
                const isCurrentReal = item.image && !item.image.includes('picsum') && !item.image.includes('placehold.co');

                if (isExistingPlaceholder && isCurrentReal) {
                    existing.image = item.image;
                }

                // If the "First Branch" item didn't have moods, but this one does, merge them.
                // We prioritize preserving moods if they exist somewhere.
                if ((!existing.moods || existing.moods.length === 0) && item.moods && item.moods.length > 0) {
                    existing.moods = item.moods;
                }
            }
        });
    }

    // Clean up internal property and return
    return Array.from(itemMap.values()).map(({ _seenBranchIds, ...item }) => item).sort((a, b) => a.name.localeCompare(b.name));
}

export async function updateGlobalItemMoods(itemName: string, moods: string[]) {
    const branches = await getBranches();
    const batch = writeBatch(db);
    let operationCount = 0;

    for (const branch of branches) {
        // Query items by name
        const q = query(collection(db, `branches/${branch.id}/items`), where('name', '==', itemName));
        const snapshot = await getDocs(q);

        snapshot.forEach(docSnap => {
            // Update moods ONLY
            batch.update(docSnap.ref, { moods: moods });
            operationCount++;
        });
    }

    if (operationCount > 0) {
        await batch.commit();
    }
}


// --- Analytics ---

export async function recordVisit(branchId: string) {
    if (!branchId) return;

    const today = new Date();
    const dateKey = today.toISOString().split('T')[0]; // YYYY-MM-DD
    const docId = `${branchId}_${dateKey}`;

    const docRef = doc(db, 'analytics', docId);

    try {
        await setDoc(docRef, {
            branchId: branchId,
            date: dateKey,
            count: increment(1),
            timestamp: serverTimestamp()
        }, { merge: true });
    } catch (error) {
        console.error("Error recording visit:", error);
    }
}

export async function getAnalyticsData(period: '24h' | '7d' | '30d' | '12m', branchId?: string) {
    const now = new Date();
    let startDate = new Date();

    switch (period) {
        case '24h': startDate.setDate(now.getDate() - 1); break;
        case '7d': startDate.setDate(now.getDate() - 7); break;
        case '30d': startDate.setDate(now.getDate() - 30); break;
        case '12m': startDate.setFullYear(now.getFullYear() - 1); break;
    }

    const startDateKey = startDate.toISOString().split('T')[0];

    try {
        let q = query(
            collection(db, 'analytics'),
            where('date', '>=', startDateKey),
            orderBy('date', 'asc')
        );

        if (branchId && branchId !== 'all') {
            q = query(
                collection(db, 'analytics'),
                where('branchId', '==', branchId),
                where('date', '>=', startDateKey),
                orderBy('date', 'asc')
            );
        }

        const snapshot = await getDocs(q);
        const data: any[] = [];

        snapshot.forEach(doc => {
            data.push(doc.data());
        });

        return data;
    } catch (error) {
        console.error("Error fetching analytics:", error);
        return [];
    }
}


// --- Price Management ---

import { PriceChangeLog } from '@/types';

export async function batchUpdatePrices(
    branchId: string,
    value: number,
    type: 'increase' | 'decrease',
    userEmail: string,
    options?: {
        valueMode?: 'percentage' | 'fixed';
        categoryId?: string;
        itemIds?: string[];
        scopeLabel?: string;
    }
) {
    const valueMode = options?.valueMode ?? 'percentage';
    const firestoreBatch = writeBatch(db);

    // --- Determine which items to process ---
    let itemDocs: any[];

    if (options?.itemIds && options.itemIds.length > 0) {
        // Specific items chosen by the user
        const fetched = await Promise.all(
            options.itemIds.map(id => getDoc(doc(db, `branches/${branchId}/items`, id)))
        );
        itemDocs = fetched.filter(d => d.exists());
    } else if (options?.categoryId) {
        // All items in a specific category
        const q = query(
            collection(db, `branches/${branchId}/items`),
            where('category', '==', options.categoryId)
        );
        const snap = await getDocs(q);
        itemDocs = snap.docs;
    } else {
        // Every item in the branch (original behaviour)
        const snap = await getDocs(collection(db, `branches/${branchId}/items`));
        itemDocs = snap.docs;
    }

    let affectedItemsCount = 0;
    const snapshot: Record<string, { label: string; price: number }[]> = {};
    const branchDoc = await getDoc(doc(db, 'branches', branchId));
    const branchName = branchDoc.exists() ? (branchDoc.data() as Branch).name : branchId;

    itemDocs.forEach(docSnap => {
        const item = docSnap.data() as MenuItem;
        if (!item.prices || item.prices.length === 0) return;

        snapshot[item.id] = item.prices.map((p: any) => ({ ...p }));

        const newPrices = item.prices.map((p: any) => {
            let newPrice: number;
            if (valueMode === 'fixed') {
                newPrice = type === 'increase'
                    ? p.price + value
                    : Math.max(0, p.price - value);
                // Keep as integer if source was integer
                newPrice = Math.round(newPrice);
            } else {
                // Percentage mode
                const factor = 1 + (value / 100);
                newPrice = type === 'increase'
                    ? Math.ceil(p.price * factor)
                    : Math.floor(p.price * (1 - value / 100));
            }
            return { ...p, price: newPrice };
        });

        firestoreBatch.update(docSnap.ref, { prices: newPrices });
        affectedItemsCount++;
    });

    // Create Log Entry
    const logRef = doc(collection(db, `branches/${branchId}/price_logs`));
    const logEntry: PriceChangeLog = {
        id: logRef.id,
        branchId,
        branchName,
        percentage: valueMode === 'percentage' ? value : 0,
        fixedAmount: valueMode === 'fixed' ? value : undefined,
        valueMode,
        type,
        userEmail,
        timestamp: serverTimestamp(),
        affectedItemsCount,
        scopeLabel: options?.scopeLabel,
        snapshot,
    };
    firestoreBatch.set(logRef, logEntry);

    await firestoreBatch.commit();
    await updateAggregatedBranchData(branchId);
}

export async function getPriceLogs(branchId: string): Promise<PriceChangeLog[]> {
    try {
        const q = query(collection(db, `branches/${branchId}/price_logs`), orderBy('timestamp', 'desc'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(d => ({ ...d.data(), id: d.id } as PriceChangeLog));
    } catch (error) {
        console.error("Error fetching price logs:", error);
        return [];
    }
}

export async function revertPriceChange(branchId: string, logId: string) {
    const logDoc = await getDoc(doc(db, `branches/${branchId}/price_logs`, logId));
    if (!logDoc.exists()) throw new Error("Log entry not found");

    const log = logDoc.data() as PriceChangeLog;
    const batch = writeBatch(db);

    // Restore from snapshot
    for (const [itemId, originalPrices] of Object.entries(log.snapshot)) {
        const itemRef = doc(db, `branches/${branchId}/items`, itemId);
        batch.update(itemRef, { prices: originalPrices });
    }

    // Delete the log entry on undo? or mark as reverted?
    // Usually better to iterate forward, but for simple "Undo", deleting or marking is fine.
    // Let's delete it to allow re-doing if needed, or just keep it simple.
    batch.delete(logDoc.ref);

    await batch.commit();
    await updateAggregatedBranchData(branchId);
}

// --- Admin Roles ---

export interface AdminRole {
    role: 'super_admin' | 'manager';
    branchId?: string;
}

export async function getAdminRole(email: string): Promise<AdminRole | null> {
    if (!email) return null;
    try {
        const docRef = doc(db, 'admins', email);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data() as AdminRole;
        }
        return null;
    } catch (error) {
        console.error("Error fetching admin role:", error);
        return null;
    }
}

// --- Analytics Backup (Firebase) ---

export async function trackVisit(branchId: string) {
    if (!branchId) return;
    try {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        const ref = doc(db, `branches/${branchId}/analytics_daily/${today}`);
        await setDoc(ref, {
            visits: increment(1),
            date: today,
            lastUpdated: Timestamp.now()
        }, { merge: true });
    } catch (error) {
        console.error("Error evaluating Firebase analytics:", error);
    }
}

export async function getFirebaseAnalytics(branchId: string, days: number = 30) {
    try {
        const today = new Date();
        const pastDate = new Date();
        pastDate.setDate(today.getDate() - days);
        const pastDateStr = pastDate.toISOString().split('T')[0];

        const q = query(
            collection(db, `branches/${branchId}/analytics_daily`),
            orderBy('date', 'desc'), // Latest first
            limit(days)
        );

        const snapshot = await getDocs(q);
        const data = snapshot.docs.map(d => d.data() as { date: string, visits: number }).reverse(); // Sort old to new for chart

        return data.map(d => ({
            date: d.date,
            views: d.visits
        }));
    } catch (error) {
        console.error("Error fetching Firebase analytics:", error);
        return [];
    }
}

export async function getSiteSettings(branchId: string): Promise<SiteSettings | null> {
    try {
        const docRef = doc(db, `branches/${branchId}/settings`, 'site');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data() as SiteSettings;
        }
        return null;
    } catch (error) {
        console.error("Error fetching site settings:", error);
        return null;
    }
}
