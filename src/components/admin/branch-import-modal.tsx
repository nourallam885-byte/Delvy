'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowRight, ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getBranches, getMenuData, importFromBranch } from '@/lib/data-service';
import type { Branch, MenuCategory, MenuItem } from '@/types';

interface BranchImportModalProps {
    currentBranchId: string;
    currentCategories: MenuCategory[];
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onImportSuccess: () => void;
}

type Step = 'select-branch' | 'select-items' | 'resolve-conflicts';

export function BranchImportModal({
    currentBranchId,
    currentCategories,
    isOpen,
    onOpenChange,
    onImportSuccess
}: BranchImportModalProps) {
    const { toast } = useToast();
    const [step, setStep] = useState<Step>('select-branch');
    const [isLoading, setIsLoading] = useState(false);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [selectedBranchId, setSelectedBranchId] = useState<string>('');

    // Data from selected branch
    const [sourceCategories, setSourceCategories] = useState<MenuCategory[]>([]);

    // Selection state
    const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set()); // Set of item IDs
    const [selectedCategoryIds, setSelectedCategoryIds] = useState<Set<string>>(new Set()); // For convenience, tracking fully selected cats

    // Conflict state
    const [missingCategories, setMissingCategories] = useState<{ id: string; name: string }[]>([]);
    const [categoryMapping, setCategoryMapping] = useState<Record<string, string>>({}); // sourceCatId -> targetCatId or 'NEW'
    const [newCategoryNames, setNewCategoryNames] = useState<Record<string, string>>({}); // sourceCatId -> customName

    useEffect(() => {
        if (isOpen) {
            loadBranches();
            // Reset state on open
            setStep('select-branch');
            setSelectedBranchId('');
            setSourceCategories([]);
            setSelectedItems(new Set());
            setCategoryMapping({});
        }
    }, [isOpen]);

    const loadBranches = async () => {
        setIsLoading(true);
        try {
            const allBranches = await getBranches();
            setBranches(allBranches.filter(b => b.id !== currentBranchId));
        } catch (error) {
            toast({ variant: "destructive", title: "خطأ", description: "فشل تحميل الفروع." });
        } finally {
            setIsLoading(false);
        }
    };

    const loadBranchData = async (branchId: string) => {
        setIsLoading(true);
        try {
            const { categories } = await getMenuData(branchId);
            setSourceCategories(categories);
        } catch (error) {
            toast({ variant: "destructive", title: "خطأ", description: "فشل تحميل بيانات الفرع." });
        } finally {
            setIsLoading(false);
        }
    };

    const handleBranchSelect = (branchId: string) => {
        setSelectedBranchId(branchId);
        loadBranchData(branchId);
        setStep('select-items');
    };

    // --- Selection Logic ---

    const toggleItem = (itemId: string, categoryId: string) => {
        const newSelected = new Set(selectedItems);
        if (newSelected.has(itemId)) {
            newSelected.delete(itemId);
        } else {
            newSelected.add(itemId);
        }
        setSelectedItems(newSelected);
        updateCategorySelection(newSelected, categoryId);
    };

    const toggleCategory = (categoryId: string, items: MenuItem[]) => {
        const newSelected = new Set(selectedItems);
        const allSelected = items.every(i => newSelected.has(i.id));

        if (allSelected) {
            // Deselect all
            items.forEach(i => newSelected.delete(i.id));
        } else {
            // Select all
            items.forEach(i => newSelected.add(i.id));
        }
        setSelectedItems(newSelected);
    };

    // Helper to check if category is fully selected, partially, or none
    const getCategoryStatus = (items: MenuItem[]) => {
        if (items.length === 0) return 'none';
        const count = items.filter(i => selectedItems.has(i.id)).length;
        if (count === 0) return 'none';
        if (count === items.length) return 'all';
        return 'partial';
    };

    const updateCategorySelection = (itemsSet: Set<string>, categoryId: string) => {
        // Logic to keep track of fully selected categories if needed, 
        // but we dynamically calculate it above.
    };

    const selectAll = () => {
        const allItemIds = sourceCategories.flatMap(c => c.items.map(i => i.id));
        setSelectedItems(new Set(allItemIds));
    };

    const deselectAll = () => {
        setSelectedItems(new Set());
    };


    // --- Step Navigation & Conflict Check ---

    const handleNextToConflicts = () => {
        if (selectedItems.size === 0) {
            toast({ variant: "destructive", title: "تنبيه", description: "يرجى اختيار عنصر واحد على الأقل." });
            return;
        }

        // Identify which source categories are involved in the selection
        const involvedSourceCategoryIds = new Set<string>();
        sourceCategories.forEach(cat => {
            if (cat.items.some(i => selectedItems.has(i.id))) {
                involvedSourceCategoryIds.add(cat.id);
            }
        });

        // Check which of these categories exist in current branch (by name)
        const missing: { id: string; name: string }[] = [];
        const initialMapping: Record<string, string> = {};

        involvedSourceCategoryIds.forEach(sourceCatId => {
            const sourceCat = sourceCategories.find(c => c.id === sourceCatId);
            if (!sourceCat) return;

            // Simple name match
            const matchingCurrentCat = currentCategories.find(c => c.name.trim() === sourceCat.name.trim());

            if (matchingCurrentCat) {
                // Auto map
                initialMapping[sourceCatId] = matchingCurrentCat.id;
            } else {
                // Missing
                missing.push({ id: sourceCat.id, name: sourceCat.name });
                initialMapping[sourceCatId] = 'NEW'; // Default to creating new
            }
        });

        setMissingCategories(missing);
        setCategoryMapping(initialMapping);

        // Initialize new category names with source names
        const initialNewNames: Record<string, string> = {};
        missing.forEach(m => {
            initialNewNames[m.id] = m.name;
        });
        setNewCategoryNames(initialNewNames);

        setStep('resolve-conflicts');
    };

    const handleImport = async () => {
        setIsLoading(true);
        try {
            // Prepare payload
            const selectedItemsList: MenuItem[] = [];
            sourceCategories.forEach(cat => {
                cat.items.forEach(item => {
                    if (selectedItems.has(item.id)) {
                        selectedItemsList.push(item);
                    }
                });
            });

            // We need to pass the source category ID for each item so backend knows how to map it
            // The item object already has `category` property which is the source category ID.

            // The item object already has `category` property which is the source category ID.

            await importFromBranch(currentBranchId, selectedItemsList, categoryMapping, sourceCategories, newCategoryNames);

            toast({ title: "نجاح", description: "تم استيراد البيانات بنجاح." });
            onImportSuccess();
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast({ variant: "destructive", title: "خطأ", description: "فشل الاستيراد." });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0">
                <DialogHeader className="p-6 pb-4 border-b">
                    <DialogTitle>استيراد من فرع آخر</DialogTitle>
                    <DialogDescription>
                        {step === 'select-branch' && "اختر الفرع الذي تريد استيراد البيانات منه"}
                        {step === 'select-items' && "حدد التصنيفات والأصناف التي تريد استيرادها"}
                        {step === 'resolve-conflicts' && "مراجعة وتأكيد التصنيفات المفقودة"}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden p-6">
                    {step === 'select-branch' && (
                        <div className="flex flex-col gap-4">
                            {isLoading ? (
                                <div className="flex justify-center py-8"><Loader2 className="animate-spin h-8 w-8 text-muted-foreground" /></div>
                            ) : branches.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">لا توجد فروع أخرى للاستيراد منها.</div>
                            ) : (
                                <div className="grid gap-4">
                                    <Label>اختر الفرع:</Label>
                                    <Select value={selectedBranchId} onValueChange={handleBranchSelect}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="اختر فرع..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {branches.map(b => (
                                                <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                    )}

                    {step === 'select-items' && (
                        <div className="flex flex-col h-full gap-4">
                            <div className="flex justify-between items-center bg-muted/30 p-2 rounded-lg">
                                <div className="text-sm font-medium">تم تحديد: {selectedItems.size} صنف</div>
                                <div className="flex gap-2">
                                    <Button variant="ghost" size="sm" onClick={selectAll}>تحديد الكل</Button>
                                    <Button variant="ghost" size="sm" onClick={deselectAll}>إلغاء التحديد</Button>
                                </div>
                            </div>

                            <ScrollArea className="flex-1 pr-4 -mr-4 border rounded-md p-2">
                                {isLoading ? (
                                    <div className="flex justify-center py-8"><Loader2 className="animate-spin h-8 w-8" /></div>
                                ) : (
                                    <Accordion type="multiple" className="w-full">
                                        {sourceCategories.map(category => {
                                            const status = getCategoryStatus(category.items);
                                            return (
                                                <AccordionItem key={category.id} value={category.id} className="border-b last:border-0">
                                                    <div className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded-lg">
                                                        <Checkbox
                                                            checked={status === 'all'}
                                                            ref={ref => {
                                                                if (ref && status === 'partial') {
                                                                    (ref as any).indeterminate = true;
                                                                }
                                                            }}
                                                            onCheckedChange={() => toggleCategory(category.id, category.items)}
                                                        />
                                                        <AccordionTrigger className="flex-1 py-0 hover:no-underline text-lg">
                                                            <span className="flex-1 text-right">{category.name}</span>
                                                            <Badge variant="outline" className="ml-2">{category.items.length}</Badge>
                                                        </AccordionTrigger>
                                                    </div>
                                                    <AccordionContent className="pr-8 pl-2">
                                                        <div className="grid gap-2 mt-2">
                                                            {category.items.map(item => (
                                                                <div key={item.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/30 border">
                                                                    <Checkbox
                                                                        checked={selectedItems.has(item.id)}
                                                                        onCheckedChange={() => toggleItem(item.id, category.id)}
                                                                    />
                                                                    <div className="flex flex-col">
                                                                        <span className="font-medium">{item.name}</span>
                                                                        <span className="text-xs text-muted-foreground">
                                                                            {item.prices.map(p => `${p.label}: ${p.price}`).join(', ')}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </AccordionContent>
                                                </AccordionItem>
                                            );
                                        })}
                                    </Accordion>
                                )}
                            </ScrollArea>
                        </div>
                    )}

                    {step === 'resolve-conflicts' && (
                        <div className="flex flex-col h-full gap-4">
                            {missingCategories.length > 0 ? (
                                <>
                                    <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg flex items-start gap-3 text-amber-800 dark:text-amber-200">
                                        <AlertTriangle className="h-5 w-5 mt-0.5" />
                                        <div className="text-sm">
                                            <p className="font-bold">تصنيفات مفقودة</p>
                                            <p>بعض التصنيفات المحددة غير موجودة في هذا الفرع. اختر كيفية التعامل معها:</p>
                                        </div>
                                    </div>
                                    <ScrollArea className="flex-1">
                                        <div className="grid gap-4 py-2">
                                            {missingCategories.map(cat => (
                                                <div key={cat.id} className="border rounded-lg p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                                                    <div>
                                                        <div className="text-sm text-muted-foreground mb-1">تصنيف المصدر:</div>
                                                        <div className="font-bold text-lg">{cat.name}</div>
                                                    </div>
                                                    <div className="flex-1 w-full md:w-1/2 space-y-2">
                                                        <Label className="mb-2 block">الإجراء:</Label>
                                                        <Select
                                                            value={categoryMapping[cat.id]}
                                                            onValueChange={(val) => setCategoryMapping(prev => ({ ...prev, [cat.id]: val }))}
                                                        >
                                                            <SelectTrigger>
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="NEW">✨ إنشاء تصنيف جديد</SelectItem>
                                                                {currentCategories.map(c => (
                                                                    <SelectItem key={c.id} value={c.id}>دمج مع: {c.name}</SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>

                                                        {categoryMapping[cat.id] === 'NEW' && (
                                                            <div className="mt-2">
                                                                <Label className="text-xs text-muted-foreground mb-1 block">اسم التصنيف الجديد:</Label>
                                                                <Input
                                                                    value={newCategoryNames[cat.id] || ''}
                                                                    onChange={(e) => setNewCategoryNames(prev => ({ ...prev, [cat.id]: e.target.value }))}
                                                                    placeholder="اسم التصنيف"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </ScrollArea>
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-center p-8">
                                    <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
                                    <h3 className="text-xl font-bold mb-2">كل شيء جاهز!</h3>
                                    <p className="text-muted-foreground">جميع التصنيفات متطابقة. يمكنك البدء في الاستيراد الأن.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <DialogFooter className="p-6 pt-2 border-t flex-row gap-2 sm:justify-between items-center bg-muted/10 h-20">
                    <Button variant="ghost" onClick={() => {
                        if (step === 'select-items') setStep('select-branch');
                        else if (step === 'resolve-conflicts') setStep('select-items');
                        else onOpenChange(false);
                    }} disabled={isLoading}>
                        {step === 'select-branch' ? 'إلغاء' : <><ArrowRight className="ml-2 h-4 w-4" /> عودة</>}
                    </Button>

                    {step === 'select-branch' && (
                        null // Handled by selection
                    )}

                    {step === 'select-items' && (
                        <div className="flex-1 flex justify-end">
                            <Button onClick={handleNextToConflicts} disabled={selectedItems.size === 0}>
                                متابعة <ArrowLeft className="mr-2 h-4 w-4" />
                            </Button>
                        </div>
                    )}

                    {step === 'resolve-conflicts' && (
                        <div className="flex-1 flex justify-end">
                            <Button onClick={handleImport} disabled={isLoading}>
                                {isLoading ? <Loader2 className="animate-spin mr-2" /> : null}
                                تأكيد واستيراد
                            </Button>
                        </div>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
