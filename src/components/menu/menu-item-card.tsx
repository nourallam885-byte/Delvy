'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import type { MenuItem, CategoryAddon, CategoryAddonOption } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';
import { useState } from 'react';
import { Phone, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

type MenuItemCardProps = {
  item: MenuItem;
  categoryAddon?: CategoryAddon;
  addonEnabled: boolean;
  onAddonToggle: () => void;
  onItemClick: (item: MenuItem) => void;
  onAddToCart: (item: MenuItem, price: MenuItem['prices'][0], addon?: { name: string; option: CategoryAddonOption } | null) => void;
  restaurantPhone: string;
};

export function MenuItemCard({
  item,
  categoryAddon,
  addonEnabled,
  onAddonToggle,
  onItemClick,
  onAddToCart,
  restaurantPhone,
}: MenuItemCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
    },
    hover: {
      scale: 1.02,
      boxShadow: "0px 10px 20px rgba(var(--shadow-color), 0.1)",
      transition: { duration: 0.2 },
    },
  };

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (categoryAddon && addonEnabled) {
      onItemClick(item);
      return;
    }
    if (item.prices.length === 1) {
      onAddToCart(item, item.prices[0], null);
    } else {
      onItemClick(item);
    }
  };

  const showAddonGrid = categoryAddon && addonEnabled;

  return (
    <motion.div
      variants={itemVariants}
      whileHover="hover"
      whileTap={{ scale: 0.98 }}
      className="bg-card rounded-2xl p-4 transition-all duration-300 shadow-sm hover:shadow-lg border border-border/80 cursor-pointer overflow-hidden relative h-full flex flex-col"
      style={{ '--shadow-color': '0,0,0' } as React.CSSProperties}
      onClick={() => onItemClick(item)}
    >
      <div className="flex items-start gap-3 h-full">
        <div className="flex-1 min-w-0 flex flex-col h-full">
          <div>
            <h3 className="font-bold text-lg mb-2 text-card-foreground line-clamp-2">
              {item.name}
            </h3>

            {/* Prices: normal list when addon OFF, mini grid when addon ON */}
            <AnimatePresence mode="wait" initial={false}>
              {!showAddonGrid ? (
                <motion.div
                  key="normal-prices"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  className="space-y-1 mb-3 overflow-hidden"
                >
                  {item.prices.map((price, priceIndex) => (
                    <div key={priceIndex} className="flex justify-between items-center max-w-[200px]">
                      <span className="text-muted-foreground text-sm">{price.label}</span>
                      <span className="text-primary font-bold">{price.price} ج.م</span>
                    </div>
                  ))}
                </motion.div>
              ) : (
                /* Mini price grid when addon is ON */
                <motion.div
                  key="addon-grid"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  className="mb-3 overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    className="grid gap-x-3 gap-y-1 text-center items-end"
                    style={{ gridTemplateColumns: `60px repeat(${categoryAddon.options.length}, 1fr)` }}
                  >
                    {/* Header row */}
                    <div className="text-[10px] text-muted-foreground font-semibold pb-1">حجم البيتزا</div>
                    {categoryAddon.options.map((opt) => (
                      <div key={opt.label} className="text-[11px] text-muted-foreground font-semibold pb-1 leading-snug">
                        <div>مع</div>
                        <div className="text-primary text-xs font-bold">{opt.label}</div>
                      </div>
                    ))}

                    {/* Data rows */}
                    {item.prices.map((price) => (
                      <div key={price.label} className="contents">
                        <div className="text-xs font-semibold text-foreground/70 text-right py-1">
                          {price.label}
                        </div>
                        {categoryAddon.options.map((opt) => (
                          <div
                            key={`${price.label}-${opt.label}`}
                            className="text-sm font-bold text-primary py-1"
                          >
                            {price.price + opt.price} <span className="text-[10px] text-muted-foreground font-normal">ج.م</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {item.description && (
              <div className={`mb-3 ${item.description.includes('-') ? 'flex flex-wrap gap-1.5' : 'text-sm text-muted-foreground line-clamp-2'}`}>
                {item.description.includes('-') ? (
                  <>
                    <span className="text-xs font-semibold ml-1 self-center text-muted-foreground">المكونات:</span>
                    {item.description.split('-').map((part, idx) => (
                      <span
                        key={idx}
                        className="bg-secondary/50 text-secondary-foreground text-[10px] md:text-xs px-2 py-0.5 rounded-full border border-border/50 whitespace-nowrap"
                      >
                        {part.trim()}
                      </span>
                    ))}
                  </>
                ) : (
                  <span className="font-medium">{item.description}</span>
                )}
              </div>
            )}

            {/* Addon Toggle */}
            {categoryAddon && (
              <div className="mb-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <div className="shrink-0 transform scale-[0.8]">
                  <Switch
                    checked={addonEnabled}
                    onCheckedChange={onAddonToggle}
                  />
                </div>
                <span className="text-xs font-medium text-muted-foreground leading-tight">
                  عاوز {categoryAddon.name}؟
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 mt-auto pt-1">
            <Button
              onClick={handleAddToCartClick}
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground px-3 py-2 rounded-xl font-medium transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2 h-10 text-sm"
            >
              <PlusCircle className="w-4 h-4" />
              <span>أضف للسلة</span>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-10 px-3 text-sm shrink-0 rounded-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <Link href={`tel:${restaurantPhone}`} className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <span>اطلب</span>
              </Link>
            </Button>
          </div>
        </div>

        <motion.div
          className="w-24 h-24 md:w-28 md:h-28 rounded-xl overflow-hidden flex-shrink-0 relative bg-muted"
          layoutId={`item-image-${item.id}`}
        >
          {!imageLoaded && <Skeleton className="absolute inset-0 w-full h-full bg-black/10 dark:bg-white/10 animate-pulse z-10" />}
          <Image
            src={item.image}
            alt={item.name}
            width={112}
            height={112}
            className={`w-full h-full object-cover transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
            data-ai-hint="food item"
            priority={false}
            onLoad={() => setImageLoaded(true)}
          />
        </motion.div>
      </div>
    </motion.div >
  );
}
