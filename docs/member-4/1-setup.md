# 1. Set up your computer

You need Node.js 22.13 or newer, Python 3.11 or newer, and Git. The commands are for PowerShell on Windows.

## Ask Member 1 for

- `SUPABASE_URL` and `SUPABASE_ANON_KEY`
- One **field staff** account and two **officer** accounts for the same panchayat. You need two officers because nobody can review their own photo.

Get them privately, not through GitHub. You do **not** need `SUPABASE_SERVICE_ROLE_KEY`. It skips every access rule, so do not ask for it.

## Get the project

```powershell
git clone <repository URL>
cd Panchayat-Infrastructure-Digital-Twin
```

If you already have it, run `git switch main` and `git pull`.

## Start the backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Fill in `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `backend/.env`. Then:

```powershell
python -m uvicorn app.main:app --reload
```

If PowerShell blocks the activate script, run `Set-ExecutionPolicy -Scope Process RemoteSigned` first.

## Start the screens

In a second window:

```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Set `VITE_USE_MOCK=false` in `frontend/.env.local`, then restart `npm run dev`. Open http://localhost:5173 and sign in.

## Check that it works

1. Sign in as an officer and open **Assets**. You should see the test road and tank.
2. Open the road, then **Repairs**. Add a before photo to an open repair.
3. The photo shows with a score. This is the data you will work with.

If there are no assets, ask Member 1 to run `docs/test_data.sql`.

## Work on your own branch

```powershell
git switch main
git pull
git switch -c feature/evidence-score
```

Save small steps:

```powershell
git add frontend/src/features/evidence-score backend/app/features/evidence_score
git commit -m "Show real photos waiting for review"
git push -u origin feature/evidence-score
```

Before you push, run `npm run lint` and `npm run build` in `frontend/`. When a feature is finished, open a pull request on GitHub.

## Common problems

| Message | What to do |
|---|---|
| Sign-in is not set up | Fill in the two values in `backend/.env`, then restart the backend |
| This account has no role yet | Ask Member 1 to add your account to `profiles` |
| The database needs an update | Ask Member 1 to run the newest `docs/schema_update` file |
| Everything still shows sample data | Check `VITE_USE_MOCK=false`, then restart `npm run dev` |
| The database did not accept this | You sent a wrong value, or this user is not allowed. Check the row rules in `docs/schema.sql` |

Next: [Evidence score](2-evidence-score.md)
