'use client';

import { useState, useEffect, useMemo } from 'react';
import { getBranches, batchUpdatePrices, getPriceLogs, revertPriceChange } from '@/lib/data-service';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Branch, PriceChangeLog, MenuCategory, MenuItem } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, History, TrendingUp, TrendingDown, Undo, Lock, Percent, Hash, ChevronDown } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { cn } from '@/lib/utils';

type ValueMode = 'percentage' | 'fixed';
type ScopeMode = 'branch' | 'category' | 'items';

export default function PriceManagementPage() {
    const [branches, setBranches] = useState<Branch[]>([]);
    const [selectedBranch, setSelectedBranch] = useState('');
    const [valueMode, setValueMode] = useState<ValueMode>('percentage');
    const [value, setValue] = useState('');
    const [scopeMode, setScopeMode] = useState<ScopeMode>('branch');
    const [categories, setCategories] = useState<MenuCategory[]>([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [items, setItems] = useState<MenuItem[]>([]);
    const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
    const [itemsLoading, setItemsLoading] = useState(false);
    const [logs, setLogs] = useState<PriceChangeLog[]>([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [authOpen, setAuthOpen] = useState(false);
    const [adminPassword, setAdminPassword] = useState('');
    const [pendingAction, setPendingAction] = useState<'increase' | 'decrease' | null>(null);
    const { toast } = useToast();

    useEffect(() => { loadBranches(); }, []);

    useEffect(() => {
        setSelectedCategory(''); setSelectedItemIds(new Set()); setItems([]);
        if (selectedBranch) { loadCategories(selectedBranch); loadLogs(selectedBranch); }
        else { setCategories([]); setLogs([]); }
    }, [selectedBranch]);

    useEffect(() => {
        setSelectedItemIds(new Set());
        if (selectedBranch && selectedCategory && scopeMode === 'items') loadItems(selectedBranch, selectedCategory);
        else setItems([]);
    }, [selectedCategory, scopeMode, selectedBranch]);

    const loadBranches = async () => {
        const data = await getBranches();
        setBranches(data);
        if (data.length > 0) setSelectedBranch(data[0].id);
    };

    const loadCategories = async (branchId: string) => {
        try {
            const snap = await getDocs(collection(db, `branches/${branchId}/categories`));
            const cats = snap.docs.map(d => ({ ...d.data(), items: [] } as unknown as MenuCategory));
            setCategories(cats.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
        } catch { setCategories([]); }
    };

    // Fix: no orderBy to avoid composite index requirement — sort in memory instead
    const loadItems = async (branchId: string, categoryId: string) => {
        setItemsLoading(true);
        try {
            const q = query(collection(db, `branches/${branchId}/items`), where('category', '==', categoryId));
            const snap = await getDocs(q);
            const loaded = snap.docs.map(d => d.data() as MenuItem);
            setItems(loaded.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
        } catch { setItems([]); }
        finally { setItemsLoading(false); }
    };

    const loadLogs = async (branchId: string) => {
        setLogsLoading(true);
        try { setLogs(await getPriceLogs(branchId)); }
        catch { /* ignore */ }
        finally { setLogsLoading(false); }
    };

    const toggleItem = (id: string) => {
        setSelectedItemIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const scopeLabel = useMemo(() => {
        if (scopeMode === 'branch') return 'كل الفرع';
        if (scopeMode === 'category') return `قسم: ${categories.find(c => c.id === selectedCategory)?.name ?? ''}`;
        return `${selectedItemIds.size} منتج`;
    }, [scopeMode, selectedCategory, categories, selectedItemIds]);

    const handleActionClick = (type: 'increase' | 'decrease') => {
        if (!selectedBranch) { toast({ title: 'خطأ', description: 'اختر الفرع', variant: 'destructive' }); return; }
        if (!value || isNaN(Number(value)) || Number(value) <= 0) { toast({ title: 'خطأ', description: 'أدخل قيمة صحيحة', variant: 'destructive' }); return; }
        if (scopeMode === 'category' && !selectedCategory) { toast({ title: 'خطأ', description: 'اختر القسم', variant: 'destructive' }); return; }
        if (scopeMode === 'items' && selectedItemIds.size === 0) { toast({ title: 'خطأ', description: 'اختر منتجًا واحدًا على الأقل', variant: 'destructive' }); return; }
        setPendingAction(type); setAuthOpen(true); setAdminPassword('');
    };

    const executeUpdate = async () => {
        if (!pendingAction || !adminPassword) { toast({ title: 'خطأ', description: 'كلمة المرور مطلوبة', variant: 'destructive' }); return; }
        setLoading(true); setAuthOpen(false);
        try {
            await batchUpdatePrices(selectedBranch, Number(value), pendingAction, 'Admin', {
                valueMode,
                categoryId: scopeMode === 'category' ? selectedCategory : undefined,
                itemIds: scopeMode === 'items' ? Array.from(selectedItemIds) : undefined,
                scopeLabel,
            });
            toast({ title: 'تم بنجاح', description: `تم ${pendingAction === 'increase' ? 'زيادة' : 'خفض'} الأسعار` });
            setValue(''); loadLogs(selectedBranch);
        } catch (err) {
            toast({ title: 'خطأ', description: 'حدث خطأ أثناء التحديث', variant: 'destructive' });
        } finally { setLoading(false); setPendingAction(null); }
    };

    const handleUndo = async (logId: string) => {
        if (!confirm('هل أنت متأكد من التراجع؟')) return;
        setLoading(true);
        try { await revertPriceChange(selectedBranch, logId); toast({ title: 'تم التراجع' }); loadLogs(selectedBranch); }
        catch { toast({ title: 'خطأ', description: 'فشل التراجع', variant: 'destructive' }); }
        finally { setLoading(false); }
    };

    return (
        <div className="min-h-screen bg-background font-body" dir="rtl">
            <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">

                {/* Header */}
                <div className="flex items-center gap-3">
                    <Link href="/admin">
                        <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/60">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold">إدارة الأسعار</h1>
                        <p className="text-sm text-muted-foreground">تعديل الأسعار بالجملة — نسبة مئوية أو قيمة ثابتة</p>
                    </div>
                </div>

                {/* Branch selector */}
                <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">الفرع</p>
                    <div className="flex flex-wrap gap-2">
                        {branches.map(b => (
                            <button
                                key={b.id}
                                onClick={() => setSelectedBranch(b.id)}
                                className={cn(
                                    'px-4 py-2 rounded-full text-sm font-medium border transition-all',
                                    selectedBranch === b.id
                                        ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                                        : 'bg-muted/30 text-muted-foreground border-border/50 hover:bg-muted/60'
                                )}
                            >
                                {b.name}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

                    {/* ─── Left: Value + Action ─── */}
                    <Card className="border-border/60">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">قيمة التعديل</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5">

                            {/* Mode toggle */}
                            <div className="flex rounded-xl overflow-hidden border border-border/60 p-1 gap-1 bg-muted/20">
                                {(['percentage', 'fixed'] as ValueMode[]).map(m => (
                                    <button
                                        key={m}
                                        onClick={() => setValueMode(m)}
                                        className={cn(
                                            'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all',
                                            valueMode === m
                                                ? 'bg-primary text-primary-foreground shadow'
                                                : 'text-muted-foreground hover:bg-muted/40'
                                        )}
                                    >
                                        {m === 'percentage' ? <><Percent className="w-4 h-4" /> نسبة مئوية</> : <><Hash className="w-4 h-4" /> قيمة ثابتة</>}
                                    </button>
                                ))}
                            </div>

                            {/* Value input */}
                            <div className="relative">
                                <Input
                                    type="number"
                                    min="0"
                                    placeholder={valueMode === 'percentage' ? 'مثلاً: 10' : 'مثلاً: 5'}
                                    value={value}
                                    onChange={e => setValue(e.target.value)}
                                    className="h-12 text-lg font-bold pl-14 text-right bg-muted/20 border-border/50"
                                />
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-sm">
                                    {valueMode === 'percentage' ? '%' : 'ج'}
                                </span>
                            </div>

                            {/* Action buttons */}
                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    onClick={() => handleActionClick('increase')}
                                    disabled={loading}
                                    className="h-12 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                                >
                                    {loading && pendingAction === 'increase' ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
                                    زيادة
                                </Button>
                                <Button
                                    onClick={() => handleActionClick('decrease')}
                                    disabled={loading}
                                    className="h-12 rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white gap-2"
                                >
                                    {loading && pendingAction === 'decrease' ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingDown className="h-4 w-4" />}
                                    خفض
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* ─── Right: Scope ─── */}
                    <Card className="border-border/60">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">نطاق التطبيق</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">

                            {/* Scope mode pills */}
                            <div className="flex rounded-xl overflow-hidden border border-border/60 p-1 gap-1 bg-muted/20">
                                {([
                                    { key: 'branch', label: 'كل الفرع' },
                                    { key: 'category', label: 'قسم' },
                                    { key: 'items', label: 'منتجات' },
                                ] as { key: ScopeMode; label: string }[]).map(({ key, label }) => (
                                    <button
                                        key={key}
                                        onClick={() => setScopeMode(key)}
                                        className={cn(
                                            'flex-1 py-2 rounded-lg text-sm font-medium transition-all',
                                            scopeMode === key
                                                ? 'bg-primary text-primary-foreground shadow'
                                                : 'text-muted-foreground hover:bg-muted/40'
                                        )}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>

                            {/* Category picker */}
                            {(scopeMode === 'category' || scopeMode === 'items') && (
                                <div className="space-y-2">
                                    <p className="text-xs font-medium text-muted-foreground">اختر القسم</p>
                                    <div className="flex flex-wrap gap-2">
                                        {categories.map(cat => (
                                            <button
                                                key={cat.id}
                                                onClick={() => setSelectedCategory(cat.id)}
                                                className={cn(
                                                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-all',
                                                    selectedCategory === cat.id
                                                        ? 'bg-primary/15 text-primary border-primary/40'
                                                        : 'bg-muted/20 text-muted-foreground border-border/40 hover:bg-muted/50'
                                                )}
                                            >
                                                {cat.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Items multi-select */}
                            {scopeMode === 'items' && selectedCategory && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-medium text-muted-foreground">اختر المنتجات</p>
                                        {items.length > 0 && (
                                            <button
                                                onClick={() => setSelectedItemIds(
                                                    selectedItemIds.size === items.length ? new Set() : new Set(items.map(i => i.id))
                                                )}
                                                className="text-xs text-primary hover:underline"
                                            >
                                                {selectedItemIds.size === items.length ? 'إلغاء الكل' : 'تحديد الكل'}
                                            </button>
                                        )}
                                    </div>

                                    {itemsLoading ? (
                                        <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                                    ) : items.length === 0 ? (
                                        <p className="text-xs text-center text-muted-foreground py-6 border rounded-xl border-dashed">لا توجد منتجات في هذا القسم</p>
                                    ) : (
                                        <div className="flex flex-wrap gap-2 max-h-52 overflow-y-auto pr-1">
                                            {items.map(item => {
                                                const selected = selectedItemIds.has(item.id);
                                                return (
                                                    <button
                                                        key={item.id}
                                                        onClick={() => toggleItem(item.id)}
                                                        className={cn(
                                                            'px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-1.5',
                                                            selected
                                                                ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/20'
                                                                : 'bg-muted/20 text-muted-foreground border-border/40 hover:bg-muted/50 hover:border-border'
                                                        )}
                                                    >
                                                        {selected && <span className="text-[10px]">✓</span>}
                                                        {item.name}
                                                        <span className="opacity-60 font-mono">{item.prices?.[0]?.price ?? ''}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {selectedItemIds.size > 0 && (
                                        <p className="text-xs text-primary font-semibold">{selectedItemIds.size} منتج محدد</p>
                                    )}
                                </div>
                            )}

                            {scopeMode === 'branch' && (
                                <p className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3 text-center">
                                    سيتم تطبيق التغيير على جميع منتجات الفرع
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* ─── History ─── */}
                <Card className="border-border/60">
                    <CardHeader className="flex flex-row items-center justify-between pb-3">
                        <CardTitle className="text-base">سجل التغييرات</CardTitle>
                        <History className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        {logsLoading ? (
                            <div className="flex justify-center py-10"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
                        ) : logs.length === 0 ? (
                            <p className="text-center text-sm text-muted-foreground py-10">لا توجد سجلات لهذا الفرع</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="text-right">التاريخ</TableHead>
                                            <TableHead className="text-right">العملية</TableHead>
                                            <TableHead className="text-right">القيمة</TableHead>
                                            <TableHead className="text-right">النطاق</TableHead>
                                            <TableHead className="text-right">أصناف</TableHead>
                                            <TableHead />
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {logs.map(log => (
                                            <TableRow key={log.id}>
                                                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                                    {log.timestamp?.seconds ? new Date(log.timestamp.seconds * 1000).toLocaleDateString('ar-EG') : 'الآن'}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={cn('text-xs font-bold',
                                                        log.type === 'increase'
                                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800'
                                                            : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800'
                                                    )}>
                                                        {log.type === 'increase' ? '↑ زيادة' : '↓ خفض'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="font-mono font-bold">
                                                    {log.valueMode === 'fixed' ? `${log.fixedAmount} ج` : `${log.percentage}%`}
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground max-w-[130px] truncate">
                                                    {log.scopeLabel ?? 'كل الفرع'}
                                                </TableCell>
                                                <TableCell className="text-center text-sm">{log.affectedItemsCount}</TableCell>
                                                <TableCell>
                                                    <Button variant="ghost" size="sm" onClick={() => handleUndo(log.id)} disabled={loading}
                                                        className="text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/20 h-7 px-2 text-xs gap-1">
                                                        <Undo className="h-3 w-3" /> تراجع
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Auth Modal */}
            <Dialog open={authOpen} onOpenChange={setAuthOpen}>
                <DialogContent className="sm:max-w-sm" dir="rtl">
                    <DialogHeader>
                        <DialogTitle>تأكيد العملية</DialogTitle>
                        <DialogDescription className="text-right leading-relaxed">
                            {pendingAction === 'increase' ? '↑ زيادة' : '↓ خفض'} بمقدار{' '}
                            <strong>{value}{valueMode === 'percentage' ? '%' : ' جنيه'}</strong> على <strong>{scopeLabel}</strong>.
                            <br />أدخل كلمة مرور المسؤول للمتابعة.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center gap-2 border rounded-lg p-3 bg-muted/30">
                        <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                        <Input type="password" placeholder="كلمة المرور" value={adminPassword}
                            onChange={e => setAdminPassword(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && executeUpdate()}
                            className="border-0 bg-transparent focus-visible:ring-0 h-8 p-0 text-right" />
                    </div>
                    <DialogFooter className="gap-2 flex-row-reverse">
                        <Button variant="outline" onClick={() => setAuthOpen(false)}>إلغاء</Button>
                        <Button onClick={executeUpdate} disabled={loading}
                            className={cn('flex-1', pendingAction === 'increase' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white')}>
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'تأكيد وتنفيذ'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
