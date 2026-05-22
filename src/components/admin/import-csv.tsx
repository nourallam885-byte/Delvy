'use client';

import { useState } from 'react';
import Papa from 'papaparse';
import { bulkSaveMenuData } from '@/lib/data-service';
import type { CsvRow, MenuCategory, MenuItem } from '@/types';
import { UploadCloud, Loader2, Download, FileSpreadsheet } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription
} from '@/components/ui/card';

interface ImportCsvProps {
    branchId: string;
    categories: MenuCategory[];
    onImportSuccess: () => void;
}

export function ImportCsv({ branchId, categories, onImportSuccess }: ImportCsvProps) {
    const [isImporting, setIsImporting] = useState(false);
    const [importText, setImportText] = useState('');
    const { toast } = useToast();

    // Export State
    const [includeImages, setIncludeImages] = useState(true);
    const [includePrices, setIncludePrices] = useState(true);

    const handleImport = () => {
        if (!importText) {
            toast({ variant: "destructive", title: "خطأ", description: "الرجاء لصق البيانات أولاً." });
            return;
        }
        setIsImporting(true);
        Papa.parse(importText, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const data = results.data as CsvRow[];
                // Validate headers/content
                if (!data.length || !data[0].Category || !data[0].ItemName || !data[0].Price || !data[0].PriceLabel) {
                    toast({ variant: "destructive", title: "خطأ في صيغة البيانات", description: "البيانات لا تحتوي على الأعمدة المطلوبة أو فارغة. يرجى مراجعة الصيغة." });
                    setIsImporting(false);
                    return;
                }
                try {
                    await bulkSaveMenuData(branchId, data, categories);
                    toast({ title: "نجاح", description: "تم استيراد بيانات المنيو بنجاح." });
                    onImportSuccess();
                } catch (error) {
                    console.error(error);
                    toast({ variant: "destructive", title: "خطأ", description: "فشل استيراد البيانات." });
                } finally {
                    setIsImporting(false);
                    setImportText('');
                }
            },
            error: (error: Error) => {
                console.error("CSV parsing error:", error);
                toast({ variant: "destructive", title: "خطأ", description: "فشل تحليل البيانات. تأكد من أن الصيغة صحيحة." });
                setIsImporting(false);
            }
        });
    };

    const handleExport = () => {
        try {
            const rows: any[] = [];

            categories.forEach(cat => {
                if (cat.items.length === 0) {
                    // Optionally export empty categories? For now, skipping.
                    // Or we could enable it if needed.
                } else {
                    cat.items.forEach(item => {
                        // If includePrices is true, generate a row for each price/size
                        if (includePrices && item.prices && item.prices.length > 0) {
                            item.prices.forEach(price => {
                                rows.push({
                                    Category: cat.name,
                                    ItemName: item.name,
                                    Price: price.price,
                                    PriceLabel: price.label,
                                    Description: item.description || '',
                                    ImageURL: includeImages ? (item.image || '') : ''
                                });
                            });
                        } else {
                            // If prices excluded OR no prices exist, just one row per item
                            rows.push({
                                Category: cat.name,
                                ItemName: item.name,
                                Price: '', // Empty or 0
                                PriceLabel: '',
                                Description: item.description || '',
                                ImageURL: includeImages ? (item.image || '') : ''
                            });
                        }
                    });
                }
            });

            if (rows.length === 0) {
                toast({ variant: "destructive", title: "تنبيه", description: "لا توجد بيانات لتصديرها." });
                return;
            }

            // Generate CSV
            const csv = Papa.unparse(rows);

            // Create Blob and Download
            // Add BOM for Excel to recognize UTF-8
            const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `menu_export_${branchId}_${new Date().toISOString().slice(0, 10)}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            toast({ title: "تم التصدير", description: "تم تحميل ملف الـ CSV بنجاح." });

        } catch (error) {
            console.error("Export error:", error);
            toast({ variant: "destructive", title: "خطأ", description: "فشل تصدير البيانات." });
        }
    };

    return (
        <Card className="border-0 shadow-none">
            <CardHeader className="p-0 pb-4">
                <CardTitle className="text-xl flex items-center gap-2">
                    <FileSpreadsheet className="w-6 h-6 text-primary" />
                    إدارة بيانات المنيو (CSV)
                </CardTitle>
                <CardDescription>
                    استيراد أو تصدير بيانات قائمة الطعام بسهولة للنسخ الاحتياطي أو التعديل السريع.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <Tabs defaultValue="import" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-6">
                        <TabsTrigger value="import">استيراد (Import)</TabsTrigger>
                        <TabsTrigger value="export">تصدير (Export)</TabsTrigger>
                    </TabsList>

                    {/* Import Tab */}
                    <TabsContent value="import" className="space-y-6">
                        <div className="space-y-4 p-4 border rounded-xl bg-muted/30">
                            <h4 className="font-semibold flex items-center gap-2">
                                <span className="bg-primary/10 text-primary w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
                                تعليمات الصيغة المطلوبة
                            </h4>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                قم بلصق البيانات في المربع أدناه. السطر الأول يجب أن يكون رأس الأعمدة بهذا الترتيب بالضبط:
                            </p>
                            <code className="block text-xs sm:text-sm p-3 bg-card border rounded-lg font-mono text-left overflow-x-auto" dir="ltr">
                                Category,ItemName,Price,PriceLabel,Description,ImageURL
                            </code>
                            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 pt-2 marker:text-primary">
                                <li>للأصناف متعددة الأحجام: قم بعمل سطر جديد لكل حجم بنفس اسم الصنف.</li>
                                <li>الأقسام الجديدة سيتم إنشاؤها تلقائيًا إذا لم تكن موجودة.</li>
                                <li>يمكنك ترك أعمدة الوصف والصورة فارغة.</li>
                            </ul>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="import-textarea">لصق بيانات الـ CSV</Label>
                            <Textarea
                                id="import-textarea"
                                className="min-h-[200px] font-mono text-left text-sm"
                                dir="ltr"
                                placeholder={`Category,ItemName,Price,PriceLabel,Description,ImageURL\nPizza,Super Supreme,100,Large,Delicious pizza,...\nPizza,Super Supreme,75,Medium,,...`}
                                value={importText}
                                onChange={(e) => setImportText(e.target.value)}
                                disabled={isImporting}
                            />
                        </div>

                        <Button onClick={handleImport} disabled={isImporting || !importText} className="w-full h-11 font-bold">
                            {isImporting ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <UploadCloud className="ml-2 h-5 w-5" />}
                            بدء الاستيراد
                        </Button>
                    </TabsContent>

                    {/* Export Tab */}
                    <TabsContent value="export" className="space-y-6">
                        <div className="p-6 border rounded-xl bg-card space-y-6">
                            <div className="flex items-start gap-4">
                                <div className="p-3 bg-primary/10 rounded-full">
                                    <Download className="w-6 h-6 text-primary" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-bold text-lg">تصدير بيانات الفرع الحالي</h3>
                                    <p className="text-muted-foreground text-sm">
                                        قم بتحميل ملف CSV يحتوي على جميع الأصناف والتصنيفات في هذا الفرع.
                                        يمكنك استخدام هذا الملف للنسخ الاحتياطي أو للاستيراد في فرع آخر.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t">
                                <Label>خيارات التصدير</Label>
                                <div className="grid gap-3">
                                    <div className="flex items-center space-x-2 rtl:space-x-reverse p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => setIncludeImages(!includeImages)}>
                                        <Checkbox id="include-images" checked={includeImages} onCheckedChange={(c) => setIncludeImages(!!c)} />
                                        <label htmlFor="include-images" className="text-sm font-medium leading-none cursor-pointer flex-1">
                                            تضمين روابط الصور (Images)
                                        </label>
                                    </div>

                                    <div className="flex items-center space-x-2 rtl:space-x-reverse p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => setIncludePrices(!includePrices)}>
                                        <Checkbox id="include-prices" checked={includePrices} onCheckedChange={(c) => setIncludePrices(!!c)} />
                                        <label htmlFor="include-prices" className="text-sm font-medium leading-none cursor-pointer flex-1">
                                            تضمين الأسعار والأحجام (Prices & Labels)
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <Button onClick={handleExport} className="w-full h-12 text-lg font-bold gap-2">
                                <Download className="w-5 h-5" />
                                تحميل ملف الـ CSV
                            </Button>
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
