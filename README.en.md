# @sitoanorma/cookie-banner

Free, open source cookie banner for Italian websites (Garante privacy guidelines, GDPR). No dependencies and no
external requests. Full documentation is in Italian: [README.md](README.md). Formerly `@sitoanorma/legal-consent`.

```sh
npm i @sitoanorma/cookie-banner
```

Copy `node_modules/@sitoanorma/cookie-banner/dist/cookie-banner.min.js` to your site (recommended), or use the optional
CDN: `https://cdn.jsdelivr.net/npm/@sitoanorma/cookie-banner@0/dist/cookie-banner.min.js`.

## Quick start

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
<script src="/js/cookie-banner.min.js"></script>
```

Then mark third-party scripts and embeds so they wait for consent:

```html
<script type="text/plain" data-legal-category="analytics" data-legal-service="google-analytics"
        data-legal-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
<iframe data-legal-category="marketing" data-legal-src="https://www.youtube.com/embed/VIDEO" title="Video"></iframe>
```

Categories: `necessary`, `preferences`, `analytics`, `marketing`.

- `reopenButton: 'bottom-left' | 'bottom-right' | false` places the floating "Cookie preferences" button.
- `brand: 'none'` removes the SitoANorma logo and theme (or use `dist/cookie-banner.neutral.min.js`);
  `credit: false` removes the credit link.
- ESM: `import { init } from '@sitoanorma/cookie-banner'; init({ ... });`

The banner is a tool, not legal advice. MIT license.
