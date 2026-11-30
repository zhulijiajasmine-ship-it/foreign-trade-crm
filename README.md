# TradeFlow CRM — 外贸客户管理系统

A personal, OKKI-inspired lightweight CRM starter for overseas sales. It includes customer records, interaction history, follow-up scheduling, lead-source reporting, opportunities, and CSV export.

## 1. Features in this starter

- Dashboard: customer totals, due-today and overdue follow-ups, active prospects.
- Customer management: company, country, contact, email, WhatsApp, source, type, A/B/C level, status, products of interest, notes and next follow-up date.
- Customer profile: view customer details and interaction history.
- Follow-up log: date, channel, subject, interaction content, next action and next follow-up date.
- Follow-up center: chronological schedule with overdue / due today / upcoming indicators.
- Opportunities: create and track sales opportunities and estimated value.
- Reports: lead-source breakdown and customer pipeline distribution.
- CSV export of customer records.
- Supabase Auth and Row Level Security so each signed-in user sees only their own records.

## 2. Architecture

- Frontend: Vite + vanilla JavaScript + CSS.
- Hosting: GitHub Pages (free static hosting).
- Backend: Supabase (PostgreSQL + Authentication; free tier subject to Supabase limits).
- Reminder behavior: in-app reminder list highlights due and overdue customers whenever the CRM is opened. Browser push/email reminders are not included in this first version.

> Important: GitHub Pages is static hosting, not a database. Do not use browser LocalStorage or a public GitHub repository to store real customer data. This project uses Supabase for persistent data.

## 3. Create your Supabase project

1. Create a project at https://supabase.com.
2. Open **SQL Editor**.
3. Copy all of `supabase/schema.sql` into a new query and run it.
4. Open **Project Settings → API** and copy:
   - Project URL
   - `anon` / publishable public key
5. In **Authentication → Providers**, enable Email.
6. In **Authentication → URL Configuration**, add your deployed GitHub Pages URL to the allowed redirect URLs if required by your auth settings.

The schema enables Row Level Security (RLS) and scopes records to `auth.uid()`. Never put the Supabase `service_role` key in this frontend.

## 4. Run locally

Install Node.js 20 or later, then:

```bash
npm install
cp .env.example .env
```

Edit `.env`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Start:

```bash
npm run dev
```

Open the local URL printed by Vite. Create an account using your email and password.

## 5. Deploy with GitHub Pages

1. Create a new GitHub repository, e.g. `foreign-trade-crm`.
2. Upload the project files to the repository root and push to the `main` branch.
3. In GitHub, open **Settings → Secrets and variables → Actions**.
4. Add repository secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Open **Settings → Pages** and set **Build and deployment** to **GitHub Actions**.
6. Push to `main` (or run the workflow manually from **Actions**).
7. Your site will be published at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

For a repository project page, Vite may need a `base` path matching the repository name if assets fail to load. Add `base: '/REPOSITORY-NAME/'` to `vite.config.js` (create the file) if needed. For a custom domain or user-site repository, the base path is usually `/`.

## 6. Recommended daily workflow

1. Add a customer as soon as an inquiry or lead is received.
2. Set source accurately: Alibaba International, LinkedIn, Facebook or Trade Shows.
3. Record the product family and exact requirement.
4. After every meaningful call/email/WhatsApp conversation, add a follow-up log.
5. Always set the next follow-up date and next action.
6. Review the Follow-ups page every morning; clear overdue tasks first.
7. Update the customer status as the deal progresses.

Suggested pipeline:
`New Lead → Contacted → Interested → Quotation Sent → Negotiation → Sample → Order Confirmed`

Use `Follow-up Later` for paused prospects and `Lost` for disqualified opportunities.

## 7. Data model

- `customers`: company/account master record.
- `contacts`: multiple contacts per company.
- `followups`: one row per interaction.
- `opportunities`: qualified sales opportunities.
- `products`: product catalogue.
- `quotations` + `quotation_items`: quotation headers and line items.
- `orders`: confirmed order tracking.

The first UI release implements customer, follow-up and opportunity workflows. The remaining tables are prepared in the database schema for the next development iteration.

## 8. Current limitations / next iteration

- No automatic inbox synchronization with Gmail/Outlook yet.
- No WhatsApp API integration.
- Reminder is in-app; it does not send push notifications or scheduled emails while the browser is closed.
- Quotation PDF generation, product catalogue CRUD and order workflow are planned for Phase 2.
- Multi-user team roles and shared account ownership are not included in this personal edition.

## 9. Security checklist

- Keep the repository private if you prefer not to expose implementation details (the public anon key is designed for frontend use, but RLS is essential).
- Never commit `.env`.
- Never use the Supabase service-role key in browser code or GitHub Pages secrets exposed to a client build.
- Use strong account passwords and enable MFA where available.
- Export backups periodically and restrict access to your Supabase project.
- Store only business contact information you are authorized to process; avoid uploading sensitive personal documents.

## 10. Troubleshooting

- **Invalid API key / Failed to fetch**: check the Supabase URL and anon key.
- **No rows returned**: confirm you are signed in and the SQL schema/RLS policies ran successfully.
- **Email confirmation**: if sign-up requires email confirmation, confirm the email before signing in.
- **GitHub Pages blank page**: check the Vite base path as described above and inspect Actions logs.
