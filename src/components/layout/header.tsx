
'use client';

import { Settings, Moon, Sun, Search, X } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import type { SiteSettings } from '@/types';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type HeaderProps = {
  restaurantName: string;
  siteSettings: SiteSettings;
  href?: string;
  onSearch?: (query: string) => void;
};

export function Header({ restaurantName, siteSettings, href = '/', onSearch }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isSearchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isSearchOpen]);

  // Debounce search updates
  useEffect(() => {
    const handler = setTimeout(() => {
      if (onSearch) onSearch(searchQuery);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [searchQuery, onSearch]);

  const handleCreateSearch = (query: string) => {
    setSearchQuery(query);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
    if (onSearch) onSearch('');
  };

  const canShowToggle = siteSettings.themeMode === 'user-choice';

  return (
    <motion.header
      className={cn(
        "py-2 px-4 md:px-6 border-b border-border/40 sticky top-0 z-40 bg-background/95", // Reduced padding on mobile
        mounted && theme === 'dark' ? 'bg-background/80 backdrop-blur-sm' : ''
      )}
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="container mx-auto flex items-center justify-between h-14">
        <AnimatePresence mode="wait">
          {isSearchOpen ? (
            <motion.div
              key="search-bar"
              initial={{ opacity: 0, width: '0%' }}
              animate={{ opacity: 1, width: '100%' }}
              exit={{ opacity: 0, width: '0%' }}
              className="flex items-center gap-2 w-full"
            >
              <Input
                ref={inputRef}
                value={searchQuery}
                onChange={(e) => handleCreateSearch(e.target.value)}
                placeholder="ابحث عن صنف..."
                className="flex-1 h-10 bg-muted/50 border-primary/20 focus-visible:ring-primary/30"
              />
              <Button variant="ghost" size="icon" onClick={closeSearch} className="shrink-0">
                <X className="w-5 h-5" />
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="header-content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-between w-full"
            >
              <Link href={href} className="flex items-center gap-3 md:gap-4" aria-label="Homepage">
                <motion.div
                  className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center overflow-hidden flex-shrink-0"
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.5 }}
                >
                  <Image
                    src={'/iceorange.svg'}
                    alt={`${restaurantName} Logo`}
                    width={48}
                    height={48}
                    className="w-full h-full object-contain"
                  />
                </motion.div>
                <div>
                  <h1 className="text-lg md:text-xl font-bold text-foreground font-headline truncate max-w-[150px] md:max-w-none">
                    {restaurantName}
                  </h1>
                  <p className="text-xs text-muted-foreground hidden md:block">
                    {siteSettings.restaurantSubtitle}
                  </p>
                </div>
              </Link>

              <nav className="flex items-center gap-1 md:gap-2">
                {/* Search Trigger */}
                {onSearch && (
                  <Button variant="ghost" size="icon" onClick={() => setIsSearchOpen(true)} className="rounded-full hover:bg-muted">
                    <Search className="w-5 h-5" />
                  </Button>
                )}

                {canShowToggle && (
                  <button
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="p-2 rounded-full hover:bg-muted"
                    aria-label="Toggle theme"
                  >
                    {mounted && (theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />)}
                    {!mounted && <div className="w-5 h-5" />}
                  </button>
                )}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
