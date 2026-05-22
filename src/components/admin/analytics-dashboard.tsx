'use client';

import { useEffect, useState, useCallback } from 'react';
import { getBranches, getSiteSettings, getFirebaseAnalytics } from '@/lib/data-service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2 } from 'lucide-react';

type AnalyticsEntry = {
    date: string;
    views: number;
};

export default function AnalyticsDashboard() {
    const [days, setDays] = useState<string>('30');
    const [selectedBranch, setSelectedBranch] = useState<string>('all');
    const [branches, setBranches] = useState<{ id: string, name: string, slug: string }[]>([]);
    const [data, setData] = useState<AnalyticsEntry[]>([]);
    const [branchData, setBranchData] = useState<{ name: string; views: number }[]>([]);
    const [loading, setLoading] = useState(true);
    const [realtimeUsers, setRealtimeUsers] = useState<number>(0);
    const [activeSource, setActiveSource] = useState<'ga4' | 'firebase' | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);

        let isFirebase = false;

        try {
            // 1. Determine Analytics Source
            if (branches.length > 0) {
                const settings = await getSiteSettings(branches[0].id);
                if (settings?.analyticsSource === 'firebase') {
                    isFirebase = true;
                    setActiveSource('firebase');
                } else {
                    setActiveSource('ga4');
                }
            } else {
                setActiveSource('ga4');
            }

            // 2. Fetch Data based on source
            if (isFirebase) {
                const daysNum = days === '24h' ? 1 : parseInt(days);

                if (selectedBranch === 'all') {
                    // Aggregate all branches
                    let distinctDateMap = new Map<string, number>();

                    for (const branch of branches) {
                        const bData = await getFirebaseAnalytics(branch.id, daysNum);
                        if (Array.isArray(bData)) {
                            bData.forEach(d => {
                                distinctDateMap.set(d.date, (distinctDateMap.get(d.date) || 0) + d.views);
                            });
                        }
                    }

                    const totalData = Array.from(distinctDateMap.entries())
                        .map(([date, views]) => ({ date, views }))
                        .sort((a, b) => a.date.localeCompare(b.date));

                    setData(totalData);

                    const bDataPromises = branches.map(async b => {
                        const bd = await getFirebaseAnalytics(b.id, daysNum);
                        const total = Array.isArray(bd) ? bd.reduce((acc, curr) => acc + curr.views, 0) : 0;
                        return { name: b.name, views: total };
                    });
                    const bBreakdown = await Promise.all(bDataPromises);
                    setBranchData(bBreakdown);

                } else {
                    // Single Branch
                    const fbData = await getFirebaseAnalytics(selectedBranch, daysNum);
                    const safeData = Array.isArray(fbData) ? fbData : [];
                    setData(safeData);

                    const total = safeData.reduce((acc, curr) => acc + curr.views, 0);
                    const bName = branches.find(b => b.id === selectedBranch)?.name || 'الفرع الحالي';
                    setBranchData([{ name: bName, views: total }]);
                }

                setLoading(false);
                return;
            }

            // --- Google Analytics Logic ---
            // Only runs if isFirebase is false

            const { fetchRawAnalyticsData } = await import('@/lib/ga4-client');
            const rawData = await fetchRawAnalyticsData(days);

            if (!Array.isArray(rawData)) {
                console.error("Invalid analytics data", rawData);
                setData([]);
                setBranchData([]);
                return;
            }

            // Process Data
            const trendMap = new Map<string, number>();
            const branchMap = new Map<string, number>();
            const is24h = days === '24h';

            // Helper to identify branch from path
            const getBranchIdFromPath = (path: string) => {
                const parts = path.split('/').filter(Boolean);
                if (parts.length === 0) return 'home';
                if (parts[0] === 'admin') return 'admin';
                return parts[0];
            };

            // Initialize 24h keys
            if (is24h) {
                const now = new Date();
                const currentHour = now.getHours();
                for (let i = 23; i >= 0; i--) {
                    const d = new Date(now);
                    d.setHours(currentHour - i);
                    const hourKey = `${d.getHours()}:00`;
                    trendMap.set(hourKey, 0);
                }
            }

            rawData.forEach((item: any) => {
                const views = Number(item.views || 0);
                const path = item.pagePath || '';
                const date = item.date;
                const hour = item.hour;

                const pathSlug = getBranchIdFromPath(path);

                if (path.includes('/admin') || path.includes('/api')) return;


                const branch = branches.find(b => b.slug === pathSlug || b.id === pathSlug);
                const branchId = branch?.id || 'other';
                const branchName = branch?.name || (pathSlug === 'home' ? 'الصفحة الرئيسية' : 'صفحات أخرى');

                if (selectedBranch !== 'all' && branchId !== selectedBranch) return;

                // 1. Trend Chart Data
                if (is24h) {
                    if (hour) {
                        const hourKey = `${parseInt(hour)}:00`;
                        trendMap.set(hourKey, (trendMap.get(hourKey) || 0) + views);
                    }
                } else {
                    trendMap.set(date, (trendMap.get(date) || 0) + views);
                }

                // 2. Branch Breakdown Data
                if (branchId !== 'other') {
                    branchMap.set(branchName, (branchMap.get(branchName) || 0) + views);
                }
            });

            // Convert and Sort Trend Data
            let trendResult: AnalyticsEntry[] = [];
            if (is24h) {
                trendResult = Array.from(trendMap.entries()).map(([date, views]) => ({ date, views }));
            } else {
                trendResult = Array.from(trendMap.entries())
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([date, views]) => ({
                        date: formatDate(date),
                        views,
                    }));
            }

            setData(trendResult);
            setBranchData(Array.from(branchMap.entries()).map(([name, views]) => ({ name, views })));

        } catch (error: any) {
            console.error("Failed to load analytics", error);
            setError(error.message);
            setData([]);
            setBranchData([]);
        } finally {
            setLoading(false);
        }
    }, [days, selectedBranch, branches]);

    useEffect(() => {
        getBranches().then(branches => setBranches(branches));
    }, []);

    useEffect(() => {
        if (branches.length > 0) {
            fetchData();
        }
    }, [fetchData, branches.length]);

    // Realtime users fetcher
    useEffect(() => {
        if (activeSource === 'firebase') return;

        const fetchRealtime = async () => {
            // ... existing logic ...
            try {
                const { fetchRealtimeUsers } = await import('@/lib/ga4-client');
                const users = await fetchRealtimeUsers();
                setRealtimeUsers(users);
            } catch (error) {
                console.error("Failed to fetch realtime users", error);
            }
        };
        fetchRealtime();
        const interval = setInterval(fetchRealtime, 60000);
        return () => clearInterval(interval);
    }, [activeSource]);

    const totalVisits = data.reduce((acc, curr) => acc + curr.views, 0);

    if (error) {
        return (
            <div className="space-y-6">
                <div className="p-4 border border-destructive/50 bg-destructive/10 rounded-lg text-destructive">
                    <h3 className="font-bold flex items-center gap-2">
                        خطأ في إعدادات Google Analytics
                    </h3>
                    <p className="mt-2 text-sm md:text-base">{error}</p>
                    <p className="mt-2 text-xs opacity-80">تأكد من صحة البيانات في ملف .env (GA_PROPERTY_ID يجب أن يكون رقمياً)</p>
                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-4 border-destructive/50 hover:bg-destructive/20 text-destructive"
                        onClick={() => fetchData()}
                    >
                        إعادة المحاولة (Try Again)
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Card className="w-full">
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>
                                {loading ? 'جاري التحميل...' :
                                    `إحصائيات الزيارات (${activeSource === 'firebase' ? 'Firebase' : 'Google Analytics'})`}
                            </CardTitle>
                            <CardDescription>متابعة عدد الزوار للفروع</CardDescription>
                        </div>
                        <div className="flex gap-2">
                            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="اختر الفرع" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">كل الفروع</SelectItem>
                                    {branches.map(b => (
                                        <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select value={days} onValueChange={setDays}>
                                <SelectTrigger className="w-[140px]">
                                    <SelectValue placeholder="المدة" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="24h">آخر 24 ساعة</SelectItem>
                                    <SelectItem value="7">آخر 7 أيام</SelectItem>
                                    <SelectItem value="30">آخر 30 يوم</SelectItem>
                                    <SelectItem value="90">آخر 3 أشهر</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px] w-full mt-4">
                        {loading ? (
                            <div className="h-full w-full flex items-center justify-center">
                                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                            </div>
                        ) : data.length === 0 ? (
                            <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                                <p>لا توجد بيانات زيارات في هذه الفترة</p>
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis
                                        dataKey="date"
                                        tick={{ fill: 'hsl(var(--foreground))', fontSize: 12, opacity: 0.8 }}
                                        tickLine={false}
                                        axisLine={false}
                                        dy={10}
                                    />
                                    <YAxis
                                        tick={{ fill: 'hsl(var(--foreground))', fontSize: 12, opacity: 0.8 }}
                                        tickLine={false}
                                        axisLine={false}
                                        dx={-10}
                                    />
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                                    <Tooltip
                                        contentStyle={{
                                            borderRadius: '12px',
                                            border: '1px solid hsl(var(--border))',
                                            backgroundColor: 'hsl(var(--popover))',
                                            color: 'hsl(var(--popover-foreground))',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                        }}
                                        cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 2, strokeDasharray: '4 4' }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="views"
                                        stroke="hsl(var(--primary))"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorVisits)"
                                        activeDot={{ r: 6, strokeWidth: 4, stroke: 'hsl(var(--background))', fill: 'hsl(var(--primary))' }}
                                        name="الزيارات"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                    <div className="mt-4 flex gap-4 text-center">
                        <div className="mt-4 flex gap-4 text-center">
                            <div className="p-4 bg-muted/20 rounded-lg flex-1">
                                <p className="text-sm text-muted-foreground">إجمالي الزيارات</p>
                                <p className="text-2xl font-bold">{totalVisits}</p>
                            </div>
                            {activeSource !== 'firebase' && (
                                <div className="p-4 bg-primary/10 rounded-lg flex-1 border border-primary/20">
                                    <p className="text-sm text-primary font-medium flex items-center justify-center gap-2">
                                        <span className="relative flex h-3 w-3">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                                        </span>
                                        المستخدمون النشطون الآن
                                    </p>
                                    <p className="text-2xl font-bold text-primary">{realtimeUsers}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Branch Breakdown Chart */}
            <Card className="w-full">
                <CardHeader>
                    <CardTitle>توزيع الزيارات حسب الفرع</CardTitle>
                    <CardDescription>مقارنة أداء الفروع في الفترة المحددة ({days === '24h' ? 'آخر 24 ساعة' : `آخر ${days} يوم`})</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="min-h-[300px] w-full">
                        {loading ? (
                            <div className="h-[300px] w-full flex items-center justify-center">
                                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                            </div>
                        ) : branchData.length === 0 ? (
                            <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground">
                                <p>لا توجد بيانات</p>
                            </div>
                        ) : (
                            <div className="space-y-6 mt-4">
                                {branchData
                                    .sort((a, b) => b.views - a.views)
                                    .map((b, i) => {
                                        const maxViews = Math.max(...branchData.map(d => d.views));
                                        const percentage = maxViews > 0 ? (b.views / maxViews) * 100 : 0;

                                        return (
                                            <div key={i} className="space-y-2">
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="font-medium truncate max-w-[70%] text-right">{b.name}</span>
                                                    <span className="text-muted-foreground">{b.views} زيارة</span>
                                                </div>
                                                <div className="h-3 w-full bg-secondary/30 rounded-full overflow-hidden direction-ltr">
                                                    <div
                                                        className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
                                                        style={{ width: `${percentage}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div >
    );
}

function formatDate(dateStr: string): string {
    // GA4 returns YYYYMMDD (e.g. 20231025)
    if (!dateStr) return '';

    // Handle YYYYMMDD
    if (dateStr.length === 8 && !dateStr.includes('-')) {
        const year = dateStr.substring(0, 4);
        const month = dateStr.substring(4, 6);
        const day = dateStr.substring(6, 8);
        return `${day}/${month}`;
    }

    try {
        const [year, month, day] = dateStr.split('-');
        return `${day}/${month}`;
    } catch {
        return dateStr;
    }
}
