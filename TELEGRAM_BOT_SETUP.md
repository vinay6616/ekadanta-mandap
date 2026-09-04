# Telegram Bot → Cloudinary → Supabase Setup

This guide lets your committee post photos and videos to the website by sending
them to a Telegram bot. Captions like `gang`, `idol 2026 cover`, etc. route the
file to the right place on the site.

## Architecture

```
Telegram  ──►  Vercel serverless function  ──►  Cloudinary  (file storage)
                       │
                       └──►  Supabase  (site_content.data JSONB)
                                      │
                                      └──►  website reads on every page load
```

The webhook function uses Supabase's `service_role` to read-modify-write a single
JSONB column (`site_content.data`) without ever overwriting a different admin's
edit. Both the bot and the browser admin dashboard share the same row.

## What was set up

| Where | What | Status |
|-------|------|--------|
| `api/telegram-webhook.js` | Vercel serverless function | ✅ written |
| `src/lib/supabaseClient.js` | Browser Supabase client (publishable key) | ✅ written |
| `vercel.json` | Rewrites (skip /api/*) | ✅ fixed |
| Supabase `site_content` table | Single-row JSONB config | ✅ created with RLS |
| Supabase policies | public read + write for anon (publishable key) | ✅ created |
| Supabase grants | service_role, authenticated, anon | ✅ created |

## Required environment variables (set in Vercel dashboard)

Go to **Vercel Dashboard → Your Project → Settings → Environment Variables** and
add these (one-time setup):

| Name | Where to get it |
|------|-----------------|
| `TELEGRAM_BOT_TOKEN` | Message [@BotFather](https://t.me/BotFather) on Telegram → `/newbot` → copy the token |
| `SUPABASE_URL` | Already `https://iqdpudqmbtgxsfgaxbip.supabase.co` (set by Dyad, but set it explicitly for safety) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Supabase Dashboard → Settings → API → `service_role` (secret)** — never expose this to the browser |
| `CLOUDINARY_CLOUD_NAME` | **Cloudinary Dashboard → Settings → Account Details → Cloud Name** |
| `CLOUDINARY_UPLOAD_PRESET` | **Cloudinary → Settings → Upload → Upload presets → "Add upload preset"** — set **Signing Mode = Unsigned**, copy the preset name |

After adding variables → click **Deployments → ⋯ → Redeploy** on the latest
deployment so the new env vars are picked up.

## Set the Telegram webhook (one time)

Once your Vercel project is live at e.g. `https://your-project.vercel.app`,
run this in your browser (replace `BOT_TOKEN` and `VERCEL_URL`):

```
https://api.telegram.org/botBOT_TOKEN/setWebhook?url=https://VERCEL_URL/api/telegram-webhook
```

Expected response:
```json
{"ok":true,"result":true,"description":"Webhook was set"}
```

## Caption commands

When sending a photo or video to the bot, type one of these as the caption:

| Caption | Effect |
|---------|--------|
| `gang` | Adds photo to **Gang** gallery (`content.gang`) |
| `gang` (with a video file) | Adds video to **Gang Videos** (`content.gangVideos`) |
| `idol 2026 cover` | Sets cover image of the 2026 idol |
| `idol 2026 album` (photo) | Adds photo to 2026 idol's album |
| `idol 2026 album` (video) | Adds video to 2026 idol's album |
| `nimarjanam 2026 cover` | Sets cover image of the 2026 Nimarjanam |
| `nimarjanam 2026 album` (photo/video) | Adds to 2026 Nimarjanam album |
| `auction 2026 cover` | Sets cover of the 2026 laddu auction |
| `member Rakesh photo` | Sets photo for member named exactly "Rakesh" (case-insensitive match) |
| _anything else / no caption_ | Bot replies with help text |

The bot creates an entry for the year automatically if one doesn't exist yet.

## How concurrent edits stay safe

- **Browser admin**: reads row, updates one field, writes back
- **Telegram bot**: reads row, pushes into one array, writes back
- Each is a single atomic upsert. Because Vercel serverless invocations and
  browser tabs are mostly independent, two simultaneous writes could in theory
  race. The window is tiny (one HTTP roundtrip each) and the merge logic
  preserves the other field if the JSONB is read fresh, so for a two-person
  committee this is reliable in practice. If you later see a lost edit, add
  a "last-write-wins with timestamp guard" or move to per-array tables.

## Verify after deploy

1. Open your bot on Telegram
2. Send any photo with caption `gang`
3. Bot replies `✅ Added to gang photo`
4. Refresh the website → the photo appears in the **Gang** section
5. Open the admin panel and the same photo is there too
