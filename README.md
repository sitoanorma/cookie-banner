<p align="center">
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner">
    <img src="https://raw.githubusercontent.com/sitoanorma/cookie-banner/main/.github/logo.svg" alt="SitoANorma" width="72" height="72">
  </a>
</p>

<h1 align="center">@sitoanorma/cookie-banner</h1>

<p align="center">
  Il banner dei cookie gratuito di <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner"><strong>SitoANorma</strong></a>,
  per siti italiani a norma del Garante privacy e del GDPR.<br>
  Source-available, senza dipendenze, senza richieste esterne.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sitoanorma/cookie-banner"><img src="https://img.shields.io/npm/v/@sitoanorma/cookie-banner?color=1a56db" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licenza-PolyForm_Shield-1a56db" alt="Licenza PolyForm Shield 1.0.0"></a>
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=cookie-banner"><img src="https://img.shields.io/badge/sitoanorma.it-controlla_il_tuo_sito-1a56db" alt="sitoanorma.it"></a>
</p>

- **Blocca script ed embed** di terze parti finché il visitatore non acconsente.
- **«Rifiuta» come «Accetta»**, X che rifiuta, nessuna casella già spuntata, scelta rinnovata dopo 6 mesi.
- **Un file solo**, circa 13 KB gzip con il CSS. Nessun CDN, font remoto o telemetria.
- **Accessibile** (WCAG 2.2 AA), tema chiaro, scuro o legato alla classe del sito, testi in italiano e in inglese.
- **Google Consent Mode v2** integrato.

English: [README.en.md](README.en.md)

Segue lo standard aperto [`data-legal`](https://github.com/sitoanorma/data-legal), di cui è l'implementazione di riferimento.

## Installazione

```sh
npm i @sitoanorma/cookie-banner
```

Copia `dist/cookie-banner.min.js` tra i file statici del sito, oppure usa il CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/@sitoanorma/cookie-banner@0/dist/cookie-banner.min.js"></script>
```

| File | Contenuto |
| --- | --- |
| `dist/cookie-banner.min.js` | Parte da solo, con l'aspetto di sitoanorma.it. Export `./min`. |
| `dist/cookie-banner.neutral.min.js` | Parte da solo, con l'aspetto neutro (`look: 'neutral'`), da personalizzare. Export `./neutral`. |
| `dist/cookie-banner.esm.js` | Modulo ES: `import { init } from '@sitoanorma/cookie-banner'`. |
| `dist/cookie-banner.css` | Lo stesso CSS che il banner inserisce da solo. Export `./css`, con i tipi. |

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
        data-legal-src="https://www.youtube-nocookie.com/embed/VIDEO"></iframe>
```

Restano inerti finché la categoria non è accettata, poi partono da soli. Le categorie sono `preferences`, `analytics`
e `marketing`; i cookie tecnici (`necessary`) non chiedono consenso.

Il banner chiede il consenso solo per le categorie che servono: quelle di `categories`, oppure quelle usate da
`services` e dagli elementi con `data-legal-category`. Se non ne trova nessuna, il sito usa solo cookie tecnici: il
banner e il pulsante di riapertura non compaiono, `legalConsent.get()` resta `null` e su `localhost`, `127.0.0.1` e
`*.local` (o con `debug: true`) compare un avviso in console. Se il sito aggiunge contenuti marcati dopo il
caricamento (per esempio in una single page app), indica le categorie con `categories`.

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
| `services` | `[]` | Servizi usati dal sito, mostrati nelle preferenze per categoria (vedi sotto). |
| `categories` | trovate | Categorie da chiedere, es. `['analytics', 'marketing']`. Se manca: quelle di `services` e degli elementi `data-legal-category`. |
| `brandName` | `true` | `false` mostra solo il logo nell'intestazione, senza la riga «SitoANorma». |
| `look` | `'sitoanorma'` | Aspetto: `'sitoanorma'` (blu, superfici azzurre, IBM Plex Sans se il sito lo carica) o `'neutral'` (grigi, font di sistema). Nella build `neutral` è `'neutral'`. |
| `theme` | `'auto'` | `'auto'` (segue il sistema), `'light'`, `'dark'`, `'class'` (segue `darkSelector`). |
| `darkSelector` | `'html.dark'` | Con `theme: 'class'`, selettore del tema scuro, provato su `<html>` e `<body>`. |
| `reopenButton` | vedi sotto | `'bottom-left'`, `'bottom-right'`, `{ position, label: true }` (con la scritta) o `false`. Predefinito: solo logo. |
| `reopenHidden` | | Funzione: il pulsante di riapertura si nasconde quando restituisce `true`. |
| `lang` | `<html lang>` | `'it'` o `'en'`. |
| `texts` | | Testi personalizzati, anche uno solo: `{ accept: 'Accetto' }`. |
| `googleConsentMode` | `false` | `true` o `{ waitForUpdate, adsDataRedaction, urlPassthrough }` per i segnali di Consent Mode v2. |
| `maxAgeMonths` | `6` | Mesi dopo cui la scelta va rinnovata, da 1 a 12. Sotto i 6 mesi un avviso in console (linee guida cookie del Garante, 10/06/2021, parr. 6.2 e 7.1: il banner non si ripropone prima di 6 mesi, salvo cambi); oltre i 12 vale 12. |
| `cookieDomain` | host | Es. `.esempio.it` per condividere la scelta tra sottodomini. |
| `render` | `'auto'` | `'auto'` disegna banner e preferenze se la pagina non li ha; `'never'` usa solo il markup del sito. |
| `injectCss` | `true` | `false` non inserisce lo `<style>`: carichi tu `cookie-banner.css`. |
| `nonce` | quello dello script | Nonce CSP per lo `<style>` inserito. |
| `autoFocus` | `true` | Porta il focus sul banner quando compare. |
| `lockScroll` | `true` | Finché il banner attende la scelta la pagina non scorre, senza spostare il layout; il banner è modale (`aria-modal="true"`, Tab non esce, Esc non vale come scelta). `false` lo disattiva. |
| `credit` | `true` | Link «SitoAnorma.it» in fondo alle preferenze (mai nel banner di primo livello), con `rel="nofollow noopener"` e `target="_blank"`. `false` lo toglie. |
| `reloadOnRevoke` | `true` | Ricarica la pagina quando il visitatore revoca una categoria già concessa (gli script già partiti non si fermano altrimenti). |
| `record` | `'none'` | URL del tuo server (POST JSON) o funzione per salvare la prova del consenso. |
| `onConsent` | | Funzione chiamata a ogni scelta. |
| `emitOnLoad` | `false` | `true`: al caricamento, se c'è già una scelta valida, chiama anche `onConsent` ed emette `legal:consent`. |
| `debug` | `false` | Avvisi in console anche fuori da localhost. |

Ogni servizio di `services` ha `id`, `name`, `category` e, facoltativi, `provider`, `purpose`, `country`, `transfer`,
`policy` e `cookies`. Ogni voce di `cookies` ha `name`, `duration` e, facoltativo, `type`: `'cookie'` (predefinito),
`'localStorage'`, `'sessionStorage'` o `'indexedDB'`. Nelle preferenze la colonna si chiama «Cookie e storage» e, se
almeno una voce indica `type`, compare anche la colonna «Tipo». Il sommario di ogni categoria conta i servizi:
«Servizi e cookie (2 servizi)».

## Aspetto e temi

Lo stile è libero, il logo SitoANorma no: resta nell'intestazione e sul pulsante flottante con qualsiasi aspetto
(l'opzione `brand` non ha più effetto dalla 0.23.0). Due opzioni indipendenti:

| Opzione | Decide | Valori |
| --- | --- | --- |
| `look` | Palette, font, bordi, pulsanti | `'sitoanorma'` (predefinito), `'neutral'` |
| `theme` | Chiaro o scuro | `'auto'`, `'light'`, `'dark'`, `'class'` |

Il look `'sitoanorma'` riprende sitoanorma.it: blu `#1a56db`, testo `#0b1f4d`, superfici `#f2f6fe`, striscia blu sopra
il banner, intestazione e piede delle preferenze su fondo azzurro, «Personalizza» con il bordo blu. Il font è IBM Plex
Sans se il sito lo carica già (anche come `"IBM Plex Sans Variable"` di Fontsource o con la variabile `--font-plex`
dei font di Astro), altrimenti quello di sistema: il banner non scarica font. Il look `'neutral'` usa grigi,
un blu sobrio e il font di sistema. Entrambi hanno la variante chiara e scura e superano i controlli di contrasto
(axe-core). Il logo SitoANorma ha sempre il suo blu (`#1a56db`), in ogni look e tema.

Per uno stile tuo parti dal look neutro e cambia le variabili `--lc-*` (sotto):

```js
LegalConsent.init({ look: 'neutral' });
```

oppure la build `cookie-banner.neutral.min.js`, che è già `look: 'neutral'`. Il look neutro mette
`data-lc-look="neutral"` sugli elementi `.lc`; il look `'sitoanorma'` non mette attributi.

L'intestazione del banner e delle preferenze ha il logo, alto quanto due righe, e accanto
«SitoANorma» in piccolo sopra il titolo. Il nome del dialog per i lettori di schermo è solo il titolo.

```html
<div class="lc-head">
  <svg class="lc-logo">…</svg>
  <div class="lc-head-text">
    <span class="lc-brand-name">SitoANorma</span>
    <h2 class="lc-title">Cookie e strumenti di terze parti</h2>
  </div>
</div>
```

I colori sono variabili CSS. Una regola `.lc { }` del sito basta, senza `!important` né `.lc.lc`:

```css
.lc { --lc-accent: #0b6e4f; --lc-accent-hover: #095c42; --lc-radius: 0; --lc-font: inherit; }
```

Le variabili valgono per entrambi i look e vincono sempre sui loro valori. Disponibili: `--lc-bg`, `--lc-fg`, `--lc-muted`, `--lc-border`, `--lc-surface`, `--lc-accent`, `--lc-accent-hover`,
`--lc-accent-fg`, `--lc-link`, `--lc-focus`, `--lc-overlay`, `--lc-radius`, `--lc-btn-radius`, `--lc-shadow`,
`--lc-font`, `--lc-title-weight`, `--lc-title-tracking`, `--lc-banner-top`, `--lc-banner-top-color`,
`--lc-panel-bg`, `--lc-alt-border`, `--lc-alt-fg`, `--lc-z`, `--lc-duration`, `--lc-ease`, `--lc-brand-name-color`,
`--lc-brand-name-size`, `--lc-reopen-size`.

### Tema scuro

- `theme: 'auto'` segue `prefers-color-scheme`.
- `theme: 'class'` segue il sito: il banner è scuro quando `<html>` (o `<body>`) corrisponde a `darkSelector`
  (predefinito `html.dark`, come Tailwind con la variante a classe). Il cambio di classe viene seguito subito, senza
  ricaricare. Per un attributo: `darkSelector: '[data-theme="dark"]'`.
- Per colori scuri personalizzati: `.lc[data-lc-theme="dark"] { --lc-bg: #0f172a; }`.

### CSS, specificità e `@layer`

Lo `<style>` del banner va **all'inizio** dell'`<head>`, e nessuna sua regola sull'elemento `.lc` supera la
specificità di una classe: a parità di specificità vincono le regole del sito, che arrivano dopo. Il CSS non è in un
layer, così le regole di base dei framework (per esempio il preflight di Tailwind, che sta in `@layer base`) non
tolgono sfondi e bordi ai pulsanti.

Per caricare il CSS a parte, anche in un layer tuo:

```js
init({ injectCss: false, /* … */ });
```

```css
@import "@sitoanorma/cookie-banner/css" layer(cookie-banner);
/* Con Tailwind 4, dopo base e prima delle utility: */
@layer theme, base, cookie-banner, components, utilities;
```

Oppure `import '@sitoanorma/cookie-banner/css'` da JavaScript: l'export ha i suoi tipi, quindi `astro check` e
`tsc` non segnalano errori.

## Pulsante di riapertura

Dopo la scelta compare il pulsante «Preferenze cookie»: di predefinito è solo il logo, senza scritta visibile; la
scritta resta per i lettori di schermo e nel `title`. Posizione predefinita: `'bottom-right'`.

```js
reopenButton: 'bottom-left'                              // solo logo, a sinistra
reopenButton: { position: 'bottom-right', label: true }  // logo e scritta «Preferenze cookie»
reopenButton: false                                      // nessun pulsante
```

## Scroll bloccato e banner modale

Di predefinito (`lockScroll: true`), finché il banner di primo livello attende la scelta la pagina non scorre:
`overflow: hidden` su `<html>`, con `scrollbar-gutter: stable` dove il browser lo supporta (altrimenti un
`padding-right` pari alla larghezza della scrollbar), così la pagina non si sposta di un pixel. Su iOS il `body` resta
fermo nella posizione in cui era e lo scroll torna lì dopo la scelta. Il banner è modale: `aria-modal="true"`, Tab gira
tra i suoi comandi, Esc non fa nulla (non vale come scelta).

Aprendo «Personalizza» il banner si nasconde e restano le sole preferenze; se il visitatore le chiude senza scegliere
(X o Esc) il banner ricompare con il focus. Lo scroll torna libero solo dopo la scelta. Nelle pagine di `cookiePolicyUrl` e `privacyPolicyUrl` la pagina
resta scorrevole, così il testo si legge prima di scegliere. Con `lockScroll: false` la
pagina resta scorrevole e il banner non è modale.

Per nasconderlo in certe situazioni, per esempio sopra la hero su mobile:

```js
reopenHidden: () => window.scrollY < 400 && window.innerWidth < 768
```

La funzione viene rivalutata a ogni scroll e resize (al massimo ogni 150 ms). Quando il pulsante è nascosto ha
l'attributo `data-lc-hidden`. Da codice: `legalConsent.setReopenHidden(true)` lo nasconde, `false` lo mostra, `null`
torna alla funzione.

Con `reopenButton: false` metti un link nel footer, perché il visitatore deve poter cambiare idea:

```html
<a href="#" data-legal-action="reopen">Preferenze cookie</a>
```

### CSP, più schede, navigazioni senza ricarica

- **CSP con nonce**: lo `<style>` usa il nonce dello script o l'opzione `nonce`. Con `require-trusted-types-for 'script'`
  ammetti anche il criterio del banner: `trusted-types sitoanorma`.
- **Più schede**: una scelta fatta in una scheda vale subito anche nelle altre. Gli script già partiti in quelle schede si
  fermano al caricamento successivo.
- **Navigazioni che sostituiscono `<body>`** (Turbo, Astro, htmx): il banner rimette i propri elementi da solo.
- **Script che aspettano la pagina**: `window.onload = …`, `addEventListener('load' | 'DOMContentLoaded')` e
  `$(window).on('load')` funzionano anche se lo script parte dopo il consenso, a pagina già caricata. Ogni gestore gira una volta;
  quelli della pagina già scattati non girano di nuovo. Restano fuori i moduli ES e il codice che si registra da un timer o da
  una promessa: lì controlla `document.readyState`.
- **Shadow DOM**: gli elementi bloccati dentro uno shadow root restano bloccati anche dopo il consenso. Attivali tu ascoltando
  `legal:ready` e `legal:consent`. I pulsanti `data-legal-action` funzionano negli shadow root aperti.
- **Revoca**: si cancellano i cookie, il localStorage e il sessionStorage dichiarati nei servizi. Dichiarali con il nome
  o con un prefisso (`_ga*`): `*` da solo non cancella niente.

## Animazioni

Solo con `prefers-reduced-motion: no-preference`; altrimenti nessuna animazione né transizione.

- Banner: entra e esce con opacità e un piccolo spostamento verticale; durante l'uscita è inerte, poi diventa `hidden`.
- Preferenze: si aprono e si chiudono con opacità e scala, lo sfondo in dissolvenza (`@starting-style` e
  `transition-behavior: allow-discrete`; nei browser che non li supportano il dialog compare e si chiude senza effetto).
- Pulsanti: piccolo effetto di scala al clic; il pulsante di riapertura entra con un breve pop.

Si usano solo `opacity` e `transform` su elementi fissi: la pagina non si sposta. Durata e curva:
`--lc-duration` (200ms) e `--lc-ease`.

## API ed eventi

```js
legalConsent.get();                   // scelta valida attuale o null
legalConsent.has('analytics');        // true solo se c'è una scelta valida e la categoria è consentita
legalConsent.set({ analytics: true }); // salva una scelta (le categorie non indicate restano come sono)
legalConsent.open();                  // apre le preferenze
legalConsent.reset();                 // cancella la scelta e mostra di nuovo il banner
legalConsent.setReopenHidden(true);   // nasconde il pulsante di riapertura (null = automatico)
```

| Evento (su `document`) | Quando | `detail` |
| --- | --- | --- |
| `legal:ready` | Sempre, una volta, quando il banner è pronto. | La scelta valida, o `null` se non c'è. |
| `legal:consent` | A ogni scelta; al caricamento solo con `emitOnLoad: true`. | La scelta. |

```js
document.addEventListener('legal:ready', (e) => {
  if (e.detail?.categories.analytics) avviaStatistiche();
});
document.addEventListener('legal:consent', (e) => console.log(e.detail.categories));
```

`legal:ready` parte dopo gli script sincroni della pagina: un ascoltatore aggiunto subito dopo `init()` lo riceve.

## Google Consent Mode v2

Con `googleConsentMode: true` il banner invia `consent default` (tutto negato) e, a ogni scelta, `consent update`.
Il default deve arrivare prima di ogni tag Google: se il banner è caricato con `defer` o da un bundle, metti lo
snippet inline nell'`<head>`. Il banner vede il default nel `dataLayer` e non lo invia una seconda volta.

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

Lo stesso codice si ottiene dalla build ESM, utile per generarlo lato server:

```js
import { consentDefaultSnippet } from '@sitoanorma/cookie-banner';
const js = consentDefaultSnippet({ waitForUpdate: 500 }); // stringa JavaScript, da mettere in <script nonce="…">
```

Associazione delle categorie: `analytics` → `analytics_storage`; `marketing` → `ad_storage`, `ad_user_data`,
`ad_personalization`; `preferences` → `functionality_storage`, `personalization_storage`. Consent Mode non sostituisce
il blocco: lo script di Google va comunque marcato con `data-legal-category`.

## Esempi di integrazione

### HTML statico

```html
<head>
  <script>
    window.legalConsentConfig = {
      policyVersion: '2026-12-01',
      cookiePolicyUrl: '/cookie-policy.html',
      categories: ['analytics']
    };
  </script>
  <script src="/js/cookie-banner.min.js"></script>
  <script type="text/plain" data-legal-category="analytics"
          data-legal-src="https://plausible.io/js/script.js" data-domain="esempio.it"></script>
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
    policyVersion: '2026-12-01',
    cookiePolicyUrl: '/cookie-policy',
    theme: 'class',            // segue html.dark
    googleConsentMode: true,
    reopenButton: 'bottom-right',
  });
</script>
```

Metti il componente nel layout e lo snippet di Consent Mode (sezione sopra) in `<head>` con `is:inline`.

### Next.js (App Router)

```tsx
// app/cookie-banner.tsx
'use client';
import { useEffect } from 'react';
import { init } from '@sitoanorma/cookie-banner';

export function CookieBanner() {
  useEffect(() => {
    init({ policyVersion: '2026-12-01', cookiePolicyUrl: '/cookie-policy', categories: ['analytics'] });
  }, []);
  return null;
}
```

```tsx
// app/layout.tsx
import { CookieBanner } from './cookie-banner';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
```

`init()` va chiamato una volta sola: le chiamate successive restituiscono la stessa API.

### GA4 con Consent Mode v2

```html
<head>
  <!-- 1. default negato, subito -->
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied',
      security_storage: 'granted', wait_for_update: 500
    });
  </script>
  <!-- 2. il banner -->
  <script>
    window.legalConsentConfig = {
      policyVersion: '2026-12-01',
      cookiePolicyUrl: '/cookie-policy',
      googleConsentMode: true,
      services: [{ id: 'ga4', name: 'Google Analytics 4', category: 'analytics', provider: 'Google Ireland Ltd',
                   cookies: [{ name: '_ga', duration: '2 anni' }, { name: '_ga_*', duration: '2 anni' }] }]
    };
  </script>
  <script src="/js/cookie-banner.min.js"></script>
  <!-- 3. GA4, bloccato fino al consenso -->
  <script type="text/plain" data-legal-category="analytics"
          data-legal-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
  <script type="text/plain" data-legal-category="analytics">
    gtag('js', new Date());
    gtag('config', 'G-XXXX');
  </script>
</head>
```

## Nota legale

Il banner è uno strumento, non una consulenza legale: la cookie policy e l'elenco dei servizi restano responsabilità
del sito. Per controllare un sito: [sitoanorma.it](https://sitoanorma.it).

## Licenza

[PolyForm Shield 1.0.0](LICENSE) © [Magazzini UFO](https://magazziniufo.it): codice visibile, uso libero nei propri siti e in quelli dei clienti, anche per
lavoro. Non si può usare per realizzare un prodotto concorrente, nemmeno gratuito.
