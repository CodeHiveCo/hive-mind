"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";

export interface CartItem {
  productId: string;
  vendorId: string;
  storeName: string;
  storeSlug: string;
  title: string;
  slug: string;
  priceKobo: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotalKobo: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "hivemind_cart_v1";
const CART_EVENT = "hivemind-cart-change";
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

function getCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    cachedItems = raw ? (JSON.parse(raw) as CartItem[]) : EMPTY_CART;
    return cachedItems;
  } catch {
    return EMPTY_CART;
  }
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function subscribeToCart(callback: () => void): () => void {
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(CART_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CART_EVENT, onChange);
  };
}

function writeCart(next: CartItem[]) {
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedItems = next;
    localStorage.setItem(STORAGE_KEY, raw);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribeToCart, getCartSnapshot, getServerSnapshot);

  const addItem = (item: Omit<CartItem, "quantity">, qty = 1) => {
    const existing = items.find((i) => i.productId === item.productId);
    const next = existing
      ? items.map((i) =>
          i.productId === item.productId ? { ...i, quantity: i.quantity + qty } : i
        )
      : [...items, { ...item, quantity: qty }];
    writeCart(next);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    writeCart(items.map((i) => (i.productId === productId ? { ...i, quantity } : i)));
  };

  const removeItem = (productId: string) => {
    writeCart(items.filter((i) => i.productId !== productId));
  };

  const clearCart = () => writeCart([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalKobo = items.reduce((sum, i) => sum + i.priceKobo * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, totalItems, subtotalKobo, addItem, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
