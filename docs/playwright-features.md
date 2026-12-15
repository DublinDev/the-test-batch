# Playwright features and where the site exercises them

Checked against https://playwright.dev/docs/release-notes on 12 Dec 2026. The newest version on that page is 1.66 (Chromium 160, Firefox 162, WebKit 27.2). I read the page through a summarising fetch tool, so identifiers below are confirmed but wording is not quoted. One third-party tracker still listed 1.65.2 as the latest, so 1.66 is probably very recent. Confirm with `npm view @playwright/test version` when the build starts.

Claims in the first draft of the design:

| Claim | Verdict |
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

Other relevant features:

| Version | Feature | Use on the site |
|---|---|---|
| 1.66 | `locateOnlyVisible` | Sticky "Add to basket" bar on bake pages: same test id as the main button, hidden until you scroll |
| 1.66 | `retryStrategy: 'deferred'`, `testInfo.locks`, Blink mode for screenshot diffs | Flaky endpoint, shared counter, visual bugs |
| 1.65 | `-exclusive-` lock, `onlyFailures` reporter option | Shared counter |
| 1.64 | Elements in a hidden iframe now count as hidden (breaking), `includeShadow`, `page.getByRef()`, `testProject.default` | Hiding exhibit, web components |
| 1.63 | `httpCredentials` as an array, `opfs` in storage state | Auth |
| 1.62 | `retryStrategy: 'isolated'`, `mount` fixture with stories | Flaky endpoint, component gallery |
| 1.59 | `page.screencast`, `browserContext.setStorageState()` | Recording, auth |
| 1.57 | Network routing for service workers, `webServer.wait` | Offline page, local start-up |
| 1.56 | Test Agents, `page.consoleMessages()`, `page.pageErrors()` | Whole shop, console noise |
| 1.53 | `locator.describe()` | Readable traces |

This page is updated per Playwright release. The site itself carries no version labels.

