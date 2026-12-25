# AetherBite — 3D Glass Food Ordering & Corporate Dining Management OS

AetherBite is a full-stack React + TypeScript + Tailwind CSS v4 + Supabase platform built for corporate business parks and multi-building food campuses. It combines a 3D glassmorphic storefront (`Three.js` / React Three Fiber), office desk/floor delivery workflows, QR desk ordering, smart combos, meal subscriptions, corporate wallets, kitchen & runner dispatch dashboards, financial accounting, messaging integrations, and forecasting analytics.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **3D & Visualization:** Three.js (`@react-three/fiber`, `@react-three/drei`), Recharts, `qrcode`
- **Forms & Validation:** `react-hook-form`, `zod`, `@hookform/resolvers`
- **Backend & Database:** Supabase PostgreSQL (11 SQL migrations + Row Level Security), Supabase Auth, Supabase Deno Edge Functions (`ai-recommendations`, `razorpay-verify`, `whatsapp-dispatch`, `analytics-forecast`)
- **Testing & Quality:** Vitest 5, React Testing Library, `oxlint`, `tsc -b`

---

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure public frontend environment variables**
   Copy `.env.example` to `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_RAZORPAY_KEY_ID=
   VITE_WHATSAPP_SUPPORT_NUMBER=919876543210
   ```
   > When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are omitted, AetherBite automatically runs in **Demo / Offline Sandbox Mode** backed by persisted browser state.

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Verify types, tests, lint, and production bundle**
   ```bash
   npm run typecheck
   npm test
   npm run lint
   npm run build
   ```

---

## Core Application Routes

- `/` — Storefront landing page, 3D hero, live announcements, smart shelves, campus reviews
- `/menu` — Filterable 18-category menu, veg/non-veg filters, dish customization modal
- `/combos` — Smart AI-assisted pairing & interactive Meal + Drink + Add-on combo builder
- `/plans` — Scheduled future orders, weekly/monthly meal subscriptions, group & corporate bulk orders
- `/rewards` — Loyalty points tiers, referral codes, birthday perks & corporate employee wallet
- `/checkout` — Office building/tower/floor checkout, peak-hour delivery slots, wallet & Razorpay/UPI/COD
- `/track` & `/track/:orderId` — Live customer order status timeline & runner assignment view
- `/qr-order` — QR desk/floor scanning & prefilled express office checkout
- `/support` — Support ticket desk, in-app notification center, and meal reviews
- `/kitchen` — Kitchen Order Queue, prep timers, delay reporting, and peak-hour slot override controls
- `/delivery` — Building & floor runner claim/delivery workflow
- `/admin` — Multi-role Admin Console:
  - Overview, Orders (FSM + GST Invoice), Products, Categories, Combos & Offers
  - Plans & Bulk, Wallets & Retention, Inventory & Finance (P&L, Suppliers, Purchases, Wastage, Expenses, GST Invoices)
  - Integrations & Support, AI Insights & Analytics, Buildings & Owner Rollup, Customers, QR Codes, Business Settings

---

## Production Deployment Guide

### 1. Apply Supabase Migrations & Edge Functions
```bash
supabase db push
supabase functions deploy ai-recommendations
supabase functions deploy razorpay-verify
supabase functions deploy whatsapp-dispatch
supabase functions deploy analytics-forecast
```

Set sensitive secrets **exclusively on the server** via Supabase Secrets (never in `VITE_*`):
```bash
supabase secrets set RAZORPAY_KEY_SECRET="your_razorpay_secret"
supabase secrets set WHATSAPP_ACCESS_TOKEN="your_meta_cloud_token"
supabase secrets set WHATSAPP_PHONE_NUMBER_ID="your_phone_number_id"
```

### 2. Deploy Frontend (Vercel / Netlify / Cloudflare Pages)
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Included in `vercel.json` rewriting `/(.*)` to `/index.html`.
