'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const RAMADAN_STORAGE_KEY = 'ramadan-theme-enabled';

interface RamadanThemeProps {
    isEnabled: boolean;
}

export function RamadanTheme({ isEnabled: serverEnabled }: RamadanThemeProps) {
    const pathname = usePathname();
    // Use localStorage to keep in sync across routes/tabs — falls back to server prop
    const [isEnabled, setIsEnabled] = useState(serverEnabled);

    // On mount: read localStorage. If it exists and is newer than the server prop, use it.
    // Also listen for storage events (e.g. other tabs or same-tab updates).
    useEffect(() => {
        const stored = localStorage.getItem(RAMADAN_STORAGE_KEY);
        if (stored !== null) {
            setIsEnabled(stored === 'true');
        } else {
            // No stored value yet — initialize from server
            localStorage.setItem(RAMADAN_STORAGE_KEY, String(serverEnabled));
        }

        const handleStorage = (e: StorageEvent) => {
            if (e.key === RAMADAN_STORAGE_KEY && e.newValue !== null) {
                setIsEnabled(e.newValue === 'true');
            }
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    // When server prop changes (e.g. after router.refresh() or revalidation), update localStorage
    useEffect(() => {
        localStorage.setItem(RAMADAN_STORAGE_KEY, String(serverEnabled));
        setIsEnabled(serverEnabled);
    }, [serverEnabled]);

    // Apply or remove the CSS class based on the resolved state
    useEffect(() => {
        if (isEnabled) {
            document.documentElement.classList.add('ramadan-theme');
        } else {
            document.documentElement.classList.remove('ramadan-theme');
        }
    }, [isEnabled]);

    if (!isEnabled) return null;

    // Hide decorations on admin pages
    const isAdminPage = pathname?.startsWith('/admin');
    const showDecorations = !isAdminPage;

    return (
        <>
            {showDecorations && (
                <div
                    className="fixed top-0 left-0 right-0 pointer-events-none"
                    style={{ height: '220px', zIndex: 45 }}
                    aria-hidden="true"
                >
                    {/* === Lantern LEFT === */}
                    <div className="absolute top-0 left-[15%] origin-top animate-swing" style={{ animationDuration: '4.5s' }}>
                        {/* Twisted Rope - curved naturally */}
                        <svg width="20" height="90" className="mx-auto block overflow-visible">
                            <path d="M10 0 Q5 22 13 45 Q7 68 10 90" stroke="#c9a227" strokeWidth="2" fill="none" strokeLinecap="round" />
                            <path d="M10 0 Q15 22 7 45 Q13 68 10 90" stroke="#e6c84a" strokeWidth="2" fill="none" strokeLinecap="round" />
                        </svg>
                        {/* Lantern */}
                        <div className="drop-shadow-[0_0_12px_rgba(212,175,55,0.5)]" style={{ marginTop: '-4px' }}>
                            <div
                                className="mx-auto"
                                style={{
                                    width: '48px',
                                    height: '56px',
                                    backgroundColor: '#d4af37',
                                    maskImage: 'url(/islamic-lantern-svgrepo-com.svg)',
                                    maskSize: 'contain',
                                    maskRepeat: 'no-repeat',
                                    maskPosition: 'center',
                                    WebkitMaskImage: 'url(/islamic-lantern-svgrepo-com.svg)',
                                    WebkitMaskSize: 'contain',
                                    WebkitMaskRepeat: 'no-repeat',
                                    WebkitMaskPosition: 'center',
                                }}
                            />
                        </div>
                    </div>

                    {/* === Moon CENTER === */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 origin-top animate-swing" style={{ animationDuration: '6s', animationDelay: '1s' }}>
                        {/* Twisted Rope - curved/bent */}
                        <svg width="20" height="60" className="mx-auto block overflow-visible">
                            <path d="M10 0 Q6 15 13 30 Q8 45 10 60" stroke="#c9a227" strokeWidth="2" fill="none" strokeLinecap="round" />
                            <path d="M10 0 Q14 15 7 30 Q12 45 10 60" stroke="#e6c84a" strokeWidth="2" fill="none" strokeLinecap="round" />
                        </svg>
                        {/* Small ring where rope meets moon */}
                        <svg width="20" height="14" className="mx-auto block" style={{ marginTop: '-2px' }}>
                            <circle cx="10" cy="7" r="5" stroke="#d4af37" strokeWidth="2" fill="none" />
                        </svg>
                        {/* Moon */}
                        <div className="drop-shadow-[0_0_18px_rgba(244,208,63,0.5)]" style={{ marginTop: '-2px' }}>
                            <div
                                className="mx-auto"
                                style={{
                                    width: '44px',
                                    height: '44px',
                                    backgroundColor: '#f4d03f',
                                    maskImage: 'url(/crescent-moon-and-star-svgrepo-com.svg)',
                                    maskSize: 'contain',
                                    maskRepeat: 'no-repeat',
                                    maskPosition: 'center',
                                    WebkitMaskImage: 'url(/crescent-moon-and-star-svgrepo-com.svg)',
                                    WebkitMaskSize: 'contain',
                                    WebkitMaskRepeat: 'no-repeat',
                                    WebkitMaskPosition: 'center',
                                }}
                            />
                        </div>
                    </div>

                    {/* === Lantern RIGHT === */}
                    <div className="absolute top-0 right-[15%] origin-top animate-swing" style={{ animationDuration: '5s', animationDelay: '2s' }}>
                        {/* Twisted Rope - bent */}
                        <svg width="20" height="70" className="mx-auto block overflow-visible">
                            <path d="M10 0 Q6 18 13 35 Q8 53 10 70" stroke="#c9a227" strokeWidth="2" fill="none" strokeLinecap="round" />
                            <path d="M10 0 Q14 18 7 35 Q12 53 10 70" stroke="#e6c84a" strokeWidth="2" fill="none" strokeLinecap="round" />
                        </svg>
                        {/* Lantern */}
                        <div className="drop-shadow-[0_0_12px_rgba(212,175,55,0.5)]" style={{ marginTop: '-4px' }}>
                            <div
                                className="mx-auto"
                                style={{
                                    width: '40px',
                                    height: '48px',
                                    backgroundColor: '#d4af37',
                                    maskImage: 'url(/islamic-lantern-svgrepo-com.svg)',
                                    maskSize: 'contain',
                                    maskRepeat: 'no-repeat',
                                    maskPosition: 'center',
                                    WebkitMaskImage: 'url(/islamic-lantern-svgrepo-com.svg)',
                                    WebkitMaskSize: 'contain',
                                    WebkitMaskRepeat: 'no-repeat',
                                    WebkitMaskPosition: 'center',
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

/**
 * Call this from admin pages to immediately update the Ramadan theme state
 * across all routes/tabs without waiting for server re-render.
 */
export function setRamadanThemeClient(enabled: boolean) {
    localStorage.setItem(RAMADAN_STORAGE_KEY, String(enabled));
    // Dispatch a storage event for the SAME tab (storage events only fire cross-tab by default)
    window.dispatchEvent(new StorageEvent('storage', {
        key: RAMADAN_STORAGE_KEY,
        newValue: String(enabled),
    }));
    // Also directly toggle the class for instant visual feedback
    if (enabled) {
        document.documentElement.classList.add('ramadan-theme');
    } else {
        document.documentElement.classList.remove('ramadan-theme');
    }
}
