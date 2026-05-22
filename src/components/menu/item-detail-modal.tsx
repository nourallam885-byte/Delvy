'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import type { MenuItem, Price, CategoryAddon, CategoryAddonOption } from '@/types';
import { Phone, X, PlusCircle, MinusCircle, ShoppingCart } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import Autoplay from "embla-carousel-autoplay"
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

// A new component to handle the zoomable image dialog to avoid nested dialog issues.
function ZoomableImage({ src, alt, children }: { src: string; alt: string; children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] p-2 flex items-center justify-center">
        <Image
          src={src}
          alt={alt}
          width={1200}
          height={800}
          className="max-w-full max-h-[85vh] object-contain rounded-lg"
          loading="lazy"
        />
      </DialogContent>
    </Dialog>
  )
}

type ItemDetailModalProps = {
  item: MenuItem;
  categoryAddon?: CategoryAddon;
  addonEnabled: boolean;
  onAddonToggle: () => void;
  onClose: () => void;
  onAddToCart: (item: MenuItem, price: Price, quantity: number, addon?: { name: string; option: CategoryAddonOption } | null) => void;
};

export function ItemDetailModal({
  item,
  categoryAddon,
  addonEnabled,
  onAddonToggle,
  onClose,
  onAddToCart,
}: ItemDetailModalProps) {
  if (!item) return null;

  const [quantity, setQuantity] = useState(1);
  const [selectedPriceLabel, setSelectedPriceLabel] = useState(item.prices[0].label);
  const [selectedAddonOption, setSelectedAddonOption] = useState<CategoryAddonOption | null>(
    categoryAddon?.options?.[0] || null
  );
  const [imageLoaded, setImageLoaded] = useState<Record<number, boolean>>({});

  const allImages = useMemo(() => {
    const images = [item.image];
    if (item.images && item.images.length > 0) {
      images.push(...item.images);
    }
    return images.filter(Boolean);
  }, [item]);

  const selectedPrice = item.prices.find(p => p.label === selectedPriceLabel);
  const basePrice = selectedPrice?.price || 0;
  const addonPrice = addonEnabled && selectedAddonOption ? selectedAddonOption.price : 0;
  const totalUnitPrice = basePrice + addonPrice;

  const handleAddToCart = () => {
    if (selectedPrice) {
      const addon = addonEnabled && selectedAddonOption && categoryAddon
        ? { name: categoryAddon.name, option: selectedAddonOption }
        : null;
      onAddToCart(item, selectedPrice, quantity, addon);
    }
  };

  // Handle selecting a cell in the price grid
  const handleGridSelect = (priceLabel: string, addonOption: CategoryAddonOption) => {
    setSelectedPriceLabel(priceLabel);
    setSelectedAddonOption(addonOption);
  };

  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md w-[95vw] max-h-[90vh] overflow-y-auto p-0 rounded-3xl border-none bg-background text-foreground shadow-2xl [&>button:last-child]:hidden [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <button
          onClick={onClose}
          className="custom-close absolute left-4 top-4 z-50 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full backdrop-blur-sm transition-all shadow-sm"
        >
          <X className="w-5 h-5" />
        </button>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          dir="rtl"
        >
          <div className="relative group">
            <Carousel
              plugins={[Autoplay({ delay: 2000, stopOnInteraction: true })]}
              className="w-full"
              opts={{ loop: true, direction: "rtl" }}
            >
              <CarouselContent>
                {allImages.map((imgSrc, index) => (
                  <CarouselItem key={index}>
                    <ZoomableImage src={imgSrc} alt={`${item.name} - image ${index + 1}`}>
                      <div className="w-full h-48 md:h-64 relative cursor-zoom-in">
                        {!imageLoaded[index] && (
                          <Skeleton className="absolute inset-0 w-full h-full rounded-lg" />
                        )}
                        <Image
                          src={imgSrc}
                          alt={`${item.name} - image ${index + 1}`}
                          fill
                          className={`w-full h-full object-cover transition-opacity duration-300 ${imageLoaded[index] ? 'opacity-100' : 'opacity-0'}`}
                          data-ai-hint="food delicious"
                          loading={index === 0 ? "eager" : "lazy"}
                          onLoad={() => setImageLoaded(prev => ({ ...prev, [index]: true }))}
                        />
                      </div>
                    </ZoomableImage>
                  </CarouselItem>
                ))}
              </CarouselContent>
              {allImages.length > 1 && (
                <>
                  <CarouselPrevious className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <CarouselNext className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity" />
                </>
              )}
            </Carousel>
          </div>

          <div className="p-4 md:p-6 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <h3 className="text-xl font-bold mb-2 text-center">{item.name}</h3>

            {item.description && (
              <div className="mb-4 text-center">
                {item.description.includes('-') ? (
                  <>
                    <h4 className="text-xs font-semibold text-muted-foreground mb-2">المكونات</h4>
                    <div className="flex flex-wrap gap-1.5 justify-center">
                      {item.description.split('-').map((part, idx) => (
                        <span
                          key={idx}
                          className="bg-secondary/20 text-secondary-foreground text-xs px-2 py-0.5 rounded-full border border-border/50"
                        >
                          {part.trim()}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground text-sm leading-relaxed">{item.description}</p>
                )}
              </div>
            )}

            {/* Addon Toggle */}
            {categoryAddon && (
              <div className="flex items-center justify-between mb-4 p-3 bg-muted/20 rounded-xl border border-border/50">
                <Switch
                  checked={addonEnabled}
                  onCheckedChange={onAddonToggle}
                />
                <span className="text-sm font-semibold">
                  عاوز {categoryAddon.name}؟
                </span>
              </div>
            )}

            {/* === Price Selection === */}

            {/* When addon is OFF: normal size radio buttons */}
            {(!categoryAddon || !addonEnabled) && (
              <>
                {item.prices.length > 1 && (
                  <div className="space-y-2 mb-4">
                    <h4 className="font-semibold text-sm text-center">اختر الحجم:</h4>
                    <RadioGroup
                      value={selectedPriceLabel}
                      onValueChange={setSelectedPriceLabel}
                      className="flex flex-wrap justify-center gap-2"
                    >
                      {item.prices.map((p) => (
                        <Label key={p.label} htmlFor={`size-${p.label}`} className="flex flex-col items-center justify-center rounded-xl border border-muted bg-popover p-2 h-14 min-w-[calc(50%-0.5rem)] hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5 cursor-pointer transition-all">
                          <RadioGroupItem value={p.label} id={`size-${p.label}`} className="sr-only" />
                          <span className="text-xs font-medium">{p.label}</span>
                          <span className="font-bold text-sm text-primary">{p.price} ج.م</span>
                        </Label>
                      ))}
                    </RadioGroup>
                  </div>
                )}
              </>
            )}

            {/* When addon is ON: Price Grid (rows = sizes, columns = addon options) */}
            {categoryAddon && addonEnabled && (
              <div className="mb-4 space-y-2">
                <h4 className="font-semibold text-sm text-center">اختر الحجم و{categoryAddon.name}:</h4>

                {/* Grid header: addon option names */}
                <div
                  className="grid gap-2 text-center"
                  style={{ gridTemplateColumns: `80px repeat(${categoryAddon.options.length}, 1fr)` }}
                >
                  {/* Top-left corner: label */}
                  <div className="text-[10px] font-semibold text-muted-foreground flex items-end justify-center pb-1">الحجم</div>
                  {categoryAddon.options.map((opt) => (
                    <div key={opt.label} className="text-[11px] font-bold text-foreground/80 flex items-end justify-center pb-1">
                      {opt.label}
                    </div>
                  ))}

                  {/* Data rows */}
                  {item.prices.map((price) => (
                    <>
                      {/* Size label */}
                      <div key={`label-${price.label}`} className="flex items-center justify-center text-xs font-semibold text-foreground/70 bg-muted/30 rounded-lg py-2">
                        {price.label}
                      </div>
                      {/* Combined prices */}
                      {categoryAddon.options.map((opt) => {
                        const combined = price.price + opt.price;
                        const isSelected = selectedPriceLabel === price.label && selectedAddonOption?.label === opt.label;
                        return (
                          <button
                            key={`${price.label}-${opt.label}`}
                            type="button"
                            onClick={() => handleGridSelect(price.label, opt)}
                            className={cn(
                              "rounded-xl border py-2 px-1 transition-all text-center cursor-pointer",
                              isSelected
                                ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/30"
                                : "border-border/50 bg-popover hover:border-primary/40 hover:bg-accent/50"
                            )}
                          >
                            <span className={cn("font-bold text-sm", isSelected ? "text-primary" : "text-foreground")}>
                              {combined}
                            </span>
                            <span className="text-[10px] text-muted-foreground mr-0.5">ج.م</span>
                          </button>
                        );
                      })}
                    </>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Add to Cart */}
            <div className="flex items-center justify-between gap-3 mt-4">
              <div className="flex items-center bg-secondary/30 rounded-lg p-1">
                <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-background rounded-md" onClick={() => setQuantity(q => Math.max(1, q - 1))}>
                  <MinusCircle className="w-4 h-4" />
                </Button>
                <span className="text-lg font-bold w-8 text-center">{quantity}</span>
                <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-background rounded-md" onClick={() => setQuantity(q => q + 1)}>
                  <PlusCircle className="w-4 h-4" />
                </Button>
              </div>

              <Button
                size="default"
                className="flex-1 text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground h-10 rounded-xl transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                onClick={handleAddToCart}
              >
                <ShoppingCart className="ml-1 h-4 w-4" />
                أضف للسلة
              </Button>
            </div>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
