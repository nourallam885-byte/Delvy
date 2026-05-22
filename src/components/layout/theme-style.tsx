'use client';

import type { SiteSettings } from '@/types';

function toCssVariables(theme: 'light' | 'dark', colors: any) {
  if (!colors) return '';
  return Object.entries(colors)
    .filter(([, value]) => value && typeof value === 'string')
    .map(([key, value]) => `--${theme}-${key}: ${value};`)
    .join('\n');
}

export function ThemeStyle({ settings }: { settings: SiteSettings }) {
  if (!settings.enableThemeCustomization) {
    return null;
  }
  
  const lightVars = toCssVariables('light', settings.lightTheme);
  const darkVars = toCssVariables('dark', settings.darkTheme);

  const css = `
    :root {
      ${lightVars}
    }
    .dark {
      ${darkVars}
    }
    body, .bg-background, .bg-muted\\/40, .bg-card {
      transition: background-color 0.3s ease-in-out, color 0.3s ease-in-out;
    }
  `;

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
