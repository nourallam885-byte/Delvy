'use client';

import type { MenuCategory, SiteSettings } from '@/types';
import { motion } from 'framer-motion';
import Image from 'next/image';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import Autoplay from "embla-carousel-autoplay"
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';


const scrollToCategory = (categoryId: string) => {
  const element = document.getElementById(`category-${categoryId}`);
  if (element) {
    const yOffset = -80; // height of sticky header
    const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }
};

export function CategoryCarousel({
  categories,
  settings,
}: {
  categories: MenuCategory[];
  settings: SiteSettings;
}) {

  const slides = settings.carouselMode === 'categories'
    ? categories.map(c => ({ id: c.id, name: c.name, image: c.image, action: () => scrollToCategory(c.id) }))
    : settings.customCarouselSlides.map(s => ({ id: s.itemId, name: s.title, image: s.image, action: () => { } }));

  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

  const handleImageLoad = (id: string) => {
    setLoadedImages(prev => new Set(prev).add(id));
  };

  const isRamadan = settings.enableRamadanTheme;
  const isValentine = settings.enableValentineTheme;

  return (
    <Carousel
      plugins={[Autoplay({ delay: 4000, stopOnInteraction: false })]}
      className="w-full max-w-xs sm:max-w-xl md:max-w-3xl lg:max-w-5xl mx-auto"
      opts={{
        loop: true,
        direction: "rtl",
        align: "start",
        dragFree: true,
      }}
    >
      <CarouselContent className="-ml-2 md:-ml-4">
        {slides.map((slide) => {
          const isLoaded = loadedImages.has(slide.id);
          return (
            <CarouselItem key={slide.id} className="basis-1/2 md:basis-1/3 lg:basis-1/4 pl-2 md:pl-4">
              <motion.div
                className="flex-shrink-0 h-32 bg-muted/20 rounded-2xl"
                onClick={slide.action}
              >
                <div className={`w-full h-full rounded-2xl overflow-hidden cursor-pointer transform hover:scale-105 transition-all duration-300 relative group shadow-lg hover:shadow-primary/20 ${isRamadan ? 'ring-1 ring-[#d4af37]/40 hover:ring-[#d4af37]/70' : ''} ${isValentine ? 'ring-1 ring-[#e74c6f]/40 hover:ring-[#e74c6f]/70' : ''}`}>
                  {!isLoaded && (
                    <Skeleton className="absolute inset-0 w-full h-full bg-muted animate-pulse z-10 rounded-2xl" />
                  )}
                  <Image
                    src={slide.image}
                    alt={slide.name}
                    fill
                    priority={true}
                    className={`w-full h-full object-cover transition-opacity duration-500 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                    data-ai-hint="food category"
                    onLoad={() => handleImageLoad(slide.id)}
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-40 group-hover:bg-opacity-30 transition-all duration-300 flex items-center justify-center p-2">
                    <span className="text-white text-lg font-bold text-center font-headline">
                      {slide.name}
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-amber-500 bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300"></div>
                </div>
              </motion.div>
            </CarouselItem>
          );
        })}
      </CarouselContent>
      <CarouselPrevious className="hidden md:flex" />
      <CarouselNext className="hidden md:flex" />
    </Carousel>
  );
}
