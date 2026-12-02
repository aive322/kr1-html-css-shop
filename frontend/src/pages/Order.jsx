import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAccount } from '../context/AccountContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import PageHeader from '../components/PageHeader.jsx';
import ProductImage from '../components/ProductImage.jsx';
import CartTotals from '../components/CartTotals.jsx';
import LoadState from '../components/LoadState.jsx';
import { formatPrice, pluralize } from '../utils/price.js';
import { company, FREE_DELIVERY_FROM } from '../data/company.js';

const PHONE_RE = /^\+?[78][\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const payments = [
  { value: 'card', icon: 'bi-credit-card', title: 'Банковская карта', text: 'Через терминал' },
  { value: 'sbp', icon: 'bi-qr-code', title: 'СБП', text: 'По QR-коду' },
  { value: 'cash', icon: 'bi-cash-coin', title: 'Наличные', text: 'Можно указать сумму для сдачи' }
];

function parseCashCents(value) {
  const amount = value.trim();
  if (!amount) return null;
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d{1,2})?$/.test(amount)) return NaN;
  const cents = Math.round(Number(amount.replace(/\s/g, '').replace(',', '.')) * 100);
  return Number.isSafeInteger(cents) ? cents : NaN;
}

function validate(values, total) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = 'Введите имя — не короче 2 символов.';
  if (!PHONE_RE.test(values.phone.trim())) errors.phone = 'Введите телефон в формате +7 (900) 000-00-00.';
  if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Введите почту в формате name@mail.ru.';
  if (values.delivery === 'courier' && values.address.trim().length < 8) errors.address = 'Укажите адрес: улицу, дом и квартиру.';
  if (!values.payment) errors.payment = 'Выберите способ оплаты.';
  if (values.payment === 'cash') {
    const cashCents = parseCashCents(values.cash);
    if (Number.isNaN(cashCents)) errors.cash = 'Введите сумму в рублях, например 2500 или 2500,50.';
    else if (cashCents !== null && cashCents < Math.round(total * 100)) errors.cash = 'Сумма должна быть не меньше суммы заказа.';
  }
  if (!values.agreement) errors.agreement = 'Нужно согласие на обработку данных.';
  return errors;
}

export default function Order() {
  usePageMeta('Оформление заказа', 'Оформление заказа в интернет-магазине ТехноМаркет: контакты, доставка курьером или самовывоз, оплата при получении.');
  const { status } = useProducts();
  const { lines, totals, clear } = useCart();
  const { user, addOrder } = useAccount();
  const toast = useToast();
  const [values, setValues] = useState(() => ({
    name: user?.name ?? '', phone: user?.phone ?? '', email: user?.email ?? '',
    delivery: 'courier', address: user?.address ?? '', payment: '', cash: '', comment: '', agreement: false
  }));
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(null);
  const formRef = useRef(null);
  const successRef = useRef(null);

  useEffect(() => {
    if (sent) {
      window.scrollTo(0, 0);
      successRef.current?.focus({ preventScroll: true });
    }
  }, [sent]);

  const delivery = values.delivery === 'courier' ? totals.delivery : 0;
  const total = values.delivery === 'courier' ? totals.total : totals.subtotal;
  const cashCents = values.payment === 'cash' ? parseCashCents(values.cash) : null;
  const totalCents = Math.round(total * 100);
  const changeDue = cashCents !== null && cashCents >= totalCents ? (cashCents - totalCents) / 100 : null;

  const change = (event) => {
    const { name, value, type, checked } = event.target;
    const next = { ...values, [name]: type === 'checkbox' ? checked : value };
    setValues(next);
    if (Object.keys(errors).length) {
      setErrors(validate(next, next.delivery === 'courier' ? totals.total : totals.subtotal));
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (sent || lines.length === 0) return;
    const found = validate(values, total);
    setErrors(found);
    const firstError = Object.keys(found)[0];
    if (firstError) {
      formRef.current?.querySelector(`[name="${firstError}"]`)?.focus();
      return;
    }
    const order = addOrder({
      items: lines.map(({ product, qty }) => ({ id: product.id, title: product.title, price: product.price, qty })),
      count: totals.count,
      subtotal: totals.subtotal,
      delivery,
      total,
      deliveryType: values.delivery,
      address: values.delivery === 'courier' ? values.address.trim() : company.address,
      payment: payments.find((p) => p.value === values.payment).title,
      changeDue,
      contact: { name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim() },
      comment: values.comment.trim()
    });
    setSent(order);
    clear();
    toast(`Заказ № ${order.id} оформлен`, 'bi-bag-check-fill');
  };

  const field = (name, hint) => ({
    id: `order-${name}`,
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': [hint, errors[name] && `order-${name}-error`].filter(Boolean).join(' ') || undefined
  });
  const error = (name) => errors[name] && <div className="invalid-feedback d-block" id={`order-${name}-error`}>{errors[name]}</div>;
  const invalid = (name) => (errors[name] ? ' is-invalid' : '');

  if (sent) {
    return (
      <>
        <PageHeader title="Заказ оформлен" crumbs={[{ to: '/cart', label: 'Корзина' }]} />
        <section className="section pt-4">
          <div className="container">
            <div className="order-done pop-in" tabIndex={-1} ref={successRef}>
              <span className="order-done__icon" aria-hidden="true"><i className="bi bi-check-lg"></i></span>
              <h2 className="h3">Спасибо, {sent.contact.name}!</h2>
              <p className="order-done__number">Заказ № {sent.id}</p>
              <p>
                {sent.count} {pluralize(sent.count, 'товар', 'товара', 'товаров')} на сумму <strong>{formatPrice(sent.total)}</strong>.
              </p>
              <p>{sent.deliveryType === 'courier' ? 'Адрес доставки' : 'Адрес самовывоза'} — {sent.address}.</p>
              <p>
                Оплата при получении — <strong>{sent.payment}</strong>.
                {sent.changeDue > 0 && <> Сдача составит <strong>{formatPrice(sent.changeDue)}</strong>.</>}
              </p>
              <p className="form-text">Учебный заказ сохранён в этом браузере.</p>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                {user && <Link className="btn btn-primary" to="/account">Мои заказы</Link>}
                <Link className="btn btn-outline-primary" to="/catalog">Продолжить покупки</Link>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Оформление заказа" crumbs={[{ to: '/cart', label: 'Корзина' }]} subtitle="Укажите получателя, способ получения и оплаты" />
      <section className="section pt-4">
        <div className="container">
          <LoadState />
          {status === 'ready' && lines.length === 0 && (
            <div className="empty-state pop-in">
              <i className="bi bi-bag" aria-hidden="true"></i>
              <h2 className="h5">Корзина пуста</h2>
              <p>Добавьте товары, чтобы оформить заказ.</p>
              <Link className="btn btn-primary" to="/catalog">Перейти в каталог</Link>
            </div>
          )}

          {status === 'ready' && lines.length > 0 && (
            <div className="row g-4">
              <div className="col-lg-8">
                <form ref={formRef} className="form-card anim-fade-up" noValidate onSubmit={submit} aria-labelledby="form-title">
                  {!user && (
                    <p className="login-hint">
                      <i className="bi bi-person-circle" aria-hidden="true"></i>
                      <span>Уже покупали у нас? <Link to="/account">Войдите</Link> — данные подставятся сами, а заказ сохранится в кабинете.</span>
                    </p>
                  )}
                  <h2 id="form-title" className="h4 mb-2">1. Получатель</h2>
                  <p className="form-text mb-4">Поля, отмеченные <span className="text-danger" aria-hidden="true">*</span><span className="visually-hidden">звёздочкой</span>, обязательны.</p>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="order-name">Имя <span className="text-danger" aria-hidden="true">*</span></label>
                      <input {...field('name')} type="text" className={`form-control${invalid('name')}`} autoComplete="name" value={values.name} onChange={change} required />
                      {error('name')}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="order-phone">Телефон <span className="text-danger" aria-hidden="true">*</span></label>
                      <input {...field('phone')} type="tel" inputMode="tel" className={`form-control${invalid('phone')}`} autoComplete="tel" placeholder="+7 (900) 000-00-00" value={values.phone} onChange={change} required />
                      {error('phone')}
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="order-email">Электронная почта <span className="text-danger" aria-hidden="true">*</span></label>
                      <input {...field('email')} type="email" className={`form-control${invalid('email')}`} autoComplete="email" placeholder="name@mail.ru" value={values.email} onChange={change} required />
                      {error('email')}
                    </div>
                  </div>

                  <fieldset className="mt-5">
                    <legend className="h4 mb-3">2. Способ получения</legend>
                    <div className="delivery-options">
                      <label className={`delivery-option ${values.delivery === 'courier' ? 'is-active' : ''}`}>
                        <input type="radio" name="delivery" value="courier" className="form-check-input" checked={values.delivery === 'courier'} onChange={change} />
                        <span><strong>Курьером</strong><small>1–2 дня · {totals.delivery ? formatPrice(totals.delivery) : 'бесплатно'}</small></span>
                      </label>
                      <label className={`delivery-option ${values.delivery === 'pickup' ? 'is-active' : ''}`}>
                        <input type="radio" name="delivery" value="pickup" className="form-check-input" checked={values.delivery === 'pickup'} onChange={change} />
                        <span><strong>Самовывоз</strong><small>Завтра · бесплатно</small></span>
                      </label>
                    </div>
                  </fieldset>
                  {values.delivery === 'courier' ? (
                    <div className="mt-3 anim-fade-up" key="courier">
                      <label className="form-label" htmlFor="order-address">Адрес доставки <span className="text-danger" aria-hidden="true">*</span></label>
                      <input {...field('address')} type="text" className={`form-control${invalid('address')}`} autoComplete="street-address" placeholder="Город, улица, дом, квартира" value={values.address} onChange={change} required />
                      {error('address')}
                      {totals.delivery > 0 && <p className="form-text">Бесплатная доставка — при заказе от {formatPrice(FREE_DELIVERY_FROM)}.</p>}
                    </div>
                  ) : (
                    <p className="pickup-note mt-3 anim-fade-up" key="pickup">
                      <i className="bi bi-shop" aria-hidden="true"></i>
                      <span><strong>{company.address}</strong><br />{company.hours}. Заказ хранится 7 дней.</span>
                    </p>
                  )}

                  <fieldset className="mt-5" aria-describedby="order-payment-note">
                    <legend className="h4 mb-2">3. Оплата <span className="text-danger" aria-hidden="true">*</span></legend>
                    <p className="form-text mb-3" id="order-payment-note">
                      Оплата при получении {values.delivery === 'courier' ? 'у курьера' : 'в магазине'}.
                    </p>
                    <div className="delivery-options delivery-options--3">
                      {payments.map((p) => (
                        <label key={p.value} className={`delivery-option ${values.payment === p.value ? 'is-active' : ''}`}>
                          <input type="radio" name="payment" value={p.value} className={`form-check-input${invalid('payment')}`} checked={values.payment === p.value} onChange={change} required aria-invalid={errors.payment ? true : undefined} aria-describedby={errors.payment ? 'order-payment-error' : undefined} />
                          <span><strong><i className={`bi ${p.icon} me-1`} aria-hidden="true"></i>{p.title}</strong><small>{p.text}</small></span>
                        </label>
                      ))}
                    </div>
                    {error('payment')}
                    <div className="payment-details mt-3">
                      <p className="payment-details__total" aria-live="polite" aria-atomic="true">При получении к оплате <strong>{formatPrice(total)}</strong></p>
                      {values.payment === 'cash' && (
                        <div className="mt-3">
                          <label className="form-label" htmlFor="order-cash">С какой суммы подготовить сдачу</label>
                          <input {...field('cash', 'order-cash-note')} type="text" inputMode="decimal" className={`form-control${invalid('cash')}`} placeholder="Например, 2500" value={values.cash} onChange={change} />
                          {error('cash')}
                          <p className="form-text mb-0" id="order-cash-note" aria-live="polite">
                            {changeDue !== null ? <>Сдача составит <strong>{formatPrice(changeDue)}</strong>.</> : 'Оставьте поле пустым, если сдача не нужна.'}
                          </p>
                        </div>
                      )}
                    </div>
                  </fieldset>

                  <div className="mt-4">
                    <label className="form-label" htmlFor="order-comment">Комментарий к заказу</label>
                    <textarea {...field('comment')} className="form-control" rows="3" placeholder="Удобное время доставки, код домофона" value={values.comment} onChange={change}></textarea>
                  </div>
                  <div className="form-check mt-3">
                    <input {...field('agreement')} type="checkbox" className={`form-check-input${invalid('agreement')}`} checked={values.agreement} onChange={change} required />
                    <label className="form-check-label" htmlFor="order-agreement">Согласен на обработку персональных данных и с <Link to="/contacts#privacy">политикой конфиденциальности</Link> <span className="text-danger" aria-hidden="true">*</span></label>
                    {error('agreement')}
                  </div>
                  <button type="submit" className="btn btn-primary btn-lg mt-4 w-100">Подтвердить заказ на {formatPrice(total)}</button>
                </form>
              </div>

              <div className="col-lg-4">
                <aside className="summary summary--sticky anim-fade-up anim-delay-1" aria-labelledby="summary-title">
                  <div className="d-flex justify-content-between align-items-baseline">
                    <h2 id="summary-title" className="h5">Ваш заказ</h2>
                    <Link to="/cart" className="small">Изменить</Link>
                  </div>
                  <ul className="list-unstyled summary__items">
                    {lines.map(({ product, qty, amount }) => (
                      <li className="summary__product" key={product.id}>
                        <ProductImage product={product} sizes="56px" className="summary__image" alt="" />
                        <div>
                          <p className="summary__name">{product.title}</p>
                          <p className="summary__price">{qty} × {formatPrice(product.price)}</p>
                        </div>
                        <strong className="summary__amount">{formatPrice(amount)}</strong>
                      </li>
                    ))}
                  </ul>
                  <CartTotals totals={totals} delivery={delivery} total={total} deliveryLabel={values.delivery === 'courier' ? 'Доставка курьером' : 'Самовывоз'} />
                </aside>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
