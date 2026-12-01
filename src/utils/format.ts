import type { Product, SizeCode } from '../types';

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getTotalStock(product: Product): number {
  return Object.values(product.stockBySize).reduce((sum, qty) => sum + (qty || 0), 0);
}

export function isSizeInStock(product: Product, size: SizeCode): boolean {
  return (product.stockBySize[size] ?? 0) > 0;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
