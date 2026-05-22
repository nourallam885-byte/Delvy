
'use client'

import * as React from 'react'
import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes'
import type { ThemeProviderProps } from 'next-themes/dist/types'
import type { ThemeMode } from '@/types'

type CustomThemeProviderProps = ThemeProviderProps & {
  themeMode: ThemeMode;
}

function ThemeEffect({ themeMode }: { themeMode: ThemeMode }) {
  const { setTheme } = useTheme();

  React.useEffect(() => {
    if (themeMode === 'light-only') {
      setTheme('light');
    } else if (themeMode === 'dark-only') {
      setTheme('dark');
    }
  }, [themeMode, setTheme]);

  return null;
}


export function ThemeProvider({ children, themeMode, ...props }: CustomThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <ThemeEffect themeMode={themeMode} />
      {children}
    </NextThemesProvider>
  )
}
