import { formatPrice } from '../utils/price.js';

export default function CartTotals({ totals, delivery = totals.delivery, total = totals.total, deliveryLabel = 'Доставка', announceTotal = false }) {
  return (
    <dl className="summary__rows">
      <div><dt>Товары ({totals.count})</dt><dd>{formatPrice(totals.itemsTotal)}</dd></div>
      {totals.savings > 0 && <div className="summary__savings"><dt>Скидка</dt><dd>{formatPrice(-totals.savings)}</dd></div>}
      <div><dt>{deliveryLabel}</dt><dd>{delivery ? formatPrice(delivery) : 'Бесплатно'}</dd></div>
      <div className="summary__total">
        <dt>К оплате</dt>
        <dd aria-live={announceTotal ? 'polite' : undefined} aria-atomic={announceTotal ? true : undefined}>
          <span key={total} className="value-flash">
            {announceTotal && <span className="visually-hidden">К оплате </span>}{formatPrice(total)}
          </span>
        </dd>
      </div>
    </dl>
  );
}
