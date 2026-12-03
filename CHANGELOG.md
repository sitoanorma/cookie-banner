# Changelog

Il formato segue [Keep a Changelog](https://keepachangelog.com/it/1.1.0/) e le versioni seguono il
[versionamento semantico](https://semver.org/lang/it/).

## [0.18.5] - 2026-12-03

### Modificato

- Il pacchetto npm si chiama `sitoanorma-cookie` (prima `@sitoanorma/legal-consent`), come il plugin WordPress.
- La build predefinita è quella SitoANorma: `dist/sitoanorma-cookie.min.js` (logo, tema, credito). La build neutra è
  `dist/sitoanorma-cookie.neutral.min.js`; poi `dist/sitoanorma-cookie.esm.js` (e `.esm.min.js`) e
  `dist/sitoanorma-cookie.css`. Export: `.`, `./min`, `./neutral`, `./css`; campi `unpkg` e `jsdelivr` sulla build
  predefinita.
- La build ESM usa `brand: 'sitoanorma'` se non indicato; `brand: 'none'` torna all'aspetto neutro.
- I messaggi in console iniziano con `[sitoanorma-cookie]`.
- README in italiano riscritto (avvio rapido con npm e jsDelivr, sezione per agenti AI, posizione del pulsante,
  `brand: 'none'`) e README.en.md breve in inglese.
- Il link del credito porta a `https://sitoanorma.it/?utm_source=banner&utm_medium=credit`.

### Aggiunto

- Tema SitoANorma e opzione `brand: 'sitoanorma'`: colori blu (chiaro e scuro), font IBM Plex Sans se installato, logo
  nel banner, nelle preferenze e sul pulsante di riapertura, credito «Banner di SitoANorma».
- Il pulsante di riapertura con il logo funziona anche con `reopenButton: 'bottom-left'` (test dedicato).
- Alias `window.sitoanormaCookieConfig` per `window.legalConsentConfig`. API globale (`LegalConsent`, `legalConsent`,
  `#legal-consent-config`) e attributi `data-legal-*` invariati.
- Opzione `record` per salvare la prova del consenso su un endpoint del proprio server o con una funzione.
- Demo `demo/sitoanorma.html`.

## [0.1.0] - 2026-11-28

Prima versione, implementazione di riferimento dello standard `data-legal` 0.1.

### Aggiunto

- Banner (primo livello), preferenze per categoria e pulsante flottante «Preferenze cookie», disegnati dalla
  configurazione oppure collegati al markup del sito (`render: 'never'`).
- Comandi `accept`, `reject`, `settings`, `save`, `close`, `reopen`; `accept` con `data-legal-category` accetta solo
  quelle categorie.
- Attivazione degli script `type="text/plain"` e degli embed `data-legal-src` dopo il consenso, nell'ordine del
  documento, con segnaposto accessibile per gli iframe e `MutationObserver` per gli elementi aggiunti dopo.
- Stato in `localStorage["legal-consent"]` e nel cookie `legal_consent`, scelta richiesta di nuovo quando cambia la
  versione della policy o dopo 6 mesi.
- API `window.legalConsent` (`get`, `set`, `has`, `open`, `reset`) ed evento `legal:consent`.
- Google Consent Mode v2 facoltativo (`default` e `update`).
- Dichiarazione dei servizi (`cookie-declaration`) generata dalla configurazione, dettagli dei servizi per categoria.
- Revoca: cancellazione dei cookie di prima parte dichiarati e ricaricamento della pagina.
- Tema chiaro e scuro con custom properties, WCAG 2.2 AA, testi in italiano e in inglese.
- Build IIFE minificata (`dist/legal-consent.min.js`), build ESM, CSS separato e tipi TypeScript.
- Test unitari (`node:test`) e test nel browser (playwright-core + Chrome di sistema, axe-core).
