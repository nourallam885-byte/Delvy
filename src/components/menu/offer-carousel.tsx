

'use client';

import type { OfferSlide } from '@/types';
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
import { Badge } from '../ui/badge';


export function OfferCarousel({
  offers,
}: {
  offers: OfferSlide[];
}) {

  if (!offers || !offers.length) return null;

  return (
    <Carousel
      plugins={[Autoplay({ delay: 4000, stopOnInteraction: false })]}
      className="w-full max-w-xs sm:max-w-xl md:max-w-3xl lg:max-w-5xl mx-auto"
      opts={{ loop: true, direction: "rtl", align: "start" }}
    >
      <CarouselContent className="-ml-2 md:-ml-4">
        {offers.map((slide, index) => {
          return (
            <CarouselItem key={slide.id} className="basis-full md:basis-1/2 lg:basis-1/3 pl-2 md:pl-4">
              <motion.div
                className="flex-shrink-0 h-56 bg-muted/20 rounded-2xl"
              >
                <div className="w-full h-full rounded-2xl overflow-hidden transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-primary/20 relative group bg-card border">
                  {slide.badgeText && (
                    <Badge variant="destructive" className="absolute top-2 right-2 z-10">{slide.badgeText}</Badge>
                  )}
                  <div className='relative w-full h-32'>
                    <Image
                      src={slide.image}
                      alt={slide.title}
                      fill
                      priority={true}
                      className="w-full h-full object-cover"
                      data-ai-hint="food offer special"
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors"></div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-card-foreground text-lg font-bold truncate mb-1">
                      {slide.title}
                    </h3>
                    <p className="text-muted-foreground text-sm h-10 overflow-hidden">
                      {slide.description}
                    </p>
                    {(slide.originalPrice !== undefined || slide.price !== undefined) && (
                      <div className="flex items-baseline gap-2 mt-2">
                        {slide.price !== undefined ? (
                          <>
                            <p className="text-primary font-bold text-xl">{slide.price} ج.م</p>
                            {slide.originalPrice !== undefined && (
                              <p className="text-muted-foreground text-sm line-through">{slide.originalPrice} ج.م</p>
                            )}
                          </>
                        ) : (
                          slide.originalPrice !== undefined && (
                            <p className="text-primary font-bold text-xl">{slide.originalPrice} ج.م</p>
                          )
                        )}
                      </div>
                    )}
                  </div>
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
