'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ImportCsv } from '@/components/admin/import-csv';
import { getMenuData } from '@/lib/data-service';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { MenuCategory } from '@/types';

export default function HiddenCsvImportPage() {
    const params = useParams();
    const branchId = decodeURIComponent(params.branch as string);
    const router = useRouter();
    const { toast } = useToast();

    const [password, setPassword] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [categories, setCategories] = useState<MenuCategory[]>([]);
    const [isDataLoading, setIsDataLoading] = useState(true);

    useEffect(() => {
        // Pre-fetch data if authenticated (or just fetch it now, it's fine)
        const loadData = async () => {
            try {
                const { categories: fetchedCategories } = await getMenuData(branchId);
                setCategories(fetchedCategories);
            } catch (error) {
                toast({ variant: "destructive", title: "خطأ", description: "فشل تحميل بيانات الفرع." });
            } finally {
                setIsDataLoading(false);
            }
        };
        loadData();
    }, [branchId]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        // Simulate a small delay for dramatic effect
        setTimeout(() => {
            if (password === 'heshamgawish') {
                setIsAuthenticated(true);
                toast({ title: 'مرحباً هشام', description: 'تم فتح الوصول للوحة الاستيراد المتقدمة.' });
            } else {
                toast({ variant: "destructive", title: "خطأ", description: "كلمة المرور غير صحيحة." });
            }
            setIsLoading(false);
        }, 800);
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white p-4" dir="rtl">
                <Card className="w-full max-w-md bg-gray-900 border-gray-800 shadow-2xl">
                    <CardHeader className="text-center space-y-4 pb-2">
                        <div className="mx-auto w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-2">
                            <Lock className="w-8 h-8 text-blue-500" />
                        </div>
                        <CardTitle className="text-2xl text-white">منطقة محمية</CardTitle>
                        <CardDescription className="text-gray-400">
                            هذه الصفحة مخصصة للمطورين والمدراء فقط. يرجى إدخال رمز المرور للمتابعة.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleLogin} className="space-y-4">
                            <div className="space-y-2">
                                <Input
                                    type="password"
                                    placeholder="أدخل كلمة المرور..."
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="bg-gray-800 border-gray-700 text-center text-lg tracking-widest text-white placeholder:text-gray-500 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                />
                            </div>
                            <Button type="submit" disabled={isLoading} className="w-full h-11 text-base font-bold bg-blue-600 hover:bg-blue-500 transition-colors">
                                {isLoading ? <Loader2 className="animate-spin w-5 h-5" /> : "فك القفل والمتابعة"}
                            </Button>
                            <Button variant="ghost" type="button" onClick={() => router.back()} className="w-full text-gray-500 hover:text-white hover:bg-gray-800">
                                العودة للخلف
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (isDataLoading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-950"><Loader2 className="w-10 h-10 text-blue-500 animate-spin" /></div>;
    }

    return (
        <div className="min-h-screen bg-gray-950 text-foreground p-4 md:p-8" dir="rtl">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                    <Button variant="outline" onClick={() => router.push(`/admin/${branchId}`)} className="gap-2 border-gray-700 hover:bg-gray-800 text-gray-300">
                        <ArrowRight className="w-4 h-4" />
                        العودة للوحة التحكم
                    </Button>
                    <div className="flex items-center gap-2 text-green-500 bg-green-500/10 px-4 py-2 rounded-full text-sm font-bold border border-green-500/20">
                        <ShieldCheck className="w-4 h-4" />
                        وضع المطور نشط
                    </div>
                </div>

                <div className="space-y-2">
                    <h1 className="text-3xl font-bold text-white">استيراد الملفات المتقدم (CSV)</h1>
                    <p className="text-gray-400">أداة استيراد البيانات الخام. يرجى استخدامها بحذر لتجنب تكرار البيانات أو تلفها.</p>
                </div>

                <Card className="bg-gray-900 border-gray-800 text-gray-100 shadow-xl">
                    <CardHeader>
                        <CardTitle>رفع ملف البيانات</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ImportCsv
                            branchId={branchId}
                            categories={categories}
                            onImportSuccess={() => {
                                toast({ title: "تم الاستيراد", description: "تم تحديث البيانات بنجاح." });
                                // We might want to reload categories here
                                window.location.reload();
                            }}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
