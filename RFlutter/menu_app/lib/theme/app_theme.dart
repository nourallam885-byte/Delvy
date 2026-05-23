import 'package:flutter/material.dart';

// Light Theme Colors - Matching React Tailwind config
class AppTheme {
  // Default Light Theme (matching React :root)
  static const Color lightBackground = Color(0xFFFFFFFF);
  static const Color lightForeground = Color(0xFF0A0A0A);
  static const Color lightCard = Color(0xFFFFFFFF);
  static const Color lightPrimary = Color(0xFFF97316); // Orange-500
  static const Color lightPrimaryForeground = Color(0xFF0A0A0A);
  static const Color lightSecondary = Color(0xFFF7F7F7);
  static const Color lightMuted = Color(0xFFF7F7F7);
  static const Color lightMutedForeground = Color(0xFF78716C);
  static const Color lightBorder = Color(0xFFE5E5E5);
  static const Color lightRing = Color(0xFFF97316);

  // Dark Theme Colors (matching React .dark)
  static const Color darkBackground = Color(0xFF0A0A0A);
  static const Color darkForeground = Color(0xFFF9FAFB);
  static const Color darkCard = Color(0xFF171717);
  static const Color darkPrimary = Color(0xFFF97316);
  static const Color darkSecondary = Color(0xFF262626);
  static const Color darkMuted = Color(0xFF262626);
  static const Color darkMutedForeground = Color(0xFFA8A29E);
  static const Color darkBorder = Color(0xFF262626);
  static const Color darkRing = Color(0xFFF97316);

  // Ramadan Theme Colors
  static const Color ramadanDarkBackground = Color(0xFF0A0A0A);
  static const Color ramadanDarkForeground = Color(0xFFF2EFE9);
  static const Color ramadanDarkCard = Color(0xFF121212);
  static const Color ramadanDarkPrimary = Color(0xFFD4AF37);
  static const Color ramadanLightBackground = Color(0xFFF7F5F0);
  static const Color ramadanLightPrimary = Color(0xFFB8860B);

  // Valentine Theme Colors
  static const Color valentineDarkBackground = Color(0xFF0A0408);
  static const Color valentineDarkForeground = Color(0xFFF2EBEF);
  static const Color valentineDarkPrimary = Color(0xFFE74C6F);
  static const Color valentineLightBackground = Color(0xFFF7F0F3);
  static const Color valentineLightPrimary = Color(0xFFBE185D);

  static ThemeData lightTheme = ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    scaffoldBackgroundColor: lightBackground,
    primaryColor: lightPrimary,
    colorScheme: const ColorScheme.light(
      background: lightBackground,
      surface: lightCard,
      primary: lightPrimary,
      secondary: lightSecondary,
      error: Color(0xFFDC2626),
      onBackground: lightForeground,
      onSurface: lightForeground,
      onPrimary: lightPrimaryForeground,
      onSecondary: lightForeground,
      onError: Colors.white,
    ),
    cardTheme: CardTheme(
      color: lightCard,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: lightBorder, width: 1),
      ),
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: lightBackground,
      foregroundColor: lightForeground,
      elevation: 0,
    ),
    textTheme: const TextTheme(
      headlineLarge: TextStyle(
        fontSize: 32,
        fontWeight: FontWeight.bold,
        color: lightForeground,
      ),
      titleLarge: TextStyle(
        fontSize: 20,
        fontWeight: FontWeight.bold,
        color: lightForeground,
      ),
      bodyLarge: TextStyle(
        fontSize: 16,
        color: lightForeground,
      ),
      bodyMedium: TextStyle(
        fontSize: 14,
        color: lightMutedForeground,
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: lightSecondary,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide.none,
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: lightBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: lightPrimary, width: 2),
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: lightPrimary,
        foregroundColor: lightPrimaryForeground,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
      ),
    ),
  );

  static ThemeData darkTheme = ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    scaffoldBackgroundColor: darkBackground,
    primaryColor: darkPrimary,
    colorScheme: const ColorScheme.dark(
      background: darkBackground,
      surface: darkCard,
      primary: darkPrimary,
      secondary: darkSecondary,
      error: Color(0xFFDC2626),
      onBackground: darkForeground,
      onSurface: darkForeground,
      onPrimary: darkForeground,
      onSecondary: darkForeground,
      onError: Colors.white,
    ),
    cardTheme: CardTheme(
      color: darkCard,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: darkBorder, width: 1),
      ),
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: darkBackground,
      foregroundColor: darkForeground,
      elevation: 0,
    ),
    textTheme: const TextTheme(
      headlineLarge: TextStyle(
        fontSize: 32,
        fontWeight: FontWeight.bold,
        color: darkForeground,
      ),
      titleLarge: TextStyle(
        fontSize: 20,
        fontWeight: FontWeight.bold,
        color: darkForeground,
      ),
      bodyLarge: TextStyle(
        fontSize: 16,
        color: darkForeground,
      ),
      bodyMedium: TextStyle(
        fontSize: 14,
        color: darkMutedForeground,
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: darkSecondary,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide.none,
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: darkBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: darkPrimary, width: 2),
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: darkPrimary,
        foregroundColor: darkForeground,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
      ),
    ),
  );
}
