# Update Summary: Telegram Webhook Env Var Name Change

## Changes Made

1. **`api/telegram-webhook.js`**:
   - Updated comment: `*   SUPABASE_SERVICE_ROLE_KEY` → `*   SUPABASE_SERVICE_KEY`
   - Updated code: 
     ```javascript
     const key = process.env.SUPABASE_SERVICE_KEY;
     // ...
     throw new Error("Supabase env vars missing (SUPABASE_URL / SUPABASE_SERVICE_KEY)");
     ```

2. **`TELEGRAM_BOT_SETUP.md`**:
   - Updated environment variable table row:
     | `SUPABASE_SERVICE_KEY` | **Supabase Dashboard → Settings → API → `service_role` (secret)** — never expose this to the browser |

## Reason
The Vercel project already has an environment variable named `SUPABASE_SERVICE_KEY` (not `SUPABASE_SERVICE_ROLE_KEY`). The webhook function now uses the correct env var name that exists in Vercel.

## Files Verified
- ✅ `api/telegram-webhook.js` - uses `process.env.SUPABASE_SERVICE_KEY`
- ✅ `src/lib/supabaseClient.js` - browser client (unchanged, uses publishable key)
- ✅ `src/context/ContentContext.jsx` - reads/writes via browser client
- ✅ `vercel.json` - rewrites for `/api/*` intact
- ✅ Supabase `site_content` table - exists with RLS policies

## Next Steps for User
1. Ensure Vercel project has `SUPABASE_SERVICE_KEY` set (service_role key from Supabase)
2. Redeploy the Vercel project
3. Test the Telegram bot with a photo + caption `gang`

The webhook will now read the correct environment variable and function as expected.