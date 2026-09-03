# Community Festival Site (Vite + React + Tailwind)

A one-page community/festival site with a built-in password-protected admin
dashboard, cloned in spirit from a Ganesh Chaturthi group site: hero with a
countdown timer, year-by-year idol gallery (with **idol donor** instead of
sponsor), immersion (nimarjanam) albums, lucky-draw winners, laddu auction
highlight, group photos, member grid, UPI donate card, contact section, and
an advice/concern form. Same section order and scroll animations as the
original, no "Sponsors" section, and no redirect to Google Photos - photo
albums render inside the site with a lightbox instead.

## 1. Run it locally

```bash
npm install
npm run dev
```

Open the printed local URL. The public site is at `/`. The admin login is
at `/admin/login`.

## 2. Set your own admin password (do this first!)

Open `src/config.js` and change:

```js
export const ADMIN_PASSWORD = "changeme123";
```

to a password only you know. This is a simple, single-admin, client-side
gate - good enough to stop normal visitors from finding or using the edit
screens, but not bank-grade security (anyone who inspects the site's JS can
find the string). If you need stronger protection later, swap
`src/context/AuthContext.jsx` for a real login provider (Supabase Auth,
Firebase Auth, Clerk, etc.) - no other file needs to change.

## 3. Editing content

Go to `/admin/login`, enter your password, then use the dashboard tabs:

- **Site & Hero** - group name, logo, Instagram link, hero background,
  tagline, and the countdown target date/time.
- **Idols** - add/remove a card per year, set the year, date, **who
  donated the idol**, cover photo, and upload as many gallery photos as
  you like (these open in an in-site lightbox when a visitor clicks
  "View gallery" - no Google Photos link needed).
- **Nimarjanam**, **Winners**, **Laddu Auction**, **The Gang**,
  **Members**, **Donate**, **Find Us** - same pattern: simple forms,
  image upload buttons, add/remove buttons for list items.
- **Messages** - shows advice/concern submissions from the public form.
- **Settings** - export/import a JSON backup of all your content, or
  reset everything back to the placeholder content.

Every change saves automatically to the browser's local storage - there is
no "Publish" step to forget.

## 4. Where images live

Uploaded photos are compressed and stored as embedded data directly in the
browser's storage (no server needed to get started). This keeps things
simple, but:

- It only persists **on the device/browser you edited from**, and only
  until that browser's site data is cleared.
- Storage has a size limit (a few MB), so very large photo albums may hit
  the limit - if that happens, export a backup, remove a few old images,
  and consider moving to an image host (see below).

**For a real multi-device / permanent setup**, once you're happy with the
design, connect a small hosted backend and image storage - e.g.
[Supabase](https://supabase.com) (free tier) or
[Cloudinary](https://cloudinary.com) for images. Ask your AI app builder
(Dyad, etc.) to "wire ContentContext.jsx and ImageUploader/GalleryUploader
to Supabase" and it can do that on top of this same UI, without touching
your section designs.

## 5. Deploying

Build a static bundle:

```bash
npm run build
```

This outputs a `dist/` folder you can deploy to Netlify, Vercel, GitHub
Pages, or any static host, or import straight into Dyad to continue
building.

## 6. Project structure

```
src/
  config.js                  admin password + storage keys
  data/defaultContent.js     starting placeholder content
  context/ContentContext.jsx content read/write (localStorage)
  context/AuthContext.jsx    admin login state
  components/                public site sections
  components/admin/          image/gallery uploaders used in the dashboard
  pages/AdminLogin.jsx       password screen
  pages/AdminDashboard.jsx   tabbed content editor
```

## 7. Things intentionally different from a typical clone

- **Idol "donor" replaces "sponsor"** everywhere in the idols section.
- **No Sponsors section** - removed entirely, not just hidden.
- **In-site photo galleries** - "View Gallery" opens a lightbox of photos
  you uploaded yourself, instead of linking out to Google Photos.
- **Single admin, password-gated dashboard** - only someone with the
  password (just you, once you change it) can reach `/admin`.
