
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { LogIn, Loader2, Moon, Sun } from 'lucide-react';
import { getBranches, getMenuData, verifyCredentials } from '@/lib/data-service';
import type { SiteSettings } from '@/types';
import { useTheme } from 'next-themes';

type AdminLoginProps = {
  onLoginSuccess: () => void;
};

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);


  useEffect(() => {
    setMounted(true);
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        // In a multi-branch setup, the login page is generic.
        // We can fetch the settings of the *first* available branch to apply a theme.
        const branches = await getBranches();
        if(branches.length > 0) {
            const { siteSettings: settings } = await getMenuData(branches[0].id);
            setSiteSettings(settings);
        }
      } catch (error) {
        console.error("Failed to fetch site settings for login theme:", error);
        // Don't show a toast here, it's not critical
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, []);
  
  // Apply theme to the login page itself
  useEffect(() => {
    if (siteSettings?.enableThemeCustomization) {
      const root = document.documentElement;
      const currentTheme = theme || 'light';
      
      const themeSettings = currentTheme === 'dark' ? siteSettings.darkTheme : siteSettings.lightTheme;
      
      for (const [key, value] of Object.entries(themeSettings)) {
          if (value) {
            root.style.setProperty(`--${key}`, value);
          }
      }
    }
  }, [siteSettings, theme]);

  const handleLogin = async () => {
    if (isLoggingIn) return;
    
    setIsLoggingIn(true);
    try {
      const isValid = await verifyCredentials({ username, password });
      if (isValid) {
        onLoginSuccess();
      } else {
        toast({
          variant: 'destructive',
          title: 'فشل تسجيل الدخول',
          description: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
        });
      }
    } catch (error) {
       toast({
          variant: 'destructive',
          title: 'خطأ',
          description: 'حدث خطأ أثناء محاولة تسجيل الدخول.',
        });
    } finally {
        setIsLoggingIn(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleLogin();
    }
  };


  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/40 relative">
      <div className="absolute top-4 right-4">
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-full hover:bg-muted-foreground/20 transition-colors"
          aria-label="Toggle theme"
        >
          {mounted && (theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />)}
        </button>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">تسجيل الدخول</CardTitle>
          <CardDescription>
            الرجاء إدخال بياناتك للوصول إلى لوحة التحكم
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">اسم المستخدم</Label>
            <Input 
              id="username" 
              type="text" 
              autoComplete="username"
              required 
              value={username}
              placeholder="admin"
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={handleKeyPress}
              disabled={isLoading || isLoggingIn}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">كلمة المرور</Label>
            <Input 
              id="password" 
              type="password" 
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyPress}
              disabled={isLoading || isLoggingIn}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" onClick={handleLogin} disabled={isLoading || isLoggingIn}>
            {isLoggingIn ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
            دخول
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
