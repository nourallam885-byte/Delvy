'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { getMenuData, saveSiteSettings, getBranches } from '@/lib/data-service';
import AdminLogin from '@/components/admin/login';
import { setRamadanThemeClient } from '@/components/layout/ramadan-theme';
import { setValentineThemeClient } from '@/components/layout/valentine-theme';
import type { SiteSettings, ImageShape } from '@/types';
import {
  ArrowRight, Loader2, Save, Upload, Settings, Moon, Sun,
  ImageIcon, Library, Shield, LayoutTemplate, Globe, X, ImagePlus, CheckCircle2,
  Store, Lock, AlertTriangle, LayoutGrid, Star, RefreshCw, Heart
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import imageCompression from 'browser-image-compression';
import Image from 'next/image';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const IMGBB_API_KEY = '02435ca7f370d8da55c5abb8363a35ca';

async function compressAndUploadImage(imageFile: File): Promise<string | null> {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
  };

  try {
    const compressedFile = await imageCompression(imageFile, options);
    const formData = new FormData();
    formData.append('image', compressedFile);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
      method: 'POST',
      body: formData,
    });

    const result = await response.json();
    return result.success ? result.data.url : null;
  } catch (error) {
    console.error('Error compressing or uploading image:', error);
    return null;
  }
}

export default function HomepageSettingsPage() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const router = useRouter();

  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState<null | 'logo' | 'og'>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [referenceBranchId, setReferenceBranchId] = useState<string | null>(null);
  const [showRebuildAlert, setShowRebuildAlert] = useState(false);
  const [isRebuilding, setIsRebuilding] = useState(false);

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
        setSiteSettings(null); // No branches
      }
    } catch (error) {
      toast({ variant: "destructive", title: "خطأ", description: "فشل تحميل الإعدادات." });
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
        if (value) root.style.setProperty(`--${key}`, value);
      }
    }
  }, [siteSettings, theme]);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    sessionStorage.setItem('isAuthenticated', 'true');
    fetchData();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setIsDirty(true);
    setSiteSettings(prev => prev ? ({ ...prev, [id]: value }) : null);
  };

  const handleSwitchChange = (id: keyof SiteSettings, checked: boolean) => {
    setIsDirty(true);
    setSiteSettings(prev => prev ? ({ ...prev, [id]: checked }) : null);
  }

  const handleImageShapeChange = (field: 'footerImageShape' | 'branchImageShape', value: ImageShape) => {
    setIsDirty(true);
    setSiteSettings(prev => prev ? ({ ...prev, [field]: value }) : null);
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, imageType: 'og') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(imageType);
    const imageUrl = await compressAndUploadImage(file);
    setIsUploading(null);

    if (imageUrl && siteSettings) {
      if (imageType === 'og') setSiteSettings({ ...siteSettings, openGraphImage: imageUrl });

      setIsDirty(true);
      toast({ title: 'نجاح', description: 'تم رفع الصورة بنجاح.' });
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل رفع الصورة.' });
    }
  };

  const handleSubmit = async () => {
    if (!siteSettings || !referenceBranchId) return;
    setIsSaving(true);

    let settingsToSave = { ...siteSettings };

    try {
      await saveSiteSettings(referenceBranchId, settingsToSave);
      setIsDirty(false);
      toast({ title: 'تم الحفظ', description: 'تم حفظ إعدادات الموقع بنجاح.' });
      await Promise.all([
        fetch('/api/revalidate?path=/'),
        fetch('/api/revalidate?path=/admin/settings'),
      ]);
      // Force the client to re-fetch the layout so theme changes take effect immediately
      router.refresh();
      // Sync Ramadan theme state client-side across all routes
      setRamadanThemeClient(siteSettings.enableRamadanTheme || false);
      setValentineThemeClient(siteSettings.enableValentineTheme || false);
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل حفظ الإعدادات.' });
    } finally {
      setIsSaving(false);
    }
  };

  const removeImage = (imageType: 'og') => {
    if (!siteSettings) return;
    if (imageType === 'og') setSiteSettings({ ...siteSettings, openGraphImage: '' });
    setIsDirty(true);
  }

  if (!mounted) return null;
  if (!isAuthenticated) return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  if (isLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!siteSettings) return null; // Or empty state

  return (
    <div className="min-h-screen bg-muted/30 font-body text-foreground pb-24" dir="rtl">
      {/* Header */}
      <header className="py-4 px-4 sm:px-6 border-b bg-background/80 backdrop-blur-md sticky top-0 z-30 shadow-sm">
        <div className="container mx-auto max-w-6xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild className="rounded-full hover:bg-muted/80">
              <Link href="/admin">
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <div className="flex flex-col items-start text-right">
              <h1 className="text-xl font-bold tracking-tight">إعدادات الموقع</h1>
              <span className="text-xs text-muted-foreground">تخصيص الهوية، الصور، والأمان</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {siteSettings.themeMode === 'user-choice' && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-full bg-muted/50 hover:bg-muted transition-colors border"
              >
                {mounted && (theme === 'dark' ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5 text-indigo-500" />)}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl space-y-8">

        <Tabs defaultValue="identity" className="w-full">
          <TabsList className="w-full grid grid-cols-4 gap-2 bg-muted/30 p-2 rounded-2xl h-auto">
            {[
              { val: 'identity', icon: Globe, label: 'الهوية' },
              { val: 'content', icon: LayoutTemplate, label: 'المحتوى' },
              { val: 'appearance', icon: ImageIcon, label: 'المظهر' },
              { val: 'security', icon: Shield, label: 'الأمان' }
            ].map(tab => (
              <TabsTrigger
                key={tab.val}
                value={tab.val}
                className="flex flex-col items-center justify-center gap-2 py-4 rounded-xl data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm transition-all duration-300 h-auto"
              >
                <tab.icon className="w-6 h-6 mb-1" />
                <span className="font-bold text-xs md:text-sm">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="identity" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Logo Card */}



              {/* Analytics Settings (Global) */}
              <Card className="border-0 shadow-sm bg-card overflow-hidden">
                <CardHeader className="bg-muted/30 border-b pb-4 text-right">
                  <CardTitle className="text-lg">إعدادات الإحصائيات (Global)</CardTitle>
                  <CardDescription>مصدر البيانات لجميع الفروع في لوحة التحكم</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-4">
                    <Label className="text-right block font-semibold text-foreground/90">مصدر البيانات</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div
                        onClick={() => {
                          setSiteSettings(prev => prev ? ({ ...prev, analyticsSource: 'ga4' }) : null);
                          setIsDirty(true);
                        }}
                        className={cn(
                          "flex flex-col items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all hover:bg-muted/5",
                          (!siteSettings.analyticsSource || siteSettings.analyticsSource === 'ga4') ? "border-primary bg-primary/5" : "border-muted bg-background"
                        )}
                      >
                        <div className="p-2 rounded-full bg-background border shadow-sm">
                          <LayoutTemplate className={cn("w-6 h-6", (!siteSettings.analyticsSource || siteSettings.analyticsSource === 'ga4') ? "text-primary" : "text-muted-foreground")} />
                        </div>
                        <div className="text-center">
                          <span className="font-bold text-sm block">Google Analytics 4</span>
                          <span className="text-xs text-muted-foreground mt-1 block">الأدق والأشمل (يعتمد على جوجل)</span>
                        </div>
                      </div>

                      <div
                        onClick={() => {
                          setSiteSettings(prev => prev ? ({ ...prev, analyticsSource: 'firebase' }) : null);
                          setIsDirty(true);
                        }}
                        className={cn(
                          "flex flex-col items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all hover:bg-muted/5",
                          siteSettings.analyticsSource === 'firebase' ? "border-primary bg-primary/5" : "border-muted bg-background"
                        )}
                      >
                        <div className="p-2 rounded-full bg-background border shadow-sm">
                          <LayoutGrid className={cn("w-6 h-6", siteSettings.analyticsSource === 'firebase' ? "text-primary" : "text-muted-foreground")} />
                        </div>
                        <div className="text-center">
                          <span className="font-bold text-sm block">Firebase (احتياطي)</span>
                          <span className="text-xs text-muted-foreground mt-1 block">عداد زيارات داخلي مباشر</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* SEO Card */}
              <Card className="border-0 shadow-sm bg-card overflow-hidden">
                <CardHeader className="bg-muted/30 border-b pb-4 text-right">
                  <CardTitle className="text-lg">إعدادات المشاركة (SEO)</CardTitle>
                  <CardDescription>صورة ووصف الرابط عند مشاركته على واتساب وفيسبوك</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-2 text-right">
                    <Label>صورة المعاينة (Open Graph)</Label>
                    <div className={cn(
                      "relative w-full aspect-[1.91/1] group transition-all duration-300",
                      !siteSettings.openGraphImage ? "border-2 border-dashed border-muted-foreground/30 rounded-xl bg-muted/20" : "rounded-xl overflow-hidden border shadow-sm"
                    )}>
                      {siteSettings.openGraphImage ? (
                        <>
                          <Image
                            src={siteSettings.openGraphImage}
                            alt="OG Preview"
                            fill
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                            <Button size="sm" variant="secondary" onClick={() => document.getElementById('og-upload')?.click()}>تغيير</Button>
                            <Button size="sm" variant="destructive" onClick={() => removeImage('og')}>حذف</Button>
                          </div>
                        </>
                      ) : (
                        <div
                          className="flex flex-col items-center justify-center h-full cursor-pointer hover:bg-muted/40 transition-colors"
                          onClick={() => document.getElementById('og-upload')?.click()}
                        >
                          {isUploading === 'og' ? <Loader2 className="w-8 h-8 animate-spin text-primary opacity-50" /> : <ImagePlus className="w-10 h-10 text-muted-foreground/50 mb-2" />}
                          <span className="text-xs text-muted-foreground font-medium">
                            {isUploading === 'og' ? 'جاري الرفع...' : 'اضغط لرفع صورة العرض (1200x630)'}
                          </span>
                        </div>
                      )}
                      <Input id="og-upload" type="file" className="hidden" onChange={(e) => handleImageUpload(e, 'og')} accept="image/*" disabled={!!isUploading} />
                    </div>
                  </div>

                  <div className="space-y-2 text-right">
                    <Label htmlFor="metaDesc">وصف الموقع</Label>
                    <Textarea
                      id="metaDescription"
                      value={siteSettings.metaDescription}
                      onChange={handleChange}
                      placeholder="مثال: أفضل المأكولات الشرقية والغربية في مكان واحد..."
                      className="resize-none h-24 bg-muted/30 focus:bg-background transition-colors text-right"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="content" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <Card className="border-0 shadow-sm bg-card">
              <CardHeader className="bg-muted/30 border-b pb-4 text-right">
                <CardTitle className="text-lg">نصوص صفحة الفروع</CardTitle>
                <CardDescription>تخصيص العناوين التي تظهر للعميل قبل اختيار الفرع</CardDescription>
              </CardHeader>
              <CardContent className="p-6 grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="space-y-2 text-right">
                    <Label className="text-base">العنوان الرئيسي</Label>
                    <Input
                      id="branchSelectorTitle"
                      value={siteSettings.branchSelectorTitle || ''}
                      onChange={handleChange}
                      placeholder="أهلاً بك في مطاعمنا"
                      className="h-11 text-lg text-right"
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => handleSwitchChange('hideBranchSelectorTitle', !siteSettings.hideBranchSelectorTitle)}>
                    <Switch checked={siteSettings.hideBranchSelectorTitle} onCheckedChange={(c) => handleSwitchChange('hideBranchSelectorTitle', c)} />
                    <Label className="cursor-pointer font-normal flex-1 mr-4 text-right">إخفاء هذا العنوان</Label>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2 text-right">
                    <Label className="text-base">الوصف الترحيبي</Label>
                    <Input
                      id="branchSelectorSubtitle"
                      value={siteSettings.branchSelectorSubtitle || ''}
                      onChange={handleChange}
                      placeholder="اختر الفرع الأقرب إليك"
                      className="h-11 text-lg text-right"
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => handleSwitchChange('hideBranchSelectorSubtitle', !siteSettings.hideBranchSelectorSubtitle)}>
                    <Switch checked={siteSettings.hideBranchSelectorSubtitle} onCheckedChange={(c) => handleSwitchChange('hideBranchSelectorSubtitle', c)} />
                    <Label className="cursor-pointer font-normal flex-1 mr-4 text-right">إخفاء هذا الوصف</Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="grid md:grid-cols-2 gap-6">

              {/* Ramadan Theme Toggle */}
              <Card className="border-0 shadow-sm bg-card overflow-hidden">
                <CardHeader className="bg-[hsl(43,74%,49%)]/10 border-b border-[hsl(43,74%,49%)]/20 pb-4 text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <CardTitle className="text-lg text-[hsl(43,74%,49%)]">ثيم رمضان 🌙</CardTitle>
                    <div className="p-1 bg-[hsl(43,74%,49%)]/20 rounded-full">
                      <Star className="w-4 h-4 text-[hsl(43,74%,49%)]" />
                    </div>
                  </div>
                  <CardDescription>تفعيل المظهر الرمضاني (ألوان ذهبية، زينة، خطوط إسلامية)</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between p-4 border border-[hsl(43,74%,49%)]/30 rounded-xl bg-[hsl(43,74%,49%)]/5 hover:bg-[hsl(43,74%,49%)]/10 transition-colors cursor-pointer" onClick={() => {
                    const next = !siteSettings.enableRamadanTheme;
                    handleSwitchChange('enableRamadanTheme', next);
                    setRamadanThemeClient(next);
                    if (next) { handleSwitchChange('enableValentineTheme', false); setValentineThemeClient(false); }
                    setShowRebuildAlert(true);
                  }}>
                    <Switch
                      checked={siteSettings.enableRamadanTheme || false}
                      onCheckedChange={(c) => {
                        handleSwitchChange('enableRamadanTheme', c);
                        setRamadanThemeClient(c);
                        if (c) { handleSwitchChange('enableValentineTheme', false); setValentineThemeClient(false); }
                        setShowRebuildAlert(true);
                      }}
                      className="data-[state=checked]:bg-[hsl(43,74%,49%)]"
                    />
                    <div className="flex flex-col items-end mr-4">
                      <span className="font-bold text-foreground">تفعيل الثيم الرمضاني</span>
                      <span className="text-xs text-muted-foreground">سيتم تطبيق الثيم على جميع الصفحات بعد إعادة البناء</span>
                    </div>
                  </div>

                  {/* Rebuild Warning */}
                  <AnimatePresence>
                    {showRebuildAlert && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div className="flex flex-col sm:flex-row items-center gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                          <div className="flex items-center gap-2 text-red-500 flex-1 min-w-0">
                            <AlertTriangle className="w-5 h-5 shrink-0" />
                            <span className="text-sm font-semibold">لتطبيق الثيم يرجى إعادة بناء الموقع</span>
                          </div>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isRebuilding}
                            className="shrink-0 w-full sm:w-auto"
                            onClick={async () => {
                              setIsRebuilding(true);
                              try {
                                // Save settings first
                                if (siteSettings && referenceBranchId) {
                                  await saveSiteSettings(referenceBranchId, { ...siteSettings });
                                }
                                // Revalidate all paths
                                const branches = await getBranches();
                                const revalidatePromises = branches.map(b => fetch(`/api/revalidate?path=/${b.slug}`));
                                revalidatePromises.push(fetch('/api/revalidate?path=/'));
                                revalidatePromises.push(fetch('/api/revalidate?path=/admin/settings'));
                                await Promise.all(revalidatePromises);
                                // Refresh client layout
                                router.refresh();
                                // Update client-side theme state for all routes
                                setRamadanThemeClient(siteSettings.enableRamadanTheme || false);
                                setValentineThemeClient(siteSettings.enableValentineTheme || false);
                                setShowRebuildAlert(false);
                                setIsDirty(false);
                                toast({ title: 'تم بنجاح ✅', description: 'تم إعادة بناء الموقع وتطبيق التغييرات.' });
                              } catch (error) {
                                toast({ variant: 'destructive', title: 'خطأ', description: 'فشل إعادة البناء.' });
                              } finally {
                                setIsRebuilding(false);
                              }
                            }}
                          >
                            {isRebuilding ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <RefreshCw className="ml-2 h-4 w-4" />}
                            إعادة بناء الموقع
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>

              {/* Valentine Theme Toggle */}
              <Card className="border-0 shadow-sm bg-card overflow-hidden">
                <CardHeader className="bg-[hsl(340,80%,55%)]/10 border-b border-[hsl(340,80%,55%)]/20 pb-4 text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <CardTitle className="text-lg text-[hsl(340,80%,55%)]">ثيم الفالنتاين 💕</CardTitle>
                    <div className="p-1 bg-[hsl(340,80%,55%)]/20 rounded-full">
                      <Heart className="w-4 h-4 text-[hsl(340,80%,55%)]" />
                    </div>
                  </div>
                  <CardDescription>تفعيل مظهر عيد الحب (ألوان وردية، قلوب، زينة رومانسية)</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between p-4 border border-[hsl(340,80%,55%)]/30 rounded-xl bg-[hsl(340,80%,55%)]/5 hover:bg-[hsl(340,80%,55%)]/10 transition-colors cursor-pointer" onClick={() => {
                    const next = !siteSettings.enableValentineTheme;
                    handleSwitchChange('enableValentineTheme', next);
                    setValentineThemeClient(next);
                    if (next) { handleSwitchChange('enableRamadanTheme', false); setRamadanThemeClient(false); }
                    setShowRebuildAlert(true);
                  }}>
                    <Switch
                      checked={siteSettings.enableValentineTheme || false}
                      onCheckedChange={(c) => {
                        handleSwitchChange('enableValentineTheme', c);
                        setValentineThemeClient(c);
                        if (c) { handleSwitchChange('enableRamadanTheme', false); setRamadanThemeClient(false); }
                        setShowRebuildAlert(true);
                      }}
                      className="data-[state=checked]:bg-[hsl(340,80%,55%)]"
                    />
                    <div className="flex flex-col items-end mr-4">
                      <span className="font-bold text-foreground">تفعيل ثيم الفالنتاين</span>
                      <span className="text-xs text-muted-foreground">سيتم تطبيق الثيم على جميع الصفحات بعد إعادة البناء</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-card">
                <CardHeader className="bg-muted/30 border-b pb-4 text-right">
                  <CardTitle className="text-lg">صور الفروع (Thumbnails)</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Square Option */}
                    <div
                      onClick={() => handleImageShapeChange('branchImageShape', 'square')}
                      className={cn(
                        "cursor-pointer relative flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all hover:bg-muted/50",
                        siteSettings.branchImageShape === 'square'
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border/50"
                      )}
                    >
                      <div className="w-full aspect-video rounded-lg bg-muted border overflow-hidden relative">
                        <div className="absolute inset-0 flex items-center justify-center bg-muted-foreground/5">
                          <Store className="w-8 h-8 text-muted-foreground/30" />
                        </div>
                      </div>
                      <span className="font-medium text-sm">مربع (مقصوص)</span>
                      {siteSettings.branchImageShape === 'square' && (
                        <div className="absolute top-2 right-2 text-primary">
                          <CheckCircle2 className="w-5 h-5 fill-primary/10" />
                        </div>
                      )}
                    </div>

                    {/* Original Option */}
                    <div
                      onClick={() => handleImageShapeChange('branchImageShape', 'original')}
                      className={cn(
                        "cursor-pointer relative flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all hover:bg-muted/50",
                        siteSettings.branchImageShape === 'original'
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border/50"
                      )}
                    >
                      <div className="w-full aspect-video flex items-center justify-center bg-transparent border-2 border-dashed border-muted-foreground/30 rounded p-2">
                        <div className="w-full h-full bg-muted/30 rounded flex items-center justify-center">
                          <Store className="w-6 h-6 text-muted-foreground/30" />
                        </div>
                      </div>
                      <span className="font-medium text-sm">كامل (غير مقصوص)</span>
                      {siteSettings.branchImageShape === 'original' && (
                        <div className="absolute top-2 right-2 text-primary">
                          <CheckCircle2 className="w-5 h-5 fill-primary/10" />
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="security" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <Card className="border-0 shadow-[0_0_15px_rgba(239,68,68,0.2)] bg-card max-w-2xl mx-auto overflow-hidden">
              <CardHeader className="bg-red-500/10 border-b border-red-500/20 pb-4 text-right relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1 h-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                <div className="flex items-center gap-2 relative z-10">
                  <Shield className="w-6 h-6 text-red-500 drop-shadow-md" />
                  <CardTitle className="text-xl text-red-600 font-bold">بيانات الدخول (Admin)</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-8 text-center space-y-6">

                <div className="flex flex-col items-center gap-4 py-4">
                  <div className="p-4 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/10 rounded-xl text-red-800 dark:text-red-200 leading-relaxed max-w-md mx-auto relative">
                    <div className="flex flex-col gap-2 items-center text-center">
                      <AlertTriangle className="w-8 h-8 text-red-500 mb-2" />
                      <p className="font-bold text-lg">تنبيه هام</p>
                      <p className="text-sm opacity-90">لتغيير بيانات الدخول وكلمة المرور برجاء التواصل مع مسؤول الموقع لتغييرها من قاعدة البيانات حرصاً على أمانك.</p>
                    </div>
                  </div>
                </div>

              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

      </main>

      <AnimatePresence>
        {isDirty && (
          <motion.div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
          >
            <div className="bg-foreground text-background rounded-full shadow-2xl p-2 pl-6 pr-2 flex items-center gap-6">
              <span className="text-sm font-bold mr-4">يوجد تعديلات غير محفوظة!</span>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => window.location.reload()}
                  variant="ghost"
                  size="sm"
                  className="text-background/70 hover:text-background hover:bg-white/10 rounded-full h-9 px-4"
                >
                  إلغاء
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={isSaving}
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full h-9 px-6 font-bold shadow-lg"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 ml-2" /> حفظ</>}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
