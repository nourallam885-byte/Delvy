import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { GoogleAnalytics } from '@next/third-parties/google';
import { Providers } from '@/components/layout/providers';
import { getBranches, getMenuData } from '@/lib/data-service';
import { RamadanTheme } from '@/components/layout/ramadan-theme';
import { ValentineTheme } from '@/components/layout/valentine-theme';


export async function generateMetadata(): Promise<Metadata> {
  // For the root layout, we use global settings, typically from the first branch as a fallback.
  const branches = await getBranches();
  if (branches.length === 0) {
    return {
      title: 'H-Restaurant',
      description: 'Menu powered by The H Code',
    }
  }

  const { siteSettings } = await getMenuData(branches[0].id); // Use ID which is the slug
  const baseUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000';

  const siteName = siteSettings.branchSelectorTitle || 'H-Restaurant';
  const description = siteSettings.metaDescription || 'Menu powered by The H Code';
  const imageUrl = siteSettings.openGraphImage || 'https://i.ibb.co/K2zTdqP/lahza-logo-placeholder.png';

  return {
    metadataBase: new URL(baseUrl),
    title: {
      template: `%s | ${siteName}`,
      default: siteName
    },
    description: description,
    applicationName: 'ICESQUARE Admin',
    appleWebApp: {
      capable: true,
      title: 'ICESQUARE Admin',
      statusBarStyle: 'default',
    },
    formatDetection: {
      telephone: false,
    },
    manifest: '/manifest.json',
    openGraph: {
      title: siteName,
      description: description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: siteName,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: siteName,
      description: description,
      images: [imageUrl],
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#FBBF24',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  // We can't fetch specific branch settings here as this is the root layout.
  // The Providers component will need to be adapted or moved.
  // For now, we pass placeholder settings to Providers, and the actual theme
  // will be applied on the page level via ThemeStyle component.
  const branches = await getBranches();
  const defaultSettings = branches.length > 0 ? (await getMenuData(branches[0].id)).siteSettings : null; // Use ID which is the slug


  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap"
          rel="stylesheet"
        />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body
        className={cn(
          'min-h-screen bg-background font-body antialiased'
        )}
      >
        <Providers settings={defaultSettings}>
          <RamadanTheme isEnabled={defaultSettings?.enableRamadanTheme || false} />
          <ValentineTheme isEnabled={defaultSettings?.enableValentineTheme || false} />
          {children}
          <Toaster />
          {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />}
        </Providers>
      </body>
    </html>
  );
}
