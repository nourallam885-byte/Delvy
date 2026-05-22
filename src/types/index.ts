

export interface Price {
  label: string;
  price: number;
}

export interface CategoryAddonOption {
  label: string;
  price: number;
}

export interface CategoryAddon {
  name: string;
  options: CategoryAddonOption[];
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  category: string;
  image: string;
  images?: string[]; // Array for multiple images
  prices: Price[];
  displayOrder: number;
  moods?: string[];
}

export interface MoodConfig {
  isEnabledGlobal: boolean;
  enabledBranches: string[];
}

export interface MenuCategory {
  id: string;
  name: string;
  image: string;
  items: MenuItem[];
  displayOrder: number;
  isMainCourseCategory?: boolean;
  addon?: CategoryAddon;
}

export type CarouselMode = 'categories' | 'custom';

export interface CustomCarouselSlide {
  itemId: string;
  title: string;
  image: string;
}

export interface OfferSlide {
  id: string;
  title: string;
  description: string;
  image: string;
  price?: number;
  originalPrice?: number;
  badgeText?: string;
}


export interface SocialLink {
  id: string;
  platform: 'facebook' | 'whatsapp' | 'instagram' | 'tiktok';
  url: string;
  label: string;
}

export interface ThemeColors {
  background?: string; // HSL format e.g., "0 0% 100%"
  foreground?: string;
  card?: string;
  'card-foreground'?: string;
  popover?: string;
  'popover-foreground'?: string;
  primary?: string;
  'primary-foreground'?: string;
  secondary?: string;
  'secondary-foreground'?: string;
  muted?: string;
  'muted-foreground'?: string;
  accent?: string;
  'accent-foreground'?: string;
  destructive?: string;
  'destructive-foreground'?: string;
  border?: string;
  input?: string;
  ring?: string;
}

export interface ColorPalette {
  id?: string;
  name: string;
  isCustom?: boolean;
  themes: {
    light: ThemeColors;
    dark: ThemeColors;
  };
}


export type ThemeMode = 'user-choice' | 'light-only' | 'dark-only';
export type ImageShape = 'circular' | 'square' | 'original';

export interface SiteSettings {
  restaurantName: string;
  restaurantSubtitle: string;
  metaDescription: string;
  branchSelectorTitle: string;
  hideBranchSelectorTitle?: boolean;
  branchSelectorSubtitle: string;
  hideBranchSelectorSubtitle?: boolean;

  openGraphImage?: string;
  restaurantPhone: string;
  restaurantPhone2?: string;
  address: string;

  chefName: string;
  chefImage: string;
  footerImageShape: ImageShape;
  hideFooterImage?: boolean;

  branchImageShape: ImageShape;

  socialLinks: SocialLink[];

  carouselMode: CarouselMode;
  customCarouselTitle: string;
  customCarouselSlides: CustomCarouselSlide[];

  enableOfferSlider?: boolean;
  offerSliderTitle?: string;

  adminUsername: string;
  adminPassword?: string;

  qrCode?: string;


  // UI & Theme
  enableThemeCustomization: boolean;
  themeMode: ThemeMode;
  showScrollToTopButton: boolean;
  hideSettingsIcon?: boolean;
  lightTheme: ThemeColors;
  darkTheme: ThemeColors;
  analyticsSource?: 'ga4' | 'firebase';
  enableRamadanTheme?: boolean;
  enableValentineTheme?: boolean;
}

export interface PriceChangeLog {
  id: string;
  branchId: string;
  branchName: string;
  percentage: number;        // kept for backward-compat; 0 when valueMode='fixed'
  fixedAmount?: number;      // set when valueMode='fixed'
  valueMode: 'percentage' | 'fixed';
  type: 'increase' | 'decrease';
  userEmail: string;
  timestamp: any; // Firestore Timestamp
  affectedItemsCount: number;
  scopeLabel?: string;       // human-readable description of what was targeted
  // Snapshot for undo: Record<itemId, prices[]>
  snapshot: Record<string, { label: string; price: number }[]>;
}


// For PWA Install Prompt
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

// Cart types
export interface CartItem {
  itemId: string;
  name: string;
  image: string;
  price: Price;
  quantity: number;
  addon?: { name: string; option: CategoryAddonOption } | null;
}


export interface Credentials {
  username?: string;
  password?: string;
}

// Branch types
export interface Branch {
  id: string; // The document ID, which is the slug
  name: string;
  slug: string;
  image?: string;
  displayOrder?: number;
}

export interface CsvRow {
  Category: string;
  ItemName: string;
  Price: string;
  PriceLabel: string;
  Description?: string;
  ImageURL?: string;
}

export interface UnifiedItem {
  key: string; // Unique key based on name + description
  name: string;
  description?: string;
  image: string;
  moods: string[];
  branchCount: number;
}
