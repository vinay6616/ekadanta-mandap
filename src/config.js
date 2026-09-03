// ⚠️ IMPORTANT: Change this password before you deploy the site.
// This is a simple client-side gate meant to keep casual visitors out of
// the editing screens. It is NOT bank-grade security (anyone who reads
// the site's JS bundle can find this string), but it stops normal
// visitors and search engines from ever finding or using the edit tools.
// If you want real per-admin accounts / server-side security later,
// swap AuthContext.jsx for a real auth provider (e.g. Supabase Auth,
// Firebase Auth, Clerk) - the rest of the app won't need to change.
export const ADMIN_PASSWORD = "changeme123";

// Key used in localStorage to remember the logged-in session on this device.
export const AUTH_STORAGE_KEY = "sb_admin_session";

// Key used in localStorage to store all editable site content.
export const CONTENT_STORAGE_KEY = "sb_site_content_v1";
