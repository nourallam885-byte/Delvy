import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../services/cart_provider.dart';

class ItemDetailDialog extends StatefulWidget {
  final MenuItem item;
  final String branchId;

  const ItemDetailDialog({
    super.key,
    required this.item,
    required this.branchId,
  });

  @override
  State<ItemDetailDialog> createState() => _ItemDetailDialogState();
}

class _ItemDetailDialogState extends State<ItemDetailDialog> {
  int quantity = 1;
  Price? selectedPrice;
  Map<String, CategoryAddonOption?> selectedAddons = {};

  @override
  void initState() {
    super.initState();
    if (widget.item.prices.isNotEmpty) {
      selectedPrice = widget.item.prices.first;
    }
  }

  double get totalPrice {
    double price = selectedPrice?.price ?? 0;
    for (var addonOption in selectedAddons.values) {
      if (addonOption != null) {
        price += addonOption.price;
      }
    }
    return price * quantity;
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Image
            AspectRatio(
              aspectRatio: 16 / 9,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Image.network(
                    widget.item.image,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) {
                      return Container(
                        color: Theme.of(context).colorScheme.surfaceVariant,
                        child: const Icon(Icons.restaurant, size: 64),
                      );
                    },
                  ),
                  Positioned(
                    top: 8,
                    right: 8,
                    child: IconButton(
                      icon: const Icon(Icons.close, color: Colors.white),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Title
                  Text(
                    widget.item.name,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  if (widget.item.description != null &&
                      widget.item.description!.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      widget.item.description!,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                  const SizedBox(height: 16),

                  // Price Selection
                  if (widget.item.prices.length > 1) ...[
                    Text(
                      'اختر السعر',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: widget.item.prices.map((price) {
                        final isSelected = selectedPrice == price;
                        return ChoiceChip(
                          label: Text(
                            '${price.label} - ${price.price.toStringAsFixed(0)} ج.م',
                          ),
                          selected: isSelected,
                          onSelected: (selected) {
                            if (selected) {
                              setState(() {
                                selectedPrice = price;
                              });
                            }
                          },
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 16),
                  ],

                  // Addons
                  if (widget.item.addons != null &&
                      widget.item.addons!.isNotEmpty) ...[
                    Text(
                      'الإضافات',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    const SizedBox(height: 8),
                    ...widget.item.addons!.map((addon) {
                      return Card(
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Text(
                                    addon.name,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleSmall
                                        ?.copyWith(
                                          fontWeight: FontWeight.bold,
                                        ),
                                  ),
                                  if (addon.required)
                                    const Text(
                                      ' *',
                                      style: TextStyle(
                                        color: Colors.red,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: addon.options.map((option) {
                                  final currentSelection =
                                      selectedAddons[addon.id];
                                  final isSelected =
                                      currentSelection == option;
                                  return ChoiceChip(
                                    label: Text(
                                      '${option.label} (+${option.price.toStringAsFixed(0)})',
                                    ),
                                    selected: isSelected,
                                    onSelected: (selected) {
                                      setState(() {
                                        if (selected) {
                                          selectedAddons[addon.id] = option;
                                        } else if (!addon.required) {
                                          selectedAddons[addon.id] = null;
                                        }
                                      });
                                    },
                                  );
                                }).toList(),
                              ),
                            ],
                          ),
                        ),
                      );
                    }),
                    const SizedBox(height: 16),
                  ],

                  // Quantity and Add to Cart
                  Row(
                    children: [
                      // Quantity Controls
                      Container(
                        decoration: BoxDecoration(
                          border: Border.all(
                            color: Theme.of(context).colorScheme.outline,
                          ),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          children: [
                            IconButton(
                              icon: const Icon(Icons.remove),
                              onPressed: () {
                                if (quantity > 1) {
                                  setState(() {
                                    quantity--;
                                  });
                                }
                              },
                            ),
                            Text(
                              '$quantity',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            IconButton(
                              icon: const Icon(Icons.add),
                              onPressed: () {
                                setState(() {
                                  quantity++;
                                });
                              },
                            ),
                          ],
                        ),
                      ),
                      const Spacer(),
                      // Add to Cart Button
                      ElevatedButton(
                        onPressed: () {
                          final cartItem = CartItem(
                            itemId: widget.item.id,
                            name: widget.item.name,
                            image: widget.item.image,
                            price: selectedPrice!,
                            quantity: quantity,
                            addon: selectedAddons.isNotEmpty
                                ? {
                                    'optionLabel':
                                        selectedAddons.values.first?.label,
                                    'optionPrice':
                                        selectedAddons.values.first?.price ??
                                            0,
                                  }
                                : null,
                          );
                          Provider.of<CartProvider>(context, listen: false)
                              .addToCart(cartItem);
                          Navigator.pop(context);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text('${widget.item.name} تمت الإضافة للسلة'),
                              behavior: SnackBarBehavior.floating,
                            ),
                          );
                        },
                        child: Text('أضف للسلة - ${totalPrice.toStringAsFixed(0)} ج.م'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
