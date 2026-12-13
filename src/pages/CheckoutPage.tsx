import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import type { CollectionOptions, Order, SiteConfig } from '../../shared/types';
import { ApiFailure, api, formatPrice } from '../api';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

const STEPS = ['Your details', 'Collection', 'Payment'] as const;
const CAKE_MESSAGE_LIMIT = 40;
/** Which step each field lives on, so a problem reported by the server opens the right step. */
const FIELD_STEP: Record<string, number> = { name: 0, email: 0, phone: 0, cakeMessage: 0, shop: 1, date: 1, time: 1, payment: 2 };

interface Payment {
  token: string;
  last4: string;
}

export function CheckoutPage() {
  usePageTitle('Checkout');
  const { ready, basket, user, sandbox, refresh } = useApp();
  const { id, testId, labelFor } = useMarkup();
  const navigate = useNavigate();
  const doubleSubmitBug = sandbox.switches['double-submit-order'];

  const [options, setOptions] = useState<CollectionOptions | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: '', email: '', phone: '', cakeMessage: '', shop: '', date: '', time: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [payment, setPayment] = useState<Payment | null>(null);
  const [placing, setPlacing] = useState(false);
  const placed = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([api<CollectionOptions>('/api/collection'), api<SiteConfig>('/api/config')])
      .then(([collection, site]) => {
        setOptions(collection);
        setConfig(site);
      })
      .catch(() => setLoadFailed(true));
  }, []);

  // Start with what we already know about a signed-in customer.
  useEffect(() => {
    if (user) setValues((current) => ({ ...current, name: current.name || user.name, email: current.email || user.email }));
  }, [user]);

  // The payment form lives in an iframe on another origin. It tells us the outcome with postMessage.
  useEffect(() => {
    if (!config) return;
    function onMessage(event: MessageEvent) {
      if (event.origin !== config!.payOrigin || event.data?.source !== 'crumb-pay') return;
      if (event.data.status === 'approved') {
        setPayment({ token: String(event.data.token), last4: String(event.data.last4) });
        setErrors((current) => ({ ...current, payment: '' }));
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [config]);

  const set = (field: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const hasCake = basket.items.some((line) => line.name.includes('Cake'));

  function validate(forStep: number): Record<string, string> {
    const found: Record<string, string> = {};
    if (forStep === 0) {
      const email = values.email.trim();
      const phone = values.phone.trim();
      if (values.name.trim().length < 2) found.name = 'Enter your full name.';
      if (!email) found.email = 'Enter your email address.';
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) found.email = 'Enter an email address in the format name@example.com.';
      if (!phone) found.phone = 'Enter a phone number we can reach you on.';
      else if (!/^\+?[\d\s-]{7,20}$/.test(phone)) found.phone = 'Enter a phone number using only digits, spaces and dashes.';
      if (values.cakeMessage.length > CAKE_MESSAGE_LIMIT) found.cakeMessage = `Your message must be ${CAKE_MESSAGE_LIMIT} characters or fewer.`;
    }
    if (forStep === 1) {
      if (!values.shop) found.shop = 'Choose a shop to collect from.';
      if (!values.date) found.date = 'Choose a collection day.';
      if (!values.time) found.time = 'Choose a collection time.';
    }
    if (forStep === 2 && !payment) found.payment = 'Enter your card details to pay.';
    return found;
  }

  function goTo(next: number) {
    setStep(next);
    setFormError('');
    window.setTimeout(() => headingRef.current?.focus());
  }

  function showErrors(found: Record<string, string>) {
    setErrors(found);
    window.setTimeout(() => summaryRef.current?.focus());
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate(step);
    if (Object.keys(found).length > 0) return showErrors(found);
    setErrors({});
    if (step < 2) return goTo(step + 1);

    setPlacing(true);
    setFormError('');
    try {
      const order = await api<Order>('/api/orders', {
        method: 'POST',
        body: { ...values, cakeMessage: hasCake ? values.cakeMessage : '', paymentToken: payment!.token, cardLast4: payment!.last4 },
      });
      // Only the first answer moves the page on, even if the button was pressed twice.
      if (placed.current) return;
      placed.current = true;
      await refresh();
      navigate(`/orders/${order.number}?placed=1`);
    } catch (err) {
      if (err instanceof ApiFailure && Object.keys(err.fields).length > 0) {
        const firstStep = Math.min(...Object.keys(err.fields).map((field) => FIELD_STEP[field] ?? 2));
        setStep(firstStep);
        showErrors(err.fields);
      } else {
        setFormError(err instanceof ApiFailure ? err.message : 'Something went wrong.');
      }
    } finally {
      setPlacing(false);
    }
  }

  if (!ready) return <p role="status">Loading the checkout...</p>;

  if (basket.items.length === 0 && !placed.current) {
    return (
      <div className={ui.narrow}>
        <h1>Checkout</h1>
        <div className={ui.notice}>
          <p>Your basket is empty, so there is nothing to check out yet.</p>
        </div>
        <Link to="/bakes" className={ui.button}>
          Browse the bakes
        </Link>
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div className={ui.narrow}>
        <h1>Checkout</h1>
        <div className={ui.alert} role="alert">
          <p>We could not open the checkout. Try again in a moment.</p>
        </div>
        <Link to="/basket" className={ui.button}>
          Back to your basket
        </Link>
      </div>
    );
  }

  const errorList = Object.entries(errors).filter(([, message]) => message);
  const fieldProps = (field: string) => ({
    'aria-required': true as const,
    'aria-invalid': errors[field] ? (true as const) : undefined,
    'aria-describedby': errors[field] ? id(`${field}-error`) : undefined,
  });
  const fieldError = (field: string) =>
    errors[field] ? (
      <p id={id(`${field}-error`)} className={ui.fieldError}>
        {errors[field]}
      </p>
    ) : null;
  const day = options?.days.find((d) => d.date === values.date);
  const shop = options?.shops.find((s) => s.id === values.shop);

  return (
    <div className={styles.checkout}>
      <h1>Checkout</h1>
      <p className={ui.notice}>Demo site. No real orders or payments. Never enter real card details.</p>

      <ol className={styles.steps} aria-label="Checkout steps">
        {STEPS.map((name, index) => (
          <li key={name} aria-current={index === step ? 'step' : undefined} className={index < step ? styles.stepDone : undefined}>
            <span className={styles.stepNumber}>{index + 1}</span> {name}
          </li>
        ))}
      </ol>

      <form className={`${ui.card} ${styles.panel}`} onSubmit={onSubmit} noValidate>
        <h2 ref={headingRef} tabIndex={-1}>
          Step {step + 1} of 3: {STEPS[step]}
        </h2>

        {errorList.length > 0 && (
          <div ref={summaryRef} className={ui.alert} role="alert" tabIndex={-1}>
            <p>
              <strong>There is a problem</strong>
            </p>
            <ul>
              {errorList.map(([field, message]) => (
                <li key={field}>{message}</li>
              ))}
            </ul>
          </div>
        )}
        {formError && (
          <div className={ui.alert} role="alert">
            <p>{formError}</p>
          </div>
        )}

        {step < 2 && (
          <p className={`${ui.muted} ${ui.requiredNote}`} {...testId('required-note')}>
            Fields marked with <span className={ui.requiredMark}>*</span> are required.
          </p>
        )}

        {step === 0 && (
          <>
            <div className={ui.field}>
              <label {...labelFor(id('name'))} className={ui.required}>
                Full name
              </label>
              <input id={id('name')} type="text" autoComplete="name" value={values.name} onChange={set('name')} {...fieldProps('name')} />
              {fieldError('name')}
            </div>
            <div className={ui.field}>
              <label {...labelFor(id('email'))} className={ui.required}>
                Email address
              </label>
              <input id={id('email')} type="email" autoComplete="email" value={values.email} onChange={set('email')} {...fieldProps('email')} />
              {fieldError('email')}
            </div>
            <div className={ui.field}>
              <label {...labelFor(id('phone'))} className={ui.required}>
                Phone number
              </label>
              <input id={id('phone')} type="text" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set('phone')} {...fieldProps('phone')} />
              {fieldError('phone')}
            </div>
            {hasCake && (
              <div className={ui.field}>
                <label {...labelFor(id('cakeMessage'))}>Message on your cake (optional)</label>
                <input
                  id={id('cakeMessage')}
                  type="text"
                  value={values.cakeMessage}
                  onChange={set('cakeMessage')}
                  aria-invalid={errors.cakeMessage ? true : undefined}
                  aria-describedby={`${id('cakeMessage-count')}${errors.cakeMessage ? ` ${id('cakeMessage-error')}` : ''}`}
                />
                <p id={id('cakeMessage-count')} className={ui.muted} style={{ margin: '0.3rem 0 0', fontSize: '0.9rem' }} {...testId('cake-message-count')}>
                  {values.cakeMessage.length} of {CAKE_MESSAGE_LIMIT} characters used
                </p>
                {fieldError('cakeMessage')}
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <div className={ui.field}>
              <label {...labelFor(id('shop'))} className={ui.required}>
                Collection shop
              </label>
              <select id={id('shop')} value={values.shop} onChange={set('shop')} {...fieldProps('shop')}>
                <option value="">Choose a shop</option>
                {options?.shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}, {s.address}
                  </option>
                ))}
              </select>
              {fieldError('shop')}
            </div>
            <div className={ui.field}>
              <label {...labelFor(id('date'))} className={ui.required}>
                Collection day
              </label>
              <select id={id('date')} value={values.date} onChange={set('date')} {...fieldProps('date')}>
                <option value="">Choose a day</option>
                {options?.days.map((d) => (
                  <option key={d.date} value={d.date}>
                    {d.label}
                  </option>
                ))}
              </select>
              {fieldError('date')}
            </div>
            <fieldset className={ui.field} aria-describedby={errors.time ? id('time-error') : undefined}>
              <legend className={ui.required}>Collection time</legend>
              <div className={styles.timeSlots}>
                {options?.times.map((time) => (
                  <div key={time} className={styles.option}>
                    <input type="radio" name="time" id={id(`time-${time}`)} checked={values.time === time} onChange={() => setValues((current) => ({ ...current, time }))} />
                    <label {...labelFor(id(`time-${time}`))}>{time}</label>
                  </div>
                ))}
              </div>
              {fieldError('time')}
            </fieldset>
          </>
        )}

        {step === 2 && (
          <>
            <section aria-labelledby="summary-title" className={styles.summary}>
              <h3 id="summary-title">Order summary</h3>
              <ul>
                {basket.items.map((line) => (
                  <li key={line.id}>
                    <span>
                      {line.quantity} × {line.name} <span className={ui.muted}>({line.optionLabel})</span>
                    </span>
                    <span>{formatPrice(line.lineTotalCents)}</span>
                  </li>
                ))}
              </ul>
              <p className={styles.summaryTotal}>
                <span>Total to pay</span>
                <strong {...testId('checkout-total')}>{formatPrice(basket.totalCents)}</strong>
              </p>
              <p className={ui.muted}>
                Collect from {shop?.name} on {day?.label} at {values.time}.
              </p>
            </section>

            {payment ? (
              <p className={styles.paid} role="status">
                Card ending {payment.last4} approved. Place your order to finish.
              </p>
            ) : (
              config && (
                <iframe
                  className={styles.payFrame}
                  title="Secure payment"
                  src={`${config.payOrigin}/card?origin=${encodeURIComponent(window.location.origin)}&amount=${encodeURIComponent(formatPrice(basket.totalCents))}`}
                />
              )
            )}
          </>
        )}

        <div className={styles.checkoutActions}>
          {step > 0 ? (
            <button type="button" className={ui.buttonSecondary} onClick={() => goTo(step - 1)} disabled={placing && !doubleSubmitBug}>
              Back
            </button>
          ) : (
            <Link to="/basket" className={ui.buttonSecondary}>
              Back to basket
            </Link>
          )}
          {step < 2 ? (
            <button type="submit" className={ui.button}>
              Continue
            </button>
          ) : (
            // With the "double-submit-order" switch on, this button stays live while the order is being sent.
            <button type="submit" className={ui.button} disabled={placing && !doubleSubmitBug}>
              {placing && !doubleSubmitBug ? 'Placing your order...' : 'Place order'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
