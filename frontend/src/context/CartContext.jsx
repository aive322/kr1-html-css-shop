import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { load, save } from '../utils/storage.js';
import { useProducts } from './ProductsContext.jsx';
import { useToast } from './ToastContext.jsx';
import { calculateCart, MAX_QTY, normalizeQuantity } from '../utils/cart.js';

const CartContext = createContext(null);
const KEY = 'tm-cart';

// Корзина: список { id, qty } в localStorage. Цены всегда берутся из актуального каталога.
export function CartProvider({ children }) {
  const { products } = useProducts();
  const toast = useToast();
  const [items, setItems] = useState(() => {
    const stored = load(KEY, []);
    return Array.isArray(stored) ? stored
      .filter((i) => i && Number.isInteger(i.id) && i.qty > 0)
      .map(({ id, qty }) => ({ id, qty: normalizeQuantity(qty) })) : [];
  });

  useEffect(() => {
    save(KEY, items);
  }, [items]);

  const add = useCallback((product, qty = 1) => {
    if (!product.isAvailable || items.some((i) => i.id === product.id && i.qty >= MAX_QTY)) return;
    const quantity = normalizeQuantity(qty);
    setItems((list) => {
      const found = list.find((i) => i.id === product.id);
      if (found) return list.map((i) => (i.id === product.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + quantity) } : i));
      return [...list, { id: product.id, qty: quantity }];
    });
    toast(`«${product.title}» в корзине`, 'bi-bag-check-fill');
  }, [items, toast]);

  const setQty = useCallback((id, qty) => {
    const value = normalizeQuantity(qty);
    setItems((list) => list.map((i) => (i.id === id ? { ...i, qty: value } : i)));
  }, []);

  const removeItem = useCallback((id) => setItems((list) => list.filter((i) => i.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  const { lines, totals } = useMemo(() => calculateCart(items, products), [items, products]);

  const has = useCallback((id) => items.some((i) => i.id === id), [items]);

  const value = useMemo(() => ({ items, lines, totals, add, setQty, removeItem, clear, has, MAX_QTY }),
    [items, lines, totals, add, setQty, removeItem, clear, has]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
