
'use client';

import { ThemeProvider } from '@/components/layout/theme-provider';
import { ThemeStyle } from '@/components/layout/theme-style';
import type { SiteSettings } from '@/types';

// The settings prop can be null initially, especially on the root layout
export function Providers({ children, settings }: { children: React.ReactNode, settings: SiteSettings | null }) {
  return (
    <ThemeProvider 
      attribute="class" 
      defaultTheme="system" 
      enableSystem
      // Provide a fallback themeMode if settings are not available
      themeMode={settings?.themeMode || 'user-choice'}
    >
      {/* ThemeStyle will only render if settings are available */}
      {settings && <ThemeStyle settings={settings} />}
      {children}
    </ThemeProvider>
  );
}
