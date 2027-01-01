# Panchayat Infrastructure Digital Twin

A clickable prototype for Rural Development officers and Village Panchayats in Kanniyakumari. It keeps one record for each road, overhead tank, drain, building, pond and streetlight.

**This is a prototype.** All data is sample data. Nothing is saved, sign-in checks no password, and Supabase, YOLO and Open-Meteo are not connected.

## Set up

You need Node.js 22.13 or newer, Python 3.11 or newer, and Git.

### 1. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and choose a role. The frontend works without the backend.

### 2. Backend

In a second terminal:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

On macOS or Linux, use `source .venv/bin/activate`. If PowerShell blocks the script, run `Set-ExecutionPolicy -Scope Process RemoteSigned` first.

API documentation: http://127.0.0.1:8000/docs

### 3. Use the backend instead of mock data

Copy `frontend/.env.example` to `frontend/.env.local`, set `VITE_USE_MOCK=false`, and restart `npm run dev`. The backend has only one or two example records, so screens will look nearly empty, and saving shows "Not implemented yet".

## Try it on a phone

On the same Wi-Fi, run `npm run phone` and open the network address it prints (port 4173). This is the finished, fast version of the app. `npm run dev` is for writing code: it sends many large files, so it is slow on a phone. Run `npm run phone` again after changing the code. GPS and installing the app need HTTPS, so on a phone those two work only from an HTTPS address, such as a hosted preview. To test installing on your computer, run `npm run build`, then `npm run preview`.

## Put it live

See [docs/go-live.md](docs/go-live.md).

## Who owns what

| Owner | Features |
|---|---|
| Member 1 | auth, asset-passport, duplicate-alerts, database |
| Member 2 | field-update, road-segments |
| Member 3 | asset-map, map-3d, dashboard |
| Member 4 | photo-report, evidence-score |
| Member 5 | warranty-watch, rain-inspections, repair-priority |

Start with the README in your feature folder. It lists what is mocked and what "done" means. Read [CLAUDE.md](CLAUDE.md) for the team rules and [docs/architecture.md](docs/architecture.md) for how the parts connect.

## Work with Git

**Once, by one person:** create an empty repository on GitHub, then:

```powershell
git add .
git status
git commit -m "Add prototype"
git remote add origin <repository URL>
git push -u origin main
```

Check that `git status` lists no `.env` file. Then protect `main` in the GitHub settings so that changes need a pull request.

**Everyone else:** `git clone <repository URL>`, then follow the setup steps.

**For each piece of work:**

1. Start from the latest `main`:
   ```powershell
   git switch main
   git pull
   git switch -c feature/road-segments-split
   ```
2. Change only your own feature folders. Commit small steps:
   ```powershell
   git add frontend/src/features/road-segments backend/app/features/road_segments
   git commit -m "Split roads by distance"
   ```
3. Before you push, run this in `frontend/`:
   ```powershell
   npm run lint
   npm run build
   ```
4. Bring in changes made by others, then push:
   ```powershell
   git fetch origin
   git merge origin/main
   git push -u origin feature/road-segments-split
   ```
5. Open a pull request and ask one teammate to review it. Changes to `shared/`, `core/` or `docs/schema.sql` need the whole team's agreement.
6. After it is merged, run `git switch main`, then `git pull`.

## Credits

Map data and sample road shapes © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
