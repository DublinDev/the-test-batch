# The Test Batch: a demo site for Playwright training videos (design v2)

_Status: design for review. Nothing is built yet. Date: 12 Dec 2026. Replaces draft v1, which is kept alongside as `DESIGN-v1.md`._

## 1. Summary

The v1 idea was sound: a realistic shop, plus isolated pages for individual testing problems, plus switchable bugs. I am keeping that. Five things in v1 would have caused trouble, and this version changes them.

1. **Shared state on a public site.** v1 had one database and global chaos toggles. On a public site, one visitor turning on "50% of API calls fail" breaks it for everyone, and anything a visitor types is shown to the next visitor. v2 gives every visitor and every test its own **sandbox**. This one decision also solves parallel test isolation, resets, abuse and moderation.
2. **Hosting cost was open ended.** v1 said "any small container host". v2 is designed to run on Cloudflare's free plan, where hitting a limit returns an error instead of a bill. Local use needs no hosting at all.
3. **No branch strategy.** v2 has one (section 11), built around the fact that each branch carries its own copy of the site, so an old episode branch keeps working forever.
4. **Too big, and organised by Playwright version.** v1 listed about 70 pages with no priority, and tied pages to version numbers. Playwright shipped 1.60 to 1.66 within this year, so version labels date quickly. v2 organises by testing problem, puts most problems inside the shop where they occur naturally, and has a small first milestone.
5. **The "gap" claim was overstated.** v1 said nobody combines a realistic app, an API and switchable bugs. Practice Software Testing (Toolshop) already does roughly that. The real reasons to build your own are in section 3.

The Playwright claims in v1 were checked against the current release notes. All but two were right (section 13).

## 2. Goals and principles

A site you own, used as the system under test in public videos about Playwright (TypeScript) and test automation in general.

- **Looks like a real product on camera.** Readable at 1080p, sensible at a 1280x720 viewport.
- **Deterministic by default, broken only on request.** Fixed seed data, stable ids, no external fonts, images, CDNs or analytics. Every bug and every delay is opt in.
- **Runs locally with one command, offline.** This is how you will film and how viewers will follow along. The public site is a convenience, not a dependency.
- **Safe and free to leave on the internet.** No shared state, no stored visitor content visible to others, no outbound email, hard cost ceiling.
- **Accessible by default.** Correct roles, labels and names, so `getByRole` and `getByLabel` work the way the Playwright docs recommend. Accessibility bugs are toggles.
- **Organised by problem, not by tool version.** The site outlives any release.

## 3. What already exists

| Site | What it offers | Why it does not replace yours |
|---|---|---|
| Practice Software Testing (Toolshop) | Realistic tool shop, documented API, several versions including one with deliberate bugs | Closest match. Someone else's markup, release schedule and uptime. Bugs come as separate versions, not switches |
| SauceDemo | Shop with login personas that change behaviour | Small, no API, vendor owned |
| SpaceDucking (Ministry of Testing) | Apps seeded with deliberate bugs, including a shop | Aimed at exploratory testing |
| Restful Booker Platform, Hotel Example Site | Booking apps with APIs and source | No pain-point catalogue, no toggles |
| UI Testing Playground, the-internet | Catalogues of isolated hard cases | Not a coherent app, dated look |
| Automation Exercise, Lambdatest playground, others | Large shop surfaces | Ads, vendor branding, uncontrolled change |

So the reason to build is not that nothing exists. It is that for published videos you need four things no third-party site gives you: the markup will not change under a video you already published; you can add a page the week a Playwright feature ships; you can break things on purpose and in a repeatable way; and viewers can run the exact same site from your repo.

## 4. Concept and branding

**The Test Batch.** An online bakery: croissants, sourdough, celebration cakes, click and collect. The name is yours: a test batch is what a baker makes before the real run, which suits a site that exists to be tested. Suggested tagline: _"Nothing here is flaky unless you ask."_ A bakery also gives better test material than a generic shop:

- Product options (size, box of 4, 6 or 12, dietary filters) for forms and filtering.
- Collection slots with dates and times for date pickers, time zones and `page.clock`.
- "Fresh out of the oven in 04:59" countdowns and daily sell-outs for time and stock.
- A custom cake message for text input, validation and character limits.
- An allergen table for tables and accessibility.

Branding, all adjustable later:

- Colours: cream background `#FBF6EE`, espresso text `#2B1D16`, raspberry accent `#B3264A`, pistachio `#5E7F4E` for success, butter `#F2C14E` for highlights. Contrast is checked during the build.
- Type: Fraunces for headings and Inter for body, both open licence and served from the site itself so screenshots are stable.
- Images: original flat illustrations as SVG in the repo. No stock photos, so there are no licence questions and no pixel noise in visual tests.
- A "Demo site, no real orders or payments, never enter a real password" strip in the footer and at checkout.

A quick web search found no business called exactly "The Test Batch". The nearest is "The Test Bakery" in Johannesburg. That is not a trademark or domain check, so do one before buying a domain.

## 5. The sandbox model

This is the core of the design.

- The **catalogue** (products, categories, slots, allergens) is read-only seed data bundled with the code. Everyone sees the same thing. It is never written to.
- Everything **mutable** belongs to a sandbox: registered users, carts, orders, reviews, preferences, the fake inbox, and the bug and chaos switches.
- A browser visitor gets a sandbox automatically through a cookie on their first write. Nothing is stored for visitors who only browse, so crawlers cost nothing.
- A test creates its own sandbox with `POST /api/sandbox` and sends the id as a header or cookie. A Playwright fixture in the repo does this, so every test, or every worker, starts from identical clean data and parallel runs never collide.
- Reset is "delete my sandbox". There is no global reset and no scheduled wipe that could hit while you are recording.
- Sandboxes expire 24 hours after last use. Each has caps (for example 50 orders, 20 users, 16 KB per request).

What this buys:

| Concern | How the sandbox handles it |
|---|---|
| Visitors breaking the site for each other | Switches are stored in the sandbox, so they affect only their owner |
| Offensive or malicious content | Nothing a visitor writes is ever shown to anyone else, so no moderation is needed |
| Parallel tests | Isolated by construction |
| Teaching shared-state collisions and test locks | Deliberately point two workers at the same sandbox |
| Storage growth | Expiry plus caps |

Supporting rules for a public deployment:

- **No real email.** Password reset links, order confirmations and one-time codes go to an `/inbox` page inside the sandbox. This is also a good teaching surface, because email flows are a common real problem.
- **No stored uploads.** Uploaded files are read in memory, limited to 1 MB, described back to the user and discarded.
- **Seeded accounts** with published passwords (customer, admin, locked out). Registration works but stays inside the sandbox.
- **Fake payments only.** Published test card numbers, rendered in an iframe from a second origin.

## 6. Site map

```
/                       Home: hero, featured bakes, oven countdown
/bakes                  Listing: search, filters, sort, pagination
/bakes/:slug            Detail: options, quantity, reviews, allergens, gallery
/basket  /checkout      Steps: details, collection slot, payment (iframe, second origin), confirmation
/login /register /forgot   Password, "Sign in with Crumb ID" popup, one-time code, passkey
/account/*              Profile, addresses, orders table, invoice download
/admin/*                Role gated: product table with editing, orders, CSV import and export
/support                Live chat, contact form
/inbox                  The sandbox mailbox
/lab                    Index of exhibits (things that do not fit a bakery naturally)
/lab/:exhibit           One problem per page
/control                Bug and chaos switches for the current sandbox, reset button
/api/*                  REST API, with /api/docs and /api/openapi.json
```

Second origin (`pay.` subdomain, or a second port locally): the payment iframe, the Crumb ID sign-in popup, and a fake third-party analytics script that tests can block.

## 7. Testing problems covered

Most problems live in the shop, where viewers recognise them. The Lab holds only what would be forced in a bakery. Tier 1 is the first milestone.

### Tier 1: first milestone

| Problem | Where it lives | Playwright topics |
|---|---|---|
| Same control in the DOM twice, one hidden | Desktop menu and mobile drawer both contain "Basket". Bake pages have a sticky "Add to basket" bar, hidden until you scroll past the main button | Strict mode, `locator.visible()`, `filter({ visible })`, `locateOnlyVisible` |
| Hidden panels that stay in the DOM | Product tabs: description, allergens, reviews | Visibility, `toBeVisible` |
| Repeated cards with identical buttons | "Add to basket" on every product card | `filter({ has })`, `locator.within()`, `getByRole` |
| Data that arrives late | Listing loads through the API with skeletons | Auto-waiting, web-first assertions |
| Debounced search and out-of-order responses | Search box on `/bakes` | Races, `waitForResponse`, `page.route` |
| Auto-dismissing toast | "Added to basket" | Assertion timing |
| Overlay that blocks clicks | Cookie banner, newsletter popup at a random moment | Actionability, `addLocatorHandler` |
| Login, roles and session reuse | `/login`, `/account`, `/admin` | Setup projects, `storageState`, logging in through the API |
| Multi-step form with validation | Checkout | `fill`, `selectOption`, accessible error messages |
| Iframe on another origin | Payment step | `frameLocator` |
| Table with a repeated action per row | Orders, admin products | Row scoping, sorting, pagination |
| API-driven pages | Whole shop | `request` fixture, mocking, HAR |
| Clean data per test | Sandbox fixture | Fixtures, isolation, parallelism |

### Tier 2: next

| Problem | Where it lives | Playwright topics |
|---|---|---|
| Time | Oven countdown, collection slots, session timeout warning, "posted 3 minutes ago" | `page.clock`, `timezoneId`, `locale` |
| Popups and new tabs | Crumb ID sign-in, invoice opens in a new tab | `waitForEvent('popup')` |
| Email flows | Password reset and one-time code through `/inbox` | Multi-page flows, API shortcuts |
| Passkeys | Passkey login | `browserContext.credentials` (1.61) |
| Downloads and uploads | Invoice, CSV export, CSV import with a drop zone | `waitForEvent('download')`, `setInputFiles`, `locator.drop()` |
| Live updates | Support chat, order status that moves from "baking" to "ready" | `routeWebSocket`, polling assertions |
| Modal with inert background | Basket drawer, confirm dialogs | 1.65 inert waiting, focus handling |
| Native dialogs | "Remove item?" confirm, leave-page warning at checkout | `page.on('dialog')` |
| Custom widgets | Combobox for collection shop, date picker, quantity stepper, slider price filter | Role-based interaction, keyboard use |
| Web components | Star rating as a form-associated custom element in a shadow root | Shadow DOM piercing, 1.66 `getByLabel` support |
| Drag and drop | Admin reorders featured bakes | `dragTo` |
| Visual and accessibility checks | Stable pages, dark mode, reduced motion | `toHaveScreenshot`, `toMatchAriaSnapshot`, axe |
| Geolocation and permissions | "Nearest shop", copy voucher code | `geolocation`, `permissions`, clipboard |
| Third-party scripts and console noise | Analytics from the second origin | `route.abort`, `page.consoleMessages()` |
| Errors and empty states | 500, 429, slow, empty results | Negative paths |

### Lab exhibits

Each is one page with a short explanation and a link to its example test.

- Every way to hide an element: `display`, `visibility`, `opacity`, off screen, zero size, `aria-hidden`, hidden iframe.
- Dynamic ids and hashed class names that change on each load.
- Element that re-renders and detaches while you act on it.
- Element that moves during an animation.
- Virtualised list with 10,000 rows and infinite scroll.
- Nested iframes and nested shadow roots.
- Text traps: non-breaking spaces, text split across elements, CSS `text-transform`.
- Canvas chart, for the limits of DOM locators.
- Seeded flaky endpoint that fails a set percentage of the time, for retries, retry rules and `retryStrategy`.
- Shared counter that two workers fight over, for test locks.
- Hover menus, context menu, tooltips, keyboard-only navigation.

### Later, if videos call for it

Service worker and offline mode, WebMCP tools (`page.webmcp` is still experimental), a component story gallery for the 1.62 `mount` fixture, HTTP basic auth, a "version 2" skin that renames and moves elements to teach locator maintenance, and Playwright Test Agents, which need nothing special because the shop itself is the target.

Dropped from v1: GraphQL, the map-style pan and zoom page, the rich text editor and a captcha step. A captcha in a demo teaches little beyond "switch it off in test environments", and that fits in a sentence.

## 8. Bugs and chaos

Everything is off by default and stored per sandbox. Two ways to set a switch: the `/control` page for on-camera use, and `PUT /api/sandbox/switches` for fixtures. v1's third way, a URL query string, is dropped because it makes a test's behaviour depend on something hidden in a URL.

| Group | Switches |
|---|---|
| Latency | Fixed or random delay on API calls, slow images |
| Failures | Percentage of API calls that return 500, seeded so a run is repeatable |
| Ordering | Search responses return out of order |
| Markup | Random ids and class names on each load, test ids removed |
| Layout | Late banner pushes content down, random newsletter popup |
| Functional bugs | Wrong basket total, sort that does not sort, search that drops the first letter, double submit creates two orders |
| Visual bugs | Shifted button, wrong colour, swapped font |
| Accessibility bugs | Missing labels, low contrast, broken heading order |

Functional bugs are named and documented in the repo, so a video can say "turn on `basket-total-rounding` and watch the test catch it".

## 9. Technology

One language, TypeScript, across the site and the tests.

| Part | Choice | Reason |
|---|---|---|
| Front end | React, Vite, React Router, CSS Modules | React is where most viewers meet these problems: re-rendering, portals, virtual lists and hashed class names all occur naturally. A plain single-page app keeps timing under our control |
| Components | Written in the repo, no UI library | The markup must not change when a dependency updates |
| API | Hono | Small, typed, generates OpenAPI, and the same code runs on Node and on Cloudflare Workers |
| Data | SQLite through Drizzle | A file locally, Cloudflare D1 when hosted. Same schema and queries |
| Second origin | A second small Hono app | Payment iframe, sign-in popup, analytics script |
| Tests | `@playwright/test` in `tests/` | Reference suite, fixtures for sandbox, login and switches |
| Local run | `npm run dev`, or Playwright's `webServer` starts it | No Docker, no account, works offline |
| CI | GitHub Actions | Runs the suite on every change. Free for public repos |

Changes from v1 and why:

- **Hono instead of Fastify.** Fastify needs Node, which rules out the free hosting in section 10. Hono costs nothing extra locally.
- **No Docker.** It adds an install step for viewers and buys nothing here.
- **Still not Next.js.** Server rendering and hydration add timing behaviour we did not put there on purpose.

Known constraints of this choice, to be proven in a short spike before the real build:

- Cloudflare's free plan allows 10 ms of CPU per request. API handlers must stay light. Password hashing will be deliberately cheap, which is acceptable only because accounts are throwaway and the site says so.
- Two runtimes (Node locally, Workers when hosted) can drift. CI will run the suite against both.
- Live chat needs WebSockets on Workers. I expect this to work on the free plan but have not tested it. Server-sent events are the fallback.

If the spike goes badly, the fallback is the same Node app on a fixed-price small server (about €5 a month) behind Cloudflare's free proxy. Nothing else in this design changes.

## 10. Public hosting and the cost cap

Recommended: Cloudflare Workers on the **free plan**, with D1 for sandbox data.

| Resource | Free allowance (checked 12 Dec 2026) | What happens at the limit |
|---|---|---|
| Static files (the whole front end) | Free and unlimited | Not applicable |
| API requests | 100,000 a day | Cloudflare returns error 1027 until midnight UTC |
| D1 rows read / written | 5 million / 100,000 a day, 5 GB total | Queries return errors until midnight UTC |

The important property is that limits produce errors, not charges, for as long as the account stays on the free plan. The worst case under attack is that the public API is unavailable for the rest of that day while the pages themselves still load. Your videos and viewers running locally are unaffected. I could not confirm from the pricing page whether the free plan needs a card on file, so check that at sign-up.

Layers that keep ordinary traffic well under the limits:

1. Read-only catalogue requests are cached at Cloudflare's edge.
2. Sandboxes are created only on first write, expire after 24 hours and have row caps.
3. A rate limit per IP address on write endpoints and sandbox creation.
4. Small request size limits and no stored uploads.
5. `robots.txt` asks crawlers to skip `/api`, `/control` and `/admin`.

Other costs: a domain is optional at roughly €10 to €15 a year. Without one the site lives on a free `workers.dev` address, and a second Worker provides the second origin.

Public hosting is the last build phase. Everything before it works without it, so you can decide later whether to publish at all.

## 11. Repository and branches

One public repo, MIT licence, holding the site and the tests together.

| Branch | Contents | Rule |
|---|---|---|
| `main` | Site plus the complete reference test suite, always passing | Protected. The public site deploys from here |
| `starter` | Site plus Playwright installed and configured, no tests | For viewers who want a blank page. Regenerated from `main` at each release |
| `episodes/NN-topic` | Starting point for one video | Frozen once the video is published |
| `episodes/NN-topic-solution` | End state of that video | Frozen |

How it holds together:

- **Every branch contains the whole site, and tests start it locally** through Playwright's `webServer`. So `git switch episodes/07-visible-locators`, `npm ci`, `npx playwright test` works years later, with the Playwright version that video used, pinned in the lock file. Episode branches never depend on the public site, which follows `main` and will drift from them.
- **Site releases are tagged** (`site-v1.2.0`). Episode branches are cut from a tag. A changelog notes any change that affects locators.
- **Bugs are switches, not branches.** There is no "buggy" branch to maintain. One codebase, many behaviours.
- **Two kinds of test on `main`.** `tests/` is the reference suite, built with page objects. `examples/` has one folder per Playwright feature, readable on its own, which is where a post about that feature links. An example that has to fail to make its point lives there with its own config, so it needs no branch.
- **Frozen means frozen.** Old episode branches get no dependency updates. The README says so and points to `main` for current code.
- **The README has an episode table**: number, topic, branch, video link, Playwright version.
- Automatic dependency updates run on `main` only.

This costs you one decision per video (cut two branches from the current tag) and no ongoing maintenance.

## 12. Build phases

| Phase | Contents | Result |
|---|---|---|
| 0. Spike | Skeleton API on Node and on Workers, sandbox cookie, D1, one WebSocket, deploy to a free address | Confirms or rejects the hosting choice before real work starts |
| 1. First milestone | Design system, shop shell with responsive navigation, listing, detail, basket, login, sandbox, `/control` with about six switches, reference tests, CI | Enough for the first several videos, including visible-only locators |
| 2. Checkout and accounts | Checkout with payment iframe, orders, admin tables, inbox, API docs | Completes Tier 1 |
| 3. Tier 2 | Time, popups, passkeys, files, chat, widgets, web components | |
| 4. Lab | The exhibits in section 7 | |
| 5. Publish | Domain if wanted, deploy, rate limits, branch structure, README | Public site and repo |

Phases 3 and 4 do not need to be built in order. Building an item when a video needs it is the cheaper approach.

## 13. Playwright release check

Checked against https://playwright.dev/docs/release-notes on 12 Dec 2026. The newest version on that page is 1.66 (Chromium 160, Firefox 162, WebKit 27.2). I read the page through a summarising fetch tool, so identifiers below are confirmed but wording is not quoted. One third-party tracker still listed 1.65.2 as the latest, so 1.66 is probably very recent. Confirm with `npm view @playwright/test version` when the build starts.

Claims in v1:

| v1 claim | Verdict |
|---|---|
| 1.51 `filter({ visible })` | Correct |
| 1.60 `locator.drop()`, `tracing.startHar()`, `toMatchAriaSnapshot` on a page | Correct |
| 1.61 WebAuthn virtual authenticator, `page.localStorage` | Correct. The API is `browserContext.credentials` |
| 1.62 `signal` option, `apiResponse.timing()` | Correct |
| 1.63 `locator.visible()`, test `lock`, `ariaSnapshotJSON`, `reducedMotion` and `forcedColors` | Correct |
| 1.63 "cross-frame `frameLocator()`" | Imprecise. The feature is `frameLocator()` with no selector, which searches every frame in the subtree |
| 1.64 `locator.within()`, `page.webmcp`, `--shuffle` | Correct |
| 1.64 WebP screenshots | Wrong version. This arrived in 1.62 |
| 1.65 actions wait for `inert`, `failures` reporter | Correct |
| 1.66 `locateOnlyVisible`, retry rules, per-project `webServer`, `getByLabel` for form-associated custom elements, MP4 screencast | Correct. MP4 is Chromium only |

Relevant features v1 missed:

| Version | Feature | Use on the site |
|---|---|---|
| 1.66 | `retryStrategy: 'deferred'`, `testInfo.locks`, Blink mode for screenshot diffs | Flaky endpoint, shared counter, visual bugs |
| 1.65 | `-exclusive-` lock, `onlyFailures` reporter option | Shared counter |
| 1.64 | Elements in a hidden iframe now count as hidden (breaking), `includeShadow`, `page.getByRef()`, `testProject.default` | Hiding exhibit, web components |
| 1.63 | `httpCredentials` as an array, `opfs` in storage state | Auth |
| 1.62 | `retryStrategy: 'isolated'`, `mount` fixture with stories | Flaky endpoint, component gallery |
| 1.59 | `page.screencast`, `browserContext.setStorageState()` | Recording, auth |
| 1.57 | Network routing for service workers, `webServer.wait` | Offline page, local start-up |
| 1.56 | Test Agents, `page.consoleMessages()`, `page.pageErrors()` | Whole shop, console noise |
| 1.53 | `locator.describe()` | Readable traces |

This table will live in the repo as `docs/playwright-features.md` and be updated per release. The site itself carries no version labels.

## 14. Decisions for you

Defaults I have assumed. Say if any is wrong.

1. **Name and theme**: The Test Batch (your choice), a bakery, with the colours in section 4.
2. **Stack**: React and Vite, Hono, SQLite and Drizzle, hosted free on Cloudflare if the spike passes.
3. **First build step**: Phase 0 spike, then Phase 1.
4. **Domain**: none to start. Use the free address and decide later.

## Sources

- Playwright release notes: https://playwright.dev/docs/release-notes
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Curated list of practice sites: https://github.com/BMayhew/awesome-sites-to-test-on
- Practice Software Testing: https://practicesoftwaretesting.com/ (its versioning and bug variant are from my own knowledge of the project, supported by its published `with-bugs` and `v5` API clients, not from a page I read today)
