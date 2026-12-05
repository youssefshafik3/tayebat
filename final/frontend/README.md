# Tayebat Frontend (Next.js) — CSEN501 Milestone 3 (Team 53)

Web application for **CSEN501 Milestone 3: Local Business Delivery and Fulfillment Management System**, built with Next.js (App Router), React, TypeScript, and Tailwind CSS, connected directly to **Microsoft SQL Server**.

## Key Features

- **Direct SQL Server Integration (Zero Re-Implemented Logic)**: Every action executes the matching Milestone 2 stored procedure, table-valued function, scalar function, or view via `src/lib/mssqlDb.ts` and translates SQL return codes (`0`, `-1` through `-9`) into clear user messages.
- **4 Dedicated Role Portals**: Customer, Partner, Rider, and Admin (Super Admin & Zone Admin) guarded by signed HTTP-only role sessions.
- **Dedicated Restaurant vs. Pharmacy Discovery**: Customers choose between Restaurants and Pharmacies with type-specific categories, cuisine/food filters, live search, and exclusive Pharmacy Teal (`#1F5F5B`) accents.
- **Bilingual Egyptian Arabic (RTL) & English + Dark/Light Themes**: Full RTL localization, Dark Mode default with Light Mode toggle, `Plus Jakarta Sans` & `Cairo` typography, custom artwork & error illustrations, role-aware assistant, FAQs, printable receipts, monthly order grouping, Admin `Ctrl+K` command palette, and analytics charts.

## Setup & Running (SQL Server)

> Prerequisites: **Node.js LTS** (`https://nodejs.org/`) and **SQL Server** with TCP/IP + SQL Server Authentication (Mixed Mode) enabled.

1. Execute the official Milestone 2 database script (`MS3_Database_Solution.sql`) and `seed_data.sql` on your SQL Server instance.
2. Execute **`Team_53.sql`** (included alongside this `frontend/` folder in `Team_53.zip`) on the same database to add the 3 read-only UI helper views (`h_BusinessBrowseMeta`, `h_CategoriesByBusinessType`, `h_DailyOrdersTrend`).
3. Install dependencies and configure `.env.local`:
   ```bash
   cd frontend
   npm install
   cp .env.example .env.local
   ```
4. Edit `.env.local` with your SQL Server connection details (`DB_SERVER`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).
5. Start the web application:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
