# Put the app live for free

One free [Render](https://render.com) service runs the API and the screens. `render.yaml` holds the settings. The database stays on Supabase.

## First time

1. Sign in at render.com with the GitHub account that owns this project.
2. Choose **New**, then **Blueprint**, and connect this project.
3. Render asks for `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Copy both from `backend/.env`.
4. Apply it, and wait until the service is live. Then open its address.

Never enter `SUPABASE_SERVICE_ROLE_KEY`. It skips every access rule, and the live app does not use it.

## Later

- Every upload to `main` is put live by itself. Sample data is off.
- The free service sleeps after 15 minutes without visitors. The next visit can take about a minute.
- Supabase can pause a free project after about a week with little use. Open the app now and then.
- The daily job (`python -m app.jobs`) does not run on Render. Run it on your own computer.

## Try the live setup on your own computer

Build the screens with `VITE_USE_MOCK=false`, set `WEB_DIR=../frontend/dist`, then start the backend without `--reload`.
