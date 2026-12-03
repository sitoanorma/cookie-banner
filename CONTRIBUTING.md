# Contribuire

Grazie per l'interesse. Issue e pull request sono benvenute, in italiano o in inglese.

## Regole del progetto

Sono la ragione per cui il banner esiste, e una modifica che ne rompe una non viene accettata:

1. **Zero dipendenze di runtime.** Le dipendenze di sviluppo sono ammesse solo se servono a build o test.
2. **Nessuna richiesta esterna**: niente CDN, font remoti, telemetria, "ping" di attivazione o controlli di licenza.
3. **Niente prima della scelta**: nessun cookie, nessun `localStorage`, nessuno script di terze parti.
4. **Pari evidenza**: «Rifiuta» e «Accetta» hanno sempre lo stesso stile, la stessa dimensione e lo stesso livello. La X
   equivale a rifiutare e nessuna casella è già spuntata.
5. **Accessibilità WCAG 2.2 AA**: ogni modifica all'interfaccia passa axe-core e il test da tastiera, in tema chiaro e
   scuro.
6. **Peso**: `dist/sitoanorma-cookie.neutral.min.js` resta sotto i 15 KB gzip con il CSS (`npm run size`).
7. **Lo standard prima di tutto**: attributi e formato dello stato seguono la specifica `data-legal`. Se serve qualcosa
   che la specifica non prevede, descrivilo in `SPEC-NOTES.md` invece di inventare un attributo in silenzio.

Un dubbio legale si segna nel codice con `TODO(LEGAL-REVIEW)` e si aggiunge all'elenco del README.

## Come lavorare

```sh
npm install
npm test        # typecheck, build, test unitari e test nel browser
npm run demo    # http://127.0.0.1:8890/demo/
```

I test nel browser richiedono Chrome installato (oppure Edge con `LEGAL_CONSENT_CHANNEL=msedge`) e non usano la rete:
ogni richiesta esterna viene intercettata e servita con un tracker finto.

- Codice in TypeScript sotto `src/`, senza sintassi che richiede trasformazioni (`erasableSyntaxOnly`): i test unitari
  girano direttamente con Node.
- Testi visibili solo nei dizionari di `src/i18n/`. Una nuova lingua è un file come `it.ts`, con le stesse chiavi (c'è
  un test che lo controlla).
- `dist/` è nel repository, così il file si può usare senza fare la build: ricostruiscilo con `npm run build` prima del
  commit.
- Aggiorna `CHANGELOG.md` nella sezione della prossima versione.

## Segnalare un problema di sicurezza o di blocco

Se trovi un caso in cui un tracker parte prima del consenso o dopo il rifiuto, apri una issue con una pagina minima
che lo riproduce. Per le vulnerabilità di sicurezza scrivi invece in privato tramite [sitoanorma.it](https://sitoanorma.it).
