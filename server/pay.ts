/**
 * Crumb Pay: a pretend payment provider that lives on a different origin from the shop.
 * The shop embeds its card form in an iframe, exactly as real shops embed real providers,
 * and the form reports back with window.postMessage. No card number ever reaches the shop.
 */
import { Hono } from 'hono';

export const TEST_CARDS = {
  approved: '4242 4242 4242 4242',
  declined: '4000 0000 0000 0002',
};

const page = (amount: string, parentOrigin: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Crumb Pay</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; font: 16px/1.5 system-ui, sans-serif; color: #2b1d16; background: #fffdf8; }
  h1 { font-size: 18px; margin: 0 0 12px; }
  label { display: block; font-weight: 600; margin-bottom: 4px; }
  input { width: 100%; padding: 9px 11px; border: 1.5px solid #b9a998; border-radius: 10px; font: inherit; background: #fff; }
  input[aria-invalid="true"] { border-color: #a4201f; }
  .field { margin-bottom: 12px; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .error { color: #a4201f; font-size: 14px; font-weight: 600; margin: 4px 0 0; }
  .alert { border: 1.5px solid #a4201f; background: #fbeaea; color: #7c1616; padding: 10px 12px; border-radius: 10px; margin-bottom: 12px; }
  .done { border: 1.5px solid #5e7f4e; background: #e7efdf; color: #2f4526; padding: 10px 12px; border-radius: 10px; font-weight: 600; }
  button { padding: 10px 18px; border-radius: 999px; border: 0; background: #2b1d16; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
  button:disabled { opacity: .55; cursor: not-allowed; }
  .hint { font-size: 13px; color: #5c4a40; margin: 12px 0 0; }
  :focus-visible { outline: 3px solid #f2c14e; outline-offset: 2px; }
</style>
</head>
<body>
<h1>Crumb Pay</h1>
<div id="result" role="status"></div>
<form id="card-form" novalidate>
  <div id="declined" class="alert" role="alert" hidden>Your card was declined. Try a different card.</div>
  <div class="field">
    <label for="card-number">Card number</label>
    <input id="card-number" inputmode="numeric" autocomplete="cc-number" placeholder="1234 1234 1234 1234">
    <p id="card-number-error" class="error" hidden></p>
  </div>
  <div class="row">
    <div class="field">
      <label for="expiry">Expiry date</label>
      <input id="expiry" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY">
      <p id="expiry-error" class="error" hidden></p>
    </div>
    <div class="field">
      <label for="cvc">Security code</label>
      <input id="cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123">
      <p id="cvc-error" class="error" hidden></p>
    </div>
  </div>
  <button id="pay" type="submit">Pay ${amount}</button>
  <p class="hint">Test cards only. ${TEST_CARDS.approved} is approved, ${TEST_CARDS.declined} is declined. Use any future expiry date and any three digits.</p>
</form>
<script>
  const parentOrigin = ${JSON.stringify(parentOrigin)};
  const form = document.getElementById('card-form');
  const fields = { 'card-number': document.getElementById('card-number'), expiry: document.getElementById('expiry'), cvc: document.getElementById('cvc') };

  function setError(name, message) {
    const error = document.getElementById(name + '-error');
    error.textContent = message || '';
    error.hidden = !message;
    if (message) {
      fields[name].setAttribute('aria-invalid', 'true');
      fields[name].setAttribute('aria-describedby', name + '-error');
    } else {
      fields[name].removeAttribute('aria-invalid');
      fields[name].removeAttribute('aria-describedby');
    }
    return !message;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    document.getElementById('declined').hidden = true;
    const number = fields['card-number'].value.replace(/\\s+/g, '');
    const expiry = fields.expiry.value.trim();
    const cvc = fields.cvc.value.trim();

    let valid = true;
    valid = setError('card-number', !number ? 'Enter your card number.' : !/^\\d{16}$/.test(number) ? 'A card number has 16 digits.' : '') && valid;
    const match = /^(0[1-9]|1[0-2])\\/(\\d{2})$/.exec(expiry);
    const now = new Date();
    const expired = match && (2000 + Number(match[2]) < now.getFullYear() || (2000 + Number(match[2]) === now.getFullYear() && Number(match[1]) < now.getMonth() + 1));
    valid = setError('expiry', !expiry ? 'Enter the expiry date.' : !match ? 'Use the format MM/YY.' : expired ? 'This card has expired.' : '') && valid;
    valid = setError('cvc', !cvc ? 'Enter the security code.' : !/^\\d{3}$/.test(cvc) ? 'The security code has 3 digits.' : '') && valid;
    if (!valid) return;

    const button = document.getElementById('pay');
    button.disabled = true;
    button.textContent = 'Checking your card...';

    // A real provider would talk to a bank here. This one just pauses for a moment.
    setTimeout(() => {
      if (number !== '4242424242424242') {
        button.disabled = false;
        button.textContent = 'Pay ${amount}';
        document.getElementById('declined').hidden = false;
        return;
      }
      const token = 'tok_' + Array.from(crypto.getRandomValues(new Uint8Array(20)), (n) => 'abcdefghijklmnopqrstuvwxyz0123456789'[n % 36]).join('');
      form.hidden = true;
      document.getElementById('result').innerHTML = '<p class="done">Card ending ' + number.slice(-4) + ' approved.</p>';
      window.parent.postMessage({ source: 'crumb-pay', status: 'approved', token, last4: number.slice(-4) }, parentOrigin);
    }, 600);
  });
</script>
</body>
</html>`;

export function createPayApp() {
  const app = new Hono();

  app.get('/health', (c) => c.json({ ok: true, service: 'crumb-pay' }));

  app.get('/card', (c) => {
    const amount = /^€\d{1,5}\.\d{2}$/.test(c.req.query('amount') ?? '') ? c.req.query('amount')! : '';
    let parentOrigin = '';
    try {
      parentOrigin = new URL(c.req.query('origin') ?? '').origin;
    } catch {
      return c.text('The "origin" query parameter must be the origin of the page that embeds this form.', 400);
    }
    c.header('Cache-Control', 'no-store');
    return c.html(page(amount, parentOrigin));
  });

  app.get('/', (c) => c.text('Crumb Pay is a pretend payment provider for The Test Batch demo site. No real payments happen here.'));

  return app;
}
