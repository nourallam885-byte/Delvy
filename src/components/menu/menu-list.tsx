
'use client';

import type { MenuCategory, MenuItem, Price, CategoryAddon, CategoryAddonOption } from '@/types';
import { MenuItemCard } from './menu-item-card';
import { motion } from 'framer-motion';

type MenuListProps = {
  categories: MenuCategory[];
  addonEnabledItems: Set<string>;
  onAddonToggle: (itemId: string) => void;
  onItemClick: (item: MenuItem, categoryAddon?: CategoryAddon) => void;
  onAddToCart: (item: MenuItem, price: Price, addon?: { name: string; option: CategoryAddonOption } | null) => void;
  restaurantPhone: string;
};

export function MenuList({
  categories,
  addonEnabledItems,
  onAddonToggle,
  onItemClick,
  onAddToCart,
  restaurantPhone,
}: MenuListProps) {
  const categoryVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
        staggerChildren: 0.05,
      },
    },
  };

  return (
    <div className="space-y-12">
      {categories.map((category) => (
        <motion.div
          key={category.id}
          id={`category-${category.id}`}
          className="scroll-mt-28"
          variants={categoryVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "100px" }}
        >
          <motion.div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-primary rounded-full"></div>
            <h2 className="text-2xl md:text-3xl font-bold">{category.name}</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {category.items.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                categoryAddon={category.addon}
                addonEnabled={addonEnabledItems.has(item.id)}
                onAddonToggle={() => onAddonToggle(item.id)}
                onItemClick={(clickedItem) => onItemClick(clickedItem, category.addon)}
                onAddToCart={onAddToCart}
                restaurantPhone={restaurantPhone}
              />
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
