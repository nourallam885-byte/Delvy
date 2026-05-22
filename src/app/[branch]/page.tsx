import { getMenuData, getBranches, getMoodSettings } from '@/lib/data-service';
import { HomePageClient } from '@/components/layout/home-page-client';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const revalidate = false; // Static generation, revalidate on demand

type BranchPageProps = {
  params: Promise<{ branch: string }>;
};

// Generate static paths for all branches at build time
export async function generateStaticParams() {
  const branches = await getBranches();
  return branches.map((branch) => ({
    branch: branch.slug,
  }));
}

export async function generateMetadata({ params }: BranchPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const branchId = decodeURIComponent(resolvedParams.branch);
  const { siteSettings } = await getMenuData(branchId);
  const baseUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000';

  return {
    metadataBase: new URL(baseUrl),
    title: siteSettings?.restaurantName || 'H-Restaurant',
    description: siteSettings?.metaDescription || 'Menu powered by The H Code',
    manifest: '/manifest.json',
    openGraph: {
      title: siteSettings?.restaurantName,
      description: siteSettings?.metaDescription,
      images: [
        {
          url: siteSettings?.openGraphImage || 'https://i.ibb.co/K2zTdqP/lahza-logo-placeholder.png',
          width: 1200,
          height: 630,
          alt: siteSettings?.restaurantName,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: siteSettings?.restaurantName,
      description: siteSettings?.metaDescription,
      images: [siteSettings?.openGraphImage || 'https://i.ibb.co/K2zTdqP/lahza-logo-placeholder.png'],
    },
  }
}

import VisitTracker from '@/components/analytics/visit-tracker';

export default async function BranchPage({ params }: BranchPageProps) {
  const resolvedParams = await params;
  const branchId = decodeURIComponent(resolvedParams.branch);
  const { categories, siteSettings, offers } = await getMenuData(branchId);
  const moodSettings = await getMoodSettings();

  if (!siteSettings) {
    notFound();
  }

  return (
    <>
      <VisitTracker branchId={branchId} />
      <HomePageClient
        categories={categories}
        siteSettings={siteSettings}
        offers={offers}
        moodSettings={moodSettings}
        branchId={branchId}
      />
    </>
  );
}
