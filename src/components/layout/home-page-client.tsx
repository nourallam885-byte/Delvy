
'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { sendGAEvent } from '@next/third-parties/google';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { CategoryCarousel } from '@/components/menu/category-carousel';
import { OfferCarousel } from '@/components/menu/offer-carousel';
import { MenuList } from '@/components/menu/menu-list';
import { ItemDetailModal } from '@/components/menu/item-detail-modal';
import type { MenuItem as MenuItemType, MenuCategory, SiteSettings, OfferSlide, CartItem, Price, MoodConfig, CategoryAddon, CategoryAddonOption } from '@/types';
import { ScrollToTopButton } from './scroll-to-top-button';
import { Separator } from '../ui/separator';
import { BudgetPlanner } from '../menu/budget-planner';
import { useToast } from '@/hooks/use-toast';
import { CartSheet } from '../cart/cart-sheet';
import { CartTrigger } from '../cart/cart-trigger';

import { SmartMoodFilter } from '../menu/smart-mood-filter';

// Helper to check if item matches mood (duplicated logic for now or needs shared config)
// Helper to check if item matches mood using the stored moods array
const checkMoodMatch = (item: MenuItemType, moodId: string) => {
  return item.moods?.includes(moodId) || false;
};
type HomePageClientProps = {
  categories: MenuCategory[];
  siteSettings: SiteSettings;
  offers: OfferSlide[];
  moodSettings: MoodConfig;
  branchId: string;
};

export function HomePageClient({ categories, siteSettings, offers, moodSettings, branchId }: HomePageClientProps) {
  const [selectedItem, setSelectedItem] = useState<MenuItemType | null>(null);
  const [selectedItemAddon, setSelectedItemAddon] = useState<CategoryAddon | undefined>(undefined);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [addonEnabledItems, setAddonEnabledItems] = useState<Set<string>>(new Set());

  const { toast } = useToast();

  const toggleAddonForItem = (itemId: string) => {
    setAddonEnabledItems(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  const handleAddToCart = (item: MenuItemType, price: Price, quantity = 1, addon?: { name: string; option: CategoryAddonOption } | null) => {
    // GA4 Event
    sendGAEvent('event', 'add_to_cart', {
      currency: 'EGP',
      value: (price.price + (addon?.option.price || 0)) * quantity,
      items: [{
        item_id: item.id,
        item_name: item.name,
        price: price.price,
        quantity: quantity
      }]
    });

    setCart(prevCart => {
      const addonKey = addon?.option.label || '';
      const existingItemIndex = prevCart.findIndex(
        cartItem => cartItem.itemId === item.id && cartItem.price.label === price.label && (cartItem.addon?.option.label || '') === addonKey
      );

      let newCart = [...prevCart];

      if (existingItemIndex > -1) {
        // Update quantity
        const updatedItem = { ...newCart[existingItemIndex] };
        updatedItem.quantity += quantity;
        newCart[existingItemIndex] = updatedItem;
      } else {
        // Add new item
        newCart.push({
          itemId: item.id,
          name: item.name,
          image: item.image,
          price: price,
          quantity: quantity,
          addon: addon || null,
        });
      }
      return newCart;
    });

    const addonText = addon ? ` + ${addon.option.label}` : '';
    toast({
      title: 'تمت الإضافة للسلة',
      description: `${item.name} (${price.label}${addonText})`,
    });
  };

  const handleUpdateQuantity = (itemId: string, priceLabel: string, newQuantity: number, addonLabel?: string) => {
    setCart(prevCart => {
      if (newQuantity <= 0) {
        return prevCart.filter(item => !(item.itemId === itemId && item.price.label === priceLabel && (item.addon?.option.label || '') === (addonLabel || '')));
      } else {
        return prevCart.map(item =>
          item.itemId === itemId && item.price.label === priceLabel && (item.addon?.option.label || '') === (addonLabel || '')
            ? { ...item, quantity: newQuantity }
            : item
        );
      }
    });
  };


  const allItems = categories.flatMap(c => c.items);

  // Filter categories based on active mood and search query
  const filteredCategories = categories.map(cat => ({
    ...cat,
    items: cat.items.filter(item => {
      const matchesMood = activeMood ? checkMoodMatch(item, activeMood) : true;
      const matchesSearch = searchQuery
        ? item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase())
        : true;
      return matchesMood && matchesSearch;
    })
  })).filter(cat => cat.items.length > 0);


  return (
    <>
      <div className="flex flex-col min-h-screen bg-background">
        <Header
          restaurantName={siteSettings.restaurantName}
          siteSettings={siteSettings}
          onSearch={setSearchQuery}
        />

        <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
          {!searchQuery && (
            <>
              <motion.section
                aria-labelledby="categories-heading"
                className="mb-12 md:mb-16"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                {siteSettings.carouselMode === 'custom' && siteSettings.customCarouselTitle && (
                  <h2 id="categories-heading" className="text-2xl font-bold mb-4 text-center">{siteSettings.customCarouselTitle}</h2>
                )}
                <CategoryCarousel categories={categories} settings={siteSettings} />
              </motion.section>

              {siteSettings.enableOfferSlider && offers && offers.length > 0 && (
                <>
                  <motion.section
                    aria-labelledby="offers-heading"
                    className="mb-12 md:mb-16"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    {siteSettings.offerSliderTitle && (
                      <h2 id="offers-heading" className="text-2xl font-bold mb-4 text-center">{siteSettings.offerSliderTitle}</h2>
                    )}
                    <OfferCarousel offers={offers} />
                  </motion.section>
                  <Separator className="my-12" />
                </>
              )}

              <motion.section
                aria-labelledby="budget-planner-heading"
                className="mb-12 md:mb-16"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <div className="text-center mb-8">
                  <h2 id="budget-planner-heading" className="text-2xl md:text-3xl font-bold mb-2">على قد ميزانيتك</h2>
                  <p className="text-muted-foreground max-w-2xl mx-auto">مش عارف تاكل إيه؟ اكتب ميزانيتك واحنا هنقترح عليك أفضل الأصناف اللي تناسبك.</p>
                </div>
                <BudgetPlanner allItems={allItems} onAddToCart={handleAddToCart} />
              </motion.section>

              <Separator className="my-12" />
            </>
          )}

          {/* Smart Mood Filter - Only show if enabled globally and for this branch */}
          {!searchQuery && moodSettings.isEnabledGlobal && moodSettings.enabledBranches.includes(branchId) && (
            <SmartMoodFilter
              items={allItems}
              activeMood={activeMood}
              onMoodChange={setActiveMood}
            />
          )}

          <motion.section
            aria-labelledby="menu-heading"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className="w-1 h-8 bg-primary rounded-full"></div>
                <h2
                  id="menu-heading"
                  className="text-3xl md:text-4xl font-bold font-headline text-foreground"
                >
                  {searchQuery ? 'نتائج البحث' : 'قائمة الطعام'}
                </h2>
              </div>
            </div>

            {searchQuery && filteredCategories.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>لا توجد نتائج مطابقة لـ "{searchQuery}"</p>
              </div>
            ) : (
              <MenuList
                categories={filteredCategories}
                addonEnabledItems={addonEnabledItems}
                onAddonToggle={toggleAddonForItem}
                onItemClick={(item, categoryAddon) => {
                  setSelectedItem(item);
                  setSelectedItemAddon(categoryAddon);
                }}
                onAddToCart={(item, price, addon) => handleAddToCart(item, price, 1, addon)}
                restaurantPhone={siteSettings.restaurantPhone}
              />
            )}
          </motion.section>
        </main>

        <Footer siteSettings={siteSettings} />
      </div>

      <CartSheet
        cartItems={cart}
        onUpdateQuantity={handleUpdateQuantity}
        restaurantPhone={siteSettings.restaurantPhone}
      >
        <CartTrigger itemCount={cart.reduce((sum, item) => sum + item.quantity, 0)} />
      </CartSheet>

      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          categoryAddon={selectedItemAddon}
          addonEnabled={addonEnabledItems.has(selectedItem.id)}
          onAddonToggle={() => toggleAddonForItem(selectedItem.id)}
          onClose={() => { setSelectedItem(null); setSelectedItemAddon(undefined); }}
          onAddToCart={handleAddToCart}
        />
      )}

      {siteSettings.showScrollToTopButton && <ScrollToTopButton />}
    </>
  );
}
