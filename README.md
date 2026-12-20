# SAFEHER frontend

SAFEHER is a frontend-only React, TypeScript, Vite and Tailwind monorepo. The User, Mentor and Admin applications have separate entry points and route allow-lists; common UI, types, localization and utilities are shared workspaces.

## Run locally

```sh
npm install
npm run dev:user
npm run dev:mentor
npm run dev:admin
```

For all dashboards on one Vite server, run `npm run dev` and open:

- User: `http://localhost:5173/user/dashboard`
- Admin: `http://localhost:5173/admin/dashboard`
- Mentor: `http://localhost:5173/mentor/dashboard`

The optional `npm run dev:user`, `npm run dev:admin`, and `npm run dev:mentor` commands open the same role-specific paths. Use one server for the combined experience; the separate commands are launch conveniences, not separate server implementations.

Build all applications with `npm run build`; output is in `dist/`.

## Workspace layout

- `apps/user`, `apps/mentor`, `apps/admin`: independent entry points, app route configuration, and role selection
- `packages/ui`: reusable SAFEHER shell, dashboards, pages and mock data
- `packages/types`: shared TypeScript contracts
- `packages/i18n`: centralized i18next configuration and supported languages
- `packages/utils`: shared navigation and display helpers

## Deployment

Deploy the full `dist/` output to a static host and configure path fallbacks so `/user/*` serves `/user/dashboard/index.html`, `/admin/*` serves `/admin/dashboard/index.html`, and `/mentor/*` serves `/mentor/dashboard/index.html`. Keep the generated `/assets/` files available at the same origin. The public landing page remains available at `/`.

Public account creation is User-only. Admin and Mentor login contexts are separate demo entry points. Sign-in is frontend demo only; `sessionStorage` role state and route guards are not real authentication or authorization and must not be used to protect sensitive data. Confidential report form details remain in component memory only and are not sent or written to browser storage.
