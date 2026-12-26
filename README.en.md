<p align="center">
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner">
    <img src="https://raw.githubusercontent.com/sitoanorma/cookie-banner/main/.github/logo.svg" alt="SitoANorma" width="72" height="72">
  </a>
</p>

<h1 align="center">@sitoanorma/cookie-banner</h1>

<p align="center">
  The free cookie banner by <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner"><strong>SitoANorma</strong></a>,
  built for the Italian Garante privacy guidelines and the GDPR.<br>
  Source-available, no dependencies, no external requests.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sitoanorma/cookie-banner"><img src="https://img.shields.io/npm/v/@sitoanorma/cookie-banner?color=1a56db" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm_Shield-1a56db" alt="PolyForm Shield 1.0.0 license"></a>
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner"><img src="https://img.shields.io/badge/sitoanorma.it-check_your_site-1a56db" alt="sitoanorma.it"></a>
</p>

- **Blocks third-party scripts and embeds** until the visitor consents.
- **"Reject" equal to "Accept"**, an X that rejects, no pre-ticked boxes, choice renewed after 6 months.
- **One file**, about 13 KB gzipped including the CSS. No CDN, remote fonts or telemetry.
- **Accessible** (WCAG 2.2 AA), light, dark or site-class theme, Italian and English texts.
- **Google Consent Mode v2** built in.

Italiano: [README.md](README.md)

It follows the open [`data-legal`](https://github.com/sitoanorma/data-legal) standard and is its reference implementation.

## Install

```sh
npm i @sitoanorma/cookie-banner
```

Copy `dist/cookie-banner.min.js` to your static files, or use the CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/@sitoanorma/cookie-banner@0/dist/cookie-banner.min.js"></script>
```

| File | Contents |
| --- | --- |
| `dist/cookie-banner.min.js` | Starts on its own, with the sitoanorma.it look. Export `./min`. |
| `dist/cookie-banner.neutral.min.js` | Starts on its own, with the neutral look (`look: 'neutral'`), ready to customise. Export `./neutral`. |
| `dist/cookie-banner.esm.js` | ES module: `import { init } from '@sitoanorma/cookie-banner'`. |
| `dist/cookie-banner.css` | The same CSS the banner injects by itself. Export `./css`, with types. |

## Usage

In the `<head>`, before any third-party script:

```html
<script>
  window.legalConsentConfig = {
    lang: 'en',
    policyVersion: '2026-12-01',   // change it when the cookie policy changes
    cookiePolicyUrl: '/cookie-policy',
    privacyPolicyUrl: '/privacy',
    services: [
      { id: 'google-analytics', name: 'Google Analytics 4', category: 'analytics',
        provider: 'Google Ireland Ltd', policy: 'https://policies.google.com/privacy',
        cookies: [{ name: '_ga', duration: '2 years' }] }
    ]
  };
</script>
<script src="/js/cookie-banner.min.js"></script>
```

Then block third-party scripts and embeds by marking them with their category:

```html
<script type="text/plain" data-legal-category="analytics"
        data-legal-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>

<iframe data-legal-category="marketing" title="Video"
        data-legal-src="https://www.youtube-nocookie.com/embed/VIDEO"></iframe>
```

They stay inert until the category is accepted, then they run by themselves. The categories are `preferences`,
`analytics` and `marketing`; technical cookies (`necessary`) need no consent.

The banner asks only for the categories that are needed: those in `categories`, or those used by `services` and by the
elements with `data-legal-category`. If it finds none, the site uses technical cookies only: the banner and the reopen
button do not appear, `legalConsent.get()` stays `null`, and on `localhost`, `127.0.0.1` and `*.local` (or with
`debug: true`) a warning is logged to the console. If the site adds marked content after loading (in a single page
app, for example), list the categories in `categories`.

With a bundler:

```js
import { init } from '@sitoanorma/cookie-banner';
init({ lang: 'en', policyVersion: '2026-12-01', cookiePolicyUrl: '/cookie-policy' });
```

## Options

| Option | Default | |
| --- | --- | --- |
| `policyVersion` | | Cookie policy version: when it changes, consent is asked again. |
| `cookiePolicyUrl` | | Link to the cookie policy. **Required.** |
| `privacyPolicyUrl` | | Link to the privacy policy. |
| `services` | `[]` | Services used by the site, listed by category in the preferences (see below). |
| `categories` | found | Categories to ask for, e.g. `['analytics', 'marketing']`. If missing: those of `services` and of the `data-legal-category` elements. |
| `brandName` | `true` | `false` shows only the logo in the header, without the "SitoANorma" line. |
| `look` | `'sitoanorma'` | Look: `'sitoanorma'` (blue, light blue surfaces, IBM Plex Sans if the site loads it) or `'neutral'` (greys, system font). `'neutral'` in the `neutral` build. |
| `theme` | `'auto'` | `'auto'` (follows the system), `'light'`, `'dark'`, `'class'` (follows `darkSelector`). |
| `darkSelector` | `'html.dark'` | With `theme: 'class'`, the dark-theme selector, matched on `<html>` and `<body>`. |
| `reopenButton` | see below | `'bottom-left'`, `'bottom-right'`, `{ position, label: true }` (with the label) or `false`. Default: logo or icon only. |
| `reopenHidden` | | Function: the reopen button hides while it returns `true`. |
| `lang` | `<html lang>` | `'it'` or `'en'`. |
| `texts` | | Custom texts, even a single one: `{ accept: 'OK' }`. |
| `googleConsentMode` | `false` | `true` or `{ waitForUpdate, adsDataRedaction, urlPassthrough }` for Consent Mode v2 signals. |
| `maxAgeMonths` | `6` | Months after which the choice must be renewed, from 1 to 12. Below 6 a console warning (Italian Garante cookie guidelines, 10/06/2021, §§ 6.2 and 7.1: the banner is not shown again before 6 months, unless something changes); above 12 it becomes 12. |
| `cookieDomain` | host | E.g. `.example.com` to share the choice across subdomains. |
| `render` | `'auto'` | `'auto'` draws the banner and preferences if the page lacks them; `'never'` uses only the site's markup. |
| `injectCss` | `true` | `false` injects no `<style>`: load `cookie-banner.css` yourself. |
| `nonce` | the script's | CSP nonce for the injected `<style>`. |
| `autoFocus` | `true` | Moves focus to the banner when it appears. |
| `lockScroll` | `true` | While the banner waits for a choice the page does not scroll, with no layout shift; the banner is modal (`aria-modal="true"`, Tab stays inside, Esc is not a choice). `false` turns it off. |
| `credit` | `true` | "SitoAnorma.it" link at the bottom of the preferences (never in the first-layer banner), with `rel="nofollow noopener"` and `target="_blank"`. `false` removes it. |
| `reloadOnRevoke` | `true` | Reloads the page when the visitor revokes a category already granted (scripts already running cannot be stopped otherwise). |
| `record` | `'none'` | URL on your server (JSON POST) or function to store the proof of consent. |
| `onConsent` | | Function called on every choice. |
| `emitOnLoad` | `false` | `true`: on load, if a valid choice already exists, also calls `onConsent` and emits `legal:consent`. |
| `debug` | `false` | Console warnings outside localhost too. |

Each entry of `services` has `id`, `name`, `category` and, optionally, `provider`, `purpose`, `country`, `transfer`,
`policy` and `cookies`. Each item of `cookies` has `name`, `duration` and, optionally, `type`: `'cookie'` (default),
`'localStorage'`, `'sessionStorage'` or `'indexedDB'`. In the preferences the column is called "Cookie and storage"
and, if at least one item sets `type`, a "Type" column appears too. The summary of each category counts the services:
"Services and cookies (2 services)".

## Look and themes

The style is yours to change, the SitoANorma logo is not: it stays in the header and on the floating button with any look
(the `brand` option has no effect since 0.23.0). Two independent options:

| Option | Decides | Values |
| --- | --- | --- |
| `look` | Palette, font, borders, buttons | `'sitoanorma'` (default), `'neutral'` |
| `theme` | Light or dark | `'auto'`, `'light'`, `'dark'`, `'class'` |

The `'sitoanorma'` look follows sitoanorma.it: blue `#1a56db`, text `#0b1f4d`, surfaces `#f2f6fe`, a blue strip above
the banner, light blue header and footer in the preferences, "Customise" with a blue border. The font is IBM Plex Sans
if the site already loads it (also as Fontsource's `"IBM Plex Sans Variable"` or through the Astro fonts variable
`--font-plex`), otherwise the system font: the banner downloads no fonts. The `'neutral'` look uses
greys, a plain blue and the system font. Both have light and dark variants and pass the contrast checks (axe-core). The
SitoANorma logo always keeps its blue (`#1a56db`), in every look and theme.

For your own style, start from the neutral look and change the `--lc-*` variables (below):

```js
LegalConsent.init({ look: 'neutral' });
```

or the `cookie-banner.neutral.min.js` build, which is already `look: 'neutral'`. The neutral look
sets `data-lc-look="neutral"` on the `.lc` elements; the `'sitoanorma'` look sets no attribute.

The header of the banner and of the preferences shows the logo, two lines tall, and next to
it a small "SitoANorma" line above the title. The dialog's accessible name is the title only.

```html
<div class="lc-head">
  <svg class="lc-logo">…</svg>
  <div class="lc-head-text">
    <span class="lc-brand-name">SitoANorma</span>
    <h2 class="lc-title">Cookies and third-party tools</h2>
  </div>
</div>
```

Colours are CSS variables. A plain `.lc { }` rule on your site is enough, with no `!important` or `.lc.lc`:

```css
.lc { --lc-accent: #0b6e4f; --lc-accent-hover: #095c42; --lc-radius: 0; --lc-font: inherit; }
```

Variables apply to both looks and always win over their values. Available: `--lc-bg`, `--lc-fg`, `--lc-muted`, `--lc-border`, `--lc-surface`, `--lc-accent`, `--lc-accent-hover`,
`--lc-accent-fg`, `--lc-link`, `--lc-focus`, `--lc-overlay`, `--lc-radius`, `--lc-btn-radius`, `--lc-shadow`,
`--lc-font`, `--lc-title-weight`, `--lc-title-tracking`, `--lc-banner-top`, `--lc-banner-top-color`,
`--lc-panel-bg`, `--lc-alt-border`, `--lc-alt-fg`, `--lc-z`, `--lc-duration`, `--lc-ease`, `--lc-brand-name-color`,
`--lc-brand-name-size`, `--lc-reopen-size`.

### Dark theme

- `theme: 'auto'` follows `prefers-color-scheme`.
- `theme: 'class'` follows the site: the banner is dark when `<html>` (or `<body>`) matches `darkSelector` (default
  `html.dark`, like Tailwind's class variant). Class changes are picked up immediately, without reloading. For an
  attribute: `darkSelector: '[data-theme="dark"]'`.
- For custom dark colours: `.lc[data-lc-theme="dark"] { --lc-bg: #0f172a; }`.

### CSS, specificity and `@layer`

The banner's `<style>` goes at the **start** of the `<head>`, and none of its rules on the `.lc` element is more
specific than one class: at equal specificity your site's rules win, because they come later. The CSS is not in a
layer, so framework base rules (such as Tailwind's preflight, which lives in `@layer base`) do not strip the
buttons' backgrounds and borders.

To load the CSS yourself, in a layer of your own too:

```js
init({ injectCss: false, /* … */ });
```

```css
@import "@sitoanorma/cookie-banner/css" layer(cookie-banner);
/* With Tailwind 4, after base and before utilities: */
@layer theme, base, cookie-banner, components, utilities;
```

Or `import '@sitoanorma/cookie-banner/css'` from JavaScript: the export ships its own types, so `astro check` and
`tsc` report no errors.

## Reopen button

After the choice, the "Cookie preferences" button appears: by default it is the logo only, with no visible label;
the label stays for screen readers and in the `title`. Default position: `'bottom-right'`.

```js
reopenButton: 'bottom-left'                              // logo only, on the left
reopenButton: { position: 'bottom-right', label: true }  // logo and "Cookie preferences" label
reopenButton: false                                      // no button
```

## Scroll lock and modal banner

By default (`lockScroll: true`), while the first-layer banner waits for a choice the page does not scroll:
`overflow: hidden` on `<html>`, with `scrollbar-gutter: stable` where supported (otherwise a `padding-right` equal to
the scrollbar width), so the page does not move by a single pixel. On iOS the `body` is held where it was and the
scroll position comes back after the choice. The banner is modal: `aria-modal="true"`, Tab cycles through its
controls, Esc does nothing (it is not a choice).

Opening "Customise" hides the banner and leaves only the preferences; if the visitor closes them without choosing
(X or Esc) the banner comes back with focus. Scrolling is released only after the choice. On the `cookiePolicyUrl` and `privacyPolicyUrl` pages
the page still scrolls, so the text can be read before choosing. With `lockScroll: false`
the page keeps scrolling and the banner is not modal.

To hide it in some situations, for example over the hero on mobile:

```js
reopenHidden: () => window.scrollY < 400 && window.innerWidth < 768
```

The function is re-evaluated on every scroll and resize (at most every 150 ms). While hidden, the button has the
`data-lc-hidden` attribute. From code: `legalConsent.setReopenHidden(true)` hides it, `false` shows it, `null` goes
back to the function.

With `reopenButton: false`, put a link in the footer, because visitors must be able to change their mind:

```html
<a href="#" data-legal-action="reopen">Cookie preferences</a>
```

### CSP, multiple tabs, navigation without reload

- **CSP with nonce**: the `<style>` uses the script's nonce or the `nonce` option. With `require-trusted-types-for 'script'`
  also allow the banner's policy: `trusted-types sitoanorma`.
- **Multiple tabs**: a choice made in one tab applies to the others at once. Scripts already running in those tabs stop
  at the next load.
- **Navigation that replaces `<body>`** (Turbo, Astro, htmx): the banner puts its own elements back.
- **Scripts that wait for the page**: `window.onload = …`, `addEventListener('load' | 'DOMContentLoaded')` and
  `$(window).on('load')` work even if the script starts after consent, when the page has already loaded. Each handler runs
  once; page handlers that have already fired do not run again. ES modules and code that registers from a timer or a promise are
  not covered: check `document.readyState` there.
- **Shadow DOM**: blocked elements inside a shadow root stay blocked after consent. Activate them yourself by listening to
  `legal:ready` and `legal:consent`. `data-legal-action` buttons work in open shadow roots.
- **Withdrawal**: cookies, localStorage and sessionStorage declared in the services are deleted. Declare them by name or
  prefix (`_ga*`): a lone `*` deletes nothing.

## Animations

Only with `prefers-reduced-motion: no-preference`; otherwise no animation or transition at all.

- Banner: enters and leaves with opacity and a small vertical shift; while leaving it is inert, then it becomes `hidden`.
- Preferences: open and close with opacity and scale, the backdrop fades (`@starting-style` and
  `transition-behavior: allow-discrete`; in browsers without them the dialog simply appears and closes).
- Buttons: a small scale effect on click; the reopen button enters with a short pop.

Only `opacity` and `transform` on fixed elements are used: the page never shifts. Duration and easing:
`--lc-duration` (200ms) and `--lc-ease`.

## API and events

```js
legalConsent.get();                   // current valid choice or null
legalConsent.has('analytics');        // true only if there is a valid choice and the category is allowed
legalConsent.set({ analytics: true }); // saves a choice (categories not listed keep their value)
legalConsent.open();                  // opens the preferences
legalConsent.reset();                 // clears the choice and shows the banner again
legalConsent.setReopenHidden(true);   // hides the reopen button (null = automatic)
```

| Event (on `document`) | When | `detail` |
| --- | --- | --- |
| `legal:ready` | Always, once, when the banner is ready. | The valid choice, or `null` if there is none. |
| `legal:consent` | On every choice; on load only with `emitOnLoad: true`. | The choice. |

```js
document.addEventListener('legal:ready', (e) => {
  if (e.detail?.categories.analytics) startAnalytics();
});
document.addEventListener('legal:consent', (e) => console.log(e.detail.categories));
```

`legal:ready` fires after the page's synchronous scripts: a listener added right after `init()` receives it.

## Google Consent Mode v2

With `googleConsentMode: true` the banner sends `consent default` (all denied) and, on every choice, `consent update`.
The default must come before any Google tag: if the banner loads with `defer` or from a bundle, put the snippet inline
in the `<head>`. The banner sees the default in the `dataLayer` and does not send it a second time.

```html
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied',
    security_storage: 'granted', wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
</script>
```

The ESM build returns the same code, useful to generate it on the server:

```js
import { consentDefaultSnippet } from '@sitoanorma/cookie-banner';
const js = consentDefaultSnippet({ waitForUpdate: 500 }); // JavaScript string, to put in <script nonce="…">
```

Category mapping: `analytics` → `analytics_storage`; `marketing` → `ad_storage`, `ad_user_data`,
`ad_personalization`; `preferences` → `functionality_storage`, `personalization_storage`. Consent Mode does not replace
blocking: the Google script must still be marked with `data-legal-category`.

## Integration examples

### Static HTML

```html
<head>
  <script>
    window.legalConsentConfig = {
      lang: 'en',
      policyVersion: '2026-12-01',
      cookiePolicyUrl: '/cookie-policy.html',
      categories: ['analytics']
    };
  </script>
  <script src="/js/cookie-banner.min.js"></script>
  <script type="text/plain" data-legal-category="analytics"
          data-legal-src="https://plausible.io/js/script.js" data-domain="example.com"></script>
</head>
```

### Astro

```astro
---
// src/components/CookieBanner.astro
import '@sitoanorma/cookie-banner/css';
---
<script>
  import { init } from '@sitoanorma/cookie-banner';
  init({
    injectCss: false,
    lang: 'en',
    policyVersion: '2026-12-01',
    cookiePolicyUrl: '/cookie-policy',
    theme: 'class',            // follows html.dark
    googleConsentMode: true,
    reopenButton: 'bottom-right',
  });
</script>
```

Put the component in your layout and the Consent Mode snippet (section above) in the `<head>` with `is:inline`.

### Next.js (App Router)

```tsx
// app/cookie-banner.tsx
'use client';
import { useEffect } from 'react';
import { init } from '@sitoanorma/cookie-banner';

export function CookieBanner() {
  useEffect(() => {
    init({ lang: 'en', policyVersion: '2026-12-01', cookiePolicyUrl: '/cookie-policy', categories: ['analytics'] });
  }, []);
  return null;
}
```

```tsx
// app/layout.tsx
import { CookieBanner } from './cookie-banner';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
```

Call `init()` once: later calls return the same API.

### GA4 with Consent Mode v2

```html
<head>
  <!-- 1. denied default, right away -->
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied',
      security_storage: 'granted', wait_for_update: 500
    });
  </script>
  <!-- 2. the banner -->
  <script>
    window.legalConsentConfig = {
      lang: 'en',
      policyVersion: '2026-12-01',
      cookiePolicyUrl: '/cookie-policy',
      googleConsentMode: true,
      services: [{ id: 'ga4', name: 'Google Analytics 4', category: 'analytics', provider: 'Google Ireland Ltd',
                   cookies: [{ name: '_ga', duration: '2 years' }, { name: '_ga_*', duration: '2 years' }] }]
    };
  </script>
  <script src="/js/cookie-banner.min.js"></script>
  <!-- 3. GA4, blocked until consent -->
  <script type="text/plain" data-legal-category="analytics"
          data-legal-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
  <script type="text/plain" data-legal-category="analytics">
    gtag('js', new Date());
    gtag('config', 'G-XXXX');
  </script>
</head>
```

## Legal note

The banner is a tool, not legal advice: the cookie policy and the list of services remain the site's responsibility.
To check a site: [sitoanorma.it](https://sitoanorma.it).

## License

[PolyForm Shield 1.0.0](LICENSE) © [Magazzini UFO](https://magazziniufo.it): source available, free to use on your own sites and on your clients' sites, including
paid work. You may not use it to build a competing product, not even a free one.
