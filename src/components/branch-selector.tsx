'use client';

import Link from 'next/link';
import { Card, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Moon, Sun } from 'lucide-react';
import Image from 'next/image';
import type { Branch, SiteSettings } from '@/types';
import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Skeleton } from '@/components/ui/skeleton';

type BranchSelectorProps = {
    branches: Branch[];
    globalSettings: Partial<SiteSettings> | null;
};

export function BranchSelector({ branches, globalSettings }: BranchSelectorProps) {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleImageLoad = (id: string) => {
        setLoadedImages(prev => new Set(prev).add(id));
    };

    // Prevent hydration mismatch for theme-dependent elements
    if (!mounted) return <div className="min-h-screen bg-background" />;

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 relative">
            {globalSettings?.themeMode === 'user-choice' && (
                <div className="absolute top-4 right-4 z-10">
                    <button
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="p-2 rounded-full hover:bg-muted-foreground/20 transition-colors"
                        aria-label="Toggle theme"
                    >
                        {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                    </button>
                </div>
            )}

            <div className="text-center mb-8">
                <div className="relative mx-auto mb-6 w-[300px] h-[300px]">
                    <Image
                        src="/iceblack.svg"
                        alt={globalSettings?.restaurantName || 'Logo'}
                        fill
                        className="object-contain dark:hidden"
                        priority
                    />
                    <Image
                        src="/icewhite.svg"
                        alt={globalSettings?.restaurantName || 'Logo'}
                        fill
                        className="object-contain hidden dark:block"
                        priority
                    />
                </div>
                {!globalSettings?.hideBranchSelectorTitle && (
                    <h1 className="text-4xl font-bold mb-2 text-primary">{globalSettings?.branchSelectorTitle || 'أهلاً بك في مطاعمنا'}</h1>
                )}
                {!globalSettings?.hideBranchSelectorSubtitle && (
                    <p className="text-muted-foreground text-lg max-w-2xl mx-auto">{globalSettings?.branchSelectorSubtitle || 'الرجاء اختيار الفرع الذي تود تصفح المنيو الخاص به'}</p>
                )}
            </div>

            {branches.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 w-full max-w-4xl">
                    {branches.map((branch) => {
                        const isLoaded = loadedImages.has(branch.id);
                        return (
                            <Link href={`/${branch.slug}`} key={branch.id} passHref>
                                <Card className="hover:border-primary hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 overflow-hidden group text-center">
                                    <div className="relative h-32 bg-muted rounded-t-xl overflow-hidden">
                                        {!isLoaded && (
                                            <Skeleton className="absolute inset-0 w-full h-full bg-muted animate-pulse z-10" />
                                        )}
                                        <Image
                                            src={branch.image || `https://picsum.photos/seed/${branch.id}/600/400`}
                                            alt={branch.name}
                                            fill
                                            className={`object-cover transition-all duration-500 group-hover:scale-110 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                                            onLoad={() => handleImageLoad(branch.id)}
                                        />
                                    </div>
                                    <CardContent className="p-3">
                                        <CardTitle className="text-base font-bold">{branch.name}</CardTitle>
                                        <CardDescription className="mt-1 text-xs">اضغط لتصفح المنيو</CardDescription>
                                    </CardContent>
                                </Card>
                            </Link>
                        );
                    })}
                </div>
            ) : (
                <Card className="max-w-md">
                    <CardContent className="p-6 text-center">
                        <CardTitle>لا توجد فروع متاحة</CardTitle>
                        <CardDescription className="mt-2">جاري تحميل الفروع أو لم يتم إضافة أي فرع بعد.</CardDescription>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
