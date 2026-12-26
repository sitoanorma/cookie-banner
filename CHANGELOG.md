# Changelog

Il formato segue [Keep a Changelog](https://keepachangelog.com/it/1.1.0/) e le versioni seguono il
[versionamento semantico](https://semver.org/lang/it/).

## [0.24.0] - 2026-12-26

### Cambiato

- Testo del link in fondo alle preferenze: «SitoANorma.it» al posto di «SitoAnorma.it», con la grafia del marchio. Indirizzo, `rel` e `target` invariati.
- `maxAgeMonths` va da 1 a 12 mesi (prima fino a 1200): oltre i 12 vale 12, con un avviso in console. Sotto i 6 mesi un avviso in console, senza bloccare: le linee guida cookie del Garante (10/06/2021, parr. 6.2 e 7.1) chiedono di non riproporre il banner prima di 6 mesi, salvo cambi delle condizioni o cookie cancellati.

## [0.23.0] - 2026-12-24

### Licenza

- PolyForm Shield 1.0.0 al posto di FSL-1.1-MIT: codice visibile, uso libero anche nei siti dei clienti, vietati i prodotti concorrenti, nessun passaggio a MIT. Le versioni già pubblicate su npm restano MIT.

### Corretto

- Gli script riattivati che aspettano `load` o `DOMContentLoaded` (`window.onload`, `addEventListener`, jQuery) partono anche a pagina già caricata, una volta sola.
- Più schede aperte: la scelta fatta in una vale subito nelle altre, anche al ritorno con il tasto Indietro.
- Navigazioni che sostituiscono `<body>` (Turbo, Astro, htmx): banner, preferenze e pulsante tornano al loro posto, senza copie doppie.
- Pagine senza cookie né localStorage (iframe con `sandbox`): il banner si apre, prima lo script si fermava.
- Trusted Types: criterio `sitoanorma`, da ammettere nella CSP con `trusted-types sitoanorma`.
- Uno script bloccato che va in errore non ferma i successivi; il consenso si ricontrolla prima di ogni script in coda.
- Il segnaposto di un contenuto con una categoria sconosciuta apre le preferenze; prima accettava tutte le categorie.
- `policyVersion` numerica: il banner ricompariva a ogni caricamento. `maxAgeMonths` accetta anche una stringa.
- Una versione letta dalla dichiarazione nel corpo della pagina aggiorna anche Consent Mode.
- **Sicurezza**: `data-legal-src` con `javascript:`, `data:` o `blob:` resta bloccato, con un errore in console. Prima un iframe con `javascript:` eseguiva il codice dopo il consenso.
- Indirizzi `javascript:` rifiutati per policy e fornitori.
- `services[].storage[]` letto come `cookies[]` con `type`, anche per la revoca. `updated` si scrive solo se `policyVersion` è una data.
- La pagina della cookie policy o della privacy policy si può scorrere e leggere anche con il banner aperto.
- La revoca cancella anche le chiavi dichiarate di localStorage e sessionStorage, ricontrolla i cookie al caricamento successivo e non tocca quelli di un servizio ancora accettato.
- Consensi con data futura (oltre 24 ore) non validi.
- `data-legal-action` funziona dentro gli shadow DOM aperti.
- `reset()` senza ricarica emette `legal:ready`; `legalConsent.set()` funziona anche chiamato in `<head>`.

- Il testo del pulsante «Preferenze cookie» non scende sotto i 14 px nei siti dove `1rem` vale meno di 16 px, come il tema Luma di Magento.

## [0.23.0] - 2026-12-14

### Modifiche incompatibili

- **Logo SitoANorma fisso.** `brand: 'none'` non ha più effetto (avviso in console): il logo resta nell'intestazione di
  banner e preferenze e sul pulsante flottante, in tutte le build del pacchetto. Nei tipi `brand` è `@deprecated`.
- La build `cookie-banner.neutral.min.js` resta neutra nell'aspetto ma ora ha il logo, e il pulsante flottante passa
  in basso a destra. Per tenerlo a sinistra: `reopenButton: 'bottom-left'`.

Lo stile resta libero: `look: 'sitoanorma' | 'neutral'`, `theme`, variabili `--lc-*` e regole `.lc { }` del sito.

### Corretto

- `version` dell'API riportava ancora 0.21.0; l'intestazione dei file di `dist/` indicava MIT invece di FSL-1.1-MIT.

## [0.22.0] - 2026-12-06

### Licenza

- Licenza cambiata da MIT a FSL-1.1-MIT (source-available, diventa MIT dopo 2 anni). Le versioni già pubblicate su npm restano MIT.

### Aggiunto

- **Credito di nuovo nelle preferenze.** In fondo al pannello delle preferenze (mai nel banner di primo livello) c'è il
  link «SitoAnorma.it» verso `https://sitoanorma.it/?utm_source=banner&utm_medium=referral`, con
  `rel="nofollow noopener"` e `target="_blank"`: nofollow perché i link dei widget non devono passare valore SEO.
  Colore `--lc-muted`, sottolineato, area cliccabile di almeno 24 px, focus visibile come gli altri comandi.
- L'opzione `credit` torna attiva (predefinita `true`; `false` toglie il link) e non è più `@deprecated`. `creditUrl` e
  `creditUtm` restano ignorati: il link è fisso. La scritta «SitoANorma» nell'intestazione non cambia.

### Corretto

- Lo `<style>` iniettato dal banner è marcato `data-lc-style` invece di `data-legal-consent`, che lo standard riserva
  alle caselle di consenso dei moduli (gli strumenti lo scambiavano per una casella).

## [0.21.0] - 2026-12-03

### Modifiche incompatibili

- **Credito rimosso.** Il link «Banner di SitoANorma» / «Banner gratuito di SitoANorma» in fondo alle preferenze non
  esiste più: tolti markup, CSS (`.lc-credit`), testi (`credit`, `creditBrand`) e le opzioni `credit`, `creditUrl`,
  `creditUtm`. Se passate vengono ignorate senza errori (nei tipi sono `@deprecated`). Logo e nome SitoANorma
  nell'intestazione restano e dipendono da `brand`.
- **Scroll bloccato di default.** Finché il banner di primo livello attende la scelta la pagina non scorre (opzione
  `lockScroll`, predefinita `true`; `false` per disattivarlo). Il banner diventa modale: `aria-modal="true"`, Tab non
  esce dal banner, Esc non vale come scelta.
- **Pulsante di riapertura solo logo di default.** Senza scritta visibile (resta per i lettori di schermo e nel
  `title`); con `brand: 'none'` l'icona neutra. Per la scritta: `reopenButton: { label: true }`.

### Aggiunto

- Opzione `lockScroll`. Nessuno spostamento del layout: `scrollbar-gutter: stable` su `<html>` dove supportato,
  altrimenti `padding-right` pari alla scrollbar misurata; su iOS `body` fisso con `top` negativo e ritorno alla stessa
  posizione di scroll. Gli stili originali vengono ripristinati dopo la scelta.

### Modificato

- Aprendo «Personalizza» il banner di primo livello si nasconde subito (senza animazione di uscita sovrapposta); se le
  preferenze si chiudono senza scegliere (X o Esc) ricompare con il focus, e lo scroll resta bloccato fino alla scelta.
  Le preferenze aperte dal pulsante di riapertura dopo una scelta funzionano come prima.
- Look `'sitoanorma'`: lo stack dei font include anche `"IBM Plex Sans Variable"` (Fontsource) e
  `var(--font-plex)`, la variabile con cui sitoanorma.it carica IBM Plex Sans tramite i font di Astro. Nessun font
  scaricato.

## [0.20.0] - 2026-12-03

### Modifiche incompatibili

- **Cambia l'aspetto predefinito.** Senza opzioni il banner ha ora l'aspetto di sitoanorma.it (look `'sitoanorma'`):
  blu `#1a56db`, testo `#0b1f4d`, superfici `#f2f6fe`, IBM Plex Sans se il sito lo carica (nessun font scaricato),
  striscia blu sopra il banner, intestazione e piede delle preferenze su fondo azzurro, «Personalizza» con il bordo blu,
  varianti chiara e scura. Nella 0.19.0 il predefinito era l'aspetto neutro: per tenerlo, `look: 'neutral'`.
  La build `cookie-banner.neutral.min.js` resta neutra (`look: 'neutral'`, `brand: 'none'`).

### Aggiunto

- Opzione `look: 'sitoanorma' | 'neutral'`, indipendente da `theme` (chiaro/scuro) e da `brand` (logo, nome, credito).
  Il look neutro mette `data-lc-look="neutral"` sugli elementi `.lc`. Gli stili dei look sono dentro `:where()`: le
  variabili `--lc-*` e le regole `.lc { }` del sito vincono sempre.
- Variabili `--lc-title-weight`, `--lc-title-tracking`, `--lc-banner-top`, `--lc-banner-top-color`, `--lc-panel-bg`,
  `--lc-alt-border`, `--lc-alt-fg`.

## [0.19.0] - 2026-12-03

### Modifiche incompatibili

- **Il brand non impone più il tema.** `brand: 'sitoanorma'` decide solo logo, nome «SitoANorma» nell'intestazione e
  credito. Tolti dal brand la palette blu, il font IBM Plex Sans, la striscia blu sopra il banner, i pulsanti blu e gli
  sfondi delle preferenze: l'aspetto dipende da `theme` e dalle variabili `--lc-*`, uguale per ogni brand. Per un
  aspetto simile al precedente: `.lc { --lc-accent: #1a56db; --lc-accent-hover: #0b1f4d; --lc-fg: #0b1f4d; }`.
- **CSS in testa all'`<head>` e specificità bassa.** Lo `<style>` inserito va all'inizio dell'`<head>` (prima andava in
  fondo) e nessuna regola sull'elemento `.lc` supera la specificità di una classe: le regole del sito a parità di
  specificità ora vincono. Chi usava `.lc.lc` o `!important` può toglierli; chi contava sul CSS del banner per
  sovrascrivere regole del sito deve controllarle.
- **Markup dell'intestazione.** Banner e preferenze hanno
  `.lc-head > svg.lc-logo + .lc-head-text > (span.lc-brand-name + h2.lc-title)`; nelle preferenze `.lc-p-head`
  contiene `.lc-head` e la X. Il titolo non è più figlio diretto di `.lc-head`.
- **Categorie predefinite.** Senza `categories`, servizi o elementi `data-legal-category` il banner non propone più
  tutte le categorie: chiede solo quelle trovate e, se non ne trova, non compare (né il pulsante di riapertura).
- **Contatore delle preferenze.** Il sommario conta i servizi con il testo esplicito: «Servizi e cookie (2 servizi)».
  La colonna «Cookie» si chiama «Cookie e storage».
- **Uscita animata del banner.** Senza `prefers-reduced-motion: reduce`, dopo la scelta il banner resta visibile (inerte)
  per la durata dell'animazione (200 ms) e poi diventa `hidden`.
- Senza movimento ridotto il dialog delle preferenze parte da `opacity: 0` (animazione di apertura); un CSS del sito che lo
  mostra in altro modo deve tenerne conto.

### Aggiunto

- Intestazione a due righe con il brand: logo alto quanto le due righe, «SitoANorma» piccolo sopra il titolo; il nome
  del dialog resta solo il titolo. Opzione `brandName: false` per il solo logo. Variabili `--lc-brand-name-color`,
  `--lc-brand-name-size`.
- `reopenButton: { position, label: false }`: pulsante di riapertura solo logo (o icona), con il testo per i lettori di
  schermo e nel `title`; il logo riempie il pulsante. Variabile `--lc-reopen-size`.
- `reopenHidden: () => boolean`, rivalutata su scroll e resize, attributo `data-lc-hidden` e metodo
  `legalConsent.setReopenHidden(true | false | null)`.
- Animazioni con `--lc-duration` e `--lc-ease`, solo con `prefers-reduced-motion: no-preference`: entrata e uscita del
  banner, apertura e chiusura delle preferenze con lo sfondo in dissolvenza, pressione dei pulsanti, ingresso del
  pulsante di riapertura.
- `theme: 'class'` con `darkSelector` (predefinito `html.dark`): il tema segue la classe del sito, anche quando cambia
  senza ricaricare.
- Evento `legal:ready` (sempre, con la scelta valida o `null`) e opzione `emitOnLoad`.
- `consentDefaultSnippet(options)` nella build ESM; il banner non reinvia `consent default` se il `dataLayer` lo ha già.
- `creditUrl` e `creditUtm: false` per il link del credito.
- Campo `type` (`cookie`, `localStorage`, `sessionStorage`, `indexedDB`) per le voci di `cookies`, mostrato nella
  colonna «Tipo». La voce del banner stesso elenca il cookie `legal_consent` e la chiave `legal-consent` in localStorage.
- Opzione `debug` e avviso in console (su localhost o con `debug`) quando non c'è nessuna categoria da chiedere.
- Tipi per gli export `./css`, `./min` e `./neutral` (niente errore ts2882 con `import '@sitoanorma/cookie-banner/css'`).
- Demo `demo/combinazioni.html` (brand × tema × intestazione × pulsante) e `demo/combo.html`.
- Workflow GitHub: `ci.yml` (typecheck, build, test unitari e nel browser) e `publish.yml` (pubblicazione su npm con
  Trusted Publishing e provenance a ogni tag `v*`).

### Modificato

- README in italiano e in inglese riscritti e allineati: opzioni complete (anche `injectCss`, `nonce`, `categories`,
  `render`, `reloadOnRevoke`, `autoFocus`, `credit`), aspetto e temi, pulsante di riapertura, animazioni, API ed eventi,
  Consent Mode v2, esempi di integrazione per HTML statico, Astro, Next.js e GA4.

## [0.18.5] - 2026-12-03

### Modificato

- Il pacchetto npm si chiama `@sitoanorma/cookie-banner` (prima `@sitoanorma/legal-consent`), come il plugin WordPress.
- La build predefinita è quella SitoANorma: `dist/cookie-banner.min.js` (logo, tema, credito). La build neutra è
  `dist/cookie-banner.neutral.min.js`; poi `dist/cookie-banner.esm.js` (e `.esm.min.js`) e
  `dist/cookie-banner.css`. Export: `.`, `./min`, `./neutral`, `./css`; campi `unpkg` e `jsdelivr` sulla build
  predefinita.
- La build ESM usa `brand: 'sitoanorma'` se non indicato; `brand: 'none'` torna all'aspetto neutro.
- I messaggi in console iniziano con `[sitoanorma]`.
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
