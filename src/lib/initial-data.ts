

import type { MenuItem, MenuCategory, SiteSettings } from '@/types';

export const initialSiteSettings: SiteSettings = {
  restaurantName: 'اسم الفرع',
  restaurantSubtitle: 'وصف قصير للفرع',
  metaDescription: 'قائمة طعام غنية ومتنوعة.',
  branchSelectorTitle: 'أهلاً بك في مطاعمنا',
  branchSelectorSubtitle: 'الرجاء اختيار الفرع الذي تود تصفح المنيو الخاص به',

  openGraphImage: 'https://i.ibb.co/K2zTdqP/lahza-logo-placeholder.png',
  restaurantPhone: '',
  restaurantPhone2: '',
  address: '',


  chefName: 'اسم الشيف أو المطعم',
  chefImage: 'https://i.ibb.co/C0S41Pr/chef-image.jpg',
  footerImageShape: 'circular',
  hideFooterImage: false,

  branchImageShape: 'square',

  socialLinks: [],

  carouselMode: 'categories',
  customCarouselTitle: 'الجديد عندنا',
  customCarouselSlides: [],

  enableOfferSlider: true,
  offerSliderTitle: 'عروضنا المميزة',

  adminUsername: 'admin',
  adminPassword: 'password123',
  qrCode: '',

  // UI & Theme
  enableThemeCustomization: true,
  themeMode: 'user-choice',
  showScrollToTopButton: true,
  hideSettingsIcon: false,
  lightTheme: {},
  darkTheme: {}
};

// Start with empty menu data for a fresh project
export const initialMenuData: MenuCategory[] = [];

