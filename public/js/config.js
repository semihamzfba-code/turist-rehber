// Site-owner settings. Placeholders stay as YER_TUTUCU until real values exist; the app then shows "not set yet"
// instead of a broken link. Never put secrets here (this file is public).
export const APP_NAME = 'Türkiye Cep Rehberi'; // single source of the app name; run `npm run sync:name` after changing it
// Supabase: public values only (the publishable key is meant to be public; row level security protects the data).
export const SUPABASE_URL = 'https://ebwwfyjpfvmlavymrcha.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Vlkym56WV6BDjkomtKekmw_XP3w7WqI';
export const GOOGLE_LOGIN_ENABLED = false; // set to true only after Google sign-in is configured in Supabase (see supabase/README.md)
export const CONFIG = {
  whatsapp: 'YER_TUTUCU', // international number, digits only, e.g. 905xxxxxxxxx
  email: 'YER_TUTUCU', // public contact e-mail address
  controller: 'YER_TUTUCU', // name of the data controller / site owner
  premiumEnabled: false, // premium is a placeholder; no payment exists
};

export const isSet = (v) => typeof v === 'string' && v.trim() !== '' && !/YER_TUTUCU/i.test(v);
export const whatsappOk = (v) => /^\d{8,15}$/.test(v || '');
export const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
