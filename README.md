# 🪔 Ekadanta Mandap — Community Festival Website

A modern, single-page website for a community Ganesh festival committee. It showcases the festival year by year, with an idol gallery, immersion albums, lucky-draw winners, laddu auction highlights, member profiles, UPI donations, and a built-in admin dashboard for managing every section without touching code.

🌐 **Live Demo:** [ekadanta-mandap.vercel.app](https://ekadanta-mandap.vercel.app)

<!-- VERIFY: add a screenshot. Create a docs/ folder, add screenshot.png, then uncomment the line below. -->
<!-- ![Home page preview](docs/screenshot.png) -->

---

## 🚀 Project Overview

Ekadanta Mandap is a responsive, one-page community site built with **React, Vite and Tailwind CSS**. Visitors can browse the festival's history, see who donated each idol, view photo galleries in an in-site lightbox, donate through a UPI card, and send advice or concerns to the committee. Organizers manage all content from a password-protected admin dashboard.

---

## ✨ Features

- ⏳ **Hero section** with a live countdown to the festival date
- 🖼️ **Year-by-year idol gallery** with idol donor credit and an in-site photo lightbox
- 🌊 **Nimarjanam (immersion) albums** rendered inside the site
- 🍬 **Laddu auction highlights**
- 👥 **Group photos and member grid**
- 💸 **UPI donate card**
- 📍 **Find Us / contact section**
- 💬 **Advice and concern form** for the community
- 🔐 **Admin dashboard** to edit every section, upload images, and export/import a JSON backup
- 🎬 **Smooth scroll animations** and a fully responsive layout

---

## 🛠️ Tech Stack

- **Frontend:** React
- **Build Tool:** Vite
- **Styling:** Tailwind CSS, PostCSS
- **State / Content:** React Context (`ContentContext`, `AuthContext`)
- **Hosting:** Vercel
- **Package Manager:** pnpm

<!-- VERIFY: add Supabase, Cloudinary, or Telegram bot here only if the site actually uses them (see the supabase/ and api/ folders). -->

---

## 📁 Folder Structure

```
ekadanta-mandap/
├── api/                     # Serverless functions
├── supabase/                # Database setup / migrations
├── docs/                    # Extra documentation (setup guides, screenshots)
├── src/
│   ├── config.js            # Admin password + storage keys
│   ├── data/
│   │   └── defaultContent.js    # Starting placeholder content
│   ├── context/
│   │   ├── ContentContext.jsx   # Content read/write
│   │   └── AuthContext.jsx      # Admin login state
│   ├── components/          # Public site sections
│   │   └── admin/           # Image and gallery uploaders for the dashboard
│   └── pages/
│       ├── AdminLogin.jsx       # Password screen
│       └── AdminDashboard.jsx   # Tabbed content editor
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── vercel.json
└── package.json
```

---

## ⚙️ Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/vinay6616/ekadanta-mandap.git
   cd ekadanta-mandap
   ```

2. **Install dependencies:**

   ```bash
   pnpm install
   ```

3. **Start the development server:**

   ```bash
   pnpm dev
   ```

   Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔑 Environment Variables

<!-- VERIFY: replace the names below with the variables your project really uses, or delete this section if none are needed. -->

Copy `.env.example` to `.env` and fill in your own values:

```env
VITE_EXAMPLE_KEY=your_value_here
```

> ⚠️ Never commit your `.env` file. Only `.env.example` (with empty values) belongs in the repository.

---

## 🔐 Admin Dashboard

1. Open `src/config.js` and **change the default admin password** before deploying.
2. Go to `/admin/login` and enter your password.
3. Use the dashboard tabs to manage content:

| Tab | What you can manage |
|---|---|
| **Site & Hero** | Group name, logo, Instagram link, hero background, tagline, countdown date |
| **Idols** | A card per year: date, idol donor, cover photo, and gallery photos |
| **Nimarjanam** | Immersion albums and photos |
| **Laddu Auction** | Auction highlights |
| **The Gang / Members** | Group photos and member list |
| **Donate** | UPI details |
| **Find Us** | Contact and location |
| **Messages** | Advice and concerns submitted from the public form |
| **Settings** | Export / import a JSON backup, or reset to placeholder content |

> ℹ️ The current admin login is a simple client-side gate. It keeps casual visitors out, but it is not bank-grade security. See the [Roadmap](#-roadmap) for the planned upgrade.

---

## 🌍 Deployment

Build a static bundle:

```bash
pnpm build
```

This creates a `dist/` folder that can be deployed to Vercel, Netlify, GitHub Pages, or any static host. This project is deployed on **Vercel**, and `vercel.json` holds the routing configuration.

---

## 📌 Roadmap

- [ ] Store content in a database (e.g. Supabase) so edits are visible to all visitors, not only the browser that made them
- [ ] Replace the client-side password with real authentication (Supabase Auth)
- [ ] Move image uploads to cloud storage
- [ ] Add a GitHub Actions workflow to run a build check on every push
- [ ] Add unit tests for key components
- [ ] Add a Telugu / English language toggle

---

## 👨‍💻 Author

**Vinay**

---

<p align="center">Made with ❤️ for the community. Ganpati Bappa Morya! 🙏</p>
