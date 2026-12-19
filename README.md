# CaterPro frontend

Next.js (App Router) + TypeScript + Tailwind CSS v4 + shadcn-style components on Radix. Frontend only, with mock data.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
npm run build
```

### Verification status

This code was written where npm installs were blocked. It was tested in a browser with small **stand-ins** for Next.js, Radix, React Hook Form, Recharts, Motion, Sonner, next-themes, date-fns and Lucide. `next build`, lint and a full type check **have not been run**. Run the commands above first. Photo URLs have not been checked either.

## Demo logins

On `/login`, use the Customer, Manager or Admin buttons, or `customer@caterpro.demo`, `manager@caterpro.demo`, `admin@caterpro.demo` with any password of 6+ characters. To reset the demo, clear the `caterpro-demo-v1` key in localStorage.

## Routes

| Area | Routes |
| --- | --- |
| Public | `/`, `/packages`, `/packages/[id]`, `/packages/[id]/book`, `/about`, `/contact`, `/booking/[id]`, `/payment/[bookingId]`, `/payment/result/[txnId]`, `/unauthorized`, `/not-found` |
| Auth | `/login`, `/register` |
| Customer (`/dashboard/customer`) | overview, `packages`, `bookings`, `bookings/[id]`, `profile`, `payments`, `wishlist` |
| Manager (`/dashboard/manager`) | overview, `packages`, `packages/create`, `packages/[id]/edit`, `bookings`, `events`, `payments`, `profile`, `calendar` |
| Admin (`/dashboard/admin`) | overview, `managers`, `customers`, `packages` (`?edit=id` to update), `categories`, `bookings`, `transactions` |

## Structure

```
src/
  app/          routes: (public), (auth), dashboard/{customer,manager,admin}
  components/   ui, shared, layout, navbar, footer, dashboard, packages, booking, forms, chat, charts
  data/         mock-users, -packages (with menus), -bookings (events), -transactions, -categories, -content
  hooks/        use-store.tsx (demo state, localStorage)
  services/     package, booking, payment, user, assistant
  lib/          utils, formatters, constants, analytics, mock-api, images
  types/
```

## Packages

Runtime: next, react, react-dom, radix-ui, class-variance-authority, clsx, tailwind-merge, lucide-react, motion, react-hook-form, @hookform/resolvers, zod, recharts, sonner, next-themes, date-fns.
Dev: typescript, tailwindcss, @tailwindcss/postcss, eslint, eslint-config-next, @types/*.

`components/ui` follows shadcn/ui conventions but was written by hand, because the shadcn CLI could not run. `components.json` is included, so `npx shadcn@latest add <name>` works; adding a component with an existing name would overwrite the local one.

## Mock-only behaviour

- Authentication is not secure. Passwords are never checked or stored. Route guards run in the browser only.
- All data lives in the browser. Booking rules are enforced only in the UI.
- Payments are simulated. You choose success or failure; nothing is charged and no gateway is contacted.
- Google login, password reset, newsletter and contact form send nothing.
- Uploaded images are downscaled and kept as data URLs in localStorage.
- The assistant is rule-based and answers from the listed packages.
- Testimonials are labelled samples. Contact details are placeholders.

## Connecting the backend

| Replace | With |
| --- | --- |
| `services/user.service.ts`, `signIn`/`register` in the store | BetterAuth client and session |
| `DashboardShell` guard | Next.js `proxy.ts` (middleware) plus role checks on every API route |
| `queryPackages` | `GET /api/packages?search&category&maxPrice&sort&page` |
| `createBooking` | `POST /api/bookings` with package ID and guest count; server computes the total |
| `cancelBooking`, `respond`, `advanceEvent` | `PATCH /api/bookings/:id/...` with ownership and state checks |
| `simulatePayment`, `recordPayment` | `POST /api/payments/init`, gateway redirect, verified webhook/IPN marks paid |
| `savePackage`, `deletePackage`, category and user actions | REST endpoints in Express |
| `ImageUpload` | Upload to object storage and keep the URL |
| `askAssistant` | `POST /api/assistant` calling Gemini; the key stays on the server |
| Contact and newsletter handlers | Email or CRM endpoints |

Put new secrets on the Express server only. Anything prefixed `NEXT_PUBLIC_` is visible to visitors.
