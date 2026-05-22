
'use client';

import { MapPin, Phone, Facebook, Instagram, MessageCircle, Link as LinkIcon } from "lucide-react";
import { motion } from "framer-motion";
import Image from "next/image";
import type { SiteSettings, SocialLink } from "@/types";
import { Button } from "../ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Custom TikTok icon since lucide-react doesn't have one
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

const platformIcons = {
  facebook: Facebook,
  whatsapp: MessageCircle,
  instagram: Instagram,
  tiktok: TikTokIcon,
};

type FooterProps = {
  siteSettings: SiteSettings;
};

export function Footer({ siteSettings }: FooterProps) {

  const footerImageShapeClass = {
    circular: 'rounded-full',
    square: 'rounded-xl',
    original: ''
  }[siteSettings.footerImageShape || 'circular'];


  return (
    <motion.footer
      className="border-t border-border/40 py-8 mt-12 bg-background"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: 0.5, duration: 0.5 }}
    >
      <div className="container mx-auto text-center text-muted-foreground">
        {!siteSettings.hideFooterImage && (
          <>
            <motion.div
              className={cn(
                "w-40 h-40 mx-auto mb-4 overflow-hidden shadow-lg border-4 border-primary",
                footerImageShapeClass
              )}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.3 }}
            >
              <Image
                src={siteSettings.chefImage}
                alt={siteSettings.chefName}
                width={160}
                height={160}
                className="object-cover w-full h-full"
                data-ai-hint="chef portrait"
              />
            </motion.div>
            <h3 className="text-xl font-bold mb-2 text-foreground">{siteSettings.chefName}</h3>
          </>
        )}
        <div className="flex flex-col md:flex-row items-center justify-center gap-x-6 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-primary" />
            <span>{siteSettings.restaurantPhone}</span>
          </div>
          {siteSettings.restaurantPhone2 && (
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary" />
              <span>{siteSettings.restaurantPhone2}</span>
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-2 mt-4">
          <MapPin className="w-4 h-4 text-primary" />
          <span>{siteSettings.address}</span>
        </div>
        <div className="flex justify-center gap-2 flex-wrap mt-4">
          {siteSettings.socialLinks?.map((link) => {
            const Icon = platformIcons[link.platform] || LinkIcon;
            return (
              <Button key={link.id} variant="outline" asChild>
                <Link href={link.url} target="_blank" aria-label={link.label}>
                  <Icon className="h-4 w-4" />
                  <span className="ml-2">{link.label}</span>
                </Link>
              </Button>
            );
          })}
        </div>
        <div className="flex items-center justify-center gap-1.5 mt-6 text-[10px] text-muted-foreground/70">
          <span>&copy; 2025 The H Code ( Hesham Gawish )</span>
          <Link href="https://www.facebook.com/profile.php?id=61580078955581" target="_blank" aria-label="The H Code Facebook">
            <Facebook className="w-3 h-3 hover:text-primary transition-colors" />
          </Link>
        </div>
      </div>
    </motion.footer>
  );
}
