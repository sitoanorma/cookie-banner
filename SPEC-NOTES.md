# Note sulla specifica `data-legal` 0.1

Lacune e ambiguità trovate scrivendo l'implementazione di riferimento. La specifica (`extra/standard/SPEC.md`) non è
stata modificata: per ogni punto c'è la scelta fatta qui e una proposta.

## Comandi e interfaccia

1. **Accettare una sola categoria.** Il segnaposto degli embed deve avere «il comando per accettare quella categoria»,
   ma tra le azioni non c'è un comando per farlo.
   *Qui*: `data-legal-action="accept"` con `data-legal-category="marketing"` accetta solo quella categoria (anche più
   categorie separate da spazi). *Proposta*: scriverlo nella tabella dei comandi.

2. **Chiudere le preferenze senza scegliere.** `close` equivale a `reject`, ma la X e il tasto Esc del pannello delle
   preferenze devono solo tornare indietro: dal banner, oppure alla scelta già fatta se il pannello è stato aperto con
   `reopen`. Usare lì `close` farebbe rifiutare per sbaglio.
   *Qui*: attributo interno `data-lc-dismiss`, senza `data-legal-action`. *Proposta*: un'azione `dismiss` (o `back`)
   che chiude il pannello senza cambiare la scelta, e precisare che `close` vale solo per il primo livello.

3. **Segnaposto fornito dal sito.** Il banner genera il segnaposto, ma un tema potrebbe volerne uno suo (immagine di
   anteprima, testo). *Proposta*: un elemento `data-legal-placeholder="<id servizio>"` vicino all'embed, che il banner
   mostra e nasconde invece di generarne uno.

4. **Interruttori diversi dalle caselle.** Le preferenze parlano solo di `<input type="checkbox">`. *Qui*: solo
   checkbox. *Proposta*: ammettere `role="switch"` con `aria-checked`, che gli strumenti leggono già.

5. **Categorie da mostrare.** Non è detto se le preferenze debbano elencare sempre tutte e quattro le categorie o solo
   quelle usate. *Qui*: quelle usate dai servizi dichiarati e dagli elementi marcati (`necessary` sempre), oppure
   quelle configurate.

## Blocco degli script

6. **Tipo vero dello script.** «Ricreando lo `<script>` con `type` vero» non dice quale: uno script `module` diventerebbe
   classico. *Qui*: `data-legal-type="module"` (se manca, nessun `type`). *Proposta*: aggiungere `data-legal-type`.

7. **Più categorie su un elemento.** Un embed può servire a due finalità. *Qui*: valori separati da spazi, servono
   tutte. *Proposta*: scriverlo.

8. **`src` su uno script `text/plain`.** Il browser non lo scarica, quindi funziona come `data-legal-src`. *Qui*:
   accettato, ma `data-legal-src` ha la precedenza. Un **iframe** con `src` invece carica subito: il banner lo segnala in
   console. *Proposta*: dirlo esplicitamente (iframe: mai `src`).

9. **Ordine di esecuzione.** Non è detto che gli script attivati debbano rispettare l'ordine del documento (gtag.js
   prima della configurazione). *Qui*: in ordine, e gli script esterni senza `async` vengono attesi.

10. **Elementi attivati.** Dopo l'attivazione non resta traccia nel DOM, e uno strumento non sa distinguere uno script
    attivato da uno mai marcato. *Qui*: `data-legal-activated` sugli elementi attivati, `data-legal-placeholder` sul
    segnaposto. *Proposta*: riservare questi due attributi.

11. **Revoca.** La specifica non dice cosa succede quando si toglie un consenso già dato: gli script eseguiti non si
    fermano. *Qui*: cancellazione dei cookie di prima parte dichiarati per le categorie negate (con `*` come jolly) e
    ricaricamento della pagina (disattivabile). *Proposta*: un paragrafo "Revoca".

## Stato e dichiarazione

12. **Codifica del cookie.** «Lo stesso contenuto JSON» nel cookie non è possibile alla lettera: virgolette e virgole
    non sono ammesse in un valore di cookie (RFC 6265). *Qui*: `encodeURIComponent(JSON)`. *Proposta*: specificarlo.

13. **Rinnovo dopo 6 mesi.** La specifica dà al cookie una durata di 6 mesi, ma non dice che la scelta scade dopo 6 mesi
    da `at` anche se `localStorage` la conserva. *Qui*: scade dopo 6 mesi (di calendario) da `at`, e vale il più recente
    tra `localStorage` e cookie se non coincidono.

14. **Versione della policy mancante.** Se il sito non indica `policy`, il valore è indefinito. *Qui*: si usa `updated`
    della `cookie-declaration`, altrimenti una stringa vuota con un avviso in console.

15. **Evento al caricamento.** `legal:consent` parte "a ogni scelta": uno script che vuole sapere la scelta già salvata
    deve chiamare `legalConsent.get()`, ma solo se il banner è già caricato. *Proposta*: un evento `legal:ready` (o
    `legal:consent` anche al caricamento con una scelta valida, con `detail.initial = true`), e un `legalConsent.has()`
    nell'API (qui già presente).

16. **Campi della dichiarazione.** L'esempio non ha `purpose` (finalità del servizio), che l'informativa e il pannello
    usano. Mancano anche lo storage non-cookie (`localStorage`, IndexedDB) e la semantica di `*` nei nomi dei cookie.
    *Qui*: `purpose` facoltativo sul servizio e sul singolo cookie, `*` = qualunque sequenza di caratteri.
    *Proposta*: `purpose` e un elenco `storage: [{ type: "localStorage", name: "…" }]`.

17. **Il cookie del banner.** `legal_consent` e `localStorage["legal-consent"]` sono tecnici ma non compaiono nella
    dichiarazione. *Qui*: il pannello li mostra fra i necessari, la `cookie-declaration` generata no. *Proposta*: dire
    se vanno dichiarati.

18. **Consent Mode.** La specifica cita `gtag('consent', …)` senza l'associazione categorie → segnali. *Qui*: `analytics`
    → `analytics_storage`; `marketing` → `ad_storage`, `ad_user_data`, `ad_personalization`; `preferences` →
    `functionality_storage`, `personalization_storage`; `security_storage` sempre `granted`. *Proposta*: scrivere la
    tabella, così banner diversi mandano gli stessi segnali.

## Strumenti

19. **Lo scanner legge ancora solo `data-sa-*`.** Con lo scanner di Legaltech (engine 0.4.6) la demo risulta conforme,
    ma il banner viene trovato con la ricerca generica (dialog con la parola "cookie"), i ruoli dei pulsanti dai testi
    noti, il comando per riaprire dal testo «Preferenze cookie» (`matchedBy: "text"`), e `standard` è `null`. La sezione
    "Compatibilità" della specifica prevede il contrario (vale `data-legal`). Inoltre il cookie `legal_consent` risulta
    di categoria `unknown`. Da sistemare nello scanner, non qui: `DETECT_BANNER`/`REOPEN`/`STANDARD` in
    `browser/inpage.ts` e il dizionario dei cookie interni.
