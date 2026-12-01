export type SizeCode = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const ALL_SIZES: SizeCode[] = ['S', 'M', 'L', 'XL', 'XXL'];

export type ViewMode = 'hangers' | 'models';

export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  category: string;
  collection: string;
  color: string;
  colorHex: string;
  sizes: SizeCode[];
  stockBySize: Record<SizeCode, number>;
  imageUrl: string;
  modelImageUrl?: string | null;
  secondaryImages: string[];
  isNewArrival: boolean;
  isFeaturedRail: boolean;
  sortOrder: number;
  collarOffset?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string;
  color: string;
  size: SizeCode;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  size: SizeCode;
  quantity: number;
  price: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string;
  createdAt: string;
}

export interface ProductFilters {
  search: string;
  category: string;
  size: string;
  color: string;
  priceRange: 'all' | 'under-1500' | '1500-2000' | 'above-2000';
  onlyNewArrivals: boolean;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'newest';
}
