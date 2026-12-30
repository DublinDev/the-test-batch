/**
 * The API reference. Kept by hand next to the routes in app.ts, and served as
 * /api/openapi.json (for tools) and /api/docs (for people).
 */
import { SWITCH_DEFINITIONS } from '../shared/switches';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

interface Endpoint {
  method: Method;
  path: string;
  tag: string;
  summary: string;
  query?: Record<string, string>;
  body?: Record<string, string>;
  responses: Record<string, string>;
}

const ENDPOINTS: Endpoint[] = [
  { method: 'get', path: '/api/bakes', tag: 'Catalogue', summary: 'List bakes, with search, filters, sorting and paging.', query: { q: 'Search text, matched against name and summary.', category: 'pastries, bread, cakes or biscuits.', dietary: 'Comma-separated: vegan, vegetarian, gluten-free, nut-free.', sort: 'featured, price-asc, price-desc, name or rating.', page: 'Page number, from 1.', pageSize: '1 to 24. Default 6.', featured: 'true to list only featured bakes.' }, responses: { '200': 'A page of bakes with total, page, pageSize and pageCount.' } },
  { method: 'get', path: '/api/bakes/{slug}', tag: 'Catalogue', summary: 'One bake with its description and reviews.', responses: { '200': 'The bake.', '404': 'No bake has that slug.' } },
  { method: 'get', path: '/api/stock/{slug}', tag: 'Catalogue', summary: 'How many of one bake are on the shelf. The number moves every ten minutes, is the same for everyone and is never 0, so a test that needs a particular stock level answers this request itself with page.route().', responses: { '200': 'slug, available (a whole number) and checkedAt.', '404': 'No bake has that slug.' } },
  { method: 'get', path: '/api/catalogue', tag: 'Catalogue', summary: 'Categories, dietary tags and allergens.', responses: { '200': 'The lists.' } },
  { method: 'get', path: '/api/basket', tag: 'Basket', summary: 'The current basket.', responses: { '200': 'Lines, item count and total in cents.' } },
  { method: 'post', path: '/api/basket/items', tag: 'Basket', summary: 'Add a bake to the basket. Adding the same bake and size again increases the quantity.', body: { bakeId: 'number, required.', optionId: 'string. Defaults to the first size.', quantity: 'whole number, 1 to 99. Default 1.' }, responses: { '201': 'The updated basket.', '400': 'Validation failed.' } },
  { method: 'patch', path: '/api/basket/items/{id}', tag: 'Basket', summary: 'Change the quantity of one line.', body: { quantity: 'whole number, 1 to 99.' }, responses: { '200': 'The updated basket.', '400': 'Validation failed.', '404': 'That line is not in the basket.' } },
  { method: 'delete', path: '/api/basket/items/{id}', tag: 'Basket', summary: 'Remove one line.', responses: { '200': 'The updated basket.', '404': 'That line is not in the basket.' } },
  { method: 'delete', path: '/api/basket', tag: 'Basket', summary: 'Empty the basket.', responses: { '200': 'The empty basket.' } },
  { method: 'get', path: '/api/collection', tag: 'Checkout', summary: 'Shops, days and times an order can be collected.', responses: { '200': 'The options. Days are the next five days, in UTC.' } },
  { method: 'post', path: '/api/orders', tag: 'Checkout', summary: 'Place an order for everything in the basket. Sends a confirmation to the sandbox inbox.', body: { name: 'string, 2 to 60 characters.', email: 'string.', phone: 'string of digits, spaces and dashes.', cakeMessage: 'string, up to 40 characters. Optional.', shop: 'A shop id from /api/collection.', date: 'A date from /api/collection.', time: 'A time from /api/collection.', paymentToken: 'The token Crumb Pay posts to the page, or any string matching tok_ plus 20 lowercase letters or digits.', cardLast4: 'Four digits.' }, responses: { '201': 'The new order.', '200': 'The payment token was already used. Returns the order it paid for.', '400': 'Validation failed, or the basket is empty.' } },
  { method: 'get', path: '/api/orders', tag: 'Checkout', summary: 'Orders placed by the current visitor or signed-in user.', responses: { '200': 'A list of orders, newest first.' } },
  { method: 'get', path: '/api/orders/{number}', tag: 'Checkout', summary: 'One order by its number, for example TB-1001.', responses: { '200': 'The order.', '404': 'No such order, or it belongs to someone else.' } },
  { method: 'post', path: '/api/auth/login', tag: 'Accounts', summary: 'Sign in with one of the demo accounts. Sets the tb_session cookie.', body: { email: 'string.', password: 'string.' }, responses: { '200': 'The signed-in user.', '400': 'Validation failed.', '401': 'Wrong email or password.', '423': 'The account is locked.' } },
  { method: 'post', path: '/api/auth/logout', tag: 'Accounts', summary: 'Sign out.', responses: { '204': 'Signed out.' } },
  { method: 'get', path: '/api/auth/me', tag: 'Accounts', summary: 'Who is signed in, if anyone.', responses: { '200': 'The user, or null.' } },
  { method: 'get', path: '/api/account', tag: 'Accounts', summary: 'The signed-in user. Requires a session.', responses: { '200': 'The user.', '401': 'Not signed in.' } },
  { method: 'get', path: '/api/admin/bakes', tag: 'Admin', summary: 'All bakes. Requires the admin role.', responses: { '200': 'All bakes.', '401': 'Not signed in.', '403': 'Not an admin.' } },
  { method: 'get', path: '/api/admin/orders', tag: 'Admin', summary: 'Every order in the sandbox. Requires the admin role.', responses: { '200': 'A list of orders.', '401': 'Not signed in.', '403': 'Not an admin.' } },
  { method: 'patch', path: '/api/admin/orders/{number}', tag: 'Admin', summary: 'Change the status of an order. Setting it to ready sends an email to the inbox.', body: { status: 'received, baking, ready or collected.' }, responses: { '200': 'The updated order.', '400': 'Unknown status.', '403': 'Not an admin.', '404': 'No such order.' } },
  { method: 'get', path: '/api/inbox', tag: 'Inbox', summary: 'Every email the site has "sent" in this sandbox. No real email is ever sent.', query: { to: 'Only emails to this address.' }, responses: { '200': 'A list of emails, newest first.' } },
  { method: 'get', path: '/api/inbox/{id}', tag: 'Inbox', summary: 'One email.', responses: { '200': 'The email.', '404': 'Not in this inbox.' } },
  { method: 'get', path: '/api/sandbox', tag: 'Sandbox', summary: 'The current sandbox and its switches. The id is null until the first write.', responses: { '200': 'Sandbox state.' } },
  { method: 'post', path: '/api/sandbox', tag: 'Sandbox', summary: 'Create a fresh sandbox and set the tb_sandbox cookie. Use the returned id as the X-Sandbox-Id header if you have no cookies.', body: { attempt: 'Whole number from 0 to 20. Optional, 0 if left out. Which attempt of a test this sandbox is for, read by the api-fails-first-attempts switch.' }, responses: { '201': 'The new sandbox.', '400': 'The attempt is not a whole number from 0 to 20.' } },
  { method: 'delete', path: '/api/sandbox', tag: 'Sandbox', summary: 'Delete the current sandbox and everything in it.', responses: { '204': 'Deleted.' } },
  { method: 'get', path: '/api/sandbox/switches', tag: 'Sandbox', summary: 'The current switch values and the definition of every switch.', responses: { '200': 'Switches and definitions.' } },
  { method: 'put', path: '/api/sandbox/switches', tag: 'Sandbox', summary: 'Turn bug and chaos switches on or off. Send only the ones you want to change.', body: Object.fromEntries(SWITCH_DEFINITIONS.map((def) => [def.id, def.kind === 'toggle' ? 'true or false.' : `One of ${def.choices!.map((c) => c.value).join(', ')}.`])), responses: { '200': 'Sandbox state.', '400': 'Unknown switch or invalid value.' } },
  { method: 'post', path: '/api/topic-requests', tag: 'Site', summary: 'Ask for a film on /learning/aviation. Unlike everything else here, this is real: requests are kept outside the sandbox, so please do not practise on it.', body: { topic: 'string, 3 to 200 characters, without links.' }, responses: { '201': 'Saved.', '400': 'Validation failed.', '429': 'Too many requests.' } },
  { method: 'get', path: '/api/config', tag: 'Site', summary: 'Site settings the front end needs, such as the origin of the payment service.', responses: { '200': 'The settings.' } },
  { method: 'get', path: '/api/health', tag: 'Site', summary: 'Answers when the API is up.', responses: { '200': 'ok.' } },
];

const INTRO =
  'The API behind The Test Batch, a demo bakery built to be tested. Everything you change lives in a sandbox: send the tb_sandbox cookie, or the X-Sandbox-Id header with an id from POST /api/sandbox. Errors always have the shape { "error": { "code", "message", "fields" } }. Nothing here is real: no orders, no payments, no email. The one exception is POST /api/topic-requests. On the public site, requests that change something are limited per address and answer 429 with a Retry-After header when the limit is reached.';

export function openApiDocument() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const endpoint of ENDPOINTS) {
    const pathParams = [...endpoint.path.matchAll(/\{(\w+)\}/g)].map((match) => ({ name: match[1], in: 'path', required: true, schema: { type: 'string' } }));
    const queryParams = Object.entries(endpoint.query ?? {}).map(([name, description]) => ({ name, in: 'query', required: false, description, schema: { type: 'string' } }));
    paths[endpoint.path] ??= {};
    paths[endpoint.path][endpoint.method] = {
      tags: [endpoint.tag],
      summary: endpoint.summary,
      parameters: [...pathParams, ...queryParams],
      ...(endpoint.body
        ? {
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: { type: 'object', properties: Object.fromEntries(Object.entries(endpoint.body).map(([name, description]) => [name, { description }])) },
                },
              },
            },
          }
        : {}),
      responses: Object.fromEntries(Object.entries(endpoint.responses).map(([status, description]) => [status, { description }])),
    };
  }
  return {
    openapi: '3.1.0',
    info: { title: 'The Test Batch API', version: '1.0.0', description: INTRO },
    paths,
  };
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function docsPage(): string {
  const tags = [...new Set(ENDPOINTS.map((e) => e.tag))];
  const list = (title: string, entries?: Record<string, string>) =>
    entries
      ? `<h4>${title}</h4><dl>${Object.entries(entries).map(([name, text]) => `<dt><code>${escape(name)}</code></dt><dd>${escape(text)}</dd>`).join('')}</dl>`
      : '';
  const sections = tags
    .map(
      (tag) => `<section aria-labelledby="tag-${tag}"><h2 id="tag-${tag}">${tag}</h2>${ENDPOINTS.filter((e) => e.tag === tag)
        .map(
          (e) => `<article class="endpoint"><h3><span class="method ${e.method}">${e.method.toUpperCase()}</span> <code>${escape(e.path)}</code></h3><p>${escape(e.summary)}</p>${list('Query', e.query)}${list('JSON body', e.body)}${list('Responses', e.responses)}</article>`,
        )
        .join('')}</section>`,
    )
    .join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>API reference | The Test Batch</title>
<style>
  body { margin: 0; font: 16px/1.55 system-ui, sans-serif; color: #2b1d16; background: #fbf6ee; }
  main { max-width: 52rem; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
  h1 { font-size: 2.2rem; margin: 0 0 .5rem; } h2 { margin: 2.5rem 0 .75rem; } h3 { margin: 0 0 .25rem; font-size: 1.05rem; } h4 { margin: .75rem 0 .25rem; font-size: .8rem; text-transform: uppercase; letter-spacing: .06em; color: #5c4a40; }
  a { color: #b3264a; } code { font: .92em ui-monospace, Menlo, monospace; }
  .endpoint { background: #fffdf8; border: 1px solid #e6dccb; border-radius: 14px; padding: 1rem 1.25rem; margin-bottom: .75rem; }
  .endpoint p { margin: 0; }
  .method { display: inline-block; min-width: 4.2rem; text-align: center; padding: .1rem .5rem; border-radius: 6px; color: #fff; font: 700 .8rem ui-monospace, Menlo, monospace; background: #5c4a40; }
  .get { background: #46633a; } .post { background: #8f1c3a; } .put, .patch { background: #8a5a00; } .delete { background: #2b1d16; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: .15rem 1rem; margin: 0; } dd { margin: 0; }
</style>
</head>
<body>
<main>
<p><a href="/">Back to the shop</a></p>
<h1>API reference</h1>
<p>${escape(INTRO)}</p>
<p>Machine-readable version: <a href="/api/openapi.json">/api/openapi.json</a>. Switches are explained on the <a href="/control">control page</a>.</p>
${sections}
</main>
</body>
</html>`;
}
