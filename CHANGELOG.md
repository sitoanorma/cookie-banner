# Changelog

Il formato segue [Keep a Changelog](https://keepachangelog.com/it/1.1.0/) e le versioni seguono il
[versionamento semantico](https://semver.org/lang/it/).

## [Non rilasciato]

### Aggiunto

- Build brandizzata `dist/legal-consent.sitoanorma.min.js` e opzione `brand: 'sitoanorma'`: tema blu SitoANorma
  (chiaro e scuro), font IBM Plex Sans se installato, logo nel banner, nelle preferenze e sul pulsante di riapertura
  (in basso a destra), credito «Banner di SitoANorma».
- Opzione `record` per salvare la prova del consenso su un endpoint del proprio server o con una funzione.
- Demo `demo/sitoanorma.html`.

### Modificato

- Il link del credito porta a `https://sitoanorma.it/?utm_source=banner&utm_medium=credit`.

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
