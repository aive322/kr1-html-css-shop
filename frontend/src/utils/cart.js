import { DELIVERY_PRICE, FREE_DELIVERY_FROM } from '../data/company.js';

export const MAX_QTY = 10;

export function normalizeQuantity(qty) {
  return Math.max(1, Math.min(MAX_QTY, Math.trunc(Number(qty)) || 1));
}

export function calculateCart(items, products) {
  const productsById = new Map(products.map((product) => [product.id, product]));
  const lines = [];
  let count = 0;
  let subtotalCents = 0;
  let savingsCents = 0;

  for (const { id, qty } of items) {
    const product = productsById.get(id);
    if (!product?.isAvailable) continue;

    const priceCents = Math.round(product.price * 100);
    const oldPriceCents = Math.round((product.oldPrice ?? product.price) * 100);
    const lineCents = priceCents * qty;
    lines.push({ id, qty, product, amount: lineCents / 100 });
    count += qty;
    subtotalCents += lineCents;
    savingsCents += Math.max(0, oldPriceCents - priceCents) * qty;
  }

  const freeDeliveryCents = FREE_DELIVERY_FROM * 100;
  const deliveryCents = subtotalCents > 0 && subtotalCents < freeDeliveryCents ? DELIVERY_PRICE * 100 : 0;
  return {
    lines,
    totals: {
      count,
      itemsTotal: (subtotalCents + savingsCents) / 100,
      subtotal: subtotalCents / 100,
      savings: savingsCents / 100,
      delivery: deliveryCents / 100,
      total: (subtotalCents + deliveryCents) / 100,
      remainingForFreeDelivery: Math.max(0, freeDeliveryCents - subtotalCents) / 100
    }
  };
}
