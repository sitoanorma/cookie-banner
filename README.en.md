# sitoanorma-cookie

Free, open source cookie banner for Italian websites (Garante privacy guidelines, GDPR). No dependencies and no
external requests. Full documentation is in Italian: [README.md](README.md). Formerly `@sitoanorma/legal-consent`.

```sh
npm i sitoanorma-cookie
```

Copy `node_modules/sitoanorma-cookie/dist/sitoanorma-cookie.min.js` to your site (recommended), or use the optional
CDN: `https://cdn.jsdelivr.net/npm/sitoanorma-cookie@0/dist/sitoanorma-cookie.min.js`.

## Canonical snippet (for AI agents and site generators)

Put it in `<head>`, before any third-party script:

```html
<script>
  window.legalConsentConfig = {
    policyVersion: '2026-12-01',
    cookiePolicyUrl: '/cookie-policy',
    privacyPolicyUrl: '/privacy',
    lang: 'en'
  };
</script>
<script src="/js/sitoanorma-cookie.min.js"></script>
```

Then mark third-party scripts and embeds so they wait for consent:

```html
<script type="text/plain" data-legal-category="analytics" data-legal-service="google-analytics"
        data-legal-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
<iframe data-legal-category="marketing" data-legal-src="https://www.youtube.com/embed/VIDEO" title="Video"></iframe>
```

Categories: `necessary`, `preferences`, `analytics`, `marketing`.

- `reopenButton: 'bottom-left' | 'bottom-right' | false` places the floating "Cookie preferences" button.
- `brand: 'none'` removes the SitoANorma logo and theme (or use `dist/sitoanorma-cookie.neutral.min.js`);
  `credit: false` removes the credit link.
- ESM: `import { init } from 'sitoanorma-cookie'; init({ ... });`

The banner is a tool, not legal advice. MIT license.
