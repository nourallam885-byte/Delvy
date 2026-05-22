

'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Save, Trash2, X, Loader2, Upload, GripVertical, QrCode, Download, EyeOff, Settings as SettingsIcon, AppWindow, ImagePlus, Edit, PlusCircle, Info, Share2, LayoutTemplate, LayoutGrid, Star, Settings2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { MenuCategory, MenuItem, SiteSettings, CarouselMode, SocialLink, OfferSlide, CategoryAddon, CategoryAddonOption } from '@/types';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScrollArea } from '../ui/scroll-area';
import { Checkbox } from '../ui/checkbox';
import { saveCategory, saveItem, saveSiteSettings, saveOffer } from '@/lib/data-service';
import { v4 as uuidv4 } from 'uuid';
import { Separator } from '../ui/separator';
import QRCode from 'qrcode';
import QRCodeStyling from 'qr-code-styling';
import { Switch } from '../ui/switch';
import { MOODS } from '@/lib/mood-constants';
import { getMoodSettings } from '@/lib/data-service';
import { Badge } from '@/components/ui/badge';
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
    if (result.success) {
      return result.data.url;
    } else {
      console.error('ImgBB upload failed:', result);
      return null;
    }
  } catch (error) {
    console.error('Error compressing or uploading image:', error);
    return null;
  }
}


type CategoryFormProps = {
  branchId: string;
  category?: MenuCategory | null;
  onCancel: () => void;
  onSave: () => void;
};

export function CategoryForm({ branchId, category, onCancel, onSave }: CategoryFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    id: category?.id || `cat-${uuidv4()}`,
    name: category?.name || '',
    image: category?.image || 'https://picsum.photos/300/200',
    displayOrder: category?.displayOrder || 99,
    isMainCourseCategory: category?.isMainCourseCategory || false,
    addon: category?.addon || undefined as CategoryAddon | undefined,
  });

  const [hasAddon, setHasAddon] = useState(!!category?.addon);

  const handleAddonToggle = (enabled: boolean) => {
    setHasAddon(enabled);
    if (enabled && !formData.addon) {
      setFormData({ ...formData, addon: { name: '', options: [{ label: '', price: 0 }] } });
    } else if (!enabled) {
      setFormData({ ...formData, addon: undefined });
    }
  };

  const handleAddonNameChange = (name: string) => {
    if (formData.addon) {
      setFormData({ ...formData, addon: { ...formData.addon, name } });
    }
  };

  const handleAddonOptionChange = (index: number, field: 'label' | 'price', value: string | number) => {
    if (formData.addon) {
      const newOptions = [...formData.addon.options];
      newOptions[index] = { ...newOptions[index], [field]: field === 'price' ? Number(value) : value };
      setFormData({ ...formData, addon: { ...formData.addon, options: newOptions } });
    }
  };

  const addAddonOption = () => {
    if (formData.addon) {
      setFormData({ ...formData, addon: { ...formData.addon, options: [...formData.addon.options, { label: '', price: 0 }] } });
    }
  };

  const removeAddonOption = (index: number) => {
    if (formData.addon && formData.addon.options.length > 1) {
      setFormData({ ...formData, addon: { ...formData.addon, options: formData.addon.options.filter((_, i) => i !== index) } });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const imageUrl = await compressAndUploadImage(file);
    setIsUploading(false);

    if (imageUrl) {
      setFormData({ ...formData, image: imageUrl });
      toast({ title: 'نجاح', description: 'تم رفع الصورة بنجاح.' });
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل رفع الصورة. الرجاء المحاولة مرة أخرى.' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveCategory(branchId, formData);
      toast({ title: 'تم الحفظ', description: 'تم حفظ بيانات الصنف الرئيسي بنجاح.' });
      onSave();
      onCancel();
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل حفظ بيانات الصنف الرئيسي.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent
        className="max-w-[95vw] md:max-w-lg p-0 overflow-hidden bg-background border-border shadow-2xl rounded-2xl md:rounded-3xl gap-0"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="px-6 py-5 border-b bg-muted/10">
          <DialogTitle className="text-right text-xl font-bold flex items-center gap-2 text-primary justify-end">
            {category ? 'تعديل القسم' : 'إضافة قسم جديد'}
            {category ? <Edit className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[75vh]" dir="rtl">
          <form onSubmit={handleSubmit} className="grid px-6 py-6 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-right block font-semibold text-foreground/90">اسم القسم</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background transition-colors text-lg"
                placeholder="مثل: المشروبات الساخنة"
              />
            </div>

            <div className="space-y-4 pt-2">
              <Label className="text-right block font-semibold text-foreground/90">صورة القسم</Label>
              <div
                onClick={() => document.getElementById('category-image-upload')?.click()}
                className={cn(
                  "relative w-full aspect-video rounded-xl overflow-hidden cursor-pointer border-2 border-dashed border-muted transition-all group",
                  !formData.image ? "bg-muted/10 hover:bg-muted/20 hover:border-primary/50" : "border-transparent"
                )}
              >
                {formData.image ? (
                  <>
                    <Image src={formData.image} alt={formData.name || 'Category'} fill className="object-cover transition-transform group-hover:scale-105" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                      <span className="text-white font-bold flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full border border-white/20">
                        <Upload className="w-4 h-4" /> تغيير الصورة
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-4 text-center">
                    <div className="p-3 bg-muted rounded-full mb-2 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <ImagePlus className="w-8 h-8" />
                    </div>
                    <span className="font-medium">اضغط لرفع صورة</span>
                  </div>
                )}
                <Input id="category-image-upload" type="file" className="hidden" onChange={handleImageUpload} accept="image/*" disabled={isUploading} />
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-muted/10 rounded-xl border border-border/50">
              <Checkbox
                id="isMainCourseCategory"
                checked={formData.isMainCourseCategory}
                onCheckedChange={(checked) => setFormData({ ...formData, isMainCourseCategory: !!checked })}
                className="w-5 h-5 border-2"
              />
              <label
                htmlFor="isMainCourseCategory"
                className="text-sm font-medium leading-none cursor-pointer flex-1 text-right"
              >
                اعتباره قسماً رئيسياً في مقترحات الميزانية
              </label>
            </div>

            {/* Addon Section */}
            <div className="space-y-4 p-4 bg-muted/10 rounded-xl border border-border/50">
              <div className="flex items-center justify-between">
                <Switch
                  id="hasAddon"
                  checked={hasAddon}
                  onCheckedChange={handleAddonToggle}
                />
                <Label htmlFor="hasAddon" className="text-sm font-semibold cursor-pointer">
                  إضافة ميزة للقسم (اختياري)
                </Label>
              </div>

              {hasAddon && formData.addon && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="space-y-2">
                    <Label className="text-right block text-sm font-medium text-foreground/80">اسم الميزة</Label>
                    <Input
                      value={formData.addon.name}
                      onChange={(e) => handleAddonNameChange(e.target.value)}
                      placeholder="مثل: حشو الأطراف"
                      className="text-right h-10 bg-background border-border/50"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Button type="button" size="sm" variant="ghost" onClick={addAddonOption} className="h-7 text-xs text-primary hover:text-primary hover:bg-primary/10 gap-1 rounded-full px-2">
                        <PlusCircle className="w-3 h-3" /> إضافة قيمة
                      </Button>
                      <Label className="text-right block text-sm font-medium text-foreground/80">قيم الميزة</Label>
                    </div>
                    {formData.addon.options.map((option, index) => (
                      <div key={index} className="flex gap-2 items-center animate-in slide-in-from-right-4 fade-in duration-300">
                        <Input
                          className="flex-1 text-right bg-background text-sm"
                          placeholder="مثل: حشو أطراف وسط"
                          value={option.label}
                          onChange={(e) => handleAddonOptionChange(index, 'label', e.target.value)}
                        />
                        <div className="relative w-24">
                          <Input
                            type="number"
                            className="pl-7 text-right font-mono bg-background text-sm"
                            placeholder="0"
                            value={option.price}
                            onChange={(e) => handleAddonOptionChange(index, 'price', e.target.value)}
                          />
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-bold">EGP</span>
                        </div>
                        {formData.addon!.options.length > 1 && (
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-red-500 hover:bg-red-50 rounded-full" onClick={() => removeAddonOption(index)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t bg-muted/5 flex items-center justify-between gap-4 sticky bottom-0 backdrop-blur-xl -mx-6 -mb-6 mt-2" dir="rtl">
              <Button
                type="submit"
                disabled={isSaving || isUploading}
                className="min-w-[120px] font-bold rounded-xl shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 flex-row-reverse"
              >
                {isSaving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
                حفظ
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onCancel}
                disabled={isSaving}
                className="text-muted-foreground hover:text-foreground"
              >
                إلغاء
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

type ItemFormProps = {
  branchId: string;
  item?: (MenuItem & { categoryName?: string }) | null;
  categories: MenuCategory[];
  onCancel: () => void;
  onSave: () => void;
};

export function ItemForm({ branchId, item, categories, onCancel, onSave }: ItemFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const moodFeatureEnabled = true;
  const [isUploading, setIsUploading] = useState(false);
  const [updateImagesInAllBranches, setUpdateImagesInAllBranches] = useState(false);

  // Clean initial image state (remove placeholder if it's the default one to show "upload" state)
  const initialImage = item?.image && item.image !== 'https://picsum.photos/300/300' ? item.image : '';

  const [formData, setFormData] = useState({
    id: item?.id || `item-${uuidv4()}`,
    name: item?.name || '',
    description: item?.description || '',
    image: initialImage,
    images: item?.images || [],
    category: item?.category || categories[0]?.id || '',
    prices: item?.prices.length ? item.prices : [{ label: 'السعر', price: 0 }],
    displayOrder: item?.displayOrder || 99,
    moods: item?.moods || [],
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const imageUrl = await compressAndUploadImage(file);
    setIsUploading(false);

    if (imageUrl) {
      if (index === -1) { // Main image
        setFormData(prev => ({ ...prev, image: imageUrl }));
      } else { // Additional image (Append to end if index is length, else replace)
        const newImages = [...formData.images];
        if (index === formData.images.length) {
          newImages.push(imageUrl);
        } else {
          newImages[index] = imageUrl;
        }
        setFormData(prev => ({ ...prev, images: newImages }));
      }
      toast({ title: 'نجاح', description: 'تم رفع الصورة بنجاح.' });
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل رفع الصورة. الرجاء المحاولة مرة أخرى.' });
    }
  };

  const removeAdditionalImage = (index: number) => {
    setFormData(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }))
  }

  const handlePriceChange = (index: number, field: 'label' | 'price', value: string | number) => {
    const newPrices = [...formData.prices];
    newPrices[index] = { ...newPrices[index], [field]: value };
    setFormData({ ...formData, prices: newPrices });
  };

  const addPrice = () => {
    setFormData({ ...formData, prices: [...formData.prices, { label: '', price: 0 }] });
  };

  const removePrice = (index: number) => {
    const newPrices = formData.prices.filter((_, i) => i !== index);
    setFormData({ ...formData, prices: newPrices });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const itemToSave: MenuItem = {
      ...formData,
      image: formData.image || 'https://picsum.photos/300/300', // Fallback if empty on save, though UI encourages upload
      prices: formData.prices.map(p => ({
        ...p,
        price: Number(p.price) || 0,
      })),
      moods: formData.moods,
    };

    try {
      await saveItem(branchId, itemToSave, updateImagesInAllBranches);
      toast({ title: 'تم الحفظ', description: 'تم حفظ بيانات الصنف بنجاح.' });
      onSave();
      onCancel();
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل حفظ بيانات الصنف.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent
        className="max-w-[95vw] md:max-w-xl p-0 overflow-hidden bg-background border-border shadow-2xl rounded-2xl md:rounded-3xl gap-0"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="px-6 py-5 border-b bg-muted/10">
          <DialogTitle className="text-right text-xl font-bold flex items-center gap-2 text-primary">
            {item ? <Edit className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
            {item ? 'تعديل بيانات الصنف' : 'إضافة صنف جديد'}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[75vh]" dir="rtl">
          <form onSubmit={handleSubmit}>
            <div className="p-6 space-y-6">

              {/* Basic Info Section */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-right block font-semibold text-foreground/90">اسم الصنف</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background transition-colors text-lg"
                    placeholder="مثل: بيتزا سوبر سوبريم"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category" className="text-right block font-semibold text-foreground/90">القائمة التابعة له</Label>
                  <Select value={formData.category} onValueChange={value => setFormData({ ...formData, category: value })}>
                    <SelectTrigger id="category" className="h-11 bg-muted/20 border-border/50 flex-row-reverse">
                      <SelectValue placeholder="اختر القائمة" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id} className="text-right flex-row-reverse">{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Image Upload Section */}
              <div className="space-y-4 pt-2">
                <Label className="text-right block font-semibold text-foreground/90">صورة الصنف</Label>

                {/* Main Image Banner */}
                <div
                  onClick={(e) => { e.stopPropagation(); document.getElementById('main-image-upload')?.click(); }}
                  className={cn(
                    "relative w-full aspect-square rounded-xl overflow-hidden cursor-pointer border-2 border-dashed border-muted transition-all group",
                    !formData.image ? "bg-muted/10 hover:bg-muted/20 hover:border-primary/50" : "border-transparent"
                  )}
                >
                  {formData.image ? (
                    <>
                      <Image src={formData.image} alt="Cover" fill className="object-cover transition-transform group-hover:scale-105" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                        <span className="text-white font-bold flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full border border-white/20">
                          <Upload className="w-4 h-4" /> تغيير الصورة
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-4 text-center">
                      <div className="p-3 bg-muted rounded-full mb-2 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        <ImagePlus className="w-8 h-8" />
                      </div>
                      <span className="font-medium">اضغط لرفع صورة أساسية</span>
                      <span className="text-xs opacity-70 mt-1">يفضل صورة بالعرض عالية الجودة</span>
                    </div>
                  )}
                  <Input id="main-image-upload" type="file" className="hidden" onChange={(e) => handleImageUpload(e, -1)} accept="image/*" disabled={isUploading} />
                </div>

                {/* Gallery Grid */}
                {formData.image && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                    <div className="flex justify-between items-center px-1">
                      <Label className="text-xs text-muted-foreground">صور إضافية (معرض)</Label>
                      {isUploading && <span className="text-xs text-primary flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جاري الرفع...</span>}
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                      {formData.images.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border bg-background group shadow-sm">
                          <Image src={img} alt={`Gallery ${idx}`} fill className="object-cover" />
                          <button
                            type="button"
                            onClick={() => removeAdditionalImage(idx)}
                            className="absolute top-1 left-1 bg-red-500/90 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100 transition-all hover:bg-red-600 shadow-sm"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); document.getElementById('gallery-upload')?.click(); }}
                        disabled={isUploading}
                        className="aspect-square rounded-lg border-2 border-dashed border-muted hover:border-primary/50 hover:bg-muted/20 text-muted-foreground hover:text-primary flex flex-col items-center justify-center transition-all gap-1"
                      >
                        <Plus className="w-5 h-5" />
                        <span className="text-[10px] font-bold">إضافة</span>
                      </button>
                      <Input id="gallery-upload" type="file" className="hidden" onChange={(e) => handleImageUpload(e, formData.images.length)} accept="image/*" disabled={isUploading} />
                    </div>
                  </div>
                )}

                {item && (
                  <div className="flex items-center gap-2 mt-4 p-3 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-lg">
                    <Checkbox
                      id="update-all-branches"
                      checked={updateImagesInAllBranches}
                      onCheckedChange={(checked) => setUpdateImagesInAllBranches(!!checked)}
                    />
                    <div className="space-y-1">
                      <Label htmlFor="update-all-branches" className="text-sm font-medium cursor-pointer text-right block">تحديث الصور في كل الفروع</Label>
                      <p className="text-[10px] text-muted-foreground text-right">سيتم تطبيق الصورة الرئيسية وصور المعرض على أي صنف بنفس الاسم في الفروع الأخرى.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Description / Ingredients */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-right block font-semibold text-foreground/90">المكونات / الوصف</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="اكتب وصفاً شهياً أو قائمة المكونات..."
                  className="text-right bg-muted/20 border-border/50 min-h-[80px] focus:bg-background transition-colors resize-none"
                  dir="rtl"
                />
                {formData.description && (
                  <div className="flex flex-wrap gap-2 justify-start mt-2 animate-in fade-in slide-in-from-top-1">
                    {formData.description.split('-').map((item, index) => item.trim() && (
                      <span key={index} className="text-xs font-medium bg-primary/10 text-primary px-2.5 py-1 rounded-full border border-primary/20">
                        {item.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Price Section */}
              <div className="space-y-3 bg-muted/10 p-4 rounded-xl border border-border/50">
                <div className="flex justify-between items-center">
                  <Label className="font-bold text-foreground/90">الأسعار والأحجام</Label>
                  <Button type="button" size="sm" variant="ghost" onClick={addPrice} className="h-8 text-primary hover:text-primary hover:bg-primary/10 gap-1 rounded-full px-3">
                    <PlusCircle className="w-4 h-4" /> إضافة حجم آخر
                  </Button>
                </div>
                <div className="space-y-3">
                  {formData.prices.map((price, index) => (
                    <div key={index} className="flex gap-3 items-center animate-in slide-in-from-right-4 fade-in duration-300">
                      <Input
                        className="flex-1 text-right bg-background"
                        placeholder="اسم الحجم (مثال: كبير)"
                        value={price.label}
                        onChange={e => handlePriceChange(index, 'label', e.target.value)}
                        required
                      />
                      <div className="relative flex-1">
                        <Input
                          type="number"
                          className="pl-8 text-right font-mono bg-background"
                          placeholder="0"
                          value={price.price}
                          onChange={e => handlePriceChange(index, 'price', e.target.value)}
                          required
                        />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-bold">EGP</span>
                      </div>
                      {formData.prices.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" className="h-10 w-10 shrink-0 text-muted-foreground hover:text-red-500 hover:bg-red-50 rounded-full" onClick={() => removePrice(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Moods Section */}
              {moodFeatureEnabled && (
                <div className="space-y-3">
                  <Label className="text-right block font-semibold text-foreground/90">الحالة المزاجية (Moods)</Label>
                  <div className="flex flex-wrap justify-end gap-2">
                    {MOODS.map(mood => {
                      const isSelected = formData.moods.includes(mood.id);
                      const Icon = mood.icon;
                      return (
                        <div
                          key={mood.id}
                          onClick={() => {
                            const newMoods = isSelected
                              ? formData.moods.filter(m => m !== mood.id)
                              : [...formData.moods, mood.id];
                            setFormData({ ...formData, moods: newMoods });
                          }}
                          className={cn(
                            "cursor-pointer flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all border select-none",
                            isSelected
                              ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20 scale-105"
                              : "bg-background border-border/60 hover:border-primary/50 text-muted-foreground hover:bg-muted/20"
                          )}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{mood.label}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

            </div>

            {/* Footer Actions */}
            <div className="p-4 border-t bg-muted/5 flex items-center justify-between gap-4 sticky bottom-0 backdrop-blur-xl" dir="rtl">
              <Button
                type="submit"
                disabled={isSaving || isUploading}
                className="min-w-[120px] font-bold rounded-xl shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 flex-row-reverse"
              >
                {isSaving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
                {item ? 'حفظ التعديلات' : 'إضافة الصنف'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onCancel}
                disabled={isSaving}
                className="text-muted-foreground hover:text-foreground"
              >
                إلغاء
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}


type SettingsFormProps = {
  branchId: string;
  settings: SiteSettings;
  allItems: MenuItem[];
  onCancel: () => void;
  onSave: () => void;
};

export function SettingsForm({ branchId, settings, allItems, onCancel, onSave }: SettingsFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState<null | 'logo' | 'chef' | 'og'>(null);
  const [formData, setFormData] = useState<SiteSettings>(settings);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [qrLogoColor, setQrLogoColor] = useState<'black' | 'orange'>('black');
  const qrCodeRef = useRef<QRCodeStyling | null>(null);

  useEffect(() => {
    // Generate styled QR code with extra-rounded dots and IceSquare logo
    const generateQrCode = async () => {
      const url = `${window.location.origin}/${branchId}`;

      try {
        const qrCode = new QRCodeStyling({
          width: 2048,
          height: 2048,
          type: 'canvas',
          data: url,
          margin: 40,
          qrOptions: {
            errorCorrectionLevel: 'H'
          },
          dotsOptions: {
            type: 'extra-rounded',
            color: '#000000'
          },
          cornersSquareOptions: {
            type: 'extra-rounded',
            color: '#000000'
          },
          cornersDotOptions: {
            type: 'dot',
            color: '#000000'
          },
          backgroundOptions: {
            color: '#FFFFFF'
          },
          image: qrLogoColor === 'orange' ? '/iceorange.svg' : '/iceblack.svg',
          imageOptions: {
            crossOrigin: 'anonymous',
            margin: 20,
            imageSize: 0.35
          }
        });

        qrCodeRef.current = qrCode;

        // Get PNG data URL for high quality display
        const dataUrl = await qrCode.getRawData('png');
        if (dataUrl) {
          const reader = new FileReader();
          reader.onloadend = () => {
            setQrCodeDataUrl(reader.result as string);
          };
          reader.readAsDataURL(dataUrl as Blob);
        }
      } catch (err) {
        console.error('QR-code-styling failed, using fallback:', err);
        // Fallback: standard QR
        try {
          const fallbackUrl = await QRCode.toDataURL(url, {
            errorCorrectionLevel: 'H',
            width: 512,
            margin: 2
          });
          setQrCodeDataUrl(fallbackUrl);
        } catch (fallbackErr) {
          console.error('Fallback QR also failed:', fallbackErr);
        }
      }
    };

    generateQrCode();
  }, [branchId, qrLogoColor]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, imageType: 'chef' | 'og') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(imageType);
    const imageUrl = await compressAndUploadImage(file);
    setIsUploading(null);

    if (imageUrl) {
      if (imageType === 'chef') {
        setFormData({ ...formData, chefImage: imageUrl });
      } else if (imageType === 'og') {
        setFormData({ ...formData, openGraphImage: imageUrl });
      }
      toast({ title: 'نجاح', description: 'تم رفع الصورة بنجاح.' });
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل رفع الصورة. الرجاء المحاولة مرة أخرى.' });
    }
  };

  const handleSlideSelection = (itemId: string, checked: boolean) => {
    const currentSlides = formData.customCarouselSlides || [];
    if (checked) {
      const item = allItems.find(i => i.id === itemId);
      if (item) {
        setFormData(prev => ({
          ...prev,
          customCarouselSlides: [...currentSlides, { itemId: item.id, title: item.name, image: item.image }]
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        customCarouselSlides: currentSlides.filter(slide => slide.itemId !== itemId)
      }));
    }
  };

  const handleSocialLinkChange = (index: number, field: 'platform' | 'url' | 'label', value: string) => {
    const newLinks = [...(formData.socialLinks || [])];
    newLinks[index] = { ...newLinks[index], [field]: value };
    setFormData(prev => ({ ...prev, socialLinks: newLinks }));
  };

  const addSocialLink = () => {
    const newLinks = [...(formData.socialLinks || [])];
    newLinks.push({ id: `social-${uuidv4()}`, platform: 'facebook', url: '', label: '' });
    setFormData(prev => ({ ...prev, socialLinks: newLinks }));
  };

  const removeSocialLink = (index: number) => {
    const newLinks = (formData.socialLinks || []).filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, socialLinks: newLinks }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleSwitchChange = (id: keyof SiteSettings, checked: boolean) => {
    setFormData(prev => ({ ...prev, [id]: checked }));
  }

  const handleDownloadQrCode = async (format: 'png' | 'svg') => {
    if (!qrCodeRef.current) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'لم يتم إنشاء رمز QR بعد. الرجاء الانتظار.' });
      return;
    }
    try {
      qrCodeRef.current.download({
        name: `${formData.restaurantName || 'branch'}-QR-Code`,
        extension: format
      });
      toast({ title: 'تم التحميل', description: `بدأ تحميل رمز QR بصيغة ${format.toUpperCase()}.` });
    } catch (err) {
      console.error('QR download failed:', err);
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل تحميل رمز QR.' });
    }
  }


  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);

    let dataToSave: Partial<SiteSettings> = { ...formData };
    delete dataToSave.adminPassword; // Never save password from this form

    try {
      await saveSiteSettings(branchId, dataToSave);
      toast({ title: 'تم الحفظ', description: 'تم حفظ إعدادات الفرع بنجاح.' });
      onSave();
      onCancel();
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل حفظ الإعدادات.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent
        className="max-w-[95vw] md:max-w-4xl p-0 overflow-hidden bg-background border-border shadow-2xl rounded-2xl md:rounded-3xl gap-0"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="px-6 py-5 border-b bg-muted/10">
          <DialogTitle className="text-right text-xl font-bold flex items-center gap-2 text-primary justify-end">
            إعدادات الفرع
            <SettingsIcon className="w-5 h-5" />
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[75vh]" dir="rtl">
          <form onSubmit={handleSubmit} className="grid gap-8 p-6">

            <div className="p-6 border border-border/60 rounded-2xl space-y-6 shadow-sm bg-card">
              <h3 className="text-lg font-bold border-b pb-3 flex items-center gap-2 text-primary">
                <Info className="w-5 h-5" />
                المعلومات الأساسية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="restaurantName" className="text-right block font-semibold text-foreground/90">اسم الفرع</Label>
                  <Input id="restaurantName" value={formData.restaurantName} onChange={handleChange} className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="restaurantSubtitle" className="text-right block font-semibold text-foreground/90">وصف الفرع (الهيدر)</Label>
                  <Input id="restaurantSubtitle" value={formData.restaurantSubtitle} onChange={handleChange} placeholder="مثال: بيتزا وفطائر ومشويات" className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="metaDescription" className="text-right block font-semibold text-foreground/90">وصف الميتا (SEO)</Label>
                  <Textarea id="metaDescription" value={formData.metaDescription} onChange={handleChange} placeholder="اكتب وصفًا جذابًا..." className="text-right bg-muted/20 border-border/50 focus:bg-background min-h-[80px]" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-right block font-semibold text-foreground/90">العنوان</Label>
                  <Input id="address" value={formData.address} onChange={handleChange} className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="restaurantPhone" className="text-right block font-semibold text-foreground/90">رقم الهاتف</Label>
                  <Input id="restaurantPhone" value={formData.restaurantPhone} onChange={handleChange} className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="restaurantPhone2" className="text-right block font-semibold text-foreground/90">رقم هاتف آخر (اختياري)</Label>
                  <Input id="restaurantPhone2" value={formData.restaurantPhone2 || ''} onChange={handleChange} className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background" />
                </div>
              </div>
            </div>

            <div className="p-6 border border-border/60 rounded-2xl space-y-6 shadow-sm bg-card">
              <h3 className="text-lg font-bold border-b pb-3 flex items-center gap-2 text-primary">
                <ImagePlus className="w-5 h-5" />
                صور الفرع
              </h3>
              <div className="grid grid-cols-1 gap-8">

                {/* Chef/Footer Image Upload */}
                <div className="space-y-3">
                  <Label className="text-right block font-semibold text-foreground/90">صورة الفوتر</Label>
                  <div className="flex flex-col items-center gap-3 p-4 bg-muted/10 rounded-xl border border-border/50">
                    <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-primary/20 shadow-md group">
                      <Image
                        src={formData.chefImage}
                        alt="Chef"
                        fill
                        className="object-cover transition-transform group-hover:scale-110"
                      />
                    </div>
                    <Input id="chef-image-upload" type="file" className="hidden" onChange={(e) => handleImageUpload(e, 'chef')} accept="image/*" disabled={isUploading === 'chef'} />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('chef-image-upload')?.click()}
                      disabled={isUploading === 'chef'}
                      className="rounded-full"
                    >
                      {isUploading === 'chef' ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <Upload className="h-3 w-3 mr-2" />}
                      تغيير الصورة
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="chefName" className="text-right block font-semibold text-foreground/90">الاسم في الفوتر</Label>
                  <Input id="chefName" value={formData.chefName} onChange={handleChange} placeholder="مثال: الشيف هشام أشرف" className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background" />
                </div>

                {/* OG Image Upload */}
                <div className="space-y-3 md:col-span-2">
                  <Label className="text-right block font-semibold text-foreground/90">صورة المشاركة (OG Image)</Label>
                  <div
                    onClick={() => document.getElementById('og-image-upload')?.click()}
                    className="relative w-full aspect-[1.91/1] rounded-xl overflow-hidden cursor-pointer border-2 border-dashed border-muted transition-all group hover:border-primary/50"
                  >
                    <Image
                      src={formData.openGraphImage || 'https://i.ibb.co/K2zTdqP/lahza-logo-placeholder.png'}
                      alt="OG Preview"
                      fill
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                      <span className="text-white font-bold flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full border border-white/20">
                        <Upload className="w-4 h-4" /> تغيير
                      </span>
                    </div>
                    <Input id="og-image-upload" type="file" className="hidden" onChange={(e) => handleImageUpload(e, 'og')} accept="image/*" disabled={isUploading === 'og'} />
                  </div>
                  <p className="text-xs text-muted-foreground text-right">مقاس موصى به: 1200x630 بكسل</p>
                </div>
              </div>
            </div>

            <div className="p-6 border border-border/60 rounded-2xl space-y-6 shadow-sm bg-card">
              <h3 className="text-lg font-bold border-b pb-3 flex items-center gap-2 text-primary">
                <Share2 className="w-5 h-5" />
                روابط التواصل
              </h3>
              <div className="space-y-4">
                {(formData.socialLinks || []).map((link, index) => (
                  <div key={link.id} className="flex gap-3 items-end p-4 border border-border/50 rounded-xl bg-muted/5 hover:bg-muted/10 transition-colors" dir="rtl">
                    <div className="flex-grow grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <Label className="text-xs">الاسم</Label>
                        <Input
                          value={link.label}
                          onChange={(e) => handleSocialLinkChange(index, 'label', e.target.value)}
                          placeholder="فيسبوك"
                          className="text-right h-9 bg-background"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">النوع</Label>
                        <Select
                          value={link.platform}
                          onValueChange={(value) => handleSocialLinkChange(index, 'platform', value)}
                        >
                          <SelectTrigger className="h-9 bg-background flex-row-reverse">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="facebook" className="flex-row-reverse">فيسبوك</SelectItem>
                            <SelectItem value="whatsapp" className="flex-row-reverse">واتساب</SelectItem>
                            <SelectItem value="instagram" className="flex-row-reverse">انستجرام</SelectItem>
                            <SelectItem value="tiktok" className="flex-row-reverse">تيك توك</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">الرابط</Label>
                        <Input
                          type="url"
                          value={link.url}
                          onChange={(e) => handleSocialLinkChange(index, 'url', e.target.value)}
                          placeholder="https://..."
                          className="text-right h-9 bg-background font-mono text-xs"
                        />
                      </div>
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-red-500 hover:bg-red-50 rounded-full shrink-0" onClick={() => removeSocialLink(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" onClick={addSocialLink} className="w-full h-12 border-dashed border-2 hover:border-primary text-muted-foreground hover:text-primary gap-2 rounded-xl">
                <Plus className="h-5 w-5" /> إضافة رابط جديد
              </Button>
            </div>

            <div className="p-6 border border-border/60 rounded-2xl space-y-6 shadow-sm bg-card">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-lg font-bold flex items-center gap-2 text-primary">
                  <LayoutTemplate className="w-5 h-5" />
                  سلايدر العروض
                </h3>
                <Switch
                  id="enableOfferSlider"
                  checked={formData.enableOfferSlider}
                  onCheckedChange={(checked) => handleSwitchChange('enableOfferSlider', checked)}
                  className="data-[state=checked]:bg-primary"
                />
              </div>

              {formData.enableOfferSlider && (
                <div className="space-y-6 animate-in slide-in-from-top-4 fade-in">
                  <div className="space-y-2">
                    <Label htmlFor="offerSliderTitle" className="text-right block font-semibold text-foreground/90">عنوان القسم</Label>
                    <Input
                      id="offerSliderTitle"
                      placeholder="مثال: عروضنا المميزة"
                      value={formData.offerSliderTitle || ''}
                      onChange={handleChange}
                      className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background"
                    />
                  </div>

                  <div className="space-y-4 pt-2">
                    <Label className="text-right block font-semibold text-foreground/90">نوع المحتوى</Label>
                    <RadioGroup
                      value={formData.carouselMode}
                      onValueChange={(value: CarouselMode) => setFormData(prev => ({ ...prev, carouselMode: value, customCarouselSlides: [] }))}
                      className="grid grid-cols-2 gap-4"
                    >
                      <label className={cn(
                        "flex flex-col items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all hover:bg-muted/5",
                        formData.carouselMode === 'categories' ? "border-primary bg-primary/5" : "border-muted bg-background"
                      )}>
                        <RadioGroupItem value="categories" id="mode-categories" className="sr-only" />
                        <div className="p-2 rounded-full bg-background border shadow-sm">
                          <LayoutGrid className={cn("w-6 h-6", formData.carouselMode === 'categories' ? "text-primary" : "text-muted-foreground")} />
                        </div>
                        <span className="font-medium text-sm">التصنيفات (تلقائي)</span>
                      </label>

                      <label className={cn(
                        "flex flex-col items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all hover:bg-muted/5",
                        formData.carouselMode === 'custom' ? "border-primary bg-primary/5" : "border-muted bg-background"
                      )}>
                        <RadioGroupItem value="custom" id="mode-custom" className="sr-only" />
                        <div className="p-2 rounded-full bg-background border shadow-sm">
                          <Star className={cn("w-6 h-6", formData.carouselMode === 'custom' ? "text-primary" : "text-muted-foreground")} />
                        </div>
                        <span className="font-medium text-sm">أصناف مختارة</span>
                      </label>
                    </RadioGroup>
                  </div>

                  {formData.carouselMode === 'custom' && (
                    <div className="space-y-4 pt-4 border-t border-border/50 animate-in slide-in-from-top-2">
                      <div className="space-y-2">
                        <Label htmlFor="customCarouselTitle" className="text-right block font-semibold text-foreground/90">عنوان السلايدر المخصص</Label>
                        <Input
                          id="customCarouselTitle"
                          placeholder="مثال: الجديد عندنا"
                          value={formData.customCarouselTitle || ''}
                          onChange={handleChange}
                          className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-right block font-semibold text-foreground/90">اختر الأصناف</Label>
                        <ScrollArea className="h-60 border border-border/50 rounded-xl p-3 bg-muted/5">
                          <div className="space-y-2">
                            {allItems.map(item => {
                              const isSelected = (formData.customCarouselSlides || []).some(slide => slide.itemId === item.id);
                              return (
                                <div
                                  key={item.id}
                                  className={cn(
                                    "flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer hover:bg-muted/20",
                                    isSelected ? "border-primary/50 bg-primary/5" : "border-transparent bg-background"
                                  )}
                                  onClick={() => handleSlideSelection(item.id, !isSelected)}
                                >
                                  <Checkbox
                                    id={`item-${item.id}`}
                                    checked={isSelected}
                                    onCheckedChange={(checked) => handleSlideSelection(item.id, !!checked)}
                                    onClick={(e) => e.stopPropagation()}
                                  />
                                  {item.image && (
                                    <div className="relative w-10 h-10 rounded-md overflow-hidden">
                                      <Image src={item.image} alt={item.name} fill className="object-cover" />
                                    </div>
                                  )}
                                  <Label htmlFor={`item-${item.id}`} className="font-medium cursor-pointer flex-1 text-right">{item.name}</Label>
                                </div>
                              );
                            })}
                          </div>
                        </ScrollArea>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 border border-border/60 rounded-2xl space-y-6 shadow-sm bg-card">
              <h3 className="text-lg font-bold border-b pb-3 flex items-center gap-2 text-primary">
                <Settings2 className="w-5 h-5" />
                إعدادات أخرى
              </h3>
              <div className="flex items-center justify-between p-4 bg-muted/5 rounded-xl border border-border/50">
                <div className="space-y-1">
                  <Label htmlFor="hideSettingsIcon" className="text-right block font-medium">إخفاء زر الإعدادات</Label>
                  <p className="text-xs text-muted-foreground text-right leading-relaxed">
                    إخفاء أيقونة الترس من الهيدر لمنع الوصول لصفحة الدخول.
                  </p>
                </div>
                <Switch
                  id="hideSettingsIcon"
                  checked={formData.hideSettingsIcon}
                  onCheckedChange={(checked) => handleSwitchChange('hideSettingsIcon', checked)}
                  className="data-[state=checked]:bg-primary"
                />
              </div>
            </div>



            <div className="p-6 border border-border/60 rounded-2xl space-y-6 shadow-sm bg-card">
              <h3 className="text-lg font-bold border-b pb-3 flex items-center gap-2 text-primary">
                <QrCode className="w-5 h-5" />
                رمز QR (القائمة)
              </h3>
              <div className="flex flex-col md:flex-row items-center gap-8 bg-muted/5 p-6 rounded-xl border border-border/50">
                {qrCodeDataUrl ? (
                  <div className="p-3 border-4 border-white rounded-2xl bg-white shadow-lg shrink-0 w-48 h-48 flex items-center justify-center">
                    <Image
                      src={qrCodeDataUrl}
                      alt="QR Code"
                      width={180}
                      height={180}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center bg-muted/20 border-2 border-dashed border-muted rounded-2xl">
                    <Loader2 className="animate-spin text-muted-foreground" />
                  </div>
                )}

                <div className="space-y-6 flex-1 text-center md:text-right">
                  <div className="space-y-2">
                    <h4 className="font-bold text-foreground">تحميل رمز الاستجابة السريعة</h4>
                    <p className="text-sm text-muted-foreground">استخدم هذا الرمز لطباعته على الطاولات أو الكروت ليتمكن العملاء من الوصول للمنيو مباشرة.</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-center md:justify-end gap-3">
                      <span className="text-sm font-medium">لون اللوجو:</span>
                      <button
                        type="button"
                        onClick={() => setQrLogoColor('black')}
                        className={cn(
                          "w-8 h-8 rounded-full bg-black border-2 transition-all shadow-sm",
                          qrLogoColor === 'black' ? 'border-primary ring-2 ring-primary ring-offset-2 scale-110' : 'border-transparent opacity-80 hover:opacity-100'
                        )}
                        title="أسود"
                      />
                      <button
                        type="button"
                        onClick={() => setQrLogoColor('orange')}
                        className={cn(
                          "w-8 h-8 rounded-full border-2 transition-all shadow-sm",
                          qrLogoColor === 'orange' ? 'border-primary ring-2 ring-primary ring-offset-2 scale-110' : 'border-transparent opacity-80 hover:opacity-100'
                        )}
                        style={{ backgroundColor: '#DC9431' }}
                        title="برتقالي"
                      />
                    </div>

                    <div className="flex flex-wrap justify-center md:justify-end gap-3 pt-2">
                      <Button onClick={() => handleDownloadQrCode('png')} disabled={!qrCodeDataUrl} className="bg-[#DC9431] hover:bg-[#c5832a] text-white rounded-lg shadow-md hover:shadow-lg transition-all min-w-[140px]">
                        <Download className="ml-2 h-4 w-4" />
                        تحميل PNG
                      </Button>
                      <Button variant="outline" onClick={() => handleDownloadQrCode('svg')} disabled={!qrCodeDataUrl} className="border-border hover:bg-muted rounded-lg  min-w-[140px]">
                        <Download className="ml-2 h-4 w-4" />
                        تحميل SVG
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </form>
        </ScrollArea>
        <div className="p-4 border-t bg-muted/5 flex items-center justify-between gap-4 sticky bottom-0 backdrop-blur-xl">
          <Button
            type="submit"
            onClick={() => handleSubmit()}
            disabled={isSaving || !!isUploading}
            className="min-w-[140px] font-bold rounded-xl shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 flex-row-reverse"
          >
            {isSaving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
            حفظ الإعدادات
          </Button>
          <DialogClose asChild>
            <Button type="button" variant="ghost" disabled={isSaving} className="text-muted-foreground hover:text-foreground">
              إلغاء
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}


type OfferFormProps = {
  branchId: string;
  offer?: OfferSlide | null;
  onCancel: () => void;
  onSave: () => void;
};

export function OfferForm({ branchId, offer, onCancel, onSave }: OfferFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState<OfferSlide>({
    id: offer?.id || `offer-${uuidv4()}`,
    title: offer?.title || '',
    description: offer?.description || '',
    image: offer?.image || 'https://picsum.photos/400/200',
    price: offer?.price,
    originalPrice: offer?.originalPrice,
    badgeText: offer?.badgeText,
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const imageUrl = await compressAndUploadImage(file);
    setIsUploading(false);

    if (imageUrl) {
      setFormData({ ...formData, image: imageUrl });
      toast({ title: 'نجاح', description: 'تم رفع الصورة بنجاح.' });
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل رفع الصورة. الرجاء المحاولة مرة أخرى.' });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handlePriceChange = (field: 'price' | 'originalPrice', value: string) => {
    setFormData(prev => ({ ...prev, [field]: value === '' ? undefined : Number(value) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveOffer(branchId, formData);
      toast({ title: 'تم الحفظ', description: 'تم حفظ العرض بنجاح.' });
      onSave();
      onCancel();
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'فشل حفظ العرض.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent className="max-w-[95vw] md:max-w-lg p-0 overflow-hidden bg-background border-border shadow-2xl rounded-2xl md:rounded-3xl gap-0">
        <DialogHeader className="px-6 py-5 border-b bg-muted/10">
          <DialogTitle className="text-right text-xl font-bold flex items-center gap-2 text-primary justify-end">
            {offer ? 'تعديل العرض' : 'إضافة عرض جديد'}
            {offer ? <Edit className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[75vh]" dir="rtl">
          <form onSubmit={handleSubmit} className="grid p-6 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-right block font-semibold text-foreground/90">عنوان العرض</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background transition-colors text-lg"
                  placeholder="مثال: خصم 50% على البيتزا"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description" className="text-right block font-semibold text-foreground/90">وصف العرض</Label>
                <Input
                  id="description"
                  value={formData.description || ''}
                  onChange={handleInputChange}
                  className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background"
                  placeholder="وصف مختصر للعرض..."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="originalPrice" className="text-right block font-semibold text-foreground/90">السعر الأصلي</Label>
                <div className="relative">
                  <Input
                    id="originalPrice"
                    type="number"
                    value={formData.originalPrice || ''}
                    onChange={(e) => handlePriceChange('originalPrice', e.target.value)}
                    className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background pl-8"
                    placeholder="0"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-bold">EGP</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price" className="text-right block font-semibold text-foreground/90">السعر بعد الخصم</Label>
                <div className="relative">
                  <Input
                    id="price"
                    type="number"
                    value={formData.price || ''}
                    onChange={(e) => handlePriceChange('price', e.target.value)}
                    className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background pl-8 border-green-200 focus:border-green-500"
                    placeholder="0"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-bold">EGP</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="badgeText" className="text-right block font-semibold text-foreground/90">نص الشارة</Label>
              <div className="flex gap-2">
                <Input
                  id="badgeText"
                  value={formData.badgeText || ''}
                  onChange={handleInputChange}
                  placeholder="مثال: لفترة محدودة"
                  className="text-right h-11 bg-muted/20 border-border/50 focus:bg-background"
                />
                {formData.badgeText && (
                  <div className="h-11 px-3 rounded-md bg-red-500 text-white flex items-center text-sm font-bold shadow-sm whitespace-nowrap">
                    {formData.badgeText}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <Label className="text-right block font-semibold text-foreground/90">صورة العرض</Label>
              <div
                onClick={() => document.getElementById('offer-image-upload')?.click()}
                className={cn(
                  "relative w-full aspect-[2.5/1] rounded-xl overflow-hidden cursor-pointer border-2 border-dashed border-muted transition-all group",
                  !formData.image ? "bg-muted/10 hover:bg-muted/20 hover:border-primary/50" : "border-transparent"
                )}
              >
                {formData.image ? (
                  <>
                    <Image src={formData.image} alt={formData.title || 'Offer'} fill className="object-cover transition-transform group-hover:scale-105" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                      <span className="text-white font-bold flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full border border-white/20">
                        <Upload className="w-4 h-4" /> تغيير الصورة
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-4 text-center">
                    <div className="p-3 bg-muted rounded-full mb-2 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <ImagePlus className="w-8 h-8" />
                    </div>
                    <span className="font-medium">اضغط لرفع صورة العرض</span>
                  </div>
                )}
                <Input id="offer-image-upload" type="file" className="hidden" onChange={handleImageUpload} accept="image/*" disabled={isUploading} />
              </div>
            </div>
          </form>
        </ScrollArea>
        <div className="p-4 border-t bg-muted/5 flex items-center justify-between gap-4 sticky bottom-0 backdrop-blur-xl">
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={isSaving || isUploading}
            className="min-w-[120px] font-bold rounded-xl shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 flex-row-reverse"
          >
            {isSaving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
            حفظ العرض
          </Button>
          <DialogClose asChild>
            <Button type="button" variant="ghost" disabled={isSaving} className="text-muted-foreground hover:text-foreground">
              إلغاء
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
