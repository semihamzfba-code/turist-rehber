// Site-owner settings. Placeholders stay as YER_TUTUCU until real values exist; the app then shows "not set yet"
// instead of a broken link. Never put secrets here (this file is public).
// App name: change it here, then run `npm run brand` (it rewrites every place that must carry the name:
// UI dictionaries, index.html, manifest, Capacitor/Android/iOS names and the store titles). `npm test` fails if one drifts.
export const BRAND = {
  name: 'Türkiye Cep Rehberi', // shown in the header, browser tab, install name and store titles (store limit: 30 characters)
  short: 'Cep Rehberi', // home-screen label when the full name does not fit (keep it short)
};

export const CONFIG = {
  whatsapp: 'YER_TUTUCU', // international number, digits only, e.g. 905xxxxxxxxx
  email: 'YER_TUTUCU', // public contact e-mail address
  controller: 'YER_TUTUCU', // name of the data controller / site owner
  premiumEnabled: false, // premium is a placeholder; no payment exists
};

export const isSet = (v) => typeof v === 'string' && v.trim() !== '' && !/YER_TUTUCU/i.test(v);
export const whatsappOk = (v) => /^\d{8,15}$/.test(v || '');
export const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
