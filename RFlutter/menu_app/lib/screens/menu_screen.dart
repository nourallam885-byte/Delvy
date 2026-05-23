import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:carousel_slider/carousel_slider.dart';
import '../models/models.dart';
import '../services/cart_provider.dart';
import '../widgets/menu_item_card.dart';
import '../widgets/category_chip.dart';
import '../widgets/item_detail_dialog.dart';
import '../widgets/cart_drawer.dart';

class MenuScreen extends StatefulWidget {
  final String branchId;
  final String branchSlug;
  final List<MenuCategory> categories;
  final SiteSettings siteSettings;
  final List<OfferSlide>? offers;
  final MoodConfig? moodConfig;

  const MenuScreen({
    super.key,
    required this.branchId,
    required this.branchSlug,
    required this.categories,
    required this.siteSettings,
    this.offers,
    this.moodConfig,
  });

  @override
  State<MenuScreen> createState() => _MenuScreenState();
}

class _MenuScreenState extends State<MenuScreen> {
  String? selectedMood;
  String searchQuery = '';
  final TextEditingController _searchController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  bool showScrollToTop = false;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(() {
      setState(() {
        showScrollToTop = _scrollController.offset > 300;
      });
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  List<MenuCategory> get filteredCategories {
    var categories = widget.categories;

    // Filter by mood
    if (selectedMood != null) {
      categories = categories.map((cat) {
        return MenuCategory(
          id: cat.id,
          name: cat.name,
          description: cat.description,
          image: cat.image,
          displayOrder: cat.displayOrder,
          items: cat.items
              .where((item) => item.moods?.contains(selectedMood) ?? false)
              .toList(),
        );
      }).where((cat) => cat.items.isNotEmpty).toList();
    }

    // Filter by search
    if (searchQuery.isNotEmpty) {
      categories = categories.map((cat) {
        return MenuCategory(
          id: cat.id,
          name: cat.name,
          description: cat.description,
          image: cat.image,
          displayOrder: cat.displayOrder,
          items: cat.items.where((item) {
            return item.name.toLowerCase().contains(searchQuery.toLowerCase()) ||
                (item.description?.toLowerCase().contains(searchQuery.toLowerCase()) ?? false);
          }).toList(),
        );
      }).where((cat) => cat.items.isNotEmpty).toList();
    }

    return categories;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        color: Theme.of(context).colorScheme.background,
        child: SafeArea(
          child: CustomScrollView(
            controller: _scrollController,
            slivers: [
              // Header
              SliverToBoxAdapter(
                child: _buildHeader(),
              ),

              // Category Carousel (only when not searching)
              if (searchQuery.isEmpty) ...[
                SliverToBoxAdapter(
                  child: _buildCategoryCarousel(),
                ),
                const SizedBox(height: 24),
              ],

              // Offers Carousel (only when not searching and enabled)
              if (searchQuery.isEmpty &&
                  (widget.siteSettings.enableOfferSlider ?? false) &&
                  (widget.offers?.isNotEmpty ?? false)) ...[
                SliverToBoxAdapter(
                  child: _buildOffersCarousel(),
                ),
                const SizedBox(height: 32),
              ],

              // Budget Planner Section (only when not searching)
              if (searchQuery.isEmpty) ...[
                SliverToBoxAdapter(
                  child: _buildBudgetPlanner(),
                ),
                const SizedBox(height: 32),
              ],

              // Mood Filter (if enabled)
              if (searchQuery.isEmpty &&
                  (widget.moodConfig?.isEnabledGlobal ?? false) &&
                  (widget.moodConfig?.enabledBranches.contains(widget.branchId) ?? false)) ...[
                SliverToBoxAdapter(
                  child: _buildMoodFilter(),
                ),
                const SizedBox(height: 24),
              ],

              // Menu List
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(
                    children: [
                      Container(
                        width: 4,
                        height: 32,
                        decoration: BoxDecoration(
                          color: Theme.of(context).colorScheme.primary,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        searchQuery.isNotEmpty ? 'نتائج البحث' : 'قائمة الطعام',
                        style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                      ),
                    ],
                  ),
                ),
              ),
              const SliverToBoxAdapter(
                child: SizedBox(height: 16),
              ),

              // Categories and Items
              if (filteredCategories.isNotEmpty)
                SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (context, index) {
                      final category = filteredCategories[index];
                      return _buildCategorySection(category);
                    },
                    childCount: filteredCategories.length,
                  ),
                )
              else if (searchQuery.isNotEmpty)
                const SliverToBoxAdapter(
                  child: Padding(
                    padding: EdgeInsets.all(32),
                    child: Center(
                      child: Text('لا توجد نتائج مطابقة'),
                    ),
                  ),
                ),

              // Footer Spacer
              const SliverToBoxAdapter(
                child: SizedBox(height: 80),
              ),
            ],
          ),
        ),
      ),
      floatingActionButton: showScrollToTop
          ? FloatingActionButton(
              onPressed: () {
                _scrollController.animateTo(
                  0,
                  duration: const Duration(milliseconds: 300),
                  curve: Curves.easeInOut,
                );
              },
              child: const Icon(Icons.arrow_upward),
            )
          : null,
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.siteSettings.restaurantName,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                ),
                if (widget.siteSettings.restaurantPhone != null) ...[
                  const SizedBox(height: 4),
                  Text(
                    widget.siteSettings.restaurantPhone!,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.search),
            onPressed: () {
              showSearch(
                context: context,
                delegate: MenuSearchDelegate(
                  categories: widget.categories,
                  onItemSelected: (item) {
                    Navigator.pop(context);
                    // Show item detail
                  },
                ),
              );
            },
          ),
          Consumer<CartProvider>(
            builder: (context, cart, child) {
              return Stack(
                children: [
                  IconButton(
                    icon: const Icon(Icons.shopping_cart_outlined),
                    onPressed: () {
                      Scaffold.of(context).openEndDrawer();
                    },
                  ),
                  if (cart.itemCount > 0)
                    Positioned(
                      right: 8,
                      top: 8,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          color: Theme.of(context).colorScheme.primary,
                          shape: BoxShape.circle,
                        ),
                        constraints: const BoxConstraints(
                          minWidth: 16,
                          minHeight: 16,
                        ),
                        child: Text(
                          '${cart.itemCount}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ),
                    ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryCarousel() {
    return SizedBox(
      height: 120,
      child: CarouselSlider.builder(
        itemCount: widget.categories.length,
        itemBuilder: (context, index, realIndex) {
          final category = widget.categories[index];
          return CategoryChip(
            category: category,
            isSelected: false,
            onTap: () {
              // Scroll to category
            },
          );
        },
        options: CarouselOptions(
          height: 120,
          autoPlay: false,
          enlargeCenterPage: true,
          viewportFraction: 0.35,
        ),
      ),
    );
  }

  Widget _buildOffersCarousel() {
    if (widget.offers == null || widget.offers!.isEmpty) return const SizedBox.shrink();

    return CarouselSlider.builder(
      itemCount: widget.offers!.length,
      itemBuilder: (context, index, realIndex) {
        final offer = widget.offers![index];
        return Card(
          margin: const EdgeInsets.symmetric(horizontal: 8),
          clipBehavior: Clip.antiAlias,
          child: Stack(
            fit: StackFit.expand,
            children: [
              Image.network(
                offer.image,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) {
                  return Container(
                    color: Theme.of(context).colorScheme.surfaceVariant,
                    child: const Icon(Icons.promotion),
                  );
                },
              ),
              Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.transparent,
                      Colors.black.withOpacity(0.7),
                    ],
                  ),
                ),
                child: Align(
                  alignment: Alignment.bottomCenter,
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Text(
                      offer.title,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
      options: CarouselOptions(
        height: 180,
        autoPlay: true,
        enlargeCenterPage: true,
        viewportFraction: 0.85,
      ),
    );
  }

  Widget _buildBudgetPlanner() {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            Text(
              'على قد ميزانيتك',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
            ),
            const SizedBox(height: 8),
            Text(
              'مش عارف تاكل إيه؟ اكتب ميزانيتك واحنا هنقترح عليك أفضل الأصناف اللي تناسبك.',
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            // Budget input would go here
          ],
        ),
      ),
    );
  }

  Widget _buildMoodFilter() {
    if (widget.moodConfig == null) return const SizedBox.shrink();

    return SizedBox(
      height: 80,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: widget.moodConfig!.moods.length,
        itemBuilder: (context, index) {
          final mood = widget.moodConfig!.moods[index];
          final isSelected = selectedMood == mood.id;
          return Padding(
            padding: const EdgeInsets.only(right: 12),
            child: FilterChip(
              label: Text(mood.name),
              selected: isSelected,
              onSelected: (selected) {
                setState(() {
                  selectedMood = selected ? mood.id : null;
                });
              },
              avatar: Icon(
                Icons.sentiment_satisfied,
                color: isSelected
                    ? Theme.of(context).colorScheme.onPrimary
                    : Color(int.parse(mood.color.replaceFirst('#', '0xFF'))),
              ),
              backgroundColor: isSelected
                  ? Color(int.parse(mood.color.replaceFirst('#', '0xFF')))
                  : Theme.of(context).colorScheme.surfaceVariant,
            ),
          );
        },
      ),
    );
  }

  Widget _buildCategorySection(MenuCategory category) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Text(
            category.name,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
          ),
        ),
        SizedBox(
          height: 280,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: category.items.length,
            itemBuilder: (context, index) {
              final item = category.items[index];
              return Padding(
                padding: const EdgeInsets.only(right: 16),
                child: MenuItemCard(
                  item: item,
                  onTap: () {
                    showDialog(
                      context: context,
                      builder: (context) => ItemDetailDialog(
                        item: item,
                        branchId: widget.branchId,
                      ),
                    );
                  },
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }
}

class MenuSearchDelegate extends SearchDelegate {
  final List<MenuCategory> categories;
  final Function(MenuItem) onItemSelected;

  MenuSearchDelegate({
    required this.categories,
    required this.onItemSelected,
  });

  @override
  List<Widget> buildActions(BuildContext context) {
    return [
      IconButton(
        icon: const Icon(Icons.clear),
        onPressed: () {
          query = '';
        },
      ),
    ];
  }

  @override
  Widget buildLeading(BuildContext context) {
    return IconButton(
      icon: const Icon(Icons.arrow_back),
      onPressed: () {
        close(context, null);
      },
    );
  }

  @override
  Widget buildResults(BuildContext context) {
    return buildSuggestions(context);
  }

  @override
  Widget buildSuggestions(BuildContext context) {
    final results = <MenuItem>[];
    for (final category in categories) {
      results.addAll(
        category.items.where(
          (item) =>
              item.name.toLowerCase().contains(query.toLowerCase()) ||
              (item.description?.toLowerCase().contains(query.toLowerCase()) ?? false),
        ),
      );
    }

    if (results.isEmpty) {
      return const Center(
        child: Text('لا توجد نتائج'),
      );
    }

    return ListView.builder(
      itemCount: results.length,
      itemBuilder: (context, index) {
        final item = results[index];
        return ListTile(
          leading: ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: Image.network(
              item.image,
              width: 50,
              height: 50,
              fit: BoxFit.cover,
              errorBuilder: (context, error, stackTrace) {
                return Container(
                  width: 50,
                  height: 50,
                  color: Theme.of(context).colorScheme.surfaceVariant,
                  child: const Icon(Icons.restaurant),
                );
              },
            ),
          ),
          title: Text(item.name),
          subtitle: Text(item.description ?? ''),
          onTap: () => onItemSelected(item),
        );
      },
    );
  }
}
