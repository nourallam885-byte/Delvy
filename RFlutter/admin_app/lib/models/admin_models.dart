import 'package:flutter/material.dart';

// Admin Models matching React TypeScript types
class AdminMenuItem {
  final String id;
  final String name;
  final String description;
  final String image;
  final List<AdminPrice> prices;
  final List<String>? moods;
  final bool available;
  final int displayOrder;
  final String categoryId;

  AdminMenuItem({
    required this.id,
    required this.name,
    required this.description,
    required this.image,
    required this.prices,
    this.moods,
    required this.available,
    required this.displayOrder,
    required this.categoryId,
  });

  factory AdminMenuItem.fromJson(Map<String, dynamic> json) {
    return AdminMenuItem(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      image: json['image'] ?? '',
      prices: (json['prices'] as List<dynamic>?)
              ?.map((p) => AdminPrice.fromJson(p))
              .toList() ??
          [],
      moods: (json['moods'] as List<dynamic>?)?.map((m) => m.toString()).toList(),
      available: json['available'] ?? true,
      displayOrder: json['displayOrder'] ?? 0,
      categoryId: json['categoryId'] ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'description': description,
      'image': image,
      'prices': prices.map((p) => p.toJson()).toList(),
      'moods': moods,
      'available': available,
      'displayOrder': displayOrder,
      'categoryId': categoryId,
    };
  }
}

class AdminPrice {
  final String label;
  final double price;

  AdminPrice({required this.label, required this.price});

  factory AdminPrice.fromJson(Map<String, dynamic> json) {
    return AdminPrice(
      label: json['label'] ?? '',
      price: (json['price'] ?? 0).toDouble(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'label': label,
      'price': price,
    };
  }
}

class AdminMenuCategory {
  final String id;
  final String name;
  final String? description;
  final String? image;
  final int displayOrder;

  AdminMenuCategory({
    required this.id,
    required this.name,
    this.description,
    this.image,
    required this.displayOrder,
  });

  factory AdminMenuCategory.fromJson(Map<String, dynamic> json) {
    return AdminMenuCategory(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'],
      image: json['image'],
      displayOrder: json['displayOrder'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'description': description,
      'image': image,
      'displayOrder': displayOrder,
    };
  }
}

class AdminSiteSettings {
  final String restaurantName;
  final String? restaurantPhone;
  final String? restaurantAddress;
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
  final String? whatsappNumber;
  final String? instagramUrl;
  final String? facebookUrl;
  final String? twitterUrl;

  AdminSiteSettings({
    required this.restaurantName,
    this.restaurantPhone,
    this.restaurantAddress,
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
    this.whatsappNumber,
    this.instagramUrl,
    this.facebookUrl,
    this.twitterUrl,
  });

  factory AdminSiteSettings.fromJson(Map<String, dynamic> json) {
    return AdminSiteSettings(
      restaurantName: json['restaurantName'] ?? '',
      restaurantPhone: json['restaurantPhone'],
      restaurantAddress: json['restaurantAddress'],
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
      whatsappNumber: json['whatsappNumber'],
      instagramUrl: json['instagramUrl'],
      facebookUrl: json['facebookUrl'],
      twitterUrl: json['twitterUrl'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'restaurantName': restaurantName,
      'restaurantPhone': restaurantPhone,
      'restaurantAddress': restaurantAddress,
      'branchSelectorTitle': branchSelectorTitle,
      'branchSelectorSubtitle': branchSelectorSubtitle,
      'hideBranchSelectorTitle': hideBranchSelectorTitle,
      'hideBranchSelectorSubtitle': hideBranchSelectorSubtitle,
      'themeMode': themeMode,
      'enableThemeCustomization': enableThemeCustomization,
      'lightTheme': lightTheme,
      'darkTheme': darkTheme,
      'enableOfferSlider': enableOfferSlider,
      'offerSliderTitle': offerSliderTitle,
      'carouselMode': carouselMode,
      'customCarouselTitle': customCarouselTitle,
      'showScrollToTopButton': showScrollToTopButton,
      'metaDescription': metaDescription,
      'openGraphImage': openGraphImage,
      'whatsappNumber': whatsappNumber,
      'instagramUrl': instagramUrl,
      'facebookUrl': facebookUrl,
      'twitterUrl': twitterUrl,
    };
  }
}

class AdminOfferSlide {
  final String id;
  final String title;
  final String? description;
  final String image;
  final String? backgroundColor;
  final int displayOrder;

  AdminOfferSlide({
    required this.id,
    required this.title,
    this.description,
    required this.image,
    this.backgroundColor,
    required this.displayOrder,
  });

  factory AdminOfferSlide.fromJson(Map<String, dynamic> json) {
    return AdminOfferSlide(
      id: json['id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'],
      image: json['image'] ?? '',
      backgroundColor: json['backgroundColor'],
      displayOrder: json['displayOrder'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'description': description,
      'image': image,
      'backgroundColor': backgroundColor,
      'displayOrder': displayOrder,
    };
  }
}

class AdminBranch {
  final String id;
  final String name;
  final String slug;
  final String? image;

  AdminBranch({
    required this.id,
    required this.name,
    required this.slug,
    this.image,
  });

  factory AdminBranch.fromJson(Map<String, dynamic> json) {
    return AdminBranch(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      slug: json['slug'] ?? '',
      image: json['image'],
    );
  }
}
