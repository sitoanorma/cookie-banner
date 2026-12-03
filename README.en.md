<p align="center"><img src="https://raw.githubusercontent.com/SitoANorma/cookie-banner/main/.github/logo.svg" alt="SitoANorma" width="64" height="64"></p>

# @sitoanorma/cookie-banner

The free cookie banner by [SitoANorma](https://sitoanorma.it/?utm_source=github&utm_medium=readme&utm_campaign=cookie-banner): open source, with no dependencies and no external requests. Built for the Italian Garante privacy
guidelines and the GDPR. Italian and English texts included.

Italiano: [README.md](README.md)

## Install

```sh
npm i @sitoanorma/cookie-banner
```

```html
<script>
  window.legalConsentConfig = {
    lang: 'en',
    policyVersion: '2026-12-01',
    cookiePolicyUrl: '/cookie-policy',
    privacyPolicyUrl: '/privacy'
  };
</script>
<script src="/js/cookie-banner.min.js"></script>

<script type="text/plain" data-legal-category="analytics"
        data-legal-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
```

Blocked scripts and embeds run only after their category (`preferences`, `analytics`, `marketing`) is accepted.
The reopen button can sit `bottom-left` or `bottom-right` (`reopenButton`); `brand: 'none'` gives a neutral look.
All options are listed in the [Italian README](README.md#opzioni).

## License

MIT © [Magazzini UFO](https://magazziniufo.it)
