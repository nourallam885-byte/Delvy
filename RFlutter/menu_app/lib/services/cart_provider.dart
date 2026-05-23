import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';

class CartProvider with ChangeNotifier {
  final List<CartItem> _items = [];

  List<CartItem> get items => _items;

  int get itemCount => _items.fold(0, (sum, item) => sum + item.quantity);

  double get totalAmount =>
      _items.fold(0, (sum, item) => sum + item.totalPrice);

  void addToCart(CartItem item) {
    final existingIndex = _items.indexWhere(
      (i) =>
          i.itemId == item.itemId &&
          i.price.label == item.price.label &&
          (i.addon?['optionLabel'] ?? '') == (item.addon?['optionLabel'] ?? ''),
    );

    if (existingIndex >= 0) {
      _items[existingIndex].quantity += item.quantity;
    } else {
      _items.add(item);
    }
    notifyListeners();
  }

  void updateQuantity(String itemId, String priceLabel, int newQuantity,
      {String? addonLabel}) {
    if (newQuantity <= 0) {
      _items.removeWhere(
        (i) =>
            i.itemId == itemId &&
            i.price.label == priceLabel &&
            (i.addon?['optionLabel'] ?? '') == (addonLabel ?? ''),
      );
    } else {
      final index = _items.indexWhere(
        (i) =>
            i.itemId == itemId &&
            i.price.label == priceLabel &&
            (i.addon?['optionLabel'] ?? '') == (addonLabel ?? ''),
      );
      if (index >= 0) {
        _items[index].quantity = newQuantity;
      }
    }
    notifyListeners();
  }

  void removeFromCart(String itemId, String priceLabel, {String? addonLabel}) {
    _items.removeWhere(
      (i) =>
          i.itemId == itemId &&
          i.price.label == priceLabel &&
          (i.addon?['optionLabel'] ?? '') == (addonLabel ?? ''),
    );
    notifyListeners();
  }

  void clearCart() {
    _items.clear();
    notifyListeners();
  }
}
