# Vita Terra

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`. Set `SUPABASE_DB_URL` to the Supabase
   **session-pooler** PostgreSQL URI from **Project Settings → Database**
   (usually port `5432`), and set `SUPABASE_URL` and the server-only
   `SUPABASEE_SERVICE_ROLE_KEY` from the Supabase API settings. For compatibility
   the API also accepts `SUPABASE_SERVICE_ROLE_KEY`. Set
   `SUPABASE_STORAGE_BUCKET` to the name of a **public** Storage bucket for
   destination images. URL-encode special characters in the database password.
   Also set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and a unique
   `ADMIN_SESSION_SECRET` of at least 32 characters. Keep `.env` private.
   TLS certificate verification is currently disabled for all environments to
   work around the self-signed certificate error. Re-enable verification before
   production use.
3. In Supabase Storage, create the public bucket named in
   `SUPABASE_STORAGE_BUCKET`. Admin image uploads use the service-role key and
   are limited to JPEG, PNG, or WebP files up to 5 MB.
4. In the Supabase SQL Editor, run all three migrations in timestamp order:
   `supabase/migrations/20261124223300_create_vita_terra_tables.sql` followed by
   `supabase/migrations/20261124230000_destinations_packages_many_to_many.sql`
   and `supabase/migrations/20261125140000_standalone_destinations_and_packages.sql`.
   They create and update the schema; the app does not run migrations at startup.
5. Start the API with `npm run server`.
6. In another terminal, start the frontend with `npm run dev`. Vite proxies
   `/api` requests to the API on port 3001.

The management screen is available at `/admin`. Its add/delete and travel
request views require a configured admin login. Keep the `.env` file private.

## Deploy on Render

Create one **Web Service** for the repository, using the repository root as its
root directory. Set the build command to `npm ci && npm run build` and the
start command to `npm run server`. The server serves the built frontend from
`dist` as well as the `/api` endpoints, so the app and API use the same Render
URL. Render supplies `PORT`; do not set it manually. Use Node.js 20.19+ or
22.12+.

Add these environment variables in the Render service settings:

- `NODE_ENV=production`
- `SUPABASE_DB_URL`
- `SUPABASE_URL`
- `SUPABASEE_SERVICE_ROLE_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`)
- `SUPABASE_STORAGE_BUCKET`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `ADMIN_SESSION_SECRET` (at least 32 characters)

Before deploying, create the public Storage bucket and run the SQL migrations
as described above. No frontend or backend URL variable is needed when both
are served by this Web Service.

## Server layout

- `server/index.js` starts the API and handles shutdown.
- `server/app.js` configures Express and mounts route groups.
- `server/routes/` defines health, destination, trip, and admin endpoints.
- `server/controllers/` contains destination, package, and trip request handlers.
- `server/middleware/` contains admin session checks and API error handling.
- `server/config/` holds shared trip options; `server/db.js` manages the
  PostgreSQL connection pool, and `server/supabaseClient.js` configures the
  server-only Supabase client.

## Database schema

The migrations create five tables:

- `destinations`: country, city, standalone duration and price, description,
  image URL, and active status.
- `packages`: package name, duration, per-person price, itinerary summary,
  inclusions, and active status.
- `destination_packages`: many-to-many links between destinations and
  packages. A package can be linked to multiple destinations, and a destination
  can have multiple packages.
- `trips`: customer contact details, selected destination/package, preferred
  date, traveller count, add-ons, price snapshots, deposit, and request status.
- `employees`: employee profile and role linked to a Supabase Auth user through
  `auth_user_id`. Create/authenticate employees in Supabase Auth, then add their
  profile row here.

The migration enables row-level security. Active destinations and packages are
readable through Supabase; trip records are not exposed to browser roles.
Employee profiles are only readable by the matching signed-in employee. The
Node API uses `SUPABASE_DB_URL` for PostgreSQL and the server-only Supabase
service-role client for destination image storage. Management routes require
the configured admin login. Never put the database URI or service-role key in
frontend code.

## Deposits

The trip planner lets travellers select an active custom package when one is
available, or a standalone destination when no packages are available. It
saves the selected trip details and price snapshots and calculates a 25%
deposit. Payment processing is not configured; trips are saved with a pending
deposit status and the interface does not claim that a charge has been made.
