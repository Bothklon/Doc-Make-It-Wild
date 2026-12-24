/**
 * Cloud save settings. Same Supabase project and player account as Nosy Landlord: Full House.
 * The key below is the publishable key, made to be public. Row level security protects the saves.
 * NEVER put an sb_secret_ key, a service_role key or a database password in this file.
 */
export const CLOUD_CONFIG = Object.freeze({
  enabled: true,
  url: 'https://pmnhkdflyivygleiqvxq.supabase.co',
  publishableKey: 'sb_publishable_QcqtioAg5jk9_xVClMu2mg_-M0E1HSL',
  gameId: 'doc-make-it-wild',
  maxSaveChars: 100000, // a 60,000 byte save is about 80,000 characters as a code
});
