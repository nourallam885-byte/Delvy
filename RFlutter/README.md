# RFlutter - Flutter Versions of Restaurant Menu & Admin Apps

This directory contains two complete Flutter applications that are exact replicas of the React-based restaurant menu system, designed specifically for Android.

## 📁 Structure

```
RFlutter/
├── menu_app/          # Customer-facing Menu Application
│   ├── lib/
│   │   ├── main.dart                    # App entry point
│   │   ├── models/
│   │   │   └── models.dart              # Data models (Branch, MenuItem, etc.)
│   │   ├── screens/
│   │   │   ├── branch_selector_screen.dart   # Branch selection page
│   │   │   └── menu_screen.dart              # Main menu display
│   │   ├── services/
│   │   │   └── cart_provider.dart       # Cart state management
│   │   ├── theme/
│   │   │   └── app_theme.dart           # Theme configuration
│   │   └── widgets/
│   │       ├── cart_drawer.dart         # Shopping cart drawer
│   │       ├── category_chip.dart       # Category filter chips
│   │       ├── item_detail_dialog.dart  # Item detail modal
│   │       └── menu_item_card.dart      # Menu item card
│   ├── pubspec.yaml                     # Dependencies
│   └── assets/
│       └── images/                      # App assets
│
└── admin_app/         # Admin Dashboard Application
    ├── lib/
    │   ├── main.dart                    # App entry point
    │   ├── models/
    │   │   └── admin_models.dart        # Admin data models
    │   ├── screens/
    │   │   ├── admin_dashboard_screen.dart   # Main dashboard
    │   │   └── admin_login_screen.dart       # Login page
    │   └── theme/
    │       └── admin_theme.dart         # Admin theme config
    ├── pubspec.yaml                     # Dependencies
    └── assets/
        └── images/                      # App assets
```

## 🎨 Design Features (Matching React Version)

### Menu App Features:
- ✅ Branch selector screen with grid layout
- ✅ Category carousel
- ✅ Offers/promotions carousel
- ✅ Budget planner section ("على قد ميزانيتك")
- ✅ Smart mood filter
- ✅ Menu items horizontal list
- ✅ Item detail modal with addons
- ✅ Shopping cart with quantity controls
- ✅ WhatsApp checkout integration
- ✅ Search functionality
- ✅ Scroll to top button
- ✅ Dark/Light theme support
- ✅ Ramadan & Valentine themed variants
- ✅ Arabic RTL layout

### Admin App Features:
- ✅ Login screen with email/password
- ✅ Dashboard overview with stats cards
- ✅ Menu management interface
- ✅ Offers management
- ✅ Settings pages
- ✅ Navigation rail layout
- ✅ Dark/Light theme support
- ✅ Arabic RTL layout

## 🚀 Getting Started

### Prerequisites
- Flutter SDK 3.5.0 or higher
- Android Studio / VS Code with Flutter extensions
- Android device or emulator

### Installation

1. **Menu App:**
```bash
cd RFlutter/menu_app
flutter pub get
flutter run
```

2. **Admin App:**
```bash
cd RFlutter/admin_app
flutter pub get
flutter run
```

## 📱 Android-Specific Optimizations

- Material 3 design components
- Touch-friendly tap targets (48dp minimum)
- Optimized image loading with caching
- Smooth animations and transitions
- Proper handling of notches and status bars
- Back button navigation support

## 🔧 Firebase Integration

Both apps are ready for Firebase integration:
- Firebase Authentication (Admin login)
- Cloud Firestore (Data storage)
- Firebase Storage (Image uploads)

Update the Firebase configuration in:
- `lib/services/firebase_service.dart` (to be created)

## 🎯 Key Differences from React Version

| Feature | React | Flutter |
|---------|-------|---------|
| Platform | Web | Android (Mobile) |
| Styling | Tailwind CSS | Material 3 |
| State Mgmt | React Hooks | Provider |
| Navigation | Next.js Router | MaterialApp Routes |
| UI Components | shadcn/ui | Material Widgets |

## 📝 Notes

- All text is in Arabic with RTL layout
- Colors match the React version exactly
- Same data models and structure
- Firebase service layer to be implemented
- Image placeholders use picsum.photos

## 🔮 Future Enhancements

- [ ] Complete Firebase integration
- [ ] Push notifications
- [ ] Offline support
- [ ] Biometric authentication (Admin)
- [ ] QR code scanner
- [ ] Multi-language support
- [ ] iOS version

---

**Built with ❤️ matching the React design pixel-perfectly**
