import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'models/models.dart';
import 'theme/app_theme.dart';
import 'services/cart_provider.dart';
import 'screens/branch_selector_screen.dart';
import 'screens/menu_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Initialize Firebase if needed
  // await Firebase.initializeApp();
  runApp(const RestaurantApp());
}

class RestaurantApp extends StatelessWidget {
  const RestaurantApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => CartProvider()),
      ],
      child: MaterialApp(
        title: 'Restaurant Menu',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        darkTheme: AppTheme.darkTheme,
        themeMode: ThemeMode.system,
        initialRoute: '/',
        onGenerateRoute: (settings) {
          switch (settings.name) {
            case '/':
              return MaterialPageRoute(
                builder: (_) => const BranchSelectorWrapper(),
              );
            case '/menu':
              final args = settings.arguments as Map<String, dynamic>?;
              return MaterialPageRoute(
                builder: (_) => MenuScreen(
                  branchId: args?['branchId'] ?? '',
                  branchSlug: args?['branchSlug'] ?? '',
                  categories: [], // Load from Firebase
                  siteSettings: SiteSettings(restaurantName: 'Restaurant'),
                  offers: [],
                  moodConfig: null,
                ),
              );
            default:
              return MaterialPageRoute(
                builder: (_) => const Scaffold(
                  body: Center(child: Text('Page not found')),
                ),
              );
          }
        },
      ),
    );
  }
}

class BranchSelectorWrapper extends StatefulWidget {
  const BranchSelectorWrapper({super.key});

  @override
  State<BranchSelectorWrapper> createState() => _BranchSelectorWrapperState();
}

class _BranchSelectorWrapperState extends State<BranchSelectorWrapper> {
  List<Branch> _branches = [];
  SiteSettings? _globalSettings;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    // TODO: Load data from Firebase
    // Simulating data for now
    setState(() {
      _branches = [
        Branch(
          id: '1',
          name: 'الفرع الرئيسي',
          slug: 'main-branch',
          image: 'https://picsum.photos/400/300',
        ),
        Branch(
          id: '2',
          name: 'فرع المدينة',
          slug: 'city-branch',
          image: 'https://picsum.photos/400/301',
        ),
      ];
      _globalSettings = SiteSettings(
        restaurantName: 'مطاعمنا',
        branchSelectorTitle: 'أهلاً بك في مطاعمنا',
        branchSelectorSubtitle: 'الرجاء اختيار الفرع الذي تود تصفح المنيو الخاص به',
      );
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      );
    }

    return BranchSelectorScreen(
      branches: _branches,
      globalSettings: _globalSettings,
    );
  }
}
