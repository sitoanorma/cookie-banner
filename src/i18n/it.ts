import type { Texts } from '../types.ts';

// TODO(LEGAL-REVIEW): testi predefiniti del primo livello e delle categorie da far rivedere (Linee guida cookie del Garante,
// 10 giugno 2021: informativa breve con finalità, link all'informativa estesa, effetto della X).
export const it: Texts = {
  title: 'Cookie e strumenti di terze parti',
  description:
    'Usiamo cookie tecnici, necessari al funzionamento del sito, e, solo con il tuo consenso, cookie e strumenti di terze parti per {purposes}. ' +
    'Puoi accettare tutto, rifiutare tutto o scegliere per categoria; chiudere con la X equivale a rifiutare. ' +
    'Puoi cambiare idea quando vuoi da «Preferenze cookie». Maggiori informazioni nella {cookiePolicy}.',
  cookiePolicyLink: 'cookie policy',
  privacyLink: 'Informativa privacy',
  accept: 'Accetta tutto',
  reject: 'Rifiuta tutto',
  settings: 'Personalizza',
  save: 'Salva le scelte',
  close: 'Chiudi e rifiuta tutto',
  prefsTitle: 'Preferenze cookie',
  prefsDescription:
    'Scegli quali categorie consentire. I cookie necessari sono sempre attivi perché servono al funzionamento del sito. ' +
    'Le altre categorie restano spente finché non le attivi. Puoi cambiare idea quando vuoi.',
  prefsClose: 'Chiudi le preferenze',
  alwaysOn: 'Sempre attivi',
  reopen: 'Preferenze cookie',
  services: 'Servizi e cookie',
  noServices: 'Nessun servizio dichiarato in questa categoria.',
  provider: 'Fornitore',
  purpose: 'Finalità',
  country: 'Sede',
  transfer: 'Trasferimento dei dati',
  cookieName: 'Cookie e storage',
  cookieType: 'Tipo',
  serviceCount: '{n} servizi',
  serviceCountOne: '1 servizio',
  cookieDuration: 'Durata',
  providerPolicy: 'Informativa del fornitore',
  credit: 'Banner gratuito di SitoANorma',
  creditBrand: 'Banner di SitoANorma',
  saved: 'Scelte sui cookie salvate.',
  selfName: 'Scelte sui cookie (questo sito)',
  selfPurpose: 'Ricorda le tue scelte sui cookie, nel cookie legal_consent e nella memoria locale del browser.',
  months: '{n} mesi',
  newWindow: '(si apre in una nuova finestra)',
  placeholder: 'Questo contenuto di {service} è bloccato: usa cookie della categoria «{category}», che non hai accettato.',
  placeholderLabel: 'Contenuto bloccato: {service}',
  placeholderAccept: 'Accetta «{category}» e mostra il contenuto',
  and: 'e',
  categories: {
    necessary: {
      label: 'Necessari',
      description: 'Servono al funzionamento del sito e a ricordare le tue scelte sui cookie. Non richiedono consenso.',
    },
    preferences: {
      label: 'Funzionalità',
      description: 'Ricordano preferenze e attivano funzioni aggiuntive, come mappe o chat di terze parti.',
    },
    analytics: {
      label: 'Statistiche',
      description: 'Misurano in forma aggregata come viene usato il sito, con strumenti di terze parti.',
    },
    marketing: {
      label: 'Marketing',
      description: 'Profilano le visite per mostrare pubblicità o contenuti di terze parti, come video incorporati e pixel pubblicitari.',
    },
  },
  purposes: {
    necessary: '',
    preferences: 'funzionalità aggiuntive',
    analytics: 'statistiche',
    marketing: 'marketing (video incorporati, pixel pubblicitari)',
  },
  storageTypes: { cookie: 'Cookie', localStorage: 'localStorage', sessionStorage: 'sessionStorage', indexedDB: 'IndexedDB' },
};
