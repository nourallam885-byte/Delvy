
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { getMenuData, saveSiteSettings, saveCustomPalette, deleteCustomPalette, getCustomPalettes, getBranches } from '@/lib/data-service';
import type { SiteSettings, ThemeColors, ColorPalette } from '@/types';
import { ArrowRight, Loader2, Palette, Save, Droplets, Trash2, Moon, Sun, Library, LogIn } from 'lucide-react';
import { defaultColorPalettes } from '@/lib/color-palettes';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { motion, AnimatePresence } from 'framer-motion';

type ColorKey = keyof ThemeColors;

const MASTER_PASSWORD = 'heshamgawish';

// --- Color Conversion Helpers ---
function hslToHex(h: number, s: number, l: number): string {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}$f(4)}`;
}

function hexToHsl(hex: string): string {
  let result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return "0 0% 0%";

  let r = parseInt(result[1], 16) / 255;
  let g = parseInt(result[2], 16) / 255;
  let b = parseInt(result[3], 16) / 255;

  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  h = Math.round(h * 360);
  s = Math.round(s * 100);
  l = Math.round(l * 100);

  return `${h} ${s}% ${l}%`;
}

function parseHsl(hslStr: string | undefined): { h: number, s: number, l: number } {
  if (!hslStr) return { h: 0, s: 0, l: 100 };
  const [h, s, l] = hslStr.replace(/%/g, '').split(' ').map(parseFloat);
  return { h, s, l };
}

function SaveThemeDialog({ onSave }: { onSave: (name: string) => void }) {
  const [name, setName] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const handleSave = () => {
    if (name.trim()) {
      onSave(name.trim());
      setIsOpen(false);
      setName('');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Button onClick={() => setIsOpen(true)}>حفظ المظهر الحالي</Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>حفظ المظهر الحالي</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <Label htmlFor="theme-name">اسم المظهر</Label>
          <Input
            id="theme-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: مظهري المفضل"
          />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">إلغاء</Button>
          </DialogClose>
          <Button onClick={handleSave} disabled={!name.trim()}>حفظ</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MasterLogin({ onLoginSuccess }: { onLoginSuccess: () => void }) {
  const [password, setPassword] = useState('');
  const { toast } = useToast();

  const handleLogin = () => {
    if (password === MASTER_PASSWORD) {
      sessionStorage.setItem('isMasterAuthenticated', 'true');
      onLoginSuccess();
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'كلمة المرور غير صحيحة.' });
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/40">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Master Theme Control</CardTitle>
          <CardDescription>
            Please enter the master password to continue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" onClick={handleLogin}>
            <LogIn className="mr-2 h-4 w-4" />
            Login
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function MasterThemePage() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [customPalettes, setCustomPalettes] = useState<ColorPalette[]>([]);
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
      const fetchedCustomPalettes = await getCustomPalettes();
      setCustomPalettes(fetchedCustomPalettes);
    } catch (error) {
      toast({ variant: "destructive", title: "خطأ", description: "فشل تحميل إعدادات المظهر." });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    const authStatus = sessionStorage.getItem('isMasterAuthenticated');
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
    fetchData();
  };

  const handleColorChange = (
    theme: 'lightTheme' | 'darkTheme',
    colorName: ColorKey,
    hexValue: string
  ) => {
    setIsDirty(true);
    setSiteSettings(prevSettings => {
      if (!prevSettings) return null;
      return {
        ...prevSettings,
        [theme]: {
          ...prevSettings[theme],
          [colorName]: hexToHsl(hexValue),
        },
      };
    });
  };

  const handlePaletteSelect = (palette: { light: ThemeColors, dark: ThemeColors }) => {
    setIsDirty(true);
    setSiteSettings(prev => prev ? ({
      ...prev,
      lightTheme: { ...prev.lightTheme, ...palette.light },
      darkTheme: { ...prev.darkTheme, ...palette.dark },
    }) : null);
    toast({ title: 'تم تطبيق لوحة الألوان', description: 'يمكنك تعديل الألوان فرديًا أو حفظ التغييرات.' });
  }

  const handleSubmit = async () => {
    if (!siteSettings || !referenceBranchId) return;
    setIsSaving(true);
    try {
      const { lightTheme, darkTheme } = siteSettings;
      // These are global theme settings, so they are saved to ALL branches
      const allBranches = await getBranches();
      const batchPromises = allBranches.map(branch => {
        return saveSiteSettings(branch.id, { lightTheme, darkTheme } as SiteSettings);
      });
      await Promise.all(batchPromises);

      setIsDirty(false);
      toast({ title: 'تم الحفظ', description: 'تم حفظ ونشر المظهر العام على كل الفروع.' });

      // Revalidate all branch pages and the root page
      const revalidatePromises = allBranches.map(branch => fetch(`/api/revalidate?path=/${branch.slug}`));
      revalidatePromises.push(fetch('/api/revalidate?path=/admin/theme'));
      revalidatePromises.push(fetch('/api/revalidate?path=/'));
      revalidatePromises.push(fetch('/api/revalidate?path=/admin/settings'));
      await Promise.all(revalidatePromises);

    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل حفظ المظهر العام.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCustomTheme = async (name: string) => {
    if (!siteSettings) return;
    const newPalette: ColorPalette = {
      id: `custom-${Date.now()}`,
      name,
      isCustom: true,
      themes: {
        light: siteSettings.lightTheme,
        dark: siteSettings.darkTheme,
      },
    };

    setIsSaving(true);
    try {
      await saveCustomPalette(newPalette);
      setCustomPalettes(prev => [...prev, newPalette]);
      toast({ title: "تم حفظ المظهر", description: `تم حفظ "${name}" في ثيمات المستخدم.` });
    } catch (error) {
      toast({ variant: "destructive", title: "خطأ", description: "فشل حفظ المظهر المخصص." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCustomTheme = async (id: string) => {
    setIsSaving(true);
    try {
      await deleteCustomPalette(id);
      setCustomPalettes(prev => prev.filter(p => p.id !== id));
      toast({ title: "تم الحذف", description: "تم حذف المظهر المخصص." });
    } catch (error) {
      toast({ variant: "destructive", title: "خطأ", description: "فشل حذف المظهر." });
    } finally {
      setIsSaving(false);
    }
  };

  if (!mounted) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (!isAuthenticated) {
    return <MasterLogin onLoginSuccess={handleLoginSuccess} />;
  }

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (!siteSettings) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Card className="max-w-md text-center">
          <CardHeader>
            <CardTitle>لا يوجد فروع</CardTitle>
            <CardDescription>
              لا يمكن تعديل المظهر العام قبل إنشاء فرع واحد على الأقل.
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

  const allColorFields: { key: ColorKey, label: string }[] = [
    { key: 'background', label: 'الخلفية' },
    { key: 'foreground', label: 'النص الأساسي' },
    { key: 'card', label: 'خلفية البطاقات' },
    { key: 'card-foreground', label: 'نص البطاقات' },
    { key: 'popover', label: 'خلفية العناصر المنبثقة' },
    { key: 'popover-foreground', label: 'نص العناصر المنبثقة' },
    { key: 'primary', label: 'اللون الأساسي' },
    { key: 'primary-foreground', label: 'نص اللون الأساسي' },
    { key: 'secondary', label: 'اللون الثانوي' },
    { key: 'secondary-foreground', label: 'نص اللون الثانوي' },
    { key: 'muted', label: 'اللون الخافت' },
    { key: 'muted-foreground', label: 'نص اللون الخافت' },
    { key: 'accent', label: 'لون التمييز (Accent)' },
    { key: 'accent-foreground', label: 'نص لون التمييز' },
    { key: 'destructive', label: 'لون الحذف/الخطأ' },
    { key: 'destructive-foreground', label: 'نص لون الحذف' },
    { key: 'border', label: 'لون الحدود' },
    { key: 'input', label: 'خلفية حقول الإدخال' },
    { key: 'ring', label: 'لون حلقة التركيز (Ring)' },
  ];

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="py-4 px-6 border-b bg-background sticky top-0 z-20">
        <div className="container mx-auto flex items-center justify-between">
          <Button variant="outline" asChild>
            <Link href="/admin">
              <ArrowRight className="ml-2 h-4 w-4" />
              Back to Admin
            </Link>
          </Button>
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
            <Palette className="w-6 h-6 text-primary" />
            Master Theme Customization
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-full hover:bg-muted"
              aria-label="Toggle theme"
            >
              {mounted && (theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />)}
              {!mounted && <div className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8 mb-24">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Droplets className="w-6 h-6 text-primary" /> لوحات ألوان مقترحة</CardTitle>
            <CardDescription>اختر واحدة من لوحات الألوان كنقطة بداية سريعة، ثم عدّلها كما تشاء من الأسفل.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {defaultColorPalettes.map((palette) => (
              <button
                key={palette.name}
                onClick={() => handlePaletteSelect(palette.themes)}
                className="border-2 border-transparent rounded-lg overflow-hidden transition-all hover:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                aria-label={`Select ${palette.name} theme`}
              >
                <CardTitle className="text-sm p-2 bg-muted">{palette.name}</CardTitle>
                <div className="flex h-16">
                  {Object.values(palette.themes.light).map((color, index) => {
                    const { h, s, l } = parseHsl(color as string);
                    return (<div key={index} style={{ backgroundColor: hslToHex(h, s, l) }} className="flex-1 h-full" />)
                  })}
                </div>
                <div className="flex h-16">
                  {Object.values(palette.themes.dark).map((color, index) => {
                    const { h, s, l } = parseHsl(color as string);
                    return (<div key={index} style={{ backgroundColor: hslToHex(h, s, l) }} className="flex-1 h-full" />)
                  })}
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Library className="w-6 h-6 text-primary" />
              ثيمات المستخدم
            </CardTitle>
            <CardDescription>
              هنا تظهر لوحات الألوان التي قمت بحفظها. يمكنك تطبيقها أو حذفها.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {customPalettes.map((palette) => (
              <div key={palette.id} className="relative group">
                <button
                  onClick={() => handlePaletteSelect(palette.themes)}
                  className="w-full border-2 border-transparent rounded-lg overflow-hidden transition-all hover:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  aria-label={`Select ${palette.name} theme`}
                >
                  <CardTitle className="text-sm p-2 bg-muted">{palette.name}</CardTitle>
                  <div className="flex h-16">
                    {Object.values(palette.themes.light).map((color, index) => {
                      const { h, s, l } = parseHsl(color as string);
                      return (<div key={`l-${index}`} style={{ backgroundColor: hslToHex(h, s, l) }} className="flex-1 h-full" />)
                    })}
                  </div>
                  <div className="flex h-16">
                    {Object.values(palette.themes.dark).map((color, index) => {
                      const { h, s, l } = parseHsl(color as string);
                      return (<div key={`d-${index}`} style={{ backgroundColor: hslToHex(h, s, l) }} className="flex-1 h-full" />)
                    })}
                  </div>
                </button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="icon" className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>هل أنت متأكد من الحذف؟</AlertDialogTitle>
                      <AlertDialogDescription>
                        سيتم حذف المظهر "{palette.name}" بشكل نهائي. لا يمكن التراجع عن هذا الإجراء.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>إلغاء</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDeleteCustomTheme(palette.id!)}>حذف</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
            {customPalettes.length === 0 && <p className="text-muted-foreground col-span-full text-center py-4">لم تقم بحفظ أي ثيمات بعد.</p>}
          </CardContent>
        </Card>


        <div className="grid md:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle>ألوان الوضع الفاتح (Light Mode)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {allColorFields.map(({ key, label }) => {
                const hslValue = siteSettings.lightTheme?.[key] || '0 0% 100%';
                const { h, s, l } = parseHsl(hslValue);
                const hexValue = hslToHex(h, s, l);
                return (
                  <div key={`light-${key}`} className="flex items-center justify-between">
                    <Label htmlFor={`light-${key}`}>{label}</Label>
                    <div className="flex items-center gap-2 p-1 border rounded-md">
                      <Input
                        id={`light-${key}`}
                        type="color"
                        value={hexValue}
                        onChange={(e) => handleColorChange('lightTheme', key, e.target.value)}
                        className="w-10 h-8 p-0 border-none cursor-pointer"
                        style={{ 'backgroundColor': hexValue }}
                      />
                      <span className="text-sm text-muted-foreground font-mono w-28 text-center">{hslValue}</span>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>ألوان الوضع الداكن (Dark Mode)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {allColorFields.map(({ key, label }) => {
                const hslValue = siteSettings.darkTheme?.[key] || '20 14.3% 4.1%';
                const { h, s, l } = parseHsl(hslValue);
                const hexValue = hslToHex(h, s, l);
                return (
                  <div key={`dark-${key}`} className="flex items-center justify-between">
                    <Label htmlFor={`dark-${key}`}>{label}</Label>
                    <div className="flex items-center gap-2 p-1 border rounded-md">
                      <Input
                        id={`dark-${key}`}
                        type="color"
                        value={hexValue}
                        onChange={(e) => handleColorChange('darkTheme', key, e.target.value)}
                        className="w-10 h-8 p-0 border-none cursor-pointer"
                        style={{ 'backgroundColor': hexValue }}
                      />
                      <span className="text-sm text-muted-foreground font-mono w-28 text-center">{hslValue}</span>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
        <div className="flex justify-center mt-8">
          <SaveThemeDialog onSave={handleSaveCustomTheme} />
        </div>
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
                حفظ ونشر المظهر العام
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

