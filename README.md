# CaterPro Web

**Project name:** CaterPro Web  
**Purpose:** Customer-facing catering discovery and booking site, with customer, catering-manager, and administrator dashboards.  
**Live URL:** `https://caterpro-psi.vercel.app/`

## Key features

- Browse published catering packages and categories; compare price-per-person and guest capacity.
- Check package/date/time availability before submitting a booking request.
- Customer, manager, and admin dashboards for bookings, schedules, payments, and notifications.
- Manager and admin calendars backed by booking API data.
- Post-completion Stripe Checkout, payment status, transaction details, and PDF invoices.
- Better Auth sign-in, role-aware dashboard routing, profile updates, and password changes.
- CaterPro Assistant recommends from published package data and answers booking/payment FAQs. Gemini runs on the API server when configured; the API has a catalog-based fallback.

## Tech stack and npm packages

- Next.js App Router, React, TypeScript, Tailwind CSS v4.
- Authentication: `better-auth`, `@better-auth/mongo-adapter`.
- UI and interaction: `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `motion`, `next-themes`, `react-toastify`.
- Forms and validation: `react-hook-form`, `@hookform/resolvers`, `zod`.
- Data and charts: `mongodb`, `date-fns`, `recharts`.
- Tooling: `typescript`, `eslint`, `eslint-config-next`, `@tailwindcss/postcss`, `tailwindcss`, `@types/node`, `@types/react`, `@types/react-dom`.

## Local development

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

Run commands from `web/`. API-backed features require the Express API running and the environment below configured. See the repository-root `AGENTS.md` for API commands and integration-test requirements.

## Web environment variables

Set these in local `web/.env` and in Vercel Project Settings → Environment Variables. `NEXT_PUBLIC_*` values are included in the client build, so redeploy after changing them.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_BASE_URL` | Better Auth base URL; use the web deployment origin. |
| `NEXT_PUBLIC_API_URL` | Express API origin only, e.g. `https://api.example.com` (no `/api/v1` suffix). |
| `BETTER_AUTH_URL` | Optional server-side Better Auth base URL; defaults to `NEXT_PUBLIC_BASE_URL`. |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Optional comma-separated browser origins; defaults to the configured Better Auth base URL. |
| `MONGO_DB_URL` | MongoDB connection string for Better Auth. Server-only. |
| `BETTER_AUTH_SECRET` | Better Auth signing/encryption secret. Server-only. |
| `JWT_SECRET` | Signs short-lived API tokens; must exactly match `api/JWT_SECRET` and be at least 32 bytes. Server-only. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google sign-in credentials. Server-only. |
| `IMAGE_BB_URL` | Optional image-upload integration endpoint. |

Never expose database credentials or secrets with a `NEXT_PUBLIC_` prefix. The API's CORS allowlist must also contain the web deployment origin (`WEB_BASE_URL` or `CORS_ORIGINS`).

## App structure

- `src/app/(public)/page.tsx`: public homepage; it loads popular categories and gallery data from the published API catalog.
- `src/app/(public)/packages/`: package listings and detail/booking routes.
- `src/app/dashboard/{customer,manager,admin}/`: role-specific dashboard routes.
- `src/components/`: booking, dashboard, package, chat, shared and UI components.
- `src/lib/api/`: typed clients for the Express API.
- `src/proxy.ts`: Better Auth session and dashboard-role route guard. Express routes independently verify JWT and enforce roles/ownership.
