'use client';

import { useState } from 'react';
import { UnifiedItem, MoodConfig, Branch } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, Loader2, Save, Smile, Filter, Info } from 'lucide-react';
import { MOODS } from '@/lib/mood-constants';
import Image from 'next/image';
import { updateGlobalItemMoods, saveMoodSettings } from '@/lib/data-service';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

interface MoodAdminClientProps {
    initialSettings: MoodConfig;
    branches: Branch[];
    initialItems: UnifiedItem[];
}

export function MoodAdminClient({ initialSettings, branches, initialItems }: MoodAdminClientProps) {
    const [settings, setSettings] = useState<MoodConfig>(initialSettings);
    const [items, setItems] = useState<UnifiedItem[]>(initialItems);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSavingSettings, setIsSavingSettings] = useState(false);
    const [selectedItem, setSelectedItem] = useState<UnifiedItem | null>(null);
    const [isUpdatingItem, setIsUpdatingItem] = useState(false);
    const { toast } = useToast();

    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const handleSaveSettings = async () => {
        setIsSavingSettings(true);
        try {
            await saveMoodSettings(settings);
            toast({ title: "تم الحفظ", description: "تم تحديث إعدادات المود بنجاح." });
        } catch (error) {
            toast({ title: "خطأ", description: "فشل حفظ الإعدادات.", variant: "destructive" });
        } finally {
            setIsSavingSettings(false);
        }
    };

    const handleToggleBranch = (branchId: string) => {
        setSettings(prev => {
            const isEnabled = prev.enabledBranches.includes(branchId);
            return {
                ...prev,
                enabledBranches: isEnabled
                    ? prev.enabledBranches.filter(id => id !== branchId)
                    : [...prev.enabledBranches, branchId]
            };
        });
    };

    const handleUpdateItemMoods = async (moods: string[]) => {
        if (!selectedItem) return;
        setIsUpdatingItem(true);
        try {
            // Optimistic update
            const updatedItems = items.map(i => i.key === selectedItem.key ? { ...i, moods } : i);
            setItems(updatedItems);

            await updateGlobalItemMoods(selectedItem.name, moods);
            toast({ title: "تم التحديث", description: `تم تحديث المود للصنف ${selectedItem.name} في جميع الفروع.` });
            setSelectedItem(null);
        } catch (error) {
            toast({ title: "خطأ", description: "فشل تحديث بيانات الصنف.", variant: "destructive" });
        } finally {
            setIsUpdatingItem(false);
        }
    };

    return (
        <div className="space-y-8" dir="rtl">

            {/* Settings Section */}
            <Card className="border-0 shadow-sm bg-card/50 backdrop-blur-sm">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-primary/10">
                            <Filter className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <CardTitle>الإعدادات العامة</CardTitle>
                            <CardDescription>تفعيل أو تعطيل خاصية "مودك إيه" بشكل عام أو لفروع محددة.</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between p-4 border rounded-xl bg-background/50">
                        <div className="space-y-0.5">
                            <span className="font-bold">التفعيل العام للخاصية</span>
                            <p className="text-sm text-muted-foreground mr-1">إيقاف هذا الزر سيخفي الخاصية من جميع الفروع.</p>
                        </div>
                        <Switch
                            checked={settings.isEnabledGlobal}
                            onCheckedChange={(checked) => setSettings(prev => ({ ...prev, isEnabledGlobal: checked }))}
                            className="scale-125 ml-2"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {branches.map(branch => (
                            <div key={branch.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                                <span className="font-medium mr-2">{branch.name}</span>
                                <Switch
                                    checked={settings.enabledBranches.includes(branch.id)}
                                    onCheckedChange={() => handleToggleBranch(branch.id)}
                                    disabled={!settings.isEnabledGlobal}
                                />
                            </div>
                        ))}
                    </div>

                    <Button onClick={handleSaveSettings} disabled={isSavingSettings} className="w-full md:w-auto min-w-[150px]">
                        {isSavingSettings ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
                        حفظ الإعدادات
                    </Button>
                </CardContent>
            </Card>

            {/* Items Section */}
            <div className="space-y-4">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Smile className="w-6 h-6 text-primary" />
                        <h2 className="text-2xl font-bold">الأصناف الموحدة</h2>
                    </div>

                    <div className="relative w-full md:w-80">
                        <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="ابحث عن صنف لربطه بمود..."
                            className="pr-9"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                {filteredItems.length === 0 ? (
                    <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed">
                        <Info className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                        <p className="text-muted-foreground">لا توجد أصناف تطابق بحثك.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-2 md:gap-4 lg:grid-cols-5 xl:grid-cols-6">
                        {filteredItems.map(item => (
                            <Card
                                key={item.key}
                                className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all group relative overflow-hidden border-0 bg-card shadow-sm"
                                onClick={() => setSelectedItem(item)}
                            >
                                <div className="aspect-video relative bg-muted group-hover:scale-105 transition-transform duration-500">
                                    <Image src={item.image} alt={item.name} fill className="object-cover" />
                                    <div className="absolute top-2 left-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded-full backdrop-blur-sm">
                                        {item.branchCount} فروع
                                    </div>
                                </div>
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                                    <span className="text-white font-bold text-sm bg-black/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">تعديل</span>
                                </div>
                                <CardContent className="p-2 sm:p-4 relative bg-card h-full">
                                    <h3 className="font-bold text-[10px] sm:text-xs md:text-sm mb-1 leading-tight min-h-[2.5em] flex items-start justify-start text-right">{item.name}</h3>
                                    <p className="hidden sm:block text-[10px] sm:text-xs text-muted-foreground mb-2 sm:mb-3 line-clamp-2 h-6 sm:h-8">{item.description}</p>
                                    <div className="flex flex-wrap gap-1.5 min-h-[1.5rem]">
                                        {item.moods.length > 0 ? (
                                            item.moods.map(moodId => {
                                                const mood = MOODS.find(m => m.id === moodId);
                                                if (!mood) return null;
                                                const Icon = mood.icon;
                                                return (
                                                    <Badge key={moodId} variant="secondary" className="text-[10px] px-1.5 py-0.5 h-6 gap-1 bg-secondary/50 hover:bg-secondary">
                                                        <Icon className="w-3 h-3" />
                                                        {mood.label}
                                                    </Badge>
                                                )
                                            })
                                        ) : (
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground/50">
                                                <Info className="w-3 h-3" />
                                                <span>لم يتم تحديد مود</span>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Edit Modal */}
            <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
                <DialogContent className="max-w-3xl" dir="rtl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl">
                            تعديل المود: <span className="text-primary">{selectedItem?.name}</span>
                        </DialogTitle>
                    </DialogHeader>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 py-4">
                        {MOODS.map(mood => {
                            const isSelected = selectedItem?.moods.includes(mood.id);
                            const Icon = mood.icon;
                            return (
                                <div
                                    key={mood.id}
                                    className={cn(
                                        "cursor-pointer flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 relative overflow-hidden",
                                        isSelected
                                            ? "border-primary bg-primary/5 text-primary"
                                            : "border-transparent bg-muted/50 hover:bg-muted hover:scale-[1.02]"
                                    )}
                                    onClick={() => {
                                        if (!selectedItem) return;
                                        const newMoods = isSelected
                                            ? selectedItem.moods.filter(m => m !== mood.id)
                                            : [...selectedItem.moods, mood.id];
                                        setSelectedItem({ ...selectedItem, moods: newMoods });
                                    }}
                                >
                                    <Icon className={cn("w-8 h-8", isSelected ? "animate-pulse" : "text-muted-foreground")} />
                                    <span className={cn("font-bold text-sm text-center", isSelected ? "text-foreground" : "text-muted-foreground")}>{mood.label}</span>
                                    {isSelected && (
                                        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary" />
                                    )}
                                </div>
                            )
                        })}
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setSelectedItem(null)}>إلغاء</Button>
                        <Button onClick={() => selectedItem && handleUpdateItemMoods(selectedItem.moods)} disabled={isUpdatingItem} className="min-w-[140px]">
                            {isUpdatingItem ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
                            حفظ وتطبيق
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
