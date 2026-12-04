# Tayebat Frontend (Next.js)

Frontend web application for **CSEN501 Milestone 3: Local Business Delivery and Fulfillment Management System**, built with Next.js (App Router), React, TypeScript, and Tailwind CSS.

## Key Features

- **4 Dedicated Role Portals**: Customer, Partner, Rider, and Admin (Super Admin & Zone Admin) strictly guarded by role sessions and backed by all Milestone 2 stored procedures, functions, views, and helpers.
- **Dedicated Restaurant vs. Pharmacy Discovery**: Customers choose between Restaurants and Pharmacies, with type-specific product categories (`Nearby_Businesses_By_Category`), cuisine/style filters for restaurants, live debounced search (`Search_Platform`), and exclusive Pharmacy Teal (`#1F5F5B`) styling for pharmacies.
- **Blended Brand Design System**: Warm Tayebat light mode (`#FAF3E3`, `#5B6B2F`, `#E0A526`, `#2B2118`, `#C4572F`, `#1F5F5B`) + Dark Mode toggle + English/Arabic RTL toggle + custom logos, category illustrations, and Milestone 2 error-code artwork (`-1` through `-9`).
- **Polish & Bonus Features**: Animated scooter order tracker, predicted ETAs, printable order receipts, visual voucher savings previews, cart quantity steppers (max 10), checkout confetti celebration, Admin `Ctrl+K` command palette, notification bell, zone heat map, revenue donut & daily orders line charts, and CSV exports.

## Quick Start (Demo Mode — Seed Data)

> Prerequisite: Install [Node.js LTS](https://nodejs.org/) (or run `winget install OpenJS.NodeJS.LTS`).

```bash
cd final/frontend
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## Connecting to SQL Server (Live Mode)

1. Execute `final/MS3_Database_Solution.sql`, `final/seed_data.sql`, and optionally `final/Team_Helpers.sql` on your SQL Server instance.
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. Set `DB_MODE=mssql` and fill in `DB_SERVER`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` in `.env.local`.
4. Restart `npm run dev`.
