# 🚀 autonegypt.com — Cloudflare Pages Deployment Guide

> **Domain:** autonegypt.com | **Hosting:** Cloudflare Pages (Free) | **Database:** Google Sheets via Apps Script

---

## Step 1 — Deploy Code.gs as a Web App (Google Apps Script)

This provides live listing data and the independently managed Auto Egypt carousel.

1. Open [script.google.com](https://script.google.com)
2. Create a new project → paste the contents of `Code.gs`
3. Click **Deploy → New deployment**
4. Choose type: **Web app**
5. Set:
   - Execute as: **Me**
   - Who has access: **Anyone** (so the public site can read listings)
6. Click **Deploy** → Copy the **Web App URL**
   - It looks like: `https://script.google.com/macros/s/AKfycbxXXXXX/exec`
7. In **Project Settings → Script Properties**, add:
   - `CAROUSEL_ADMIN_PASSWORD`: a randomly generated password of at least 24 characters. Keep it private; it is required to publish carousel edits.
   - Do not set `CAROUSEL_TOKEN_SECRET`; the script generates it on first successful login.
8. **Paste the Web App URL** into the `GAS_URL` constant in both
   `autonegypt-public.html` and `autonegypt-site/index.html`:
   ```js
   const GAS_URL = 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE';
   ```
   Replace the placeholder with your actual URL. Deploy a **new version** of the
   Apps Script after changing `Code.gs` or its deployment settings. The published
   web app must execute as you and allow public access; carousel writes still
   require the separate password.

---

## Step 2 — Prepare the Website Files

The editable source is `autonegypt-public.html`. Keep its carousel code and
`GAS_URL` in sync with the Cloudflare Pages publish copy at
`autonegypt-site/index.html`.
The share card uses
`autonegypt-site/images/social/autonegypt-direct-financing-share.jpg`; keep this
image in the Pages deployment. Include the `images/cars/` assets for the site
inventory as well.

For Cloudflare Pages, deploy the contents of `autonegypt-site/`:
```
autonegypt-site/
├── index.html          ← publish copy; set GAS_URL before deployment
├── icons/              ← (optional: copy the icons folder for logo)
├── images/cars/        ← public car images for the site inventory
├── images/social/      ← branded social share image
├── slides/             ← self-hosted HTML carousel slides
└── install.html        ← (optional: link from CTA button)
```

Copy `public/slides/autonegypt-gold-reveal.html` into
`autonegypt-site/slides/autonegypt-gold-reveal.html` before deploying Pages.

---

## Step 3 — Upload to Cloudflare Pages

### Option A: Direct Upload (Easiest)
1. Go to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Left sidebar → **Pages** → **Create a project**
3. Choose **Direct Upload** (not Git)
4. Name the project: `autonegypt`
5. Drag & drop the `autonegypt-site/` folder (or upload files)
6. Click **Deploy site**

### Option B: GitHub Integration (Best for auto-updates)
1. In Cloudflare Pages → **Connect to Git**, select the GitHub repo containing this project.
2. Set the project root directory to `packages/standalone-erp/autonegypt-site`.
3. Use no build command and set the output directory to `.` (pure static HTML).
4. Cloudflare Pages auto-deploys that site folder on pushes to its production branch.

AutoFyon is a separate Next.js/Cloudflare Worker deployment; deploying this Pages
project does not deploy AutoFyon, and deploying AutoFyon does not deploy this
site. Configure and deploy each production project separately.

---

## Step 4 — Connect autonegypt.com Domain

1. In Cloudflare → Your Pages project → **Custom Domains**
2. Click **Set up a custom domain**
3. Enter: `autonegypt.com`
4. Since your domain is already on Cloudflare, it auto-configures the DNS
5. Wait 1-2 minutes → done! 🎉

---

## Step 5 — Test the Live Connection

1. Add a car in `mostasharak-accounting.html`
2. Check the **"🌐 نشر على الموقع العام"** checkbox
3. Click **حفظ وتسجيل المركبة**
4. The system will push to Google Sheets via Code.gs
5. Visit `autonegypt.com` → the car should appear within seconds

---

## 🔄 How Data Flows

```
Showroom PC (accounting HTML)
  → ticks "نشر على الموقع" checkbox
  → saves car to local DB
  → pushes_public_listings action → Code.gs → Google Sheets
                                                    ↓
autonegypt.com (Cloudflare Pages HTML)
  → fetches GAS_URL?action=get_public_listings
  → displays cars in real-time grid
  → fetches GAS_URL?action=get_public_carousel
  → displays the public Auto Egypt carousel

Auto Egypt admin
  → sign in to the site admin and edit/reorder slides
  → enter CAROUSEL_ADMIN_PASSWORD when publishing
  → save_public_carousel action → Code.gs → Script Properties + public Drive images
```

The carousel is separate from AutoFyon's D1-backed carousel. Auto Egypt's
**Save changes** action publishes immediately to its own Apps Script backend;
public visitors fetch the published slides on page load. Uploaded JPEG, PNG,
and WebP images are limited to 5 MB and stored in a public Google Drive folder.
Existing local-browser slides are not shared across visitors until published.

---

## ⚙️ Keeping It Always Fresh

The website auto-refreshes every **5 minutes**. For instant updates:

Add this to your `addCarToInventory()` after `saveLocal()`:
```js
// Sync public cars to cloud instantly
const publicCars = (db.cars || []).filter(c => c.isPublic && c.status !== 'Sold');
// ... (auto-push to Code.gs happens via cloudPush() if connected)
```

Or add a "🌐 مزامنة الموقع العام" button in the accounting Settings tab.

---

## 🛡️ What's Private vs Public

| Data | Public Website | Private (Accounting Only) |
|------|---------------|--------------------------|
| ماركة، موديل، سنة، لون | ✅ Shown | — |
| سعر البيع | ✅ Shown | — |
| اسم المعرض + واتساب | ✅ Shown | — |
| تكلفة الشراء (cost) | ❌ Hidden | ✅ Internal |
| رقم الشاسيه/الموتور | ❌ Hidden | ✅ Internal |
| بيانات العملاء والعقود | ❌ Hidden | ✅ Internal |
| الربح والخسارة | ❌ Hidden | ✅ Internal |

---

## 🌍 Multi-Showroom (Future)

When a second showroom joins:
- They register in `Code.gs` with their own company name + phone
- Their public cars are tagged with their showroom name
- All appear on `autonegypt.com` under their own brand
- Each showroom manages their own "نشر" toggle independently
