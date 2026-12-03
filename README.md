<p align="center">
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner">
    <img src="https://raw.githubusercontent.com/SitoANorma/cookie-banner/main/.github/logo.svg" alt="SitoANorma" width="72" height="72">
  </a>
</p>

<h1 align="center">@sitoanorma/cookie-banner</h1>

<p align="center">
  Il banner dei cookie gratuito di <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner"><strong>SitoANorma</strong></a>,
  per siti italiani a norma del Garante privacy e del GDPR.<br>
  Open source, senza dipendenze, senza richieste esterne.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sitoanorma/cookie-banner"><img src="https://img.shields.io/npm/v/@sitoanorma/cookie-banner?color=1a56db" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@sitoanorma/cookie-banner?color=1a56db" alt="Licenza MIT"></a>
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner"><img src="https://img.shields.io/badge/sitoanorma.it-controlla_il_tuo_sito-1a56db" alt="sitoanorma.it"></a>
</p>

- **Blocca script ed embed** di terze parti finché il visitatore non acconsente.
- **«Rifiuta» come «Accetta»**, X che rifiuta, nessuna casella già spuntata, scelta rinnovata dopo 6 mesi.
- **Un file solo**, circa 12 KB gzip con il CSS. Nessun CDN, font remoto o telemetria.
- **Accessibile** (WCAG 2.2 AA), tema chiaro e scuro, testi in italiano e in inglese.
- **Google Consent Mode v2** integrato.

English: [README.en.md](README.en.md)

## Installazione

```sh
npm i @sitoanorma/cookie-banner
```

Copia `dist/cookie-banner.min.js` tra i file statici del sito, oppure usa il CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/@sitoanorma/cookie-banner@0/dist/cookie-banner.min.js"></script>
```

## Uso

Nell'`<head>`, prima di ogni script di terze parti:

```html
<script>
  window.legalConsentConfig = {
    policyVersion: '2026-12-01',   // cambiala quando cambi la cookie policy
    cookiePolicyUrl: '/cookie-policy',
    privacyPolicyUrl: '/privacy',
    services: [
      { id: 'google-analytics', name: 'Google Analytics 4', category: 'analytics',
        provider: 'Google Ireland Ltd', policy: 'https://policies.google.com/privacy',
        cookies: [{ name: '_ga', duration: '2 anni' }] }
    ]
  };
</script>
<script src="/js/cookie-banner.min.js"></script>
```

Poi blocca gli script e gli embed di terze parti marcandoli con la loro categoria:

```html
<script type="text/plain" data-legal-category="analytics"
        data-legal-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>

<iframe data-legal-category="marketing" title="Video"
        data-legal-src="https://www.youtube.com/embed/VIDEO"></iframe>
```

Restano inerti finché la categoria non è accettata, poi partono da soli. Le categorie sono `preferences`, `analytics`
e `marketing`; i cookie tecnici (`necessary`) non chiedono consenso.

Con un bundler:

```js
import { init } from '@sitoanorma/cookie-banner';
init({ policyVersion: '2026-12-01', cookiePolicyUrl: '/cookie-policy' });
```

## Opzioni

| Opzione | Predefinito | |
| --- | --- | --- |
| `policyVersion` | | Versione della cookie policy: se cambia, il banner richiede di nuovo il consenso. |
| `cookiePolicyUrl` | | Link alla cookie policy. **Obbligatorio.** |
| `privacyPolicyUrl` | | Link all'informativa privacy. |
| `services` | `[]` | Servizi usati dal sito, mostrati nelle preferenze per categoria. |
| `reopenButton` | `'bottom-right'` | Pulsante «Preferenze cookie»: `'bottom-left'`, `'bottom-right'` o `false`. |
| `theme` | `'auto'` | `'auto'`, `'light'`, `'dark'`. |
| `lang` | `<html lang>` | `'it'` o `'en'`. |
| `texts` | | Testi personalizzati, anche uno solo: `{ accept: 'Accetto' }`. |
| `googleConsentMode` | `false` | `true` per inviare i segnali di Consent Mode v2. |
| `brand` | `'sitoanorma'` | `'none'` per un aspetto neutro, senza logo. |
| `credit` | `true` | `false` toglie il credito nelle preferenze. |
| `maxAgeMonths` | `6` | Mesi dopo cui la scelta va rinnovata. |
| `cookieDomain` | host | Es. `.esempio.it` per condividere la scelta tra sottodomini. |
| `record` | `'none'` | URL del tuo server o funzione per salvare la prova del consenso. |
| `onConsent` | | Funzione chiamata a ogni scelta. |

Se usi `reopenButton: false`, metti un link nel footer, perché il visitatore deve poter cambiare idea:

```html
<a href="#" data-legal-action="reopen">Preferenze cookie</a>
```

## Personalizzare

I colori sono variabili CSS:

```css
.lc { --lc-accent: #0b6e4f; --lc-accent-hover: #095c42; --lc-radius: 0; }
```

Disponibili: `--lc-bg`, `--lc-fg`, `--lc-muted`, `--lc-border`, `--lc-surface`, `--lc-accent`, `--lc-accent-hover`,
`--lc-accent-fg`, `--lc-link`, `--lc-focus`, `--lc-radius`, `--lc-btn-radius`, `--lc-shadow`, `--lc-font`, `--lc-z`.

## API

```js
legalConsent.get();                   // scelta attuale o null
legalConsent.has('analytics');        // true se consentita
legalConsent.set({ analytics: true });
legalConsent.open();                  // apre le preferenze
legalConsent.reset();                 // cancella la scelta

document.addEventListener('legal:consent', (e) => console.log(e.detail.categories));
```

## Note

Il banner è uno strumento, non una consulenza legale: la cookie policy e l'elenco dei servizi restano responsabilità
del sito. Per controllare un sito: [sitoanorma.it](https://sitoanorma.it).

Usa gli attributi aperti `data-legal-*`, gli stessi del plugin WordPress SitoANorma Cookie.

## Licenza

MIT © [Magazzini UFO](https://magazziniufo.it)
