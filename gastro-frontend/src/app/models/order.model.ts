export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface Order {
  id: number;
  userId: number;
  userEmail: string;
  status: OrderStatus;
  totalAmount: number;
  stripePaymentIntentId?: string;
  stripePaymentStatus?: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  clientSecret?: string;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderCreate {
  items: OrderCreateItem[];
}

export interface OrderCreateItem {
  productId: number;
  quantity: number;
}
