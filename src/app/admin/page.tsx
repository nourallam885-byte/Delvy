'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { getBranches, addBranch, deleteBranch, verifyCredentials, updateBranch, updateBranchOrder, renameBranch } from '@/lib/data-service';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import AdminLogin from '@/components/admin/login';
import AnalyticsDashboard from '@/components/admin/analytics-dashboard';
import type { Branch, BeforeInstallPromptEvent } from '@/types';
import {
  Loader2, PlusCircle, Trash2, LogIn, Building, Upload, Edit,
  Settings, AppWindow, Palette, Sun, Moon, Smile, LayoutDashboard,
  Store, MoreHorizontal, ArrowRight, ArrowUpRight, Search, Plus, ArrowLeft, TrendingUp
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"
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
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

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

function BranchDialog({
  onSave,
  onCancel,
  existingBranch
}: {
  onSave: (branch: Omit<Branch, 'id'>, isEditing: boolean, branchId?: string) => Promise<void>,
  onCancel: () => void,
  existingBranch?: Branch | null
}) {
  const [name, setName] = useState(existingBranch?.name || '');
  const [slug, setSlug] = useState(existingBranch?.slug || '');
  const [image, setImage] = useState(existingBranch?.image || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const isEditing = !!existingBranch;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const imageUrl = await compressAndUploadImage(file);
    setIsUploading(false);

    if (imageUrl) {
      setImage(imageUrl);
      toast({ title: 'نجاح', description: 'تم رفع الصورة بنجاح.' });
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل رفع الصورة.' });
    }
  };


  const isSlugChanged = isEditing && slug !== (existingBranch?.slug || '');

  const handleSave = async () => {
    if (!name || !slug) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الرجاء ملء جميع الحقول.' });
      return;
    }
    setIsSaving(true);
    try {
      const branchData = { name, slug, image };
      await onSave(branchData, isEditing, existingBranch?.id);
      toast({ title: 'نجاح', description: isEditing ? 'تم تعديل الفرع.' : 'تم إضافة الفرع.' });
      onCancel();
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: (error as Error).message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setName(newName);
    if (!isEditing) {
      const newSlug = newName.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      setSlug(newSlug);
    }
  }

  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogContent className="sm:max-w-[500px] border-0 shadow-2xl bg-card/95 backdrop-blur-xl">
        <DialogHeader className="text-right border-b border-border/50 pb-4">
          <DialogTitle className="text-xl font-bold">{isEditing ? 'تعديل بيانات الفرع' : 'إضافة فرع جديد'}</DialogTitle>
        </DialogHeader>
        <div className="py-6 space-y-6">
          <div className="grid gap-2 text-right">
            <Label htmlFor="branch-name" className="text-base font-medium">اسم الفرع</Label>
            <Input id="branch-name" value={name} onChange={handleNameChange} placeholder="مثال: فرع وسط البلد" className="text-right h-11 bg-muted/30 border-border/50 focus:border-primary/50" />
          </div>
          <div className="grid gap-2 text-right">
            <Label htmlFor="branch-slug" className="text-base font-medium">رابط الفرع (Slug)</Label>
            <Input
              id="branch-slug"
              value={slug}
              onChange={(e) => {
                const sanitized = e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
                setSlug(sanitized);
              }}
              placeholder="example-branch"
              className="font-mono text-sm text-right h-11 bg-muted/30 border-border/50 focus:border-primary/50"
              dir="ltr"
            />
            {isSlugChanged && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-700/40 p-3 text-right">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-300 mb-1">⚠️ تحذير: سيتغير رابط الفرع</p>
                <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
                  الرابط القديم{' '}
                  <code className="font-mono bg-amber-100 dark:bg-amber-900/50 px-1 py-0.5 rounded text-[11px]">{existingBranch?.slug}</code>{' '}
                  لن يعمل بعد الحفظ. سيتم نقل جميع البيانات تلقائياً إلى الرابط الجديد.
                </p>
              </div>
            )}
          </div>
          <div className="grid gap-2 text-right">
            <Label className="text-base font-medium">صورة الفرع</Label>
            <div className="mt-2 group relative w-full h-48 rounded-xl overflow-hidden border-2 border-dashed border-muted-foreground/20 bg-muted/10 hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => document.getElementById('branch-image-upload')?.click()}>
              {image ? (
                <>
                  <Image
                    src={image}
                    alt={name || 'Preview'}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <p className="text-white font-medium">انقر لتغيير الصورة</p>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  {isUploading ? <Loader2 className="h-8 w-8 animate-spin mb-2" /> : <Upload className="h-8 w-8 mb-2 opacity-50" />}
                  <span className="text-sm">اضغط لرفع صورة</span>
                  <span className="text-xs opacity-70 mt-1">600x400 يفضل</span>
                </div>
              )}
              <Input id="branch-image-upload" type="file" className="hidden" onChange={handleImageUpload} accept="image/*" disabled={isUploading} />
            </div>
          </div>
        </div>
        <DialogFooter className="flex-row-reverse sm:justify-start gap-2 border-t border-border/50 pt-4">
          <Button onClick={handleSave} disabled={isSaving || isUploading} className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-11 rounded-lg">
            {isSaving && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            حفظ التغييرات
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={isSaving} className="flex-1 h-11 rounded-lg">إلغاء</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteBranchDialog({ branch, onConfirmDelete }: { branch: Branch, onConfirmDelete: (branchId: string) => Promise<void> }) {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const { toast } = useToast();

  const verify = async () => {
    setIsLoading(true);
    const valid = await verifyCredentials({ password });
    setIsLoading(false);
    if (valid) setIsVerified(true);
    else toast({ variant: "destructive", title: "خطأ", description: "كلمة المرور غير صحيحة" });
  };

  const confirm = async () => {
    setIsLoading(true);
    await onConfirmDelete(branch.id);
    setIsLoading(false);
    setIsOpen(false);
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(v) => { setIsOpen(v); if (!v) { setPassword(''); setIsVerified(false); } }}>
      <AlertDialogTrigger asChild>
        <button className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-md transition-colors text-right">
          <Trash2 className="h-4 w-4" />
          حذف الفرع
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="border-0 shadow-2xl bg-card/95 backdrop-blur-xl">
        <AlertDialogHeader className="text-right">
          <AlertDialogTitle className="text-destructive font-bold flex items-center gap-2 justify-end">
            حذف فرع {branch.name}
            <Trash2 className="w-5 h-5" />
          </AlertDialogTitle>
          <AlertDialogDescription className="text-right">
            سيتم حذف الفرع وجميع محتوياته بشكل نهائي. يرجى إدخال كلمة المرور للتأكيد.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {!isVerified ? (
          <div className="flex gap-2 py-4">
            <Button onClick={verify} disabled={isLoading} variant="secondary">
              {isLoading ? <Loader2 className="animate-spin" /> : "تحقق"}
            </Button>
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور" className="text-right" />
          </div>
        ) : (
          <div className="py-4 bg-destructive/10 p-3 rounded-lg text-destructive text-sm font-semibold text-center border border-destructive/20">
            تم التحقق! هل أنت متأكد تمامًا؟
          </div>
        )}
        <AlertDialogFooter className="flex-row-reverse sm:justify-start gap-2">
          <AlertDialogAction onClick={confirm} disabled={!isVerified || isLoading} className="flex-1 bg-destructive hover:bg-destructive/90 text-white font-bold h-11">
            تأكيد الحذف النهائي
          </AlertDialogAction>
          <AlertDialogCancel className="flex-1 h-11">إلغاء</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function AdminRootPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setMounted(true);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Restricted Access Check
        try {
          // Dynamic import to avoid circular dependency if any (though getAdminRole is fine)
          const { getAdminRole } = await import('@/lib/data-service');
          const roleData = await getAdminRole(user.email || '');

          if (roleData && roleData.role === 'manager' && roleData.branchId) {
            router.replace(`/admin/${roleData.branchId}`);
            return; // Stop further loading of main dashboard
          }
        } catch (e) {
          console.error("Role check failed", e);
        }

        setIsAuthenticated(true);
        fetchData();
      } else {
        setIsAuthenticated(false);
        setIsLoading(false);
      }
    });

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      unsubscribe();
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const fetchedBranches = await getBranches();
      setBranches(fetchedBranches);
    } catch (error) {
      toast({ variant: "destructive", title: "خطأ", description: "فشل تحميل البيانات." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSuccess = async () => {
    // Auth detection handled by onAuthStateChanged
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAuthenticated(false);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const handleSaveBranch = async (branchData: Omit<Branch, 'id'>, isEditing: boolean, branchId?: string) => {
    if (isEditing && branchId) {
      if (branchData.slug && branchData.slug !== branchId) {
        // Slug changed → full migration to new document ID
        await renameBranch(branchId, branchData.slug, { name: branchData.name, image: branchData.image });
        await fetch(`/api/revalidate?path=/${branchData.slug}`);
      } else {
        await updateBranch(branchId, { name: branchData.name, image: branchData.image });
      }
    } else {
      await addBranch(branchData);
    }
    await fetchData();
    await fetch(`/api/revalidate?path=/`);
  };

  const handleDeleteBranch = async (branchId: string) => {
    try {
      await deleteBranch(branchId);
      toast({ title: 'نجاح', description: 'تم حذف الفرع.' });
      await fetchData();
      await fetch(`/api/revalidate?path=/`);
    } catch (e) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل الحذف.' });
    }
  }

  const openDialog = (branch?: Branch) => {
    setEditingBranch(branch || null);
    setShowDialog(true);
  }

  const handleInstallClick = async () => {
    if (installPromptEvent) {
      await installPromptEvent.prompt();
      const { outcome } = await installPromptEvent.userChoice;
      if (outcome === 'accepted') setInstallPromptEvent(null);
    } else {
      toast({
        title: "تثبيت التطبيق يدوياً",
        description: "إذا لم تظهر نافذة التثبيت، اضغط على إعدادات المتصفح (⋮) واختر 'تثبيت التطبيق' أو 'Add to Home Screen'.",
        duration: 5000,
      });
    }
  };

  const handleMoveBranch = async (e: React.MouseEvent, branch: Branch, direction: 'prev' | 'next') => {
    e.stopPropagation();

    // Sort branches by current visible order (index in array)
    const currentIndex = branches.findIndex(b => b.id === branch.id);
    if (currentIndex === -1) return;

    const newBranches = [...branches];

    if (direction === 'prev' && currentIndex > 0) {
      // Swap with previous (visually right)
      [newBranches[currentIndex], newBranches[currentIndex - 1]] = [newBranches[currentIndex - 1], newBranches[currentIndex]];
    } else if (direction === 'next' && currentIndex < newBranches.length - 1) {
      // Swap with next (visually left)
      [newBranches[currentIndex], newBranches[currentIndex + 1]] = [newBranches[currentIndex + 1], newBranches[currentIndex]];
    } else {
      return;
    }

    // Update display orders in state
    const updates = newBranches.map((b, index) => ({
      id: b.id,
      displayOrder: index + 1
    }));

    // Update state immediately for UI responsiveness
    setBranches(newBranches);

    try {
      await updateBranchOrder(updates);
      await fetch(`/api/revalidate?path=/`);
    } catch (err) {
      toast({ variant: "destructive", title: "فشل تغيير الترتيب" });
      fetchData(); // Revert
    }
  };

  if (!mounted) return null;
  if (!isAuthenticated) return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  if (isLoading) return <div className="flex h-screen items-center justify-center bg-background"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;

  const quickActions = [
    {
      title: "إعدادات الموقع",
      icon: Settings,
      href: "/admin/settings",
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-100/50 dark:bg-blue-500/10",
      desc: "الهوية، الصور، والأمان"
    },

    {
      title: "إدارة المود",
      icon: Smile,
      href: "/admin/moods",
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-100/50 dark:bg-amber-500/10",
      desc: "تفعيل وتخصيص الفلتر"
    },
    {
      title: "إدارة الأسعار",
      icon: TrendingUp,
      href: "/admin/pricing",
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-100/50 dark:bg-emerald-500/10",
      desc: "تحديث الأسعار (زيادة/نقصان)"
    },
    {
      title: "تثبيت التطبيق",
      icon: AppWindow,
      onClick: handleInstallClick,
      // disabled: !installPromptEvent, // Removed as requested
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-100/50 dark:bg-green-500/10",
      desc: "تحميل نسخة PWA"
    },
  ];

  return (
    <div className="min-h-screen bg-background font-body text-foreground pb-20" dir="rtl">
      {/* Background Gradients */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background -z-10" />

      {/* Modern Header */}
      <header className="sticky top-0 z-40 bg-background/60 backdrop-blur-xl border-b border-border/50">
        <div className="container mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-primary/10 w-10 h-10 rounded-xl flex items-center justify-center border border-primary/20">
              <LayoutDashboard className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold">لوحة التحكم</h1>
              <p className="text-xs text-muted-foreground">نظام إدارة الفروع الذكي</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-full hover:bg-muted/50 transition-colors"
            >
              <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0 text-amber-500" />
              <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100 text-indigo-400" />
            </Button>

            <div className="h-6 w-px bg-border/50 hidden sm:block"></div>

            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-destructive gap-2 rounded-full px-4 hidden sm:flex">
              <span>خروج</span>
              <LogIn className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 md:px-8 py-8 space-y-12">
        <AnalyticsDashboard />

        {/* Quick Actions Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">الوصول السريع</h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action, idx) => {
              const CardWrapper = action.href ? Link : 'div';
              const wrapperProps = action.href ? { href: action.href } : { onClick: action.onClick };

              return (
                // @ts-ignore
                <CardWrapper
                  key={idx}
                  {...wrapperProps}
                  className={cn(
                    "group block relative p-6 rounded-2xl border bg-card/50 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer overflow-hidden"
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent to-muted/20 opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="relative z-10 flex flex-col items-center text-center gap-4">
                    <div className={cn("p-4 rounded-2xl transition-transform group-hover:scale-110 shadow-sm", action.bg)}>
                      <action.icon className={cn("w-6 h-6", action.color)} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-bold text-base group-hover:text-primary transition-colors">{action.title}</h3>
                      <p className="text-xs text-muted-foreground/80">{action.desc}</p>
                    </div>
                  </div>
                </CardWrapper>
              )
            })}
          </div>
        </section>

        {/* Branches Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Store className="w-6 h-6 text-primary" />
                فروعنا
                <span className="text-sm font-normal text-muted-foreground bg-muted/50 px-3 py-0.5 rounded-full border">
                  {branches.length}
                </span>
              </h2>
              <p className="text-sm text-muted-foreground">إدارة محتوى وقوائم الفروع</p>
            </div>

            <Button
              onClick={() => openDialog()}
              className="gap-2 rounded-full px-6 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all font-bold h-11"
            >
              <Plus className="w-5 h-5" />
              <span>إضافة فرع جديد</span>
            </Button>
          </div>

          {branches.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-20 px-4 bg-muted/20 border-2 border-dashed border-muted-foreground/10 rounded-3xl text-center"
            >
              <div className="w-20 h-20 bg-muted/50 rounded-full flex items-center justify-center mb-6">
                <Store className="w-10 h-10 text-muted-foreground/30" />
              </div>
              <h3 className="text-xl font-bold mb-2">لا توجد فروع مضافة</h3>
              <p className="text-muted-foreground mb-8 max-w-sm mx-auto">لم تقم بإضافة أي فروع حتى الآن. أضف فرعك الأول وابدأ في تخصيص قائمة الطعام.</p>
              <Button onClick={() => openDialog()} size="lg" className="rounded-full font-bold px-8">
                إضافة الفرع الأول
              </Button>
            </motion.div>
          ) : (
            <>
              {/* Desktop Grid View */}
              <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                <AnimatePresence>
                  {branches.map((branch, i) => (
                    <motion.div
                      key={branch.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.4 }}
                    >
                      <div className="group relative bg-card hover:bg-card/80 border rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 h-full flex flex-col">
                        {/* Image Area */}
                        <div className="relative aspect-[4/3] overflow-hidden cursor-pointer" onClick={() => router.push(`/admin/${branch.slug}`)}>
                          <Image
                            src={branch.image || 'https://placehold.co/600x400'}
                            alt={branch.name}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                          {/* Branch Name Overlay */}
                          <div className="absolute bottom-0 right-0 left-0 p-5 text-white">
                            <h3 className="font-bold text-xl mb-0.5 leading-tight">{branch.name}</h3>
                            <p className="text-[10px] font-mono opacity-70 tracking-wider uppercase">{branch.slug}</p>
                          </div>

                          {/* Context Menu */}
                          <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md border-0 text-white shadow-sm">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel className="text-right">إدارة الفرع</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => router.push(`/admin/${branch.slug}`)} className="flex-row-reverse justify-between cursor-pointer">
                                  <span>لوحة التحكم</span>
                                  <LayoutDashboard className="w-4 h-4 ml-2 opacity-50" />
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openDialog(branch)} className="flex-row-reverse justify-between cursor-pointer">
                                  <span>تعديل البيانات</span>
                                  <Edit className="w-4 h-4 ml-2 opacity-50" />
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <div className="p-1">
                                  <DeleteBranchDialog branch={branch} onConfirmDelete={handleDeleteBranch} />
                                </div>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        {/* Action Footer */}
                        <div className="p-4 mt-auto border-t bg-muted/5 flex flex-col gap-3">
                          <Button
                            onClick={() => router.push(`/admin/${branch.slug}`)}
                            className="w-full rounded-xl font-bold bg-primary/10 text-primary hover:bg-primary hover:text-white shadow-none hover:shadow-md transition-all h-10"
                          >
                            إدارة المنيو
                          </Button>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 bg-background/50 rounded-lg p-1 border shadow-sm">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={(e) => handleMoveBranch(e, branch, 'prev')}
                                disabled={i === 0}
                                className="h-7 w-7 rounded-md hover:bg-muted"
                                title="تحريك لليمين (ترتيب أعلى)"
                              >
                                <ArrowRight className="w-4 h-4" />
                              </Button>
                              <div className="w-px h-4 bg-border"></div>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={(e) => handleMoveBranch(e, branch, 'next')}
                                disabled={i === branches.length - 1}
                                className="h-7 w-7 rounded-md hover:bg-muted"
                                title="تحريك لليسار (ترتيب أقل)"
                              >
                                <ArrowLeft className="w-4 h-4" />
                              </Button>
                            </div>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => window.open(`/${branch.slug}`, '_blank')}
                              className="rounded-lg text-xs text-muted-foreground hover:text-primary gap-2 h-8 px-3"
                              title="عرض الموقع"
                            >
                              <span>عرض الموقع</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Mobile List View */}
              <div className="md:hidden space-y-3">
                <AnimatePresence>
                  {branches.map((branch, i) => (
                    <motion.div
                      key={branch.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <div className="flex items-center gap-4 p-3 bg-card border rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                        {/* Thumbnail */}
                        <div
                          className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-border/50 shadow-sm cursor-pointer hover:opacity-90 active:scale-95 transition-all"
                          onClick={() => router.push(`/admin/${branch.slug}`)}
                        >
                          <Image
                            src={branch.image || 'https://placehold.co/600x400'}
                            alt={branch.name}
                            fill
                            className="object-cover"
                          />
                        </div>

                        {/* Info */}
                        <div
                          className="flex-1 min-w-0 text-right cursor-pointer group"
                          onClick={() => router.push(`/admin/${branch.slug}`)}
                        >
                          <h3 className="font-bold text-base leading-tight mb-1 text-primary group-hover:underline decoration-primary/30 underline-offset-4 transition-all">{branch.name}</h3>
                          <p className="text-[10px] text-muted-foreground font-mono truncate bg-muted/50 inline-block px-1.5 py-0.5 rounded-md border" dir="ltr">{branch.slug}</p>
                        </div>

                        {/* Arrows for Sorting (Mobile) */}
                        <div className="flex flex-col gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => handleMoveBranch(e, branch, 'prev')}
                            disabled={i === 0}
                            className="h-6 w-6 rounded-full hover:bg-muted"
                          >
                            <ArrowUpRight className="w-3 h-3 rotate-[-45deg]" /> {/* Up */}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => handleMoveBranch(e, branch, 'next')}
                            disabled={i === branches.length - 1}
                            className="h-6 w-6 rounded-full hover:bg-muted"
                          >
                            <ArrowUpRight className="w-3 h-3 rotate-[135deg]" /> {/* Down */}
                          </Button>
                        </div>

                        {/* Menu Actions */}
                        <div className="flex items-center gap-1 border-r pr-2 mr-1">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full">
                                <MoreHorizontal className="w-5 h-5 text-muted-foreground" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel className="text-right">إدارة الفرع</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onSelect={() => router.push(`/admin/${branch.slug}`)} className="flex-row-reverse justify-between cursor-pointer">
                                <span>لوحة التحكم</span>
                                <LayoutDashboard className="w-4 h-4 ml-2 opacity-50" />
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => openDialog(branch)} className="flex-row-reverse justify-between cursor-pointer">
                                <span>تعديل البيانات</span>
                                <Edit className="w-4 h-4 ml-2 opacity-50" />
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => window.open(`/${branch.slug}`, '_blank')} className="flex-row-reverse justify-between cursor-pointer">
                                <span>عرض الموقع</span>
                                <ArrowUpRight className="w-4 h-4 ml-2 opacity-50" />
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <div className="p-1"><DeleteBranchDialog branch={branch} onConfirmDelete={handleDeleteBranch} /></div>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </>
          )}
        </section>
      </main>

      {/* Dialog for Add/Edit */}
      <AnimatePresence>
        {showDialog && (
          <BranchDialog
            onSave={handleSaveBranch}
            onCancel={() => setShowDialog(false)}
            existingBranch={editingBranch}
          />
        )}
      </AnimatePresence>
    </div >
  );
}
