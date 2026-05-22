'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const VALENTINE_STORAGE_KEY = 'valentine-theme-enabled';

interface ValentineThemeProps {
    isEnabled: boolean;
}

export function ValentineTheme({ isEnabled: serverEnabled }: ValentineThemeProps) {
    const pathname = usePathname();
    const [isEnabled, setIsEnabled] = useState(serverEnabled);

    // On mount: read localStorage, listen for storage events
    useEffect(() => {
        const stored = localStorage.getItem(VALENTINE_STORAGE_KEY);
        if (stored !== null) {
            setIsEnabled(stored === 'true');
        } else {
            localStorage.setItem(VALENTINE_STORAGE_KEY, String(serverEnabled));
        }

        const handleStorage = (e: StorageEvent) => {
            if (e.key === VALENTINE_STORAGE_KEY && e.newValue !== null) {
                setIsEnabled(e.newValue === 'true');
            }
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    // When server prop changes, update localStorage
    useEffect(() => {
        localStorage.setItem(VALENTINE_STORAGE_KEY, String(serverEnabled));
        setIsEnabled(serverEnabled);
    }, [serverEnabled]);

    // Apply or remove CSS class
    useEffect(() => {
        if (isEnabled) {
            document.documentElement.classList.add('valentine-theme');
        } else {
            document.documentElement.classList.remove('valentine-theme');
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
                    style={{ height: '200px', zIndex: 45 }}
                    aria-hidden="true"
                >
                    {/* === Floating Heart LEFT === */}
                    <div className="absolute animate-valentine-float-1" style={{ top: '10px', left: '12%' }}>
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="drop-shadow-[0_0_10px_rgba(231,76,111,0.4)]">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                fill="#e74c6f" fillOpacity="0.7" />
                        </svg>
                    </div>

                    {/* === Floating Heart CENTER === */}
                    <div className="absolute animate-valentine-float-2" style={{ top: '5px', left: '50%', transform: 'translateX(-50%)' }}>
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" className="drop-shadow-[0_0_14px_rgba(231,76,111,0.5)]">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                fill="#f472b6" fillOpacity="0.6" />
                        </svg>
                    </div>

                    {/* === Floating Heart RIGHT === */}
                    <div className="absolute animate-valentine-float-3" style={{ top: '15px', right: '12%' }}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="drop-shadow-[0_0_10px_rgba(231,76,111,0.4)]">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                fill="#e74c6f" fillOpacity="0.5" />
                        </svg>
                    </div>

                    {/* === Small sparkle hearts === */}
                    <div className="absolute animate-valentine-float-1" style={{ top: '60px', left: '30%', animationDelay: '1.5s' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="opacity-40">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                fill="#f9a8d4" />
                        </svg>
                    </div>
                    <div className="absolute animate-valentine-float-3" style={{ top: '50px', right: '28%', animationDelay: '2s' }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="opacity-30">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                fill="#fda4af" />
                        </svg>
                    </div>
                </div>
            )}
        </>
    );
}

/**
 * Call this from admin pages to immediately update the Valentine theme state
 * across all routes/tabs without waiting for server re-render.
 */
export function setValentineThemeClient(enabled: boolean) {
    localStorage.setItem(VALENTINE_STORAGE_KEY, String(enabled));
    window.dispatchEvent(new StorageEvent('storage', {
        key: VALENTINE_STORAGE_KEY,
        newValue: String(enabled),
    }));
    if (enabled) {
        document.documentElement.classList.add('valentine-theme');
    } else {
        document.documentElement.classList.remove('valentine-theme');
    }
}
