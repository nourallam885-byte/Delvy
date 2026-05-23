import 'package:flutter/material.dart';

// Models matching React TypeScript types
class Branch {
  final String id;
  final String name;
  final String slug;
  final String? image;

  Branch({
    required this.id,
    required this.name,
    required this.slug,
    this.image,
  });

  factory Branch.fromJson(Map<String, dynamic> json) {
    return Branch(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      slug: json['slug'] ?? '',
      image: json['image'],
    );
  }
}

class Price {
  final String label;
  final double price;

  Price({required this.label, required this.price});

  factory Price.fromJson(Map<String, dynamic> json) {
    return Price(
      label: json['label'] ?? '',
      price: (json['price'] ?? 0).toDouble(),
    );
  }
}

class CategoryAddonOption {
  final String label;
  final double price;

  CategoryAddonOption({required this.label, required this.price});

  factory CategoryAddonOption.fromJson(Map<String, dynamic> json) {
    return CategoryAddonOption(
      label: json['label'] ?? '',
      price: (json['price'] ?? 0).toDouble(),
    );
  }
}

class CategoryAddon {
  final String id;
  final String name;
  final bool required;
  final int minSelections;
  final int maxSelections;
  final List<CategoryAddonOption> options;

  CategoryAddon({
    required this.id,
    required this.name,
    required this.required,
    required this.minSelections,
    required this.maxSelections,
    required this.options,
  });

  factory CategoryAddon.fromJson(Map<String, dynamic> json) {
    return CategoryAddon(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      required: json['required'] ?? false,
      minSelections: json['minSelections'] ?? 0,
      maxSelections: json['maxSelections'] ?? 0,
      options: (json['options'] as List<dynamic>?)
              ?.map((o) => CategoryAddonOption.fromJson(o))
              .toList() ??
          [],
    );
  }
}

class MenuItem {
  final String id;
  final String name;
  final String description;
  final String image;
  final List<Price> prices;
  final List<String>? moods;
  final bool available;
  final List<CategoryAddon>? addons;

  MenuItem({
    required this.id,
    required this.name,
    required this.description,
    required this.image,
    required this.prices,
    this.moods,
    required this.available,
    this.addons,
  });

  factory MenuItem.fromJson(Map<String, dynamic> json) {
    return MenuItem(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      image: json['image'] ?? '',
      prices: (json['prices'] as List<dynamic>?)
              ?.map((p) => Price.fromJson(p))
              .toList() ??
          [],
      moods: (json['moods'] as List<dynamic>?)?.map((m) => m.toString()).toList(),
      available: json['available'] ?? true,
      addons: (json['addons'] as List<dynamic>?)
              ?.map((a) => CategoryAddon.fromJson(a))
              .toList(),
    );
  }
}

class MenuCategory {
  final String id;
  final String name;
  final String? description;
  final String? image;
  final int displayOrder;
  final List<MenuItem> items;

  MenuCategory({
    required this.id,
    required this.name,
    this.description,
    this.image,
    required this.displayOrder,
    required this.items,
  });

  factory MenuCategory.fromJson(Map<String, dynamic> json) {
    return MenuCategory(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'],
      image: json['image'],
      displayOrder: json['displayOrder'] ?? 0,
      items: (json['items'] as List<dynamic>?)
              ?.map((i) => MenuItem.fromJson(i))
              .toList() ??
          [],
    );
  }
}

class SiteSettings {
  final String restaurantName;
  final String? restaurantPhone;
  final String? branchSelectorTitle;
  final String? branchSelectorSubtitle;
  final bool? hideBranchSelectorTitle;
  final bool? hideBranchSelectorSubtitle;
  final String? themeMode;
  final bool? enableThemeCustomization;
  final Map<String, String>? lightTheme;
  final Map<String, String>? darkTheme;
  final bool? enableOfferSlider;
  final String? offerSliderTitle;
  final String? carouselMode;
  final String? customCarouselTitle;
  final bool? showScrollToTopButton;
  final String? metaDescription;
  final String? openGraphImage;

  SiteSettings({
    required this.restaurantName,
    this.restaurantPhone,
    this.branchSelectorTitle,
    this.branchSelectorSubtitle,
    this.hideBranchSelectorTitle,
    this.hideBranchSelectorSubtitle,
    this.themeMode,
    this.enableThemeCustomization,
    this.lightTheme,
    this.darkTheme,
    this.enableOfferSlider,
    this.offerSliderTitle,
    this.carouselMode,
    this.customCarouselTitle,
    this.showScrollToTopButton,
    this.metaDescription,
    this.openGraphImage,
  });

  factory SiteSettings.fromJson(Map<String, dynamic> json) {
    return SiteSettings(
      restaurantName: json['restaurantName'] ?? '',
      restaurantPhone: json['restaurantPhone'],
      branchSelectorTitle: json['branchSelectorTitle'],
      branchSelectorSubtitle: json['branchSelectorSubtitle'],
      hideBranchSelectorTitle: json['hideBranchSelectorTitle'],
      hideBranchSelectorSubtitle: json['hideBranchSelectorSubtitle'],
      themeMode: json['themeMode'],
      enableThemeCustomization: json['enableThemeCustomization'],
      lightTheme: json['lightTheme'] != null
          ? Map<String, String>.from(json['lightTheme'])
          : null,
      darkTheme: json['darkTheme'] != null
          ? Map<String, String>.from(json['darkTheme'])
          : null,
      enableOfferSlider: json['enableOfferSlider'],
      offerSliderTitle: json['offerSliderTitle'],
      carouselMode: json['carouselMode'],
      customCarouselTitle: json['customCarouselTitle'],
      showScrollToTopButton: json['showScrollToTopButton'],
      metaDescription: json['metaDescription'],
      openGraphImage: json['openGraphImage'],
    );
  }
}

class OfferSlide {
  final String id;
  final String title;
  final String? description;
  final String image;
  final String? backgroundColor;

  OfferSlide({
    required this.id,
    required this.title,
    this.description,
    required this.image,
    this.backgroundColor,
  });

  factory OfferSlide.fromJson(Map<String, dynamic> json) {
    return OfferSlide(
      id: json['id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'],
      image: json['image'] ?? '',
      backgroundColor: json['backgroundColor'],
    );
  }
}

class CartItem {
  final String itemId;
  final String name;
  final String image;
  final Price price;
  int quantity;
  final Map<String, dynamic>? addon;

  CartItem({
    required this.itemId,
    required this.name,
    required this.image,
    required this.price,
    required this.quantity,
    this.addon,
  });

  double get totalPrice => (price.price + (addon?['optionPrice'] ?? 0)) * quantity;
}

class MoodConfig {
  final bool isEnabledGlobal;
  final List<String> enabledBranches;
  final List<MoodOption> moods;

  MoodConfig({
    required this.isEnabledGlobal,
    required this.enabledBranches,
    required this.moods,
  });

  factory MoodConfig.fromJson(Map<String, dynamic> json) {
    return MoodConfig(
      isEnabledGlobal: json['isEnabledGlobal'] ?? false,
      enabledBranches: (json['enabledBranches'] as List<dynamic>?)
              ?.map((b) => b.toString())
              .toList() ??
          [],
      moods: (json['moods'] as List<dynamic>?)
              ?.map((m) => MoodOption.fromJson(m))
              .toList() ??
          [],
    );
  }
}

class MoodOption {
  final String id;
  final String name;
  final String icon;
  final String color;

  MoodOption({
    required this.id,
    required this.name,
    required this.icon,
    required this.color,
  });

  factory MoodOption.fromJson(Map<String, dynamic> json) {
    return MoodOption(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      icon: json['icon'] ?? '',
      color: json['color'] ?? '',
    );
  }
}
