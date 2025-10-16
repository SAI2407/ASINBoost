ASINBoost — Amazon listing optimizer

Purpose
--------
ASINBoost is a small developer-focused project that scrapes an Amazon product page (by ASIN), uses an AI service to create optimized listing copy, and provides a simple React UI to compare original vs optimized output.

This README provides exact steps a developer needs to clone, configure, and run the app locally.

Prerequisites
-------------
- Node.js 18+ (npm)
- Git
- (Optional) MySQL server if you want to use MySQL instead of the default SQLite fallback

Clone the repo
----------------
```bash
git clone <your-repo-url> asinboost
cd asinboost
```

Environment (backend)
---------------------
Create a `.env` file inside `backend/`. Example minimal `.env` values:

```env
# backend/.env
PORT=4000
# If you prefer MySQL, set these; otherwise leave blank to use SQLite
DATABASE_HOST=
DATABASE_USER=
DATABASE_PASSWORD=
DATABASE_NAME=

# Optional: Google Generative Language (Gemini) API key and URL
GEMINI_API_KEY=
GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent

# Amazon domain to scrape (defaults to www.amazon.com)
AMAZON_DOMAIN=www.amazon.com
```

Install & run (backend)
------------------------
PowerShell (Windows):

```powershell
Set-Location 'e:\sai\backend'
copy .env.example .env  # optional; edit .env to your values
npm install
# Run in dev mode (nodemon recommended)
npm run dev
```

Bash / macOS / Linux:

```bash
cd backend
cp .env.example .env  # optional; edit .env to your values
npm install
npm run dev
```

By default the backend listens on http://localhost:4000. If you change PORT, update the frontend environment.

Install & run (frontend)
-------------------------
Open a separate terminal and run:

PowerShell:
```powershell
Set-Location 'e:\sai\frontend'
$env:REACT_APP_API_BASE='http://localhost:4000'  # set to backend URL if different
npm install
npm start
```

Bash / macOS / Linux:
```bash
cd frontend
export REACT_APP_API_BASE='http://localhost:4000'
npm install
npm start
```

Frontend will open at http://localhost:3000 by default.

API endpoints (quick)
---------------------
- POST /api/asin
	- Body: { "asin": "B0FHB4F4TN" }
	- Action: scrape product, optimize with AI, persist and return result
- GET /api/history
- GET /api/history/:asin

Sample API call (curl)
-----------------------
```bash
curl -X POST http://localhost:4000/api/asin -H 'Content-Type: application/json' -d '{"asin":"B0FHB4F4TN"}'
```

Expected response (trimmed)
```json
{
	"asin":"B0FHB4F4TN",
	"original": { "title":"...", "bullets": [...], "description":"...", "image":"..." },
	"optimized": { "title":"...","bullets":[...],"description":"...","keywords":[...],"image_prompts":[...],"generated_images": [...] }
}
```

Notes about AI & images
-----------------------
- If `GEMINI_API_KEY` is set, the backend will attempt to call Google Generative Language (Gemini). If not provided, a deterministic mock response is returned (useful for dev).
- The AI prompt asks for strict JSON; the backend includes parsing and retry logic to extract JSON reliably.
- The code can ask the model for short `image_prompts` (3 prompts) which you can feed to an image-generation provider to create alternative-angle product images. That step isn't automatically performed unless you add an image-generation integration.

Database
--------
- Default: SQLite (no setup required). The SQLite file lives under `backend/src/dev.sqlite`.
- To use MySQL, populate the DATABASE_* env vars in `backend/.env` and restart the backend.

Troubleshooting
---------------
- PowerShell execution policy: if `npm start` or `npm run dev` fails on Windows, run:
	```powershell
	Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
	```
- Port conflicts: change `PORT` (backend) or the frontend `REACT_APP_API_BASE` env variable.
- Native modules (e.g. sharp): if you add sharp or other native packages, you may need platform build tools. Use the prebuilt binaries where available or install build tools.

Security & legal
----------------
- Scraping third-party websites may violate their terms of service. This project includes a fallback mock for development. For production, use official APIs or licensed data feeds.
- Never commit API keys. Use `.env` / secrets manager.

What's next / suggestions
-------------------------
- Add an image-generation integration (OpenAI, Stability, Google Image API) to automatically generate `generated_images` from `image_prompts`.
- Add caching and server-side thumbnailing for remote images.
- Add validation of AI output (ensure 5 bullets, 5 keywords) and an auto-retry/repair step.

License
-------
This project is provided as-is for development and experimentation.

If you'd like I can also add a ready-to-use `.env.example` file into `backend/`, or implement an image-generation integration next — tell me which provider you prefer (OpenAI, Stability, Google, Replicate, etc.).
