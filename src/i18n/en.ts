import type { Texts } from '../types.ts';

export const en: Texts = {
  title: 'Cookies and third-party tools',
  description:
    'We use technical cookies that the site needs to work and, only with your consent, third-party cookies and tools for {purposes}. ' +
    'You can accept all, reject all or choose by category; closing with the X means rejecting. ' +
    'You can change your mind at any time from “Cookie preferences”. More information in the {cookiePolicy}.',
  cookiePolicyLink: 'cookie policy',
  privacyLink: 'Privacy notice',
  accept: 'Accept all',
  reject: 'Reject all',
  settings: 'Customise',
  save: 'Save choices',
  close: 'Close and reject all',
  prefsTitle: 'Cookie preferences',
  prefsDescription:
    'Choose which categories to allow. Necessary cookies are always on because the site needs them. ' +
    'The other categories stay off until you turn them on. You can change your mind at any time.',
  prefsClose: 'Close preferences',
  alwaysOn: 'Always on',
  reopen: 'Cookie preferences',
  services: 'Services and cookies',
  noServices: 'No service declared in this category.',
  provider: 'Provider',
  purpose: 'Purpose',
  country: 'Based in',
  transfer: 'Data transfer',
  cookieName: 'Cookie and storage',
  cookieType: 'Type',
  serviceCount: '{n} services',
  serviceCountOne: '1 service',
  cookieDuration: 'Duration',
  providerPolicy: 'Provider privacy policy',
  credit: 'Free banner by SitoANorma',
  creditBrand: 'Banner by SitoANorma',
  saved: 'Cookie choices saved.',
  selfName: 'Cookie choices (this site)',
  selfPurpose: 'Remembers your cookie choices, in the legal_consent cookie and in the browser local storage.',
  months: '{n} months',
  newWindow: '(opens in a new window)',
  placeholder: 'This {service} content is blocked: it uses “{category}” cookies, which you have not accepted.',
  placeholderLabel: 'Blocked content: {service}',
  placeholderAccept: 'Accept “{category}” and show the content',
  and: 'and',
  categories: {
    necessary: { label: 'Necessary', description: 'Needed for the site to work and to remember your cookie choices. No consent required.' },
    preferences: { label: 'Functionality', description: 'Remember preferences and enable extra features, such as third-party maps or chat.' },
    analytics: { label: 'Statistics', description: 'Measure in aggregate how the site is used, with third-party tools.' },
    marketing: { label: 'Marketing', description: 'Profile visits to show advertising or third-party content, such as embedded videos and ad pixels.' },
  },
  purposes: { necessary: '', preferences: 'extra features', analytics: 'statistics', marketing: 'marketing (embedded videos, ad pixels)' },
  storageTypes: { cookie: 'Cookie', localStorage: 'localStorage', sessionStorage: 'sessionStorage', indexedDB: 'IndexedDB' },
};
