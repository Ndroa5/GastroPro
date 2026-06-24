import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Product } from '../models/product.model';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private cartItems = new BehaviorSubject<CartItem[]>(this.loadCart());

  cart$ = this.cartItems.asObservable();

  addToCart(product: Product, quantity = 1): void {
    const items = this.cartItems.value;
    const existing = items.find(item => item.product.id === product.id);

    if (existing) {
      existing.quantity += quantity;
    } else {
      items.push({ product, quantity });
    }

    this.updateCart(items);
  }

  removeFromCart(productId: number): void {
    const items = this.cartItems.value.filter(item => item.product.id !== productId);
    this.updateCart(items);
  }

  updateQuantity(productId: number, quantity: number): void {
    const items = this.cartItems.value;
    const item = items.find(i => i.product.id === productId);
    if (item) {
      item.quantity = quantity;
      if (item.quantity <= 0) {
        this.removeFromCart(productId);
        return;
      }
    }
    this.updateCart(items);
  }

  clearCart(): void {
    this.updateCart([]);
  }

  getItems(): CartItem[] {
    return this.cartItems.value;
  }

  getTotal(): number {
    return this.cartItems.value.reduce(
      (total, item) => total + item.product.price * item.quantity, 0
    );
  }

  getItemCount(): number {
    return this.cartItems.value.reduce((count, item) => count + item.quantity, 0);
  }

  private updateCart(items: CartItem[]): void {
    this.cartItems.next(items);
    localStorage.setItem('cart', JSON.stringify(items));
  }

  private loadCart(): CartItem[] {
    const stored = localStorage.getItem('cart');
    return stored ? JSON.parse(stored) : [];
  }
}
