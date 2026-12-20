# SAFEHER frontend

SAFEHER is a frontend-only React, TypeScript, Vite and Tailwind monorepo. The User, Mentor and Admin applications have separate entry points and route allow-lists; common UI, types, localization and utilities are shared workspaces.

## Run locally

```sh
npm install
npm run dev --workspace=@safeher/user-app
npm run dev --workspace=@safeher/mentor-app
npm run dev --workspace=@safeher/admin-app
```

For the combined local Vite server, run `npm run dev` and open:

- User: `http://localhost:5173/user/dashboard`
- Admin: `http://localhost:5173/admin/dashboard`
- Mentor: `http://localhost:5173/mentor/dashboard`

The workspace commands run each Vite application independently from its own directory. The root `npm run dev` also serves the combined multi-page experience.

Build all three independent applications with `npm run build --workspace=<app-workspace>`; each writes to that app's `dist/`. The root `npm run build` creates the combined multi-page build in root `dist/`.

## Workspace layout

- `user`, `mentor`, `admin`: independent Vite applications, entry points and route configuration
- `packages/ui`: reusable SAFEHER shell, dashboards, pages and mock data
- `packages/types`: shared TypeScript contracts
- `packages/i18n`: centralized i18next configuration and supported languages
- `packages/utils`: shared navigation and display helpers

## Deployment

Each workspace has an independent Vite build. Build an app with `npm run build --workspace=@safeher/admin-app`, `npm run build --workspace=@safeher/mentor-app`, or `npm run build --workspace=@safeher/user-app`; each writes to its own `<app>/dist/` directory.

Create three Vercel projects connected to this repository. For each project, select the Vite framework preset, enable **Include source files outside of the Root Directory**, and use these settings:

| Project | Root Directory | Install Command | Build Command | Output Directory |
| --- | --- | --- | --- | --- |
| Admin | `admin` | `npm ci --prefix ..` | `npm run build --prefix .. --workspace=@safeher/admin-app` | `dist` |
| Mentor | `mentor` | `npm ci --prefix ..` | `npm run build --prefix .. --workspace=@safeher/mentor-app` | `dist` |
| User | `user` | `npm ci --prefix ..` | `npm run build --prefix .. --workspace=@safeher/user-app` | `dist` |

The root install uses the monorepo lockfile and links the shared `packages/*` workspaces. Each app has a Vercel rewrite to its own `index.html` so app routes survive direct navigation and refresh.

Public account creation is User-only. Admin and Mentor login contexts are separate demo entry points. Sign-in is frontend demo only; `sessionStorage` role state and route guards are not real authentication or authorization and must not be used to protect sensitive data. Confidential report form details remain in component memory only and are not sent or written to browser storage.
