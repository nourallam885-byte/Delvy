

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { getMenuData, saveSiteSettings, getBranches } from '@/lib/data-service';
import AdminLogin from '@/components/admin/login';
import type { SiteSettings, ThemeMode } from '@/types';
import { ArrowRight, Loader2, Palette, Save, Moon, Sun } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { motion, AnimatePresence } from 'framer-motion';

export default function ThemePage() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [referenceBranchId, setReferenceBranchId] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const branches = await getBranches();
      if (branches.length > 0) {
        const firstBranchId = branches[0].id;
        setReferenceBranchId(firstBranchId);
        const { siteSettings: settings } = await getMenuData(firstBranchId);
        setSiteSettings(settings);
      } else {
        setSiteSettings(null);
      }
    } catch (error) {
      toast({ variant: "destructive", title: "خطأ", description: "فشل تحميل إعدادات المظهر." });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    const authStatus = sessionStorage.getItem('isAuthenticated');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      fetchData();
    } else {
      setIsLoading(false);
    }
  }, []);
  
  useEffect(() => {
    if (siteSettings?.enableThemeCustomization) {
      const root = document.documentElement;
      const currentTheme = theme || 'light';
      
      const themeSettings = currentTheme === 'dark' ? siteSettings.darkTheme : siteSettings.lightTheme;
      
      for (const [key, value] of Object.entries(themeSettings)) {
          if (value) {
            root.style.setProperty(`--${key}`, value);
          }
      }
    }
  }, [siteSettings, theme]);


  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    sessionStorage.setItem('isAuthenticated', 'true');
    fetchData();
  };
  
  const handleSwitchChange = (id: 'enableThemeCustomization' | 'showScrollToTopButton' | 'hideLogo' | 'hideFooterImage', checked: boolean) => {
    setIsDirty(true);
    setSiteSettings(prev => prev ? ({...prev, [id]: checked}) : null);
  }

  const handleThemeModeChange = (value: ThemeMode) => {
    setIsDirty(true);
    setSiteSettings(prev => prev ? ({...prev, themeMode: value}) : null);
  }

  const handleSubmit = async () => {
    if (!siteSettings || !referenceBranchId) return;
    setIsSaving(true);
    try {
      const { enableThemeCustomization, themeMode, showScrollToTopButton } = siteSettings;
      const settingsToSave: Partial<SiteSettings> = { enableThemeCustomization, themeMode, showScrollToTopButton };
      
      // These settings apply to all branches
      const allBranches = await getBranches();
      const batchPromises = allBranches.map(branch => {
          return saveSiteSettings(branch.id, settingsToSave as SiteSettings);
      });
      await Promise.all(batchPromises);

      setIsDirty(false);
      toast({ title: 'تم الحفظ', description: 'تم حفظ الإعدادات العامة للمظهر.' });

      // Revalidate all branch pages
      const revalidatePromises = allBranches.map(branch => fetch(`/api/revalidate?path=/${branch.slug}`));
      revalidatePromises.push(fetch('/api/revalidate?path=/admin/theme'));
      revalidatePromises.push(fetch('/api/revalidate?path=/admin/mastertheme'));
      await Promise.all(revalidatePromises);

    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل حفظ الإعدادات.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (!mounted) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (!isAuthenticated) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  }

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }
  
  if (!siteSettings) {
    return (
       <div className="flex h-screen items-center justify-center">
            <Card className="max-w-md text-center">
                <CardHeader>
                    <CardTitle>لا توجد فروع</CardTitle>
                    <CardDescription>
                        لا يمكن تعديل المظهر العام قبل إضافة فرع واحد على الأقل.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild>
                        <Link href="/admin">الذهاب لإدارة الفروع</Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
       <header className="py-4 px-6 border-b bg-background sticky top-0 z-20">
          <div className="container mx-auto flex items-center justify-between">
            <Button variant="outline" asChild>
                <Link href="/admin">
                    <ArrowRight className="ml-2 h-4 w-4" />
                    العودة لإدارة الفروع
                </Link>
            </Button>
            <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
                <Palette className="w-6 h-6 text-primary"/>
                إعدادات المظهر الأساسية
            </h1>
            <div className="flex items-center gap-2">
              {siteSettings.themeMode === 'user-choice' && (
                 <button
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="p-2 rounded-full hover:bg-muted"
                  aria-label="Toggle theme"
                >
                  {mounted && (theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />)}
                  {!mounted && <div className="w-5 h-5" />}
                </button>
              )}
            </div>
          </div>
       </header>

       <main className="container mx-auto px-4 py-8 space-y-8 mb-24">
            
            <Card>
                <CardHeader>
                    <CardTitle>الإعدادات العامة للمظهر</CardTitle>
                    <CardDescription>
                        تحكم في تفعيل تخصيص الألوان وإظهار عناصر واجهة المستخدم. هذه الإعدادات تطبق على مستوى الموقع بالكامل.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                            <Label htmlFor="enableThemeCustomization">تفعيل تخصيص المظهر</Label>
                            <p className="text-sm text-muted-foreground">
                                عند تفعيله، سيتم تطبيق الألوان المخصصة من لوحة التحكم الرئيسية.
                            </p>
                        </div>
                        <Switch
                            id="enableThemeCustomization"
                            checked={siteSettings.enableThemeCustomization}
                            onCheckedChange={(checked) => handleSwitchChange('enableThemeCustomization', checked)}
                            dir="ltr"
                        />
                    </div>
                     <div className="rounded-lg border p-4 space-y-3">
                        <Label>خيار الوضع الليلي/النهاري</Label>
                         <RadioGroup 
                            value={siteSettings.themeMode} 
                            onValueChange={(value: ThemeMode) => handleThemeModeChange(value)}
                            className="space-y-1"
                            dir="rtl"
                          >
                            <div className="flex items-center gap-x-3 justify-between">
                               <Label htmlFor="mode-user-choice" className="font-normal cursor-pointer flex-1 text-right">السماح للمستخدم بالاختيار (إظهار زر التبديل)</Label>
                               <RadioGroupItem value="user-choice" id="mode-user-choice" />
                            </div>
                            <div className="flex items-center gap-x-3 justify-between">
                               <Label htmlFor="mode-light" className="font-normal cursor-pointer flex-1 text-right">الوضع الفاتح فقط (إخفاء زر التبديل)</Label>
                               <RadioGroupItem value="light-only" id="mode-light" />
                            </div>
                             <div className="flex items-center gap-x-3 justify-between">
                               <Label htmlFor="mode-dark" className="font-normal cursor-pointer flex-1 text-right">الوضع الداكن فقط (إخفاء زر التبديل)</Label>
                               <RadioGroupItem value="dark-only" id="mode-dark" />
                            </div>
                          </RadioGroup>
                    </div>
                     <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                            <Label htmlFor="showScrollToTopButton">إظهار زر الصعود لأعلى</Label>
                        </div>
                        <Switch
                            id="showScrollToTopButton"
                            checked={siteSettings.showScrollToTopButton}
                            onCheckedChange={(checked) => handleSwitchChange('showScrollToTopButton', checked)}
                            dir="ltr"
                        />
                    </div>
                </CardContent>
            </Card>

       </main>

        <AnimatePresence>
            {isDirty && (
                <motion.div
                    className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-background/80 backdrop-blur-sm border-t"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "tween", ease: "easeInOut" }}
                >
                    <div className="container mx-auto flex items-center justify-between">
                        <p className="text-sm font-medium">لديك تغييرات غير محفوظة.</p>
                        <Button onClick={handleSubmit} disabled={isSaving} size="lg">
                            {isSaving ? <Loader2 className="ml-2 h-5 w-5 animate-spin" /> : <Save className="ml-2 h-5 w-5" />}
                            حفظ ونشر التغييرات
                        </Button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    </div>
  );
}
